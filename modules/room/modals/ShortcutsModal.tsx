import ModalShell from "@/common/components/modal/components/ModalShell";

const SHORTCUTS: [string, string][] = [
  ["Select", "V"],
  ["Hand (pan)", "H  ·  hold Space"],
  ["Pen", "P"],
  ["Rectangle", "R"],
  ["Ellipse", "O"],
  ["Eraser", "E"],
  ["Straight line / perfect shape", "hold Shift"],
  ["Undo", "Ctrl/⌘ Z"],
  ["Redo", "Ctrl/⌘ Y  ·  Ctrl/⌘ Shift Z"],
  ["Copy selection", "Ctrl/⌘ C"],
  ["Delete selection", "Delete"],
  ["Paste image", "Ctrl/⌘ V"],
  ["Pan the board", "Scroll / trackpad"],
];

const ShortcutsModal = () => (
  <ModalShell title="Keyboard shortcuts">
    <ul className="divide-y text-sm">
      {SHORTCUTS.map(([label, keys]) => (
        <li key={label} className="flex items-center justify-between gap-4 py-2">
          <span>{label}</span>
          <kbd className="kbd text-xs">{keys}</kbd>
        </li>
      ))}
    </ul>
  </ModalShell>
);

export default ShortcutsModal;
