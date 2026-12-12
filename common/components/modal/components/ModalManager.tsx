"use client";
import { useEffect } from "react";

import { AnimatePresence, motion } from "framer-motion";
import { useRecoilState } from "recoil";

import { useSetContextMenu } from "@/common/recoil/contextMenu";
import modalAtom from "@/common/recoil/modals";

import Portal from "../portal/components/Portal";

const ModalManager = () => {
  const [{ opened, modal }, setModal] = useRecoilState(modalAtom);
  const setContextMenu = useSetContextMenu();

  useEffect(() => {
    if (!opened) return undefined;
    setContextMenu({ opened: false });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModal({ modal: <></>, opened: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [opened, setContextMenu, setModal]);

  return (
    <Portal>
      <AnimatePresence>
        {opened && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => setModal({ modal: <></>, opened: false })}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
            >
              {modal}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
};

export default ModalManager;
