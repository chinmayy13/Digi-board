import { useCallback, useEffect, useMemo, useRef } from "react";

import { getInkColor } from "@/common/lib/hsla";
import { isModKey, isTypingTarget } from "@/common/lib/keyboard";
import { useBackground } from "@/common/recoil/canvasBackground";
import { useSetSelection } from "@/common/recoil/options";
import { useMyMoves, useRoom } from "@/common/recoil/rooms";
import { useSetSavedMoves } from "@/common/recoil/savedMoves";
import { socket } from "@/common/lib/socket";

import {
  clearPendingMoves,
  confirmPendingMove,
  emitMove,
  getPendingMoves,
} from "../helpers/pendingMoves";
import { useCtx } from "./useCtx";
import { useRefs } from "./useRefs";
import { useSelection } from "./useSelection";

// Decoded images, keyed by move id, so redraws don't decode base64 again.
const imageCache = new Map<string, HTMLImageElement>();

const loadImage = (move: Move) => {
  const key = move.id || move.img.base64.slice(-64);
  const cached = imageCache.get(key);
  if (cached) return Promise.resolve(cached);

  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.onload = () => {
      imageCache.set(key, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = move.img.base64;
  });
};

const getCachedImage = (move: Move) => imageCache.get(move.id || move.img.base64.slice(-64));

