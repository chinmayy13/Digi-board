"use client";
import { useState } from "react";

import { HslaColor, HslaColorPicker } from "react-colorful";

import { getInkColor } from "@/common/lib/hsla";
import { useBackground } from "@/common/recoil/canvasBackground";
import { useOptions } from "@/common/recoil/options";

import ToolPopover from "../ui/Popover";

const SWATCHES: { name: string; color: HslaColor }[] = [
  { name: "Ink", color: { h: 0, s: 0, l: 0, a: 1 } },
  { name: "Paper", color: { h: 0, s: 0, l: 100, a: 1 } },
  { name: "Gray", color: { h: 220, s: 9, l: 55, a: 1 } },
  { name: "Red", color: { h: 0, s: 84, l: 60, a: 1 } },
  { name: "Orange", color: { h: 25, s: 95, l: 53, a: 1 } },
  { name: "Yellow", color: { h: 45, s: 93, l: 55, a: 1 } },
  { name: "Green", color: { h: 142, s: 71, l: 45, a: 1 } },
  { name: "Teal", color: { h: 173, s: 80, l: 40, a: 1 } },
  { name: "Blue", color: { h: 217, s: 91, l: 60, a: 1 } },
  { name: "Indigo", color: { h: 243, s: 75, l: 59, a: 1 } },
  { name: "Pink", color: { h: 330, s: 81, l: 60, a: 1 } },
];

const NO_FILL: HslaColor = { h: 0, s: 0, l: 0, a: 0 };

const same = (a: HslaColor, b: HslaColor) =>
  Math.round(a.h) === b.h && Math.round(a.s) === b.s && Math.round(a.l) === b.l && a.a === b.a;

const Swatch = ({
  color,
  name,
  active,
  onClick,
  dark,
}: {
  dark: boolean;
  color: HslaColor;
  name: string;
  active: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    title={name}
    aria-label={name}
    aria-pressed={active}
    onClick={onClick}
    className={`h-7 w-7 rounded-full border border-black/10 shadow-sm ring-offset-2 ring-offset-toolbar transition-transform hover:scale-110 dark:border-white/20 ${
      active ? "ring-2 ring-primary" : ""
    }`}
    style={
      color.a === 0
        ? {
            background:
              "linear-gradient(135deg, transparent 45%, hsl(0 84% 60%) 45%, hsl(0 84% 60%) 55%, transparent 55%)",
          }
        : { backgroundColor: getInkColor(color, dark) }
    }
  />
);

const ColorPicker = () => {
  const [options, setOptions] = useOptions();
  const [custom, setCustom] = useState<"line" | "fill" | null>(null);
  const dark = useBackground().mode === "dark";
  const showFill = options.shape === "rect" || options.shape === "circle";

  const icon = (
    <span
      className="relative h-5 w-5 rounded-full border-2 border-black/10 dark:border-white/20"
      style={{ backgroundColor: getInkColor(options.lineColor, dark) }}
    >
      {options.fillColor.a > 0 && (
        <span
          className="absolute -bottom-1 -right-1 h-2.5 w-2.5 rounded-full border border-toolbar"
          style={{ backgroundColor: getInkColor(options.fillColor, dark) }}
        />
      )}
    </span>
  );

  return (
    <ToolPopover
      label="Colors"
      icon={icon}
      disabled={options.mode !== "draw"}
      panelClassName="w-[264px]"
    >
      <p className="mb-2 text-xs font-medium text-muted-foreground">Stroke</p>
      <div className="grid grid-cols-6 gap-2">
        {SWATCHES.map((s) => (
          <Swatch
            dark={dark}
            key={s.name}
            {...s}
            active={same(options.lineColor, s.color)}
            onClick={() => setOptions((p) => ({ ...p, lineColor: s.color }))}
          />
        ))}
        <button
          type="button"
          onClick={() => setCustom((c) => (c === "line" ? null : "line"))}
          className="h-7 w-7 rounded-full border text-xs font-semibold text-muted-foreground hover:bg-accent"
          title="Custom stroke color"
          aria-label="Custom stroke color"
        >
          +
        </button>
      </div>
      {custom === "line" && (
        <HslaColorPicker
          className="!mt-3 !w-full"
          color={options.lineColor}
          onChange={(c) => setOptions((p) => ({ ...p, lineColor: c }))}
        />
      )}

      {showFill && (
        <>
          <p className="mb-2 mt-4 text-xs font-medium text-muted-foreground">Fill</p>
          <div className="grid grid-cols-6 gap-2">
            <Swatch
              dark={dark}
              name="No fill"
              color={NO_FILL}
              active={options.fillColor.a === 0}
              onClick={() => setOptions((p) => ({ ...p, fillColor: NO_FILL }))}
            />
            {SWATCHES.slice(0, 10).map((s) => {
              const color = { ...s.color, a: 0.35 };
              return (
                <Swatch
                  dark={dark}
                  key={s.name}
                  name={s.name}
                  color={color}
                  active={same(options.fillColor, color)}
                  onClick={() => setOptions((p) => ({ ...p, fillColor: color }))}
                />
              );
            })}
            <button
              type="button"
              onClick={() => setCustom((c) => (c === "fill" ? null : "fill"))}
              className="h-7 w-7 rounded-full border text-xs font-semibold text-muted-foreground hover:bg-accent"
              title="Custom fill color"
              aria-label="Custom fill color"
            >
              +
            </button>
          </div>
          {custom === "fill" && (
            <HslaColorPicker
              className="!mt-3 !w-full"
              color={options.fillColor}
              onChange={(c) => setOptions((p) => ({ ...p, fillColor: c }))}
            />
          )}
        </>
      )}
    </ToolPopover>
  );
};

export default ColorPicker;
