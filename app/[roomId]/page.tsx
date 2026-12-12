"use client";
import { useEffect } from "react";

import { socket } from "@/common/lib/socket";
import { useSetRoomId } from "@/common/recoil/rooms";
import ContextMenu from "@/modules/room/components/ContextMenu";
import Room from "@/modules/room/components/Room";
import RoomContextProvider from "@/modules/room/context/room.context";

const RoomPage = () => {
  const setRoomId = useSetRoomId();

  // Leave the room when navigating away from the page. Deferred so React
  // StrictMode's mount/unmount/mount cycle in development doesn't trigger it.
  useEffect(() => {
    const path = window.location.pathname;
    return () => {
      setTimeout(() => {
        if (window.location.pathname === path) return;
        socket.emit("leave_room");
        setRoomId("");
      }, 0);
    };
  }, [setRoomId]);

  return (
    <RoomContextProvider>
      <ContextMenu />
      <Room />
    </RoomContextProvider>
  );
};

export default RoomPage;
