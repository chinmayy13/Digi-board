import { useEffect, useRef } from "react";

import { socket } from "@/common/lib/socket";
import { useSetUsers } from "@/common/recoil/rooms";

/**
 * Applies other users' moves. While we are in the middle of a stroke the
 * canvas is being restored from a snapshot, so incoming moves are queued and
 * applied once the stroke ends (previously only the last one was kept).
 */
export const useSocketDraw = (drawing: boolean) => {
  const { handleAddMoveToUser, handleRemoveMoveFromUser } = useSetUsers();
  const drawingRef = useRef(drawing);
  const queue = useRef<(() => void)[]>([]);

  useEffect(() => {
    drawingRef.current = drawing;
    if (!drawing && queue.current.length) {
      const pending = queue.current;
      queue.current = [];
      pending.forEach((apply) => apply());
    }
  }, [drawing]);

  useEffect(() => {
    const handleUserDraw = (move: Move, userId: string) => {
      const apply = () => handleAddMoveToUser(userId, move);
      if (drawingRef.current) queue.current.push(apply);
      else apply();
    };
    const handleUserUndo = (userId: string) => {
      const apply = () => handleRemoveMoveFromUser(userId);
      if (drawingRef.current) queue.current.push(apply);
      else apply();
    };

    socket.on("user_draw", handleUserDraw);
    socket.on("user_undo", handleUserUndo);

    return () => {
      socket.off("user_draw", handleUserDraw);
      socket.off("user_undo", handleUserUndo);
    };
  }, [handleAddMoveToUser, handleRemoveMoveFromUser]);
};
