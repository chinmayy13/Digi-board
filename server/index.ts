import { randomUUID, randomInt } from "crypto";
import { createServer } from "http";

import express from "express";
import next from "next";
import { Server } from "socket.io";

import type {} from "@/common/types/global";

import { COLORS_ARRAY } from "../common/constants/colos";
import { moveSize, sanitizeMessage, sanitizeMove, sanitizeName, sanitizeRoomId } from "./validate";

const port = parseInt(process.env.PORT || "3000", 10);
const dev = process.env.NODE_ENV !== "production";

/** How long an empty room is kept so people can come back to it. */
const EMPTY_ROOM_TTL_MS = parseInt(process.env.EMPTY_ROOM_TTL_MINUTES || "60", 10) * 60_000;
const MAX_USERS_PER_ROOM = parseInt(process.env.MAX_USERS_PER_ROOM || "12", 10);
const MAX_ROOM_BYTES = 64 * 1024 * 1024;
const MAX_ROOM_MOVES = 20_000;
const MAX_ROOMS = parseInt(process.env.MAX_ROOMS || "1000", 10);

interface ServerRoom {
  users: Map<string, User>;
  usersMoves: Map<string, Move[]>;
  drawed: Move[];
  bytes: number;
  moveCount: number;
  emptySince: number | null;
}

// Unambiguous characters only (no 0/o, 1/l/i) so codes are easy to read out.
const ROOM_ID_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const generateRoomId = () =>
  Array.from({ length: 6 }, () => ROOM_ID_ALPHABET[randomInt(ROOM_ID_ALPHABET.length)]).join("");

const nextApp = next({ dev });
const nextHandler = nextApp.getRequestHandler();

