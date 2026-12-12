import { useCallback } from "react";

import { useRecoilState, useRecoilValue } from "recoil";

import { savedMovesAtom } from "./savedMoves.atom";

/** Moves that were undone and can be redone (most recent first). */
export const useSetSavedMoves = () => {
  const [savedMoves, setSavedMoves] = useRecoilState(savedMovesAtom);

  const addSavedMove = useCallback(
    (move: Move) => {
      if (move.options.mode === "select") return;
      setSavedMoves((prev) => [move, ...prev]);
    },
    [setSavedMoves],
  );

  const removeSavedMove = useCallback(() => {
    const move = savedMoves[0];
    setSavedMoves((prev) => prev.slice(1));
    return move;
  }, [savedMoves, setSavedMoves]);

  const clearSavedMoves = useCallback(() => setSavedMoves([]), [setSavedMoves]);

  return { addSavedMove, removeSavedMove, clearSavedMoves };
};

export const useSavedMoves = () => useRecoilValue(savedMovesAtom);
