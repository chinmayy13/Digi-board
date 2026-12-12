import { useCallback, useRef, useState } from "react";

import { DEFAULT_MOVE } from "@/common/constants/defaultMove";
import { getPos } from "@/common/lib/getPos";
import { getInkColor } from "@/common/lib/hsla";
import { useBackground } from "@/common/recoil/canvasBackground";
import { useOptionsValue } from "@/common/recoil/options";
import { useSetSelection } from "@/common/recoil/options/options.hook";
import { useMyMoves } from "@/common/recoil/rooms";
import { useSetSavedMoves } from "@/common/recoil/savedMoves";

import { drawRect, drawCircle, drawLine } from "../helpers/canvas.helpers";
import { emitMove } from "../helpers/pendingMoves";
import { useBoardPosition } from "./useBoardPosition";
import { useCtx } from "./useCtx";

let tempMoves: [number, number][] = [];
let tempCircle = { cX: 0, cY: 0, radiusX: 0, radiusY: 0 };
let tempSize = { width: 0, height: 0 };
let tempImageData: ImageData | undefined;

export const useDraw = (blocked: boolean) => {
  const options = useOptionsValue();
  const boardPosition = useBoardPosition();
  const { clearSavedMoves } = useSetSavedMoves();
  const { handleAddMyMove } = useMyMoves();
  const { setSelection, clearSelection } = useSetSelection();

  const movedX = boardPosition.x;
  const movedY = boardPosition.y;

  const dark = useBackground().mode === "dark";

  const [drawing, setDrawing] = useState(false);
  // Mirrors `drawing` for handlers attached to window events.
  const drawingRef = useRef(false);
  const ctx = useCtx();

  const setupCtxOptions = () => {
    if (!ctx) return;
    ctx.lineWidth = options.lineWidth;
    ctx.strokeStyle = getInkColor(options.lineColor, dark);
    ctx.fillStyle = getInkColor(options.fillColor, dark);
    ctx.globalCompositeOperation = options.mode === "eraser" ? "destination-out" : "source-over";
  };

  /** Restores the canvas as it was when the current stroke started. */
  const drawAndSet = () => {
    if (!ctx) return;
    if (!tempImageData) tempImageData = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.putImageData(tempImageData, 0, 0);
  };

  const handleStartDrawing = (x: number, y: number) => {
    if (!ctx || blocked) return;

    const [finalX, finalY] = [getPos(x, movedX), getPos(y, movedY)];

    tempMoves = [];
    tempImageData = undefined;
    drawingRef.current = true;
    setDrawing(true);
    setupCtxOptions();
    drawAndSet();

    if (options.shape === "line" && options.mode !== "select") {
      ctx.beginPath();
      ctx.lineTo(finalX, finalY);
      ctx.stroke();
    }

    tempMoves.push([finalX, finalY]);
  };

  const handleDraw = (x: number, y: number, shift?: boolean) => {
    if (!ctx || !drawingRef.current || blocked) return;

    const [finalX, finalY] = [getPos(x, movedX), getPos(y, movedY)];

    if (options.mode === "select") {
      drawAndSet();
      const dark = document.documentElement.classList.contains("dark");
      ctx.globalCompositeOperation = "source-over";
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = dark ? "hsla(0, 0%, 100%, 0.8)" : "hsla(0, 0%, 0%, 0.7)";
      ctx.fillStyle = dark ? "hsla(0, 0%, 100%, 0.08)" : "hsla(0, 0%, 0%, 0.06)";
      drawRect(ctx, tempMoves[0], finalX, finalY, false, true);
      ctx.setLineDash([]);
      tempMoves.push([finalX, finalY]);
      setupCtxOptions();
      return;
    }

    switch (options.shape) {
      case "line":
        // Restoring the snapshot is costly (full-canvas ImageData), so only do
        // it when overdraw would be visible: straight lines and translucent ink.
        if (shift || options.lineColor.a < 1) drawAndSet();
        if (shift) tempMoves = tempMoves.slice(0, 1);
        drawLine(ctx, tempMoves[0], finalX, finalY, shift);
        tempMoves.push([finalX, finalY]);
        break;

      case "circle":
        drawAndSet();
        tempCircle = drawCircle(ctx, tempMoves[0], finalX, finalY, shift);
        break;

      case "rect":
        drawAndSet();
        tempSize = drawRect(ctx, tempMoves[0], finalX, finalY, shift);
        break;

      default:
        break;
    }
  };

  /** Called once the server confirmed our move: drop the local preview snapshot. */
  const clearOnYourMove = useCallback(() => {
    tempImageData = undefined;
  }, []);

  const handleEndDrawing = () => {
    if (!ctx || !drawingRef.current) return;

    drawingRef.current = false;
    setDrawing(false);
    ctx.closePath();

    let addMove = true;
    if (options.mode === "select" && tempMoves.length) {
      drawAndSet();
      tempImageData = undefined;
      let x = tempMoves[0][0];
      let y = tempMoves[0][1];
      let width = tempMoves[tempMoves.length - 1][0] - x;
      let height = tempMoves[tempMoves.length - 1][1] - y;

      if (width < 0) {
        width -= 4;
        x += 2;
      } else {
        width += 4;
        x -= 2;
      }
      if (height < 0) {
        height -= 4;
        y += 2;
      } else {
        height += 4;
        y -= 2;
      }

      // Ignore plain clicks (no real rectangle dragged).
      if (Math.abs(width) > 8 && Math.abs(height) > 8) setSelection({ x, y, width, height });
      else {
        clearSelection();
        addMove = false;
      }
    }

    const move: Move = {
      ...DEFAULT_MOVE,
      rect: { ...tempSize },
      circle: { ...tempCircle },
      path: tempMoves,
      options,
    };

    tempMoves = [];
    tempCircle = { cX: 0, cY: 0, radiusX: 0, radiusY: 0 };
    tempSize = { width: 0, height: 0 };

    if (options.mode !== "select") {
      if (move.path.length) {
        emitMove(move);
        clearSavedMoves();
      }
    } else if (addMove) handleAddMyMove(move);
  };

  return {
    handleEndDrawing,
    handleDraw,
    handleStartDrawing,
    drawing,
    clearOnYourMove,
  };
};