nextApp.prepare().then(() => {
  const app = express();
  app.disable("x-powered-by");
  const server = createServer(app);

  const io = new Server<ClientToServerEvents, ServerToClientEvents>(server, {
    // Images are sent as base64 inside a move; the default 1 MB limit silently
    // disconnected users who pasted large images.
    maxHttpBufferSize: 6 * 1024 * 1024,
    pingInterval: 20_000,
    pingTimeout: 20_000,
  });

  const rooms = new Map<string, ServerRoom>();
  const startedAt = Date.now();

  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      uptime: Math.round((Date.now() - startedAt) / 1000),
      rooms: rooms.size,
      connections: io.engine.clientsCount,
    });
  });

  const createRoom = (roomId: string): ServerRoom => {
    const room: ServerRoom = {
      users: new Map(),
      usersMoves: new Map(),
      drawed: [],
      bytes: 0,
      moveCount: 0,
      emptySince: Date.now(),
    };
    rooms.set(roomId, room);
    return room;
  };

  const pickColor = (room: ServerRoom) => {
    const used = new Set([...room.users.values()].map((u) => u.color));
    return (
      COLORS_ARRAY.find((c) => !used.has(c)) || COLORS_ARRAY[room.users.size % COLORS_ARRAY.length]
    );
  };

  const roomState = (room: ServerRoom): RoomState => ({
    drawed: room.drawed,
    usersMoves: [...room.usersMoves],
    users: [...room.users],
  });

  // Periodically drop rooms that have been empty for too long.
  const cleanup = setInterval(() => {
    const now = Date.now();
    rooms.forEach((room, id) => {
      if (room.emptySince && now - room.emptySince > EMPTY_ROOM_TTL_MS) rooms.delete(id);
    });
  }, 60_000);
  cleanup.unref();

  io.on("connection", (socket) => {
    let currentRoomId: string | null = null;
    let lastMsgAt = 0;

    const getRoom = () => (currentRoomId ? rooms.get(currentRoomId) : undefined);

    const addUserToRoom = (roomId: string, room: ServerRoom, name: string) => {
      leaveRoom();
      socket.join(roomId);
      currentRoomId = roomId;
      room.users.set(socket.id, { name: sanitizeName(name), color: pickColor(room) });
      room.usersMoves.set(socket.id, []);
      room.emptySince = null;
    };

    const leaveRoom = () => {
      const roomId = currentRoomId;
      if (!roomId) return;
      currentRoomId = null;
      socket.leave(roomId);

      const room = rooms.get(roomId);
      if (!room) return;

      // Keep the drawing: hand the user's moves over to the room.
      const userMoves = room.usersMoves.get(socket.id);
      if (userMoves?.length) {
        room.drawed.push(...userMoves);
        room.drawed.sort((a, b) => a.timestamp - b.timestamp);
      }
      room.usersMoves.delete(socket.id);
      room.users.delete(socket.id);
      if (room.users.size === 0) room.emptySince = Date.now();

      io.to(roomId).emit("user_disconnected", socket.id);
    };

    const announceJoin = (roomId: string, room: ServerRoom) => {
      const user = room.users.get(socket.id);
      if (user) socket.broadcast.to(roomId).emit("new_user", socket.id, user);
    };

    socket.on("create_room", (username) => {
      if (rooms.size >= MAX_ROOMS) {
        socket.emit("error_msg", "The server is busy, please try again later.");
        return;
      }
      let roomId: string;
      do {
        roomId = generateRoomId();
      } while (rooms.has(roomId));

      const room = createRoom(roomId);
      addUserToRoom(roomId, room, username);
      socket.emit("created", roomId);
    });

    socket.on("check_room", (rawId) => {
      const roomId = sanitizeRoomId(rawId);
      socket.emit("room_exists", !!roomId && rooms.has(roomId));
    });

    socket.on("join_room", (rawId, username) => {
      const roomId = sanitizeRoomId(rawId);
      if (!roomId) {
        socket.emit("joined", "", true, "invalid");
        return;
      }
      const room = rooms.get(roomId);
      if (!room) {
        socket.emit("joined", roomId, true, "not_found");
        return;
      }
      if (room.users.size >= MAX_USERS_PER_ROOM && !room.users.has(socket.id)) {
        socket.emit("joined", roomId, true, "full");
        return;
      }
      addUserToRoom(roomId, room, username);
      socket.emit("joined", roomId);
    });

    // Sent by a client that lost its connection while inside a room. If the
    // server restarted in between, the room is recreated so people can go on.
    socket.on("rejoin_room", (rawId, username) => {
      const roomId = sanitizeRoomId(rawId);
      if (!roomId) return;
      const room = rooms.get(roomId) || createRoom(roomId);
      if (room.users.size >= MAX_USERS_PER_ROOM) {
        socket.emit("joined", roomId, true, "full");
        return;
      }
      addUserToRoom(roomId, room, username);
      socket.emit("room", roomState(room));
      announceJoin(roomId, room);
    });

    socket.on("joined_room", () => {
      const room = getRoom();
      if (!room || !currentRoomId) return;
      socket.emit("room", roomState(room));
      announceJoin(currentRoomId, room);
    });

    socket.on("leave_room", leaveRoom);

    socket.on("draw", (rawMove) => {
      const room = getRoom();
      if (!room || !currentRoomId) return;

      const clean = sanitizeMove(rawMove);
      if (!clean) {
        socket.emit("error_msg", "That couldn't be added to the board.");
        return;
      }

      const move: Move = { ...clean, id: randomUUID(), timestamp: Date.now() };
      const size = moveSize(move);
      if (room.moveCount >= MAX_ROOM_MOVES || room.bytes + size > MAX_ROOM_BYTES) {
        socket.emit("error_msg", "This board is full. Download it and start a new room.");
        return;
      }
      room.bytes += size;
      room.moveCount += 1;

      const userMoves = room.usersMoves.get(socket.id);
      if (userMoves) userMoves.push(move);
      else room.usersMoves.set(socket.id, [move]);

      socket.emit("your_move", move);
      socket.broadcast.to(currentRoomId).emit("user_draw", move, socket.id);
    });

    socket.on("undo", () => {
      const room = getRoom();
      if (!room || !currentRoomId) return;
      const move = room.usersMoves.get(socket.id)?.pop();
      if (!move) return;
      room.bytes -= moveSize(move);
      room.moveCount -= 1;
      socket.broadcast.to(currentRoomId).emit("user_undo", socket.id);
    });

    socket.on("send_msg", (rawMsg) => {
      if (!currentRoomId) return;
      const msg = sanitizeMessage(rawMsg);
      const now = Date.now();
      if (!msg || now - lastMsgAt < 250) return;
      lastMsgAt = now;
      io.to(currentRoomId).emit("new_msg", socket.id, msg);
    });

    socket.on("mouse_move", (x, y) => {
      if (!currentRoomId || !Number.isFinite(x) || !Number.isFinite(y)) return;
      socket.volatile.broadcast.to(currentRoomId).emit("mouse_moved", x, y, socket.id);
    });

    socket.on("disconnecting", leaveRoom);
  });

  app.all("*", (req, res) => nextHandler(req, res));

  server.listen(port, () => {
    console.log(`> Digiboard ready on http://localhost:${port} (${dev ? "dev" : "production"})`);
  });

  const shutdown = () => {
    console.log("Shutting down...");
    io.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5_000).unref();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
});
