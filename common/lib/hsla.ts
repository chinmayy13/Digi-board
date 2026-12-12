import { HslaColor } from "react-colorful";

export const getStringFromHsla = (hsla: HslaColor) =>
  `hsla(${hsla.h},${hsla.s}%,${hsla.l}%,${hsla.a})`;

/**
 * Pure black and pure white act as "ink": they swap in dark mode so drawings
 * stay visible for everyone, whatever theme each person uses.
 */
export const getInkColor = (hsla: HslaColor, dark: boolean) => {
  if (dark && hsla.s === 0 && (hsla.l === 0 || hsla.l === 100))
    return getStringFromHsla({ ...hsla, l: 100 - hsla.l });
  return getStringFromHsla(hsla);
};
