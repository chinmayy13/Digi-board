/** True when a keyboard event comes from a text field, so canvas shortcuts must not fire. */
export const isTypingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
};

/** Ctrl on Windows/Linux, Cmd on macOS. */
export const isModKey = (e: KeyboardEvent) => e.ctrlKey || e.metaKey;
