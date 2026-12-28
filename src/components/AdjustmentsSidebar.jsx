import useStampStore from "../store/useStampStore";
import { selectionKind } from "../utils/canvas";
import DraggablePanel from "./DraggablePanel";
import InspectorSliders from "./InspectorSliders";
import QuickTools from "./QuickTools";
import SurfaceColorPicker from "./SurfaceColorPicker";

/** Sliders for the selected layer. Shared by the docked and floating panel. */
export function AdjustmentsContent({ mobile = false }) {
  const selected = useStampStore((s) => s.selected);
  useStampStore((s) => s.selVersion);
  const kind = selectionKind(selected);

  return (
    <>
      <InspectorSliders key={`${selected?.id ?? ""}:${kind ?? ""}`} obj={selected} kind={kind} />
      {mobile && (
        <>
          <div className="mt-2">
            <QuickTools />
          </div>
          <div className="tool-card surface-card">
            <SurfaceColorPicker />
          </div>
        </>
      )}
    </>
  );
}

export default function AdjustmentsSidebar({
  mobile,
  open,
  onClose,
  side = "right",
  stacked = false,
}) {
  if (mobile) {
    return (
      <DraggablePanel title="Adjustments" side="right" open={open} onClose={onClose}>
        <AdjustmentsContent mobile />
      </DraggablePanel>
    );
  }

  return (
    <DraggablePanel
      title="Adjustments"
      width="var(--insp-w)"
      side={side}
      open
      pad={false}
      className="inspector-panel"
      dockId="adjustments"
      stacked={stacked}
      canCollapse={false}
    >
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-1.5">
        <AdjustmentsContent />
      </div>
      <footer className="panel-footer shrink-0">
        <SurfaceColorPicker />
      </footer>
    </DraggablePanel>
  );
}
