"use client";
import { CopyIcon, MoveIcon, TrashIcon } from "@radix-ui/react-icons";
import { motion, useTransform } from "framer-motion";

import { useOptionsValue } from "@/common/recoil/options";

import { useBoardPosition } from "../../hooks/useBoardPosition";
import { useRefs } from "../../hooks/useRefs";

const BUTTONS = [
  { label: "Move selection", Icon: MoveIcon },
  { label: "Copy selection (Ctrl+C)", Icon: CopyIcon },
  { label: "Delete selection (Del)", Icon: TrashIcon },
];

/**
 * Actions shown above the current selection. Always mounted (hidden when
 * there is no selection) because useSelection attaches listeners to the refs.
 */
const SelectionBtns = () => {
  const { selection } = useOptionsValue();
  const { selectionRefs } = useRefs();
  const board = useBoardPosition();

  const left = selection ? Math.min(selection.x, selection.x + selection.width) : 0;
  const top = selection ? Math.min(selection.y, selection.y + selection.height) - 44 : 0;

  // Selection is stored in board coordinates; follow the board when panning.
  const x = useTransform(board.x, (bx) => bx + left);
  const y = useTransform(board.y, (by) => by + top);

  return (
    <motion.div
      className={`absolute left-0 top-0 z-40 flex items-center gap-1 rounded-full border bg-background/95 p-1 shadow-lg backdrop-blur ${
        selection ? "" : "pointer-events-none invisible"
      }`}
      style={{ x, y }}
    >
      {BUTTONS.map(({ label, Icon }, i) => (
        <button
          key={label}
          type="button"
          title={label}
          aria-label={label}
          className={`rounded-full p-2 transition-colors hover:bg-accent ${
            i === 2 ? "text-red-500 hover:text-red-600" : ""
          }`}
          ref={(ref) => {
            if (ref && selectionRefs.current) selectionRefs.current[i] = ref;
          }}
        >
          <Icon />
        </button>
      ))}
    </motion.div>
  );
};

export default SelectionBtns;
