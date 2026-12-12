import { socket } from "@/common/lib/socket";

/**
 * Moves we sent to the server that it has not confirmed yet. They are drawn
 * on top of the confirmed moves so a full redraw never makes them flicker.
 * The server confirms moves in the order they were sent ("your_move").
 */
let pending: Move[] = [];

export const getPendingMoves = () => pending;

export const emitMove = (move: Move) => {
  pending = [...pending, move];
  socket.emit("draw", move);
};

export const confirmPendingMove = () => {
  pending = pending.slice(1);
};

export const clearPendingMoves = () => {
  pending = [];
};
