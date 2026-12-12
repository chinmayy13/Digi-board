"use client";
import { ResetIcon } from "@radix-ui/react-icons";

import Hint from "@/common/components/ui/tooltip";
import { useMyMoves } from "@/common/recoil/rooms";
import { useSavedMoves } from "@/common/recoil/savedMoves";

import { useRefs } from "../../hooks/useRefs";

const HistoryButtons = () => {
  const { redoRef, undoRef } = useRefs();
  const { myMoves } = useMyMoves();
  const savedMoves = useSavedMoves();

  return (
    <div className="panel flex items-center gap-0.5 p-1">
      <Hint label="Undo" shortcut="Ctrl Z" side="top">
        <button
          type="button"
          ref={undoRef}
          className="tool-btn"
          disabled={!myMoves.length}
          aria-label="Undo"
        >
          <ResetIcon />
        </button>
      </Hint>
      <Hint label="Redo" shortcut="Ctrl Y" side="top">
        <button
          type="button"
          ref={redoRef}
          className="tool-btn"
          disabled={!savedMoves.length}
          aria-label="Redo"
        >
          <ResetIcon className="-scale-x-100" />
        </button>
      </Hint>
    </div>
  );
};

export default HistoryButtons;
