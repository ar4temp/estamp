import {
  ArrowDownToLine,
  ArrowUpToLine,
  Copy,
  Crosshair,
  FlipHorizontal,
  FlipVertical,
  Lock,
  Redo2,
  Trash2,
  Undo2,
  Unlock,
} from "lucide-react";
import useStampStore from "../store/useStampStore";
import {
  alignToPaper,
  bringToFront,
  deleteSelection,
  duplicateSelection,
  flipSelection,
  sendToBack,
} from "../utils/actions";
import Tooltip from "./Tooltip";
import { DockBar, DockGrip } from "./Dock";

function QBtn({ label, shortcut, onClick, disabled, danger, children }) {
  return (
    <Tooltip label={label} shortcut={shortcut} side="top" delay={120}>
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        disabled={disabled}
        className={`qt-btn ${danger ? "danger" : ""}`}
      >
        {children}
      </button>
    </Tooltip>
  );
}

/**
 * Most used tools in one small panel. It can dock in a sidebar, the header,
 * the footer, or float. The dock controls sit in the panel head.
 */
export default function QuickTools({ row = false, chrome = true }) {
  const selected = useStampStore((s) => s.selected);
  useStampStore((s) => s.selVersion);
  const canvas = useStampStore((s) => s.canvas);
  const canUndo = useStampStore((s) => s.canUndo);
  const canRedo = useStampStore((s) => s.canRedo);
  const undo = useStampStore((s) => s.undo);
  const redo = useStampStore((s) => s.redo);

  const locked = !!selected?.lockedLayer;
  const toggleLock = () => {
    if (!selected || !canvas) return;
    selected.lockedLayer = !locked;
    selected.selectable = locked;
    selected.evented = locked;
    if (!locked) canvas.discardActiveObject();
    canvas.requestRenderAll();
    useStampStore.getState().commit();
    useStampStore.getState().touchLayers();
    useStampStore.getState().syncSelection();
  };

  const tools = [
    { key: "undo", label: "Undo", shortcut: "Ctrl+Z", icon: Undo2, onClick: undo, disabled: !canUndo },
    { key: "redo", label: "Redo", shortcut: "Ctrl+Shift+Z", icon: Redo2, onClick: redo, disabled: !canRedo },
    { key: "duplicate", label: "Duplicate", shortcut: "Ctrl+D", icon: Copy, onClick: duplicateSelection, disabled: !selected },
    { key: "lock", label: locked ? "Unlock layer" : "Lock layer", icon: locked ? Unlock : Lock, onClick: toggleLock, disabled: !selected },
    { key: "delete", label: "Delete layer", shortcut: "Del", icon: Trash2, onClick: deleteSelection, disabled: !selected, danger: true },
    { key: "center", label: "Center on paper", icon: Crosshair, onClick: () => alignToPaper("both"), disabled: !selected },
    { key: "front", label: "Bring to front", icon: ArrowUpToLine, onClick: bringToFront, disabled: !selected },
    { key: "back", label: "Send to back", icon: ArrowDownToLine, onClick: sendToBack, disabled: !selected },
    { key: "flip-h", label: "Flip horizontal", icon: FlipHorizontal, onClick: () => flipSelection("h"), disabled: !selected },
    { key: "flip-v", label: "Flip vertical", icon: FlipVertical, onClick: () => flipSelection("v"), disabled: !selected },
  ];

  return (
    <section
      className={`quick-panel ${row ? "quick-panel--row" : "quick-panel--inline"}`}
      aria-label="Quick tools"
    >
      {chrome && (
        <div className="quick-head">
          <DockGrip id="quick" />
          <DockBar id="quick" />
        </div>
      )}
      <div className={`quick-grid ${row ? "quick-grid--row" : ""}`}>
        {tools.map((t) => {
          const Icon = t.icon;
          return (
            <QBtn key={t.key} label={t.label} shortcut={t.shortcut} onClick={t.onClick} disabled={t.disabled} danger={t.danger}>
              <Icon size={14} aria-hidden />
            </QBtn>
          );
        })}
      </div>
    </section>
  );
}
