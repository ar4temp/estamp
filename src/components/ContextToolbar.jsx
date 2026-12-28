import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
  Copy,
  Crosshair,
  FlipHorizontal,
  FlipVertical,
  Group,
  Lock,
  RotateCcw,
  RotateCw,
  Spline,
  Trash2,
  Ungroup,
  Unlock,
} from "lucide-react";
import useStampStore from "../store/useStampStore";
import { selectionKind, toggleTextCurve } from "../utils/canvas";
import {
  alignToPaper,
  bringForward,
  bringToFront,
  deleteSelection,
  duplicateSelection,
  flipSelection,
  groupSelection,
  rotateSelection,
  sendBackwards,
  sendToBack,
  ungroupSelection,
} from "../utils/actions";
import Tooltip from "./Tooltip";
import { DockBar, DockGrip } from "./Dock";

/** Icon-only tool button. The tooltip and aria-label carry the name. */
function ActionButton({ title, shortcut, disabled = false, onClick, children }) {
  return (
    <Tooltip label={title} shortcut={shortcut} side="top" delay={120}>
      <button
        type="button"
        aria-label={title}
        onClick={onClick}
        disabled={disabled}
        className="canvas-action flex min-h-7 min-w-7 items-center justify-center p-0 leading-none"
      >
        {children}
      </button>
    </Tooltip>
  );
}

export default function ContextToolbar({ chrome = true }) {
  const canvas = useStampStore((s) => s.canvas);
  const selected = useStampStore((s) => s.selected);
  const commit = useStampStore((s) => s.commit);
  const touchLayers = useStampStore((s) => s.touchLayers);
  const kind = selectionKind(selected);
  const isText = kind === "text" || kind === "arc";

  const curve = () => {
    toggleTextCurve(canvas, selected);
    commit();
    useStampStore.getState().syncSelection();
  };

  const locked = !!selected?.lockedLayer;
  const toggleLock = () => {
    selected.lockedLayer = !locked;
    selected.selectable = locked;
    selected.evented = locked;
    if (!locked) canvas.discardActiveObject();
    canvas.requestRenderAll();
    commit();
    touchLayers();
    useStampStore.getState().syncSelection();
  };

  return (
    <div
      role="toolbar"
      aria-label="Canvas actions"
      className="canvas-actions no-scrollbar flex shrink-0 items-center overflow-x-auto overscroll-x-contain"
    >
      {chrome && <DockGrip id="tools" />}
      {chrome && <DockBar id="tools" />}
      {chrome && <span className="canvas-action-sep" aria-hidden />}
      <div className="mx-auto flex shrink-0 items-center gap-x-0.5">
        <ActionButton title="Duplicate" disabled={!selected} shortcut="Ctrl+D" onClick={duplicateSelection}>
          <Copy size={15} />
        </ActionButton>
        <ActionButton title="Bring to Front" disabled={!selected} onClick={bringToFront}>
          <ArrowUpToLine size={15} />
        </ActionButton>
        <ActionButton title="Bring Forward" disabled={!selected} shortcut="Ctrl+]" onClick={bringForward}>
          <ChevronUp size={15} />
        </ActionButton>
        <ActionButton title="Send Backward" disabled={!selected} shortcut="Ctrl+[" onClick={sendBackwards}>
          <ChevronDown size={15} />
        </ActionButton>
        <ActionButton title="Send to Back" disabled={!selected} onClick={sendToBack}>
          <ArrowDownToLine size={15} />
        </ActionButton>
        {kind === "multi" && (
          <ActionButton title="Group" shortcut="Ctrl+G" onClick={groupSelection}>
            <Group size={15} />
          </ActionButton>
        )}
        {kind === "group" && (
          <ActionButton title="Ungroup" shortcut="Ctrl+Shift+G" onClick={ungroupSelection}>
            <Ungroup size={15} />
          </ActionButton>
        )}
        {isText && (
          <ActionButton title={kind === "arc" ? "Make Straight" : "Make Curved"} onClick={curve}>
            <Spline size={15} />
          </ActionButton>
        )}
        {kind !== "multi" && (
          <ActionButton title={locked ? "Unlock Layer" : "Lock Layer"} disabled={!selected} onClick={toggleLock}>
            {locked ? <Unlock size={15} /> : <Lock size={15} />}
          </ActionButton>
        )}
        <ActionButton title="Delete Layer" disabled={!selected} shortcut="Del" onClick={deleteSelection}>
          <Trash2 size={15} />
        </ActionButton>
        <span className="canvas-action-sep" aria-hidden />
        <ActionButton title="Align to left edge" disabled={!selected} onClick={() => alignToPaper("left")}>
          <AlignStartVertical size={15} />
        </ActionButton>
        <ActionButton title="Center horizontally" disabled={!selected} onClick={() => alignToPaper("h")}>
          <AlignCenterVertical size={15} />
        </ActionButton>
        <ActionButton title="Align to right edge" disabled={!selected} onClick={() => alignToPaper("right")}>
          <AlignEndVertical size={15} />
        </ActionButton>
        <ActionButton title="Align to top edge" disabled={!selected} onClick={() => alignToPaper("top")}>
          <AlignStartHorizontal size={15} />
        </ActionButton>
        <ActionButton title="Center vertically" disabled={!selected} onClick={() => alignToPaper("v")}>
          <AlignCenterHorizontal size={15} />
        </ActionButton>
        <ActionButton title="Align to bottom edge" disabled={!selected} onClick={() => alignToPaper("bottom")}>
          <AlignEndHorizontal size={15} />
        </ActionButton>
        <ActionButton title="Center on paper" disabled={!selected} onClick={() => alignToPaper("both")}>
          <Crosshair size={15} />
        </ActionButton>
        <ActionButton title="Rotate −15°" disabled={!selected} onClick={() => rotateSelection(-15)}>
          <RotateCcw size={15} />
        </ActionButton>
        <ActionButton title="Rotate +15°" disabled={!selected} onClick={() => rotateSelection(15)}>
          <RotateCw size={15} />
        </ActionButton>
        <ActionButton title="Flip horizontal" disabled={!selected} onClick={() => flipSelection("h")}>
          <FlipHorizontal size={15} />
        </ActionButton>
        <ActionButton title="Flip vertical" disabled={!selected} onClick={() => flipSelection("v")}>
          <FlipVertical size={15} />
        </ActionButton>
      </div>
    </div>
  );
}
