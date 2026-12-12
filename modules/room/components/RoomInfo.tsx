"use client";
import { CheckIcon, CopyIcon } from "@radix-ui/react-icons";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { LogoMark } from "@/common/components/brand/Logo";
import Hint from "@/common/components/ui/tooltip";
import { useRoom } from "@/common/recoil/rooms";

import { useConnected } from "../hooks/useRefs";

/** Top-left: logo, board code (click to copy the invite link) and connection state. */
const RoomInfo = () => {
  const { id } = useRoom();
  const connected = useConnected();
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success("Invite link copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't access the clipboard");
    }
  };

  return (
    <div className="panel flex items-center gap-1 p-1 pr-2">
      <Hint label="Back to home">
        <Link href="/" className="rounded-lg p-0.5 hover:bg-accent" aria-label="Back to home">
          <LogoMark className="h-8 w-8" />
        </Link>
      </Hint>
      <span className="ml-1 hidden text-sm font-semibold sm:inline">Digiboard</span>
      <span className="mx-1 hidden h-5 w-px bg-border sm:block" />
      <Hint label="Copy invite link">
        <button
          type="button"
          onClick={copyLink}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-sm hover:bg-accent"
        >
          {id}
          {copied ? (
            <CheckIcon className="text-emerald-500" />
          ) : (
            <CopyIcon className="opacity-60" />
          )}
        </button>
      </Hint>
      <Hint label={connected ? "Connected" : "Reconnecting…"}>
        <span
          className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-500" : "animate-pulse bg-amber-500"}`}
          aria-label={connected ? "Connected" : "Reconnecting"}
        />
      </Hint>
    </div>
  );
};

export default RoomInfo;
