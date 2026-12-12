export type ToolId = "select" | "pen" | "rect" | "circle" | "eraser";

export interface Tool {
  id: ToolId;
  label: string;
  shortcut: string;
  mode: CtxMode;
  shape: Shape;
}

export const TOOLS: Tool[] = [
  { id: "select", label: "Select", shortcut: "V", mode: "select", shape: "line" },
  { id: "pen", label: "Pen", shortcut: "P", mode: "draw", shape: "line" },
  { id: "rect", label: "Rectangle", shortcut: "R", mode: "draw", shape: "rect" },
  { id: "circle", label: "Ellipse", shortcut: "O", mode: "draw", shape: "circle" },
  { id: "eraser", label: "Eraser", shortcut: "E", mode: "eraser", shape: "line" },
];

export const getActiveTool = (options: CtxOptions): ToolId => {
  if (options.mode === "select") return "select";
  if (options.mode === "eraser") return "eraser";
  if (options.shape === "rect") return "rect";
  if (options.shape === "circle") return "circle";
  return "pen";
};

export const STROKE_PRESETS = [2, 5, 10, 20];
