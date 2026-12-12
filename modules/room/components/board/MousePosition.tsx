"use client";
import { useRef } from "react";

import { motion } from "framer-motion";
import { useMouse } from "react-use";

import { getPos } from "@/common/lib/getPos";

import { useBoardPosition } from "../../hooks/useBoardPosition";

/** Shows the board coordinates next to the pointer (optional setting). */
const MousePosition = () => {
  const { x, y } = useBoardPosition();
  const ref = useRef<HTMLDivElement>(null);
  const { docX, docY } = useMouse(ref);

  if (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches) return null;

  return (
    <motion.div
      ref={ref}
      className="pointer-events-none absolute left-0 top-0 z-50 select-none rounded bg-background/80 px-1.5 py-0.5 font-mono text-xs text-muted-foreground shadow-sm"
      animate={{ x: docX + 16, y: docY + 16 }}
      transition={{ duration: 0.05, ease: "linear" }}
    >
      {getPos(docX, x).toFixed(0)}, {getPos(docY, y).toFixed(0)}
    </motion.div>
  );
};

export default MousePosition;
