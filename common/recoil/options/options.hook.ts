import { useCallback } from "react";

import { useRecoilState, useRecoilValue, useSetRecoilState } from "recoil";

import { optionsAtom } from "./options.atom";

export const useOptionsValue = () => useRecoilValue(optionsAtom);

export const useSetOptions = () => useSetRecoilState(optionsAtom);

export const useOptions = () => useRecoilState(optionsAtom);

export const useSetSelection = () => {
  const setOptions = useSetOptions();

  const setSelection = useCallback(
    (rect: { x: number; y: number; width: number; height: number }) =>
      setOptions((prev) => ({ ...prev, selection: rect })),
    [setOptions],
  );

  const clearSelection = useCallback(
    () => setOptions((prev) => (prev.selection ? { ...prev, selection: null } : prev)),
    [setOptions],
  );

  return { setSelection, clearSelection };
};
