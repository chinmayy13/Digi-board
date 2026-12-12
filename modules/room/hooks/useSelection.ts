import { useCallback, useEffect, useMemo, useRef } from "react";

import { toast } from "sonner";

import { DEFAULT_MOVE } from "@/common/constants/defaultMove";
import { isModKey, isTypingTarget } from "@/common/lib/keyboard";
import { useOptionsValue, useSetSelection } from "@/common/recoil/options";

import { emitMove } from "../helpers/pendingMoves";
import { useCtx } from "./useCtx";
import { useMoveImage } from "./useMoveImage";
import { useRefs } from "./useRefs";

export const useSelection = (drawAllMoves: () => Promise<void>) => {
  const ctx = useCtx();
  const options = useOptionsValue();
  const { selection } = options;
  const { bgRef, selectionRefs } = useRefs();
  const { setMoveImage } = useMoveImage();
  const { clearSelection } = useSetSelection();

  const drawAllRef = useRef(drawAllMoves);
  drawAllRef.current = drawAllMoves;

  // Draw the dashed selection outline on top of the board.
  useEffect(() => {
    if (!ctx) return;
    let cancelled = false;

    drawAllRef.current().then(() => {
      if (cancelled || !selection) return;
      const { x, y, width, height } = selection;
      const dark = document.documentElement.classList.contains("dark");

      ctx.save();
      ctx.lineWidth = 2;
      ctx.strokeStyle = dark ? "#e5e7eb" : "#111827";
      ctx.setLineDash([6, 6]);
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeRect(x, y, width, height);
      ctx.restore();
    });

    return () => {
      cancelled = true;
    };
  }, [selection, ctx]);

  /** Selection without the 2px padding that holds the dashed outline. */
  const dimension = useMemo(() => {
    if (!selection) return { width: 0, height: 0, x: 0, y: 0 };
    let { x, y, width, height } = selection;

    if (width < 0) {
      width += 4;
      x -= 2;
    } else {
      width -= 4;
      x += 2;
    }
    if (height < 0) {
      height += 4;
      y -= 2;
    } else {
      height -= 4;
      y += 2;
    }

    // Normalise to a positive rectangle.
    return {
      x: Math.min(x, x + width),
      y: Math.min(y, y + height),
      width: Math.abs(width),
      height: Math.abs(height),
    };
  }, [selection]);

  const makeBlob = useCallback(
    async (withBg?: boolean) => {
      if (!selection || !ctx || !dimension.width || !dimension.height) return null;
      const { x, y, width, height } = dimension;

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const tempCtx = canvas.getContext("2d");
      if (!tempCtx) return null;

      if (withBg && bgRef.current)
        tempCtx.drawImage(bgRef.current, x, y, width, height, 0, 0, width, height);
      tempCtx.drawImage(ctx.canvas, x, y, width, height, 0, 0, width, height);

      return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
    },
    [bgRef, ctx, dimension, selection],
  );

  const createDeleteMove = useCallback(() => {
    if (!selection) return null;
    const { x, y, width, height } = dimension;

    const move: Move = {
      ...DEFAULT_MOVE,
      rect: { width, height },
      path: [[x, y]],
      options: {
        ...options,
        lineWidth: 1,
        shape: "rect",
        mode: "eraser",
        fillColor: { h: 0, s: 0, l: 0, a: 1 },
        lineColor: { h: 0, s: 0, l: 0, a: 1 },
        selection: null,
      },
    };

    emitMove(move);
    return move;
  }, [dimension, options, selection]);

  const handleCopy = useCallback(async () => {
    const blob = await makeBlob(true);
    if (!blob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast.success("Selection copied to clipboard");
    } catch {
      toast.error("Your browser blocked clipboard access");
    }
  }, [makeBlob]);

  const handleSelectionMove = useCallback(async () => {
    if (!selection) return;
    const blob = await makeBlob();
    if (!blob) return;
    const { x, y } = dimension;

    const reader = new FileReader();
    reader.readAsDataURL(blob);
    reader.addEventListener("loadend", () => {
      const base64 = reader.result?.toString();
      if (!base64) return;
      createDeleteMove();
      setMoveImage({ base64, x, y });
      clearSelection();
    });
  }, [clearSelection, createDeleteMove, dimension, makeBlob, selection, setMoveImage]);

  useEffect(() => {
    const handleKeys = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || !selection) return;
      if (e.key.toLowerCase() === "c" && isModKey(e)) {
        e.preventDefault();
        handleCopy();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        createDeleteMove();
      } else if (e.key === "Escape") {
        clearSelection();
      }
    };

    document.addEventListener("keydown", handleKeys);
    return () => document.removeEventListener("keydown", handleKeys);
  }, [clearSelection, createDeleteMove, handleCopy, selection]);

  useEffect(() => {
    const [moveBtn, copyBtn, deleteBtn] = selectionRefs.current || [];
    if (!moveBtn || !copyBtn || !deleteBtn) return undefined;

    const handleDelete = () => createDeleteMove();
    moveBtn.addEventListener("click", handleSelectionMove);
    copyBtn.addEventListener("click", handleCopy);
    deleteBtn.addEventListener("click", handleDelete);

    return () => {
      moveBtn.removeEventListener("click", handleSelectionMove);
      copyBtn.removeEventListener("click", handleCopy);
      deleteBtn.removeEventListener("click", handleDelete);
    };
  }, [createDeleteMove, handleCopy, handleSelectionMove, selectionRefs]);
};
