"use client";
import { useEffect, useRef, useState } from "react";

import { DownloadIcon, ExitIcon, GearIcon, Share1Icon } from "@radix-ui/react-icons";
import { useRouter } from "next/navigation";
import { useClickAway } from "react-use";

import { useContextMenuValue, useSetContextMenu } from "@/common/recoil/contextMenu";
import { useModal } from "@/common/recoil/modals";
import { useRoom } from "@/common/recoil/rooms";

import { downloadBoard } from "../helpers/download";
import { useRefs } from "../hooks/useRefs";
import SettingsModal from "../modals/SettingsModal";
import ShareModal from "../modals/ShareModal";

/** Right-click menu on the board. */
const ContextMenu = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { opened } = useContextMenuValue();
  const setContextMenu = useSetContextMenu();
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const { openModal } = useModal();
  const { canvasRef, bgRef } = useRefs();
  const { id } = useRoom();
  const router = useRouter();

  const close = () => setContextMenu({ opened: false });
  useClickAway(ref, close);

  useEffect(() => {
    const handleContext = (e: MouseEvent) => {
      // Only on the board itself, so text fields keep the native menu.
      if (!(e.target instanceof Element) || !e.target.closest("[data-board]")) return;
      e.preventDefault();
      const x = Math.min(e.clientX, window.innerWidth - 210);
      const y = Math.min(e.clientY, window.innerHeight - 190);
      setPosition({ x, y });
      setContextMenu({ opened: true });
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setContextMenu({ opened: false });

    document.addEventListener("contextmenu", handleContext);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("contextmenu", handleContext);
      window.removeEventListener("keydown", onKey);
    };
  }, [setContextMenu]);

  if (!opened) return null;

  const items = [
    { label: "Invite people", Icon: Share1Icon, action: () => openModal(<ShareModal />) },
    {
      label: "Download as PNG",
      Icon: DownloadIcon,
      action: () => downloadBoard(canvasRef.current, bgRef.current, id),
    },
    { label: "Board settings", Icon: GearIcon, action: () => openModal(<SettingsModal />) },
    { label: "Leave board", Icon: ExitIcon, action: () => router.push("/"), danger: true },
  ];

  return (
    <div
      ref={ref}
      role="menu"
      style={{ left: position.x, top: position.y }}
      className="panel fixed z-[60] w-52 p-1"
    >
      {items.map(({ label, Icon, action, danger }) => (
        <button
          key={label}
          type="button"
          role="menuitem"
          onClick={() => {
            close();
            action();
          }}
          className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent ${
            danger ? "text-destructive" : ""
          }`}
        >
          <Icon /> {label}
        </button>
      ))}
    </div>
  );
};

export default ContextMenu;
