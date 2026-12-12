"use client";
import {
  DesktopIcon,
  DownloadIcon,
  ExitIcon,
  GearIcon,
  HamburgerMenuIcon,
  KeyboardIcon,
  MoonIcon,
  SunIcon,
} from "@radix-ui/react-icons";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/common/components/ui/dropdown-menu";
import { useModal } from "@/common/recoil/modals";
import { useRoom } from "@/common/recoil/rooms";

import { downloadBoard } from "../helpers/download";
import { useRefs } from "../hooks/useRefs";
import SettingsModal from "../modals/SettingsModal";
import ShortcutsModal from "../modals/ShortcutsModal";

const RoomMenu = () => {
  const router = useRouter();
  const { openModal } = useModal();
  const { canvasRef, bgRef } = useRefs();
  const { id } = useRoom();
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="tool-btn" aria-label="Menu">
          <HamburgerMenuIcon />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem className="gap-2" onClick={() => openModal(<SettingsModal />)}>
          <GearIcon /> Board settings
        </DropdownMenuItem>
        <DropdownMenuItem
          className="gap-2"
          onClick={() => downloadBoard(canvasRef.current, bgRef.current, id)}
        >
          <DownloadIcon /> Download as PNG
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2" onClick={() => openModal(<ShortcutsModal />)}>
          <KeyboardIcon /> Keyboard shortcuts
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">
          Theme
        </DropdownMenuLabel>
        <div className="flex gap-1 px-2 pb-1">
          {(
            [
              ["light", SunIcon],
              ["dark", MoonIcon],
              ["system", DesktopIcon],
            ] as const
          ).map(([value, Icon]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTheme(value)}
              data-active={theme === value}
              className="tool-btn h-8 flex-1 capitalize"
              aria-label={`${value} theme`}
              title={value}
            >
              <Icon />
            </button>
          ))}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="gap-2 text-destructive focus:text-destructive"
          onClick={() => router.push("/")}
        >
          <ExitIcon /> Leave board
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default RoomMenu;
