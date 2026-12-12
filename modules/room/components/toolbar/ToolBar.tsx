"use client";
import { ReactNode, useEffect } from "react";

import {
  CircleIcon,
  CursorArrowIcon,
  EraserIcon,
  HandIcon,
  Pencil1Icon,
  SquareIcon,
} from "@radix-ui/react-icons";

import Hint from "@/common/components/ui/tooltip";
import { getActiveTool, ToolId, TOOLS } from "@/common/constants/tools";
import { isTypingTarget } from "@/common/lib/keyboard";
import { useOptions } from "@/common/recoil/options";
import { usePan } from "@/common/recoil/pan";

import ColorPicker from "./ColorPicker";
import ImagePicker from "./ImagePicker";
import StrokePicker from "./StrokePicker";

const ICONS: Record<ToolId, ReactNode> = {
  select: <CursorArrowIcon className="h-[18px] w-[18px]" />,
  pen: <Pencil1Icon className="h-[18px] w-[18px]" />,
  rect: <SquareIcon className="h-[18px] w-[18px]" />,
  circle: <CircleIcon className="h-[18px] w-[18px]" />,
  eraser: <EraserIcon className="h-[18px] w-[18px]" />,
};

const Divider = () => <span className="mx-1 h-6 w-px bg-border" aria-hidden />;

const ToolBar = () => {
  const [options, setOptions] = useOptions();
  const [pan, setPan] = usePan();
  const active = pan ? null : getActiveTool(options);

  const selectTool = (id: ToolId) => {
    const tool = TOOLS.find((t) => t.id === id);
    if (!tool) return;
    setPan(false);
    setOptions((p) => ({ ...p, mode: tool.mode, shape: tool.shape, selection: null }));
  };

  // Single-key shortcuts: V, H, P, R, O, E.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === "h") {
        setPan(true);
        return;
      }
      const tool = TOOLS.find((t) => t.shortcut.toLowerCase() === key);
      if (tool) {
        setPan(false);
        setOptions((p) => ({ ...p, mode: tool.mode, shape: tool.shape, selection: null }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOptions, setPan]);

  return (
    <div className="panel flex items-center gap-0.5 p-1" role="toolbar" aria-label="Drawing tools">
      <Hint label="Select" shortcut="V">
        <button
          type="button"
          className="tool-btn"
          data-active={active === "select"}
          aria-label="Select"
          onClick={() => selectTool("select")}
        >
          {ICONS.select}
        </button>
      </Hint>
      <Hint label="Hand (hold Space)" shortcut="H">
        <button
          type="button"
          className="tool-btn"
          data-active={pan}
          aria-label="Hand"
          onClick={() => setPan(true)}
        >
          <HandIcon className="h-[18px] w-[18px]" />
        </button>
      </Hint>
      {TOOLS.filter((t) => t.id !== "select").map((tool) => (
        <Hint key={tool.id} label={tool.label} shortcut={tool.shortcut}>
          <button
            type="button"
            className="tool-btn"
            data-active={active === tool.id}
            aria-label={tool.label}
            onClick={() => selectTool(tool.id)}
          >
            {ICONS[tool.id]}
          </button>
        </Hint>
      ))}
      <Divider />
      <ColorPicker />
      <StrokePicker />
      <ImagePicker />
    </div>
  );
};

export default ToolBar;
