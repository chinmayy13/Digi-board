"use client";
import { useEffect, useState } from "react";

import { CheckIcon, CopyIcon } from "@radix-ui/react-icons";
import { toast } from "sonner";

import ModalShell from "@/common/components/modal/components/ModalShell";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { useRoom } from "@/common/recoil/rooms";

const ShareModal = () => {
  const { id, users } = useRoom();
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => setUrl(window.location.href), []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Invite link copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't access the clipboard");
    }
  };

  const handleNativeShare = () =>
    navigator.share?.({ title: "Join my Digiboard", url }).catch(() => undefined);

  return (
    <ModalShell
      title="Invite people"
      description="Anyone with the link can join and draw. No account needed."
    >
      <div className="flex gap-2">
        <Input
          value={url}
          readOnly
          onFocus={(e) => e.target.select()}
          className="font-mono text-xs"
          aria-label="Invite link"
        />
        <Button onClick={handleCopy} className="shrink-0 gap-2">
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <div className="mt-4 flex items-center justify-between rounded-lg bg-muted px-4 py-3 text-sm">
        <span className="text-muted-foreground">Board code</span>
        <span className="font-mono text-base font-semibold tracking-wider">{id}</span>
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {users.size} {users.size === 1 ? "person" : "people"} on this board
        </span>
        {typeof navigator !== "undefined" && "share" in navigator && (
          <Button variant="link" className="h-auto p-0" onClick={handleNativeShare}>
            Share via…
          </Button>
        )}
      </div>
    </ModalShell>
  );
};

export default ShareModal;
