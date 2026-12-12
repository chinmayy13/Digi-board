"use client";
import { FormEvent, useEffect, useRef, useState } from "react";

import { ChatBubbleIcon, Cross2Icon, PaperPlaneIcon } from "@radix-ui/react-icons";
import { AnimatePresence, motion } from "framer-motion";

import Hint from "@/common/components/ui/tooltip";
import { socket } from "@/common/lib/socket";
import { useRoom } from "@/common/recoil/rooms";

const MAX_LENGTH = 500;

const formatTime = (t: number) =>
  new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const Chat = () => {
  const { users } = useRoom();
  const usersRef = useRef(users);
  usersRef.current = users;

  const [opened, setOpened] = useState(false);
  const openedRef = useRef(opened);
  openedRef.current = opened;

  const [msgs, setMsgs] = useState<Message[]>([]);
  const [unread, setUnread] = useState(0);
  const [draft, setDraft] = useState("");
  const nextId = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleNewMsg = (userId: string, msg: string) => {
      const user = usersRef.current.get(userId);
      nextId.current += 1;
      setMsgs((prev) =>
        [
          ...prev,
          {
            id: nextId.current,
            userId,
            msg,
            time: Date.now(),
            username: user?.name || "Anonymous",
            color: user?.color || "#888",
          },
        ].slice(-200),
      );
      if (!openedRef.current) setUnread((n) => n + 1);
    };

    socket.on("new_msg", handleNewMsg);
    return () => {
      socket.off("new_msg", handleNewMsg);
    };
  }, []);

  // Keep the newest message in view.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, opened]);

  useEffect(() => {
    if (!opened) return undefined;
    setUnread(0);
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpened(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [opened]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const msg = draft.trim();
    if (!msg) return;
    socket.emit("send_msg", msg);
    setDraft("");
  };

  return (
    <div className="relative">
      <AnimatePresence>
        {opened && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.15 }}
            className="panel absolute bottom-full right-0 mb-3 flex h-[min(26rem,60vh)] w-[min(20rem,calc(100vw-1.5rem))] flex-col overflow-hidden"
            aria-label="Chat"
          >
            <header className="flex items-center justify-between border-b px-4 py-2.5">
              <h2 className="text-sm font-semibold">Chat</h2>
              <button
                type="button"
                className="rounded-md p-1 text-muted-foreground hover:bg-accent"
                onClick={() => setOpened(false)}
                aria-label="Close chat"
              >
                <Cross2Icon />
              </button>
            </header>

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
              {msgs.length === 0 && (
                <p className="mt-10 text-center text-sm text-muted-foreground">
                  No messages yet. Say hi! 👋
                </p>
              )}
              {msgs.map((m, i) => {
                const me = m.userId === socket.id;
                const grouped = msgs[i - 1]?.userId === m.userId;
                return (
                  <div key={m.id} className={`flex flex-col ${me ? "items-end" : "items-start"}`}>
                    {!grouped && (
                      <span className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        {!me && (
                          <span className="font-semibold" style={{ color: m.color }}>
                            {m.username}
                          </span>
                        )}
                        {formatTime(m.time)}
                      </span>
                    )}
                    <p
                      className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3 py-1.5 text-sm ${
                        me
                          ? "rounded-br-sm bg-primary text-primary-foreground"
                          : "rounded-bl-sm bg-secondary text-secondary-foreground"
                      }`}
                    >
                      {m.msg}
                    </p>
                  </div>
                );
              })}
            </div>

            <form className="flex items-center gap-2 border-t p-2" onSubmit={handleSubmit}>
              <input
                ref={inputRef}
                className="h-9 flex-1 rounded-lg bg-secondary px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                placeholder="Message…"
                maxLength={MAX_LENGTH}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                aria-label="Message"
              />
              <button
                type="submit"
                className="tool-btn bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                disabled={!draft.trim()}
                aria-label="Send"
              >
                <PaperPlaneIcon />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <Hint label="Chat" side="left">
        <button
          type="button"
          className="panel relative flex h-11 w-11 items-center justify-center hover:bg-accent"
          onClick={() => setOpened((o) => !o)}
          aria-label={unread ? `Chat, ${unread} unread` : "Chat"}
          aria-expanded={opened}
        >
          <ChatBubbleIcon className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </Hint>
    </div>
  );
};

export default Chat;