export const useMovesHandlers = (drawing: boolean) => {
  const { canvasRef, minimapRef, bgRef } = useRefs();
  const room = useRoom();
  const { handleAddMyMove, handleRemoveMyMove } = useMyMoves();
  const { addSavedMove, removeSavedMove } = useSetSavedMoves();
  const ctx = useCtx();
  const bg = useBackground();
  const { clearSelection } = useSetSelection();
  const dark = bg.mode === "dark";

  const { usersMoves, movesWithoutUser, myMoves } = room;

  const sortedMoves = useMemo(() => {
    const moves = [...movesWithoutUser, ...myMoves];
    usersMoves.forEach((userMoves) => moves.push(...userMoves));
    moves.sort((a, b) => a.timestamp - b.timestamp);
    return moves;
  }, [usersMoves, movesWithoutUser, myMoves]);

  const copyCanvasToSmall = useCallback(() => {
    if (!canvasRef.current || !minimapRef.current || !bgRef.current) return;
    const smallCtx = minimapRef.current.getContext("2d");
    if (!smallCtx) return;
    const { width, height } = smallCtx.canvas;
    smallCtx.clearRect(0, 0, width, height);
    smallCtx.drawImage(bgRef.current, 0, 0, width, height);
    smallCtx.drawImage(canvasRef.current, 0, 0, width, height);
  }, [bgRef, canvasRef, minimapRef]);

  useEffect(() => copyCanvasToSmall(), [bg, copyCanvasToSmall]);

  const drawMove = useCallback(
    (move: Move) => {
      const { path } = move;
      if (!ctx || !path.length) return;

      const moveOptions = move.options;
      if (moveOptions.mode === "select") return;

      ctx.lineWidth = moveOptions.lineWidth;
      ctx.strokeStyle = getInkColor(moveOptions.lineColor, dark);
      ctx.fillStyle = getInkColor(moveOptions.fillColor, dark);
      ctx.globalCompositeOperation =
        moveOptions.mode === "eraser" ? "destination-out" : "source-over";

      switch (moveOptions.shape) {
        case "image": {
          const img = getCachedImage(move);
          if (img) ctx.drawImage(img, path[0][0], path[0][1]);
          break;
        }

        case "line": {
          ctx.beginPath();
          path.forEach(([x, y]) => ctx.lineTo(x, y));
          ctx.stroke();
          ctx.closePath();
          break;
        }

        case "circle": {
          const { cX, cY, radiusX, radiusY } = move.circle;
          ctx.beginPath();
          ctx.ellipse(cX, cY, radiusX, radiusY, 0, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.fill();
          ctx.closePath();
          break;
        }

        case "rect": {
          const { width, height } = move.rect;
          ctx.beginPath();
          ctx.rect(path[0][0], path[0][1], width, height);
          ctx.stroke();
          ctx.fill();
          ctx.closePath();
          break;
        }

        default:
          break;
      }
    },
    [ctx],
  );

  // Moves currently painted on the canvas, to draw only what is new.
  const paintedRef = useRef<Move[]>([]);
  const redrawId = useRef(0);
  // Set when our own move was confirmed: its local preview must be replaced.
  const forceFullRedraw = useRef(false);

  const drawAllMoves = useCallback(async () => {
    if (!ctx) return;
    const id = ++redrawId.current;
    const moves = [...sortedMoves, ...getPendingMoves()];

    await Promise.all(moves.filter((m) => m.options.shape === "image").map(loadImage));
    // A newer redraw started while images were loading.
    if (id !== redrawId.current) return;

    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    moves.forEach(drawMove);
    paintedRef.current = sortedMoves;
    copyCanvasToSmall();
  }, [copyCanvasToSmall, ctx, drawMove, sortedMoves]);

  useSelection(drawAllMoves);

  // Redraw requests that arrive mid-stroke wait until the stroke ends, since
  // a full redraw would wipe the stroke being drawn.
  const drawingRef = useRef(drawing);
  const needsRedraw = useRef(false);

  const requestRedraw = useCallback(() => {
    if (drawingRef.current) needsRedraw.current = true;
    else drawAllMoves();
  }, [drawAllMoves]);

  useEffect(() => {
    drawingRef.current = drawing;
    if (!drawing && needsRedraw.current) {
      needsRedraw.current = false;
      drawAllMoves();
    }
  }, [drawing, drawAllMoves]);

  // Ink colors depend on the theme.
  useEffect(() => {
    requestRedraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dark]);

  useEffect(() => {
    const handleYourMove = (move: Move) => {
      confirmPendingMove();
      forceFullRedraw.current = true;
      handleAddMyMove(move);
      setTimeout(clearSelection, 100);
    };
    const handleRejected = () => {
      clearPendingMoves();
      requestRedraw();
    };

    socket.on("your_move", handleYourMove);
    socket.on("error_msg", handleRejected);
    return () => {
      socket.off("your_move", handleYourMove);
      socket.off("error_msg", handleRejected);
    };
  }, [clearSelection, handleAddMyMove, requestRedraw]);

  useEffect(() => {
    const painted = paintedRef.current;
    const force = forceFullRedraw.current;
    forceFullRedraw.current = false;
    const isAppend =
      !force &&
      !drawingRef.current &&
      getPendingMoves().length === 0 &&
      painted.length > 0 &&
      sortedMoves.length > painted.length &&
      sortedMoves[painted.length - 1]?.id === painted[painted.length - 1]?.id;

    if (!isAppend) {
      requestRedraw();
      return;
    }

    const newMoves = sortedMoves.slice(painted.length);
    if (newMoves.some((m) => m.options.shape === "image" && !getCachedImage(m))) {
      requestRedraw();
      return;
    }
    newMoves.forEach(drawMove);
    paintedRef.current = sortedMoves;
    copyCanvasToSmall();
    // Only react to changes of the moves themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortedMoves, ctx]);

  const handleUndo = useCallback(() => {
    if (!ctx) return;
    const move = handleRemoveMyMove();
    if (move?.options.mode === "select") clearSelection();
    else if (move) {
      addSavedMove(move);
      socket.emit("undo");
    }
  }, [addSavedMove, clearSelection, ctx, handleRemoveMyMove]);

  const handleRedo = useCallback(() => {
    if (!ctx) return;
    const move = removeSavedMove();
    if (move) emitMove(move);
  }, [ctx, removeSavedMove]);

  useEffect(() => {
    const handleUndoRedoKeyboard = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || !isModKey(e)) return;
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };

    document.addEventListener("keydown", handleUndoRedoKeyboard);
    return () => document.removeEventListener("keydown", handleUndoRedoKeyboard);
  }, [handleUndo, handleRedo]);

  return { handleUndo, handleRedo };
};
