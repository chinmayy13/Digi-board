import { atom, useRecoilState, useRecoilValue } from "recoil";

/** Whether the hand (pan) tool is toggled on. */
export const panAtom = atom<boolean>({ key: "pan", default: false });

export const usePan = () => useRecoilState(panAtom);
export const usePanValue = () => useRecoilValue(panAtom);
