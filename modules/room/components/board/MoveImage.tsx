/* eslint-disable @next/next/no-img-element */
"use client";
import { useEffect } from "react";

import { CheckIcon, Cross1Icon } from "@radix-ui/react-icons";
import { motion, useMotionValue } from "framer-motion";

import { DEFAULT_MOVE } from "@/common/constants/defaultMove";
import { getPos } from "@/common/lib/getPos";

import { emitMove } from "../../helpers/pendingMoves";
import { useBoardPosition } from "../../hooks/useBoardPosition";
import { useMoveImage } from "../../hooks/useMoveImage";

/** Lets the user position an image (pasted, uploaded or moved selection) before placing it. */
const MoveImage = () => {
  const { x, y } = useBoardPosition();
  const { moveImage, setMoveImage } = useMoveImage();

  // Screen coordinates of the floating image.
  const imageX = useMotionValue(0);
  const imageY = useMotionValue(0);

  useEffect(() => {
    if (!moveImage.base64) return;
    if (moveImage.x !== undefined && moveImage.y !== undefined) {
      // Coming from a selection: board -> screen coordinates.
      imageX.set(moveImage.x + x.get());
      imageY.set(moveImage.y + y.get());
    } else {
      imageX.set(Math.max(40, window.innerWidth / 2 - 200));
      imageY.set(Math.max(100, window.innerHeight / 2 - 200));
    }
  }, [imageX, imageY, moveImage, x, y]);

  const handlePlaceImage = () => {
    const move: Move = {
      ...DEFAULT_MOVE,
      img: { base64: moveImage.base64 },
      path: [[Math.round(getPos(imageX.get(), x)), Math.round(getPos(imageY.get(), y))]],
      options: { ...DEFAULT_MOVE.options, lineColor: { h: 0, s: 0, l: 0, a: 1 }, shape: "image" },
    };
    emitMove(move);
    setMoveImage({ base64: "" });
  };

  useEffect(() => {
    if (!moveImage.base64) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoveImage({ base64: "" });
      if (e.key === "Enter") handlePlaceImage();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!moveImage.base64) return null;

  return (
    <motion.div
      drag
      dragMomentum={false}
      className="absolute left-0 top-0 z-30 cursor-grab active:cursor-grabbing"
      style={{ x: imageX, y: imageY }}
    >
      <div className="absolute bottom-full mb-2 flex items-center gap-1 rounded-full border bg-background/95 p-1 shadow-lg">
        <button
          type="button"
          className="flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
          onClick={handlePlaceImage}
        >
          <CheckIcon /> Place
        </button>
        <button
          type="button"
          className="rounded-full p-2 hover:bg-accent"
          onClick={() => setMoveImage({ base64: "" })}
          title="Cancel (Esc)"
          aria-label="Cancel"
        >
          <Cross1Icon />
        </button>
      </div>
      <img
        className="pointer-events-none max-w-none outline-dashed outline-2 outline-offset-2 outline-primary/50"
        alt="Image to place"
        src={moveImage.base64}
      />
    </motion.div>
  );
};

export default MoveImage;
