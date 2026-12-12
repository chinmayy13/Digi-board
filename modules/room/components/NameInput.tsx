"use client";
import { FormEvent, useEffect, useState } from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import Logo from "@/common/components/brand/Logo";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import { socket } from "@/common/lib/socket";
import { getStoredName, storeName } from "@/common/lib/username";
import { useSetRoomId } from "@/common/recoil/rooms";

const FAIL_MESSAGES: Record<JoinFailReason, string> = {
  not_found:
    "This board doesn't exist anymore. Boards are removed some time after everyone leaves.",
  full: "This board is full right now. Try again in a bit.",
  invalid: "This link doesn't point to a valid board.",
};

/** Shown when someone opens an invite link directly: ask for a name, then join. */
const NameInput = () => {
  const setRoomId = useSetRoomId();
  const params = useParams<{ roomId: string }>();
  const roomId = decodeURIComponent(params?.roomId || "");

  const [name, setName] = useState("");
  const [status, setStatus] = useState<"checking" | "ready" | "joining" | JoinFailReason>(
    "checking",
  );

  useEffect(() => setName(getStoredName()), []);

  useEffect(() => {
    if (!roomId) return undefined;

    const handleExists = (exists: boolean) => setStatus(exists ? "ready" : "not_found");
    const handleJoined = (roomIdFromServer: string, failed?: boolean, reason?: JoinFailReason) => {
      if (failed) setStatus(reason || "not_found");
      else setRoomId(roomIdFromServer);
    };

    socket.on("room_exists", handleExists);
    socket.on("joined", handleJoined);
    socket.emit("check_room", roomId);

    return () => {
      socket.off("room_exists", handleExists);
      socket.off("joined", handleJoined);
    };
  }, [roomId, setRoomId]);

  const handleJoinRoom = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    storeName(name);
    setStatus("joining");
    socket.emit("join_room", roomId, name);
  };

  const failed = status === "not_found" || status === "full" || status === "invalid";

  return (
    <div className="w-full max-w-sm rounded-2xl border bg-card/90 p-8 shadow-xl backdrop-blur">
      <Logo className="mb-6 text-lg" />

      {failed ? (
        <>
          <h1 className="text-xl font-semibold">Can&apos;t open this board</h1>
          <p className="mt-2 text-sm text-muted-foreground">{FAIL_MESSAGES[status]}</p>
          <Button asChild className="mt-6 w-full">
            <Link href="/">Back to home</Link>
          </Button>
        </>
      ) : (
        <form onSubmit={handleJoinRoom}>
          <h1 className="text-xl font-semibold">You&apos;ve been invited</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Board <span className="font-mono font-medium text-foreground">{roomId}</span>
          </p>
          <div className="mt-6 space-y-2">
            <Label htmlFor="name">Your name</Label>
            <Input
              autoFocus
              id="name"
              placeholder="e.g. Alex"
              autoComplete="nickname"
              maxLength={20}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11"
            />
          </div>
          <Button className="mt-6 h-11 w-full" type="submit" disabled={status !== "ready"}>
            {status === "checking" && "Checking board…"}
            {status === "ready" && "Join board"}
            {status === "joining" && "Joining…"}
          </Button>
        </form>
      )}
    </div>
  );
};

export default NameInput;
