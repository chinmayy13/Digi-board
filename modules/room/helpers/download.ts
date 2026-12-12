import { CANVAS_SIZE } from "@/common/constants/canvas";

/** Saves the board (background + drawing) as a PNG file. */
export const downloadBoard = (
  canvas: HTMLCanvasElement | null,
  background: HTMLCanvasElement | null,
  name: string,
) => {
  if (!canvas || !background) return;
  const out = document.createElement("canvas");
  out.width = CANVAS_SIZE.width;
  out.height = CANVAS_SIZE.height;
  const ctx = out.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(background, 0, 0);
  ctx.drawImage(canvas, 0, 0);

  out.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `digiboard-${name || "board"}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
};
