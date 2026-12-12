"use client";
import { useEffect, useState } from "react";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

import { socket } from "@/common/lib/socket";
import { useRoom } from "@/common/recoil/rooms";

import { useBoardPosition } from "../../hooks/useBoardPosition";

const CursorIcon = ({ color }: { color: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={color} stroke="white" strokeWidth="1.5">
    <path d="M4 2l16 9.5-7 1.5-3.5 7z" strokeLinejoin="round" />
  </svg>
);

const UserMouse = ({ userId }: { userId: string }) => {
  const { users } = useRoom();
  const boardPos = useBoardPosition();
  const user = users.get(userId);

  const [msg, setMsg] = useState("");
  const [visible, setVisible] = useState(false);
  const posX = useMotionValue(0);
  const posY = useMotionValue(0);
  const smoothX = useSpring(posX, { stiffness: 600, damping: 45 });
  const smoothY = useSpring(posY, { stiffness: 600, damping: 45 });
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    let idleTimer: ReturnType<typeof setTimeout>;
    let msgTimer: ReturnType<typeof setTimeout>;
    let visibleRef = false;

    const handleMouseMoved = (newX: number, newY: number, movedId: string) => {
      if (movedId !== userId) return;
      if (!visibleRef) {
        // Jump straight to the first known position instead of flying in.
        smoothX.jump(newX);
        smoothY.jump(newY);
        visibleRef = true;
        setVisible(true);
      }
      posX.set(newX);
      posY.set(newY);
      setIdle(false);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => setIdle(true), 8000);
    };

    const handleNewMsg = (msgUserId: string, newMsg: string) => {
      if (msgUserId !== userId) return;
      setMsg(newMsg);
      clearTimeout(msgTimer);
      msgTimer = setTimeout(() => setMsg(""), 4000);
    };

    socket.on("mouse_moved", handleMouseMoved);
    socket.on("new_msg", handleNewMsg);

    return () => {
      clearTimeout(idleTimer);
      clearTimeout(msgTimer);
      socket.off("mouse_moved", handleMouseMoved);
      socket.off("new_msg", handleNewMsg);
    };
  }, [posX, posY, smoothX, smoothY, userId]);

  // Board coordinates -> screen coordinates.
  const screenX = useTransform(() => smoothX.get() + boardPos.x.get());
  const screenY = useTransform(() => smoothY.get() + boardPos.y.get());

  if (!visible || !user) return null;

  return (
    <motion.div
      className="pointer-events-none absolute left-0 top-0 z-20"
      style={{ x: screenX, y: screenY }}
      animate={{ opacity: idle && !msg ? 0.35 : 1 }}
    >
      <CursorIcon color={user.color} />
      <div className="ml-4 mt-0.5 flex flex-col items-start gap-1">
        <span
          className="whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium text-white shadow"
          style={{ backgroundColor: user.color }}
        >
          {user.name}
        </span>
        {msg && (
          <p className="max-w-[16rem] break-words rounded-lg bg-zinc-900 px-3 py-1.5 text-sm text-white shadow-lg">
            {msg}
          </p>
        )}
      </div>
    </motion.div>
  );
};

export default UserMouse;
