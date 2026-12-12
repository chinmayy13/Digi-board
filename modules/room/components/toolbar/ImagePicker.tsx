"use client";
import { useEffect, useRef } from "react";

import { ImageIcon } from "@radix-ui/react-icons";
import { toast } from "sonner";

import Hint from "@/common/components/ui/tooltip";
import { isTypingTarget } from "@/common/lib/keyboard";
import { optimizeImage } from "@/common/lib/optimizeImage";

import { useMoveImage } from "../../hooks/useMoveImage";

const ImagePicker = () => {
  const { setMoveImage } = useMoveImage();
  const inputRef = useRef<HTMLInputElement>(null);

  const loadFile = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Only images can be added to the board");
      return;
    }
    optimizeImage(file, (uri) => setMoveImage({ base64: uri }));
  };

  // Paste an image from the clipboard (Ctrl/Cmd+V).
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
      if (item) loadFile(item.getAsFile());
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drag & drop an image file onto the page.
  useEffect(() => {
    const over = (e: DragEvent) => e.preventDefault();
    const drop = (e: DragEvent) => {
      e.preventDefault();
      loadFile(e.dataTransfer?.files?.[0]);
    };
    window.addEventListener("dragover", over);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragover", over);
      window.removeEventListener("drop", drop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Hint label="Insert image (or paste / drop)">
        <button
          type="button"
          className="tool-btn"
          aria-label="Insert image"
          onClick={() => inputRef.current?.click()}
        >
          <ImageIcon className="h-[18px] w-[18px]" />
        </button>
      </Hint>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          loadFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </>
  );
};

export default ImagePicker;
