"use client";
import {
  createContext,
  Dispatch,
  ReactNode,
  RefObject,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";

import { MotionValue, useMotionValue } from "framer-motion";
import { toast } from "sonner";

import { getStoredName } from "@/common/lib/username";
import { socket } from "@/common/lib/socket";
import { useRoom, useSetRoom, useSetUsers } from "@/common/recoil/rooms";

interface MoveImageState {
  base64: string;
  /** Position in board coordinates. */
  x?: number;
  y?: number;
}

export const roomContext = createContext<{
  x: MotionValue<number>;
  y: MotionValue<number>;
  undoRef: RefObject<HTMLButtonElement>;
  redoRef: RefObject<HTMLButtonElement>;
  canvasRef: RefObject<HTMLCanvasElement>;
  bgRef: RefObject<HTMLCanvasElement>;
  selectionRefs: RefObject<HTMLButtonElement[]>;
  minimapRef: RefObject<HTMLCanvasElement>;
  moveImage: MoveImageState;
  setMoveImage: Dispatch<SetStateAction<MoveImageState>>;
  connected: boolean;
}>(null!);

const RoomContextProvider = ({ children }: { children: ReactNode }) => {
  const setRoom = useSetRoom();
  const room = useRoom();
  const { handleAddUser, handleRemoveUser } = useSetUsers();

  const undoRef = useRef<HTMLButtonElement>(null);
  const redoRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgRef = useRef<HTMLCanvasElement>(null);
  const minimapRef = useRef<HTMLCanvasElement>(null);
  const selectionRefs = useRef<HTMLButtonElement[]>([]);

  const [moveImage, setMoveImage] = useState<MoveImageState>({ base64: "" });
  const [connected, setConnected] = useState(true);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Latest room, readable from socket handlers without re-subscribing.
  const roomRef = useRef(room);
  roomRef.current = room;

  useEffect(() => {
    const handleRoom = (state: RoomState) => {
      const usersMoves = new Map(state.usersMoves);
      // Our own moves are tracked in myMoves.
      if (socket.id) usersMoves.delete(socket.id);

      setRoom((prev) => ({
        ...prev,
        users: new Map(state.users),
        usersMoves,
        movesWithoutUser: state.drawed,
        myMoves: [],
      }));
    };

    const handleNewUser = (userId: string, user: User) => {
      toast(`${user.name} joined the room`);
      handleAddUser(userId, user);
    };

    const handleUserLeft = (userId: string) => {
      const name = roomRef.current.users.get(userId)?.name;
      if (name) toast(`${name} left the room`);
      handleRemoveUser(userId);
    };

    const handleError = (msg: string) => toast.error(msg);

    const handleDisconnect = () => setConnected(false);
    const handleConnect = () => setConnected(true);

    // socket.io gives us a new socket id after reconnecting, so the server no
    // longer knows we are in the room: join it again.
    const handleReconnect = () => {
      setConnected(true);
      const roomId = roomRef.current.id;
      if (roomId) socket.emit("rejoin_room", roomId, getStoredName());
    };

    socket.on("room", handleRoom);
    socket.on("new_user", handleNewUser);
    socket.on("user_disconnected", handleUserLeft);
    socket.on("error_msg", handleError);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect", handleConnect);
    socket.io.on("reconnect", handleReconnect);
    setConnected(socket.connected);

    return () => {
      socket.off("room", handleRoom);
      socket.off("new_user", handleNewUser);
      socket.off("user_disconnected", handleUserLeft);
      socket.off("error_msg", handleError);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect", handleConnect);
      socket.io.off("reconnect", handleReconnect);
    };
  }, [handleAddUser, handleRemoveUser, setRoom]);

  return (
    <roomContext.Provider
      value={{
        x,
        y,
        bgRef,
        undoRef,
        redoRef,
        canvasRef,
        setMoveImage,
        moveImage,
        minimapRef,
        selectionRefs,
        connected,
      }}
    >
      {children}
    </roomContext.Provider>
  );
};

export default RoomContextProvider;
