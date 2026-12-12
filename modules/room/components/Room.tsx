"use client";
import { Share1Icon } from "@radix-ui/react-icons";
import { AnimatePresence, motion } from "framer-motion";

import { Button } from "@/common/components/ui/button";
import { useModal } from "@/common/recoil/modals";
import { useRoom } from "@/common/recoil/rooms";
import { useSettingsValue } from "@/common/recoil/settings";

import { useConnected } from "../hooks/useRefs";
import { useSyncCanvasTheme } from "../hooks/useSyncCanvasTheme";
import ShareModal from "../modals/ShareModal";
import Canvas from "./board/Canvas";
import MousePosition from "./board/MousePosition";
import MouseRenderer from "./board/MouseRenderer";
import MoveImage from "./board/MoveImage";
import SelectionBtns from "./board/SelectionBtns";
import Chat from "./chat/Chat";
import NameInput from "./NameInput";
import RoomInfo from "./RoomInfo";
import RoomMenu from "./RoomMenu";
import HistoryButtons from "./toolbar/HistoryButtons";
import ThemeButton from "./toolbar/ThemeButton";
import ToolBar from "./toolbar/ToolBar";
import UserList from "./UserList";

const EmptyHint = () => {
  const { myMoves, movesWithoutUser, usersMoves } = useRoom();
  const empty =
    myMoves.length === 0 &&
    movesWithoutUser.length === 0 &&
    [...usersMoves.values()].every((m) => m.length === 0);

  return (
    <AnimatePresence>
      {empty && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-[15] -translate-x-1/2 -translate-y-1/2 select-none text-center text-sm text-muted-foreground"
        >
          <span className="block text-base font-medium text-foreground/70">
            Start drawing anywhere
          </span>
          Scroll or hold <kbd className="kbd">Space</kbd> to move around · right-click for more
        </motion.p>
      )}
    </AnimatePresence>
  );
};

const Room = () => {
  const room = useRoom();
  const connected = useConnected();
  const { showChat, showMousePosition } = useSettingsValue();
  const { openModal } = useModal();
  useSyncCanvasTheme();

  if (!room.id)
    return (
      <div className="relative flex h-[100dvh] w-full items-center justify-center overflow-hidden p-4">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background-image:radial-gradient(hsl(var(--foreground)/0.08)_1px,transparent_1px)] [background-size:22px_22px]"
        />
        <div className="absolute right-4 top-4">
          <ThemeButton />
        </div>
        <NameInput />
      </div>
    );

  return (
    <div className="relative h-[100dvh] w-full select-none overflow-hidden">
      <Canvas />
      <EmptyHint />
      <MouseRenderer />
      <SelectionBtns />
      <MoveImage />
      {showMousePosition && <MousePosition />}

      {/* Top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3">
        <div className="pointer-events-auto">
          <RoomInfo />
        </div>
        <div className="pointer-events-auto hidden md:block">
          <ToolBar />
        </div>
        <div className="panel pointer-events-auto flex items-center gap-2 p-1 pl-2">
          <UserList />
          <Button
            size="sm"
            className="h-9 gap-2 rounded-lg"
            onClick={() => openModal(<ShareModal />)}
          >
            <Share1Icon />
            <span className="hidden sm:inline">Share</span>
          </Button>
          <RoomMenu />
        </div>
      </div>

      <AnimatePresence>
        {!connected && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            role="status"
            className="absolute left-1/2 top-20 z-40 -translate-x-1/2 rounded-full bg-amber-500 px-4 py-1.5 text-sm font-medium text-black shadow-lg"
          >
            Connection lost — reconnecting…
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom bar (on mobile it sits above the toolbar) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-16 z-30 flex items-end justify-between gap-2 p-3 md:bottom-0">
        <div className="pointer-events-auto">
          <HistoryButtons />
        </div>
        <div className="pointer-events-auto">{showChat && <Chat />}</div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center p-3 md:hidden">
        <div className="pointer-events-auto">
          <ToolBar />
        </div>
      </div>
    </div>
  );
};

export default Room;
