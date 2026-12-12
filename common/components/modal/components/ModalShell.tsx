"use client";
import { ReactNode } from "react";

import { Cross2Icon } from "@radix-ui/react-icons";

import { useModal } from "@/common/recoil/modals";

const ModalShell = ({
  title,
  description,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) => {
  const { closeModal } = useModal();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`relative w-[min(92vw,440px)] rounded-2xl border bg-card p-6 text-card-foreground shadow-2xl ${className}`}
    >
      <button
        type="button"
        onClick={closeModal}
        className="absolute right-4 top-4 rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
        aria-label="Close"
      >
        <Cross2Icon />
      </button>
      <h2 className="pr-8 text-lg font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5">{children}</div>
    </div>
  );
};

export default ModalShell;
