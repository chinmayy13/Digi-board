"use client";
import { PointerEvent, useEffect, useMemo, useRef, useState } from "react";

import { motion } from "framer-motion";

import { CANVAS_SIZE } from "@/common/constants/canvas";
import { useViewPortSize } from "@/common/hooks/useViewPortSize";
import { getPos } from "@/common/lib/getPos";
import { isTypingTarget } from "@/common/lib/keyboard";
import { socket } from "@/common/lib/socket";
import { useContextMenuValue } from "@/common/recoil/contextMenu";
import { useModalValue } from "@/common/recoil/modals";
import { useOptionsValue } from "@/common/recoil/options";
import { usePanValue } from "@/common/recoil/pan";
import { useSettingsValue } from "@/common/recoil/settings";

import { useBoardPosition } from "../../hooks/useBoardPosition";
import { useCtx } from "../../hooks/useCtx";
import { useDraw } from "../../hooks/useDraw";
import { useMovesHandlers } from "../../hooks/useMovesHandlers";
import { useRefs } from "../../hooks/useRefs";
import { useSocketDraw } from "../../hooks/useSocketDraw";
import Background from "./Background";
import MiniMap from "./Minimap";

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const eraserCursor = (size: number) => {
  const d = Math.max(8, Math.min(64, size));
  const r = d / 2;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${d + 2}' height='${d + 2}'><circle cx='${r + 1}' cy='${r + 1}' r='${r}' fill='white' fill-opacity='0.4' stroke='black' stroke-width='1'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${r + 1} ${r + 1}, crosshair`;
};

const Canvas = () => {
  const { canvasRef, bgRef, undoRef, redoRef } = useRefs();
  const { width, height } = useViewPortSize();
  const { x, y } = useBoardPosition();
  const ctx = useCtx();
  const { opened: contextMenuOpen } = useContextMenuValue();
  const { opened: modalOpen } = useModalValue();
  const { showMiniMap } = useSettingsValue();
  const options = useOptionsValue();
  const panToggled = usePanValue();
  const [spaceHeld, setSpaceHeld] = useState(false);

  const dragging = panToggled || spaceHeld;
  const blocked = dragging || contextMenuOpen || modalOpen;

  const { handleEndDrawing, handleDraw, handleStartDrawing, drawing } = useDraw(blocked);
  useSocketDraw(drawing);
  const { handleUndo, handleRedo } = useMovesHandlers(drawing);

  // Hold space to pan temporarily.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isTypingTarget(e.target)) {
        e.preventDefault();
        setSpaceHeld(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpaceHeld(false);
    };
    const blur = () => setSpaceHeld(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  useEffect(() => {
    const undoBtn = undoRef.current;
    const redoBtn = redoRef.current;
    undoBtn?.addEventListener("click", handleUndo);
    redoBtn?.addEventListener("click", handleRedo);
    return () => {
      undoBtn?.removeEventListener("click", handleUndo);
      redoBtn?.removeEventListener("click", handleRedo);
    };
  }, [handleRedo, handleUndo, redoRef, undoRef]);

  useEffect(() => {
    if (ctx) socket.emit("joined_room");
  }, [ctx]);

  const minX = -(CANVAS_SIZE.width - width);
  const minY = -(CANVAS_SIZE.height - height);

  // Keep the board inside the viewport when the window is resized.
  useEffect(() => {
    if (!width || !height) return;
    x.set(clamp(x.get(), Math.min(0, minX), 0));
    y.set(clamp(y.get(), Math.min(0, minY), 0));
  }, [height, minX, minY, width, x, y]);

  // Scroll / two-finger trackpad gesture pans the board.
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey) return; // pinch-zoom gesture: zoom isn't supported
      const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      const dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY;
      x.set(clamp(x.get() - dx, Math.min(0, minX), 0));
      y.set(clamp(y.get() - dy, Math.min(0, minY), 0));
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [minX, minY, x, y]);

  // Broadcast our cursor (throttled) so others can see where we are.
  const lastCursorEmit = useRef(0);
  const emitCursor = (clientX: number, clientY: number) => {
    const now = performance.now();
    if (now - lastCursorEmit.current < 50) return;
    lastCursorEmit.current = now;
    socket.emit("mouse_move", Math.round(getPos(clientX, x)), Math.round(getPos(clientY, y)));
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!e.isPrimary || e.button !== 0 || blocked) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    handleStartDrawing(e.clientX, e.clientY);
  };

  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!e.isPrimary) return;
    if (e.pointerType === "mouse") emitCursor(e.clientX, e.clientY);
    if (!blocked) handleDraw(e.clientX, e.clientY, e.shiftKey);
  };

  const onPointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!e.isPrimary) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    handleEndDrawing();
  };

  const cursor = useMemo(() => {
    if (dragging) return "grab";
    if (options.mode === "eraser") return eraserCursor(options.lineWidth);
    if (options.mode === "select") return "default";
    return "crosshair";
  }, [dragging, options.lineWidth, options.mode]);

  return (
    <div ref={containerRef} data-board className="relative h-full w-full overflow-hidden">
      <motion.canvas
        ref={canvasRef}
        width={CANVAS_SIZE.width}
        height={CANVAS_SIZE.height}
        className="absolute left-0 top-0 z-10 touch-none active:cursor-grabbing"
        style={{ x, y, cursor }}
        drag={dragging}
        dragConstraints={{ left: Math.min(0, minX), right: 0, top: Math.min(0, minY), bottom: 0 }}
        dragElastic={0}
        dragMomentum={false}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
      <Background bgRef={bgRef} />
      {showMiniMap && <MiniMap dragging={dragging} />}
    </div>
  );
};

export default Canvas;
