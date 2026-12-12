"use client";
import { FormEvent, useEffect, useState } from "react";

import {
  ArrowRightIcon,
  ChatBubbleIcon,
  CursorArrowIcon,
  DownloadIcon,
  Pencil2Icon,
} from "@radix-ui/react-icons";
import { useRouter } from "next/navigation";

import Logo from "@/common/components/brand/Logo";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import { socket } from "@/common/lib/socket";
import { getStoredName, storeName } from "@/common/lib/username";
import { useSetRoomId } from "@/common/recoil/rooms";
import ThemeButton from "@/modules/room/components/toolbar/ThemeButton";

const FAIL_MESSAGES: Record<JoinFailReason, string> = {
  not_found: "We couldn't find a board with that code. Check it and try again.",
  full: "That board is full right now. Try again a bit later.",
  invalid: "That doesn't look like a valid board code.",
};

const FEATURES = [
  { Icon: Pencil2Icon, text: "Pen, shapes, eraser, images" },
  { Icon: CursorArrowIcon, text: "Live cursors of everyone in the room" },
  { Icon: ChatBubbleIcon, text: "Built-in chat" },
  { Icon: DownloadIcon, text: "Export the board as PNG" },
];

/** Accepts a bare code or a pasted invite link. */
const parseRoomCode = (value: string) => {
  const trimmed = value.trim();
  try {
    const url = new URL(trimmed);
    return url.pathname.split("/").filter(Boolean).pop() || "";
  } catch {
    return trimmed.replace(/^\/+/, "");
  }
};

const Home = () => {
  const setAtomRoomId = useSetRoomId();
  const router = useRouter();

  const [roomCode, setRoomCode] = useState("");
  const [username, setUsername] = useState("");
  const [pending, setPending] = useState<"create" | "join" | null>(null);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(true);

  useEffect(() => {
    setUsername(getStoredName());
    setConnected(socket.connected);
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  useEffect(() => {
    const handleCreated = (roomIdFromServer: string) => {
      setAtomRoomId(roomIdFromServer);
      router.push(`/${roomIdFromServer}`);
    };

    const handleJoined = (roomIdFromServer: string, failed?: boolean, reason?: JoinFailReason) => {
      if (!failed) {
        setAtomRoomId(roomIdFromServer);
        router.push(`/${roomIdFromServer}`);
        return;
      }
      setPending(null);
      setError(FAIL_MESSAGES[reason || "not_found"]);
    };

    const handleError = (msg: string) => {
      setPending(null);
      setError(msg);
    };

    socket.on("created", handleCreated);
    socket.on("joined", handleJoined);
    socket.on("error_msg", handleError);

    return () => {
      socket.off("created", handleCreated);
      socket.off("joined", handleJoined);
      socket.off("error_msg", handleError);
    };
  }, [router, setAtomRoomId]);

  // Coming back to the home page means leaving any room we were in.
  useEffect(() => {
    socket.emit("leave_room");
    setAtomRoomId("");
  }, [setAtomRoomId]);

  const handleCreateRoom = () => {
    setError("");
    storeName(username);
    setPending("create");
    socket.emit("create_room", username);
  };

  const handleJoinRoom = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const code = parseRoomCode(roomCode);
    if (!code) {
      setError("Enter a board code or paste an invite link.");
      return;
    }
    setError("");
    storeName(username);
    setPending("join");
    socket.emit("join_room", code, username);
  };

  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      {/* Decorative background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(hsl(var(--foreground)/0.08)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_75%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[780px] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo className="text-lg" />
        <ThemeButton />
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-6 md:grid-cols-[1.1fr_1fr] md:pt-16">
        <section>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Free, no sign-up
          </p>
          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            Draw together on a{" "}
            <span className="bg-gradient-to-r from-primary to-fuchsia-500 bg-clip-text text-transparent">
              shared whiteboard
            </span>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">
            Create a board and send the link. Everyone who opens it draws on the same canvas and
            sees the others' cursors move live.
          </p>
          <ul className="mt-8 grid max-w-lg gap-3 sm:grid-cols-2">
            {FEATURES.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border bg-card/80 p-6 shadow-xl backdrop-blur sm:p-8">
          <div className="space-y-2">
            <Label htmlFor="username">Your name</Label>
            <Input
              autoFocus
              id="username"
              placeholder="e.g. Alex"
              autoComplete="nickname"
              maxLength={20}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !roomCode) handleCreateRoom();
              }}
              className="h-11"
            />
            <p className="text-xs text-muted-foreground">Shown next to your cursor.</p>
          </div>

          <Button
            type="button"
            className="mt-6 h-11 w-full gap-2 text-base"
            onClick={handleCreateRoom}
            disabled={!connected || pending !== null}
          >
            {pending === "create" ? "Creating board…" : "Create a new board"}
            {pending !== "create" && <ArrowRightIcon />}
          </Button>

          <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or join one
            <span className="h-px flex-1 bg-border" />
          </div>

          <form className="flex gap-2" onSubmit={handleJoinRoom}>
            <Label htmlFor="room-code" className="sr-only">
              Board code or invite link
            </Label>
            <Input
              id="room-code"
              placeholder="Board code or invite link"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
              className="h-11"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            <Button
              type="submit"
              variant="outline"
              className="h-11 px-5"
              disabled={!connected || pending !== null}
            >
              {pending === "join" ? "Joining…" : "Join"}
            </Button>
          </form>

          <div aria-live="polite" className="min-h-[1.5rem]">
            {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
            {!connected && !error && (
              <p className="mt-3 text-sm text-muted-foreground">Connecting to server…</p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Home;
