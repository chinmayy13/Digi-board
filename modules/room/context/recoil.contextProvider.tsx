"use client";
import { RecoilRoot } from "recoil";

import ModalManager from "@/common/components/modal/components/ModalManager";
import { Toaster } from "@/common/components/ui/sonner";

export default function RecoilContextProvider({ children }: { children: React.ReactNode }) {
  return (
    <RecoilRoot>
      <div id="portal" />
      <Toaster position="bottom-center" />
      <ModalManager />
      {children}
    </RecoilRoot>
  );
}
