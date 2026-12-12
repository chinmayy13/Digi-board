"use client";
import { ReactNode, useEffect, useRef, useState } from "react";

import { AnimatePresence, motion } from "framer-motion";
import { useClickAway } from "react-use";

import Hint from "@/common/components/ui/tooltip";

/**
 * Toolbar button with a small floating panel. Opens below on desktop and
 * above on mobile (where the toolbar sits at the bottom of the screen).
 */
const ToolPopover = ({
  label,
  shortcut,
  icon,
  children,
  disabled,
  panelClassName = "",
}: {
  label: string;
  shortcut?: string;
  icon: ReactNode;
  children: ReactNode;
  disabled?: boolean;
  panelClassName?: string;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useClickAway(ref, () => setOpen(false));
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <Hint label={label} shortcut={shortcut}>
        <button
          type="button"
          className="tool-btn"
          aria-label={label}
          aria-expanded={open}
          data-active={open}
          disabled={disabled}
          onClick={() => setOpen((o) => !o)}
        >
          {icon}
        </button>
      </Hint>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.12 }}
            className={`panel absolute bottom-full left-1/2 z-50 mb-3 -translate-x-1/2 p-3 md:bottom-auto md:top-full md:mb-0 md:mt-3 ${panelClassName}`}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ToolPopover;
