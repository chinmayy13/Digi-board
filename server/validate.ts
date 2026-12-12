import type {} from "@/common/types/global";

export const LIMITS = {
  NAME_LENGTH: 20,
  MESSAGE_LENGTH: 500,
  ROOM_ID_LENGTH: 32,
  PATH_POINTS: 20_000,
  IMAGE_BYTES: 4 * 1024 * 1024,
  LINE_WIDTH: 100,
  COORD: 100_000,
};

const SHAPES: Shape[] = ["line", "circle", "rect", "image"];
const MODES: CtxMode[] = ["draw", "eraser", "select"];

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

const num = (v: unknown, fallback = 0, max = LIMITS.COORD) => {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(-max, Math.min(max, n));
};

const color = (v: unknown) => {
  const c = isObj(v) ? v : {};
  return {
    h: num(c.h, 0, 360),
    s: num(c.s, 0, 100),
    l: num(c.l, 0, 100),
    a: Math.max(0, Math.min(1, num(c.a, 1, 1))),
  };
};

export const sanitizeName = (v: unknown) => {
  const name = typeof v === "string" ? v.trim().slice(0, LIMITS.NAME_LENGTH) : "";
  return name || "Anonymous";
};

export const sanitizeRoomId = (v: unknown) => {
  if (typeof v !== "string") return null;
  const id = v.trim().toLowerCase();
  if (!id || id.length > LIMITS.ROOM_ID_LENGTH || !/^[a-z0-9-]+$/.test(id)) return null;
  return id;
};

export const sanitizeMessage = (v: unknown) => {
  if (typeof v !== "string") return null;
  const msg = v.trim().slice(0, LIMITS.MESSAGE_LENGTH);
  return msg || null;
};

/**
 * Rebuilds a move from a client payload, keeping only known fields with sane
 * values. Returns null when the move is unusable.
 */
export const sanitizeMove = (raw: unknown): Omit<Move, "id" | "timestamp"> | null => {
  if (!isObj(raw)) return null;

  const opts = isObj(raw.options) ? raw.options : {};
  const shape = SHAPES.includes(opts.shape as Shape) ? (opts.shape as Shape) : null;
  const mode = MODES.includes(opts.mode as CtxMode) ? (opts.mode as CtxMode) : null;
  if (!shape || !mode || mode === "select") return null;

  if (!Array.isArray(raw.path) || raw.path.length === 0) return null;
  if (raw.path.length > LIMITS.PATH_POINTS) return null;
  const path: [number, number][] = [];
  for (const point of raw.path) {
    if (!Array.isArray(point)) return null;
    path.push([num(point[0]), num(point[1])]);
  }

  let base64 = "";
  if (shape === "image") {
    const img = isObj(raw.img) ? raw.img : {};
    if (
      typeof img.base64 !== "string" ||
      !img.base64.startsWith("data:image/") ||
      img.base64.length > LIMITS.IMAGE_BYTES
    )
      return null;
    base64 = img.base64;
  }

  const circle = isObj(raw.circle) ? raw.circle : {};
  const rect = isObj(raw.rect) ? raw.rect : {};

  return {
    path,
    img: { base64 },
    circle: {
      cX: num(circle.cX),
      cY: num(circle.cY),
      radiusX: Math.abs(num(circle.radiusX)),
      radiusY: Math.abs(num(circle.radiusY)),
    },
    rect: { width: num(rect.width), height: num(rect.height) },
    options: {
      shape,
      mode,
      lineWidth: Math.max(1, num(opts.lineWidth, 5, LIMITS.LINE_WIDTH)),
      lineColor: color(opts.lineColor),
      fillColor: color(opts.fillColor),
      selection: null,
    },
  };
};

/** Rough memory footprint of a move, used for per-room limits. */
export const moveSize = (move: Move) => move.path.length * 16 + move.img.base64.length + 300;
