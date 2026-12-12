import { useEffect } from "react";

import { useTheme } from "next-themes";

import { useSetBackground } from "@/common/recoil/canvasBackground";

/** Keeps the board background in sync with the app theme. */
export const useSyncCanvasTheme = () => {
  const { resolvedTheme } = useTheme();
  const setBg = useSetBackground();

  useEffect(() => {
    const mode = resolvedTheme === "dark" ? "dark" : "light";
    setBg((prev) => (prev.mode === mode ? prev : { ...prev, mode }));
  }, [resolvedTheme, setBg]);
};
