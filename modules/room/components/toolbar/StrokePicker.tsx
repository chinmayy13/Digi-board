"use client";
import { STROKE_PRESETS } from "@/common/constants/tools";
import { useOptions } from "@/common/recoil/options";

import ToolPopover from "../ui/Popover";

const StrokePicker = () => {
  const [options, setOptions] = useOptions();
  const setWidth = (lineWidth: number) => setOptions((p) => ({ ...p, lineWidth }));

  return (
    <ToolPopover
      label={options.mode === "eraser" ? "Eraser size" : "Stroke width"}
      disabled={options.mode === "select"}
      panelClassName="w-56"
      icon={
        <span
          className="block w-5 rounded-full bg-current"
          style={{ height: Math.max(2, Math.min(10, options.lineWidth / 2)) }}
        />
      }
    >
      <div className="flex items-center justify-between">
        {STROKE_PRESETS.map((w) => (
          <button
            key={w}
            type="button"
            onClick={() => setWidth(w)}
            data-active={options.lineWidth === w}
            className="tool-btn"
            aria-label={`${w}px`}
            title={`${w}px`}
          >
            <span
              className="rounded-full bg-current"
              style={{ width: Math.max(3, w * 0.9), height: Math.max(3, w * 0.9) }}
            />
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <input
          type="range"
          min={1}
          max={40}
          value={options.lineWidth}
          onChange={(e) => setWidth(parseInt(e.target.value, 10))}
          className="range"
          aria-label="Stroke width"
        />
        <span className="w-8 text-right font-mono text-xs text-muted-foreground">
          {options.lineWidth}
        </span>
      </div>
    </ToolPopover>
  );
};

export default StrokePicker;
