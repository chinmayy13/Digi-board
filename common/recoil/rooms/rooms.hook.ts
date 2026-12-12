import { useCallback } from "react";

import { useRecoilState, useRecoilValue, useSetRecoilState } from "recoil";

import { DEFAULT_ROOM, roomAtom } from "./rooms.atom";

export const useRoom = () => useRecoilValue(roomAtom);

export const useSetRoom = () => useSetRecoilState(roomAtom);

export const useSetRoomId = () => {
  const setRoom = useSetRecoilState(roomAtom);

  return useCallback((id: string) => setRoom({ ...DEFAULT_ROOM, id }), [setRoom]);
};

export const useSetUsers = () => {
  const setRoom = useSetRecoilState(roomAtom);

  const handleAddUser = useCallback(
    (userId: string, user: User) => {
      setRoom((prev) => {
        const users = new Map(prev.users);
        const usersMoves = new Map(prev.usersMoves);
        users.set(userId, user);
        if (!usersMoves.has(userId)) usersMoves.set(userId, []);
        return { ...prev, users, usersMoves };
      });
    },
    [setRoom],
  );

  const handleRemoveUser = useCallback(
    (userId: string) => {
      setRoom((prev) => {
        const users = new Map(prev.users);
        const usersMoves = new Map(prev.usersMoves);
        const userMoves = usersMoves.get(userId) || [];
        users.delete(userId);
        usersMoves.delete(userId);
        return {
          ...prev,
          users,
          usersMoves,
          movesWithoutUser: [...prev.movesWithoutUser, ...userMoves],
        };
      });
    },
    [setRoom],
  );

  const handleAddMoveToUser = useCallback(
    (userId: string, move: Move) => {
      setRoom((prev) => {
        const usersMoves = new Map(prev.usersMoves);
        usersMoves.set(userId, [...(usersMoves.get(userId) || []), move]);
        return { ...prev, usersMoves };
      });
    },
    [setRoom],
  );

  const handleRemoveMoveFromUser = useCallback(
    (userId: string) => {
      setRoom((prev) => {
        const usersMoves = new Map(prev.usersMoves);
        usersMoves.set(userId, (usersMoves.get(userId) || []).slice(0, -1));
        return { ...prev, usersMoves };
      });
    },
    [setRoom],
  );

  return {
    handleAddUser,
    handleRemoveUser,
    handleAddMoveToUser,
    handleRemoveMoveFromUser,
  };
};

export const useMyMoves = () => {
  const [room, setRoom] = useRecoilState(roomAtom);

  const handleAddMyMove = useCallback(
    (move: Move) => {
      setRoom((prev) => {
        // A selection is a temporary "move" that gets replaced by the next one.
        const last = prev.myMoves[prev.myMoves.length - 1];
        const base = last?.options.mode === "select" ? prev.myMoves.slice(0, -1) : prev.myMoves;
        return { ...prev, myMoves: [...base, move] };
      });
    },
    [setRoom],
  );

  const handleRemoveMyMove = useCallback(() => {
    const move = room.myMoves[room.myMoves.length - 1];
    setRoom((prev) => ({ ...prev, myMoves: prev.myMoves.slice(0, -1) }));
    return move;
  }, [room.myMoves, setRoom]);

  return { handleAddMyMove, handleRemoveMyMove, myMoves: room.myMoves };
};
