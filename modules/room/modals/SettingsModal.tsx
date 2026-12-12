"use client";
import ModalShell from "@/common/components/modal/components/ModalShell";
import { Switch } from "@/common/components/ui/switch";
import { CANVAS_BACKGROUND_DARK, CANVAS_BACKGROUND_LIGHT } from "@/common/constants/canvas";
import { useBackground, useSetBackground } from "@/common/recoil/canvasBackground";
import { useSetSettings, useSettingsValue } from "@/common/recoil/settings";

type SettingKey = "showChat" | "showMiniMap" | "showMousePosition" | "showLines";

const TOGGLES: { key: SettingKey; label: string; hint: string }[] = [
  { key: "showLines", label: "Grid", hint: "Show a grid on the board" },
  { key: "showMiniMap", label: "Minimap", hint: "Overview of the whole board" },
  { key: "showChat", label: "Chat", hint: "Show the chat button" },
  { key: "showMousePosition", label: "Coordinates", hint: "Show pointer coordinates" },
];

const SettingsModal = () => {
  const settings = useSettingsValue();
  const setSettings = useSetSettings();
  const bg = useBackground();
  const setBg = useSetBackground();
  const palette = bg.mode === "dark" ? CANVAS_BACKGROUND_DARK : CANVAS_BACKGROUND_LIGHT;

  return (
    <ModalShell title="Board settings" description="These only change what you see.">
      <div className="divide-y">
        {TOGGLES.map(({ key, label, hint }) => (
          <label key={key} className="flex cursor-pointer items-center justify-between gap-4 py-3">
            <span>
              <span className="block text-sm font-medium">{label}</span>
              <span className="block text-xs text-muted-foreground">{hint}</span>
            </span>
            <Switch
              checked={settings[key]}
              onCheckedChange={(checked) => setSettings((prev) => ({ ...prev, [key]: checked }))}
            />
          </label>
        ))}
      </div>
      <p className="mb-2 mt-4 text-sm font-medium">Background</p>
      <div className="flex gap-2">
        {(Object.keys(palette) as (keyof CanvasBackgroundType)[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setBg((prev) => ({ ...prev, canvasBg: key }))}
            aria-label={`Background ${key}`}
            aria-pressed={bg.canvasBg === key}
            className={`h-10 flex-1 rounded-lg border ring-offset-2 ring-offset-card transition ${
              bg.canvasBg === key ? "ring-2 ring-primary" : "hover:scale-105"
            }`}
            style={{ backgroundColor: palette[key] }}
          />
        ))}
      </div>
    </ModalShell>
  );
};

export default SettingsModal;
