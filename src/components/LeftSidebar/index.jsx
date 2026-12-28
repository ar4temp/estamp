import { useState } from "react";
import { ChevronDown, ChevronUp, Save } from "lucide-react";
import useStampStore from "../../store/useStampStore";
import DraggablePanel from "../DraggablePanel";
import LayersPanel from "../EditorControls/LayersPanel";
import DownloadDialog from "../DownloadDialog";
import TemplateGallery, { saveCurrentTemplate } from "./TemplateGallery";

/** Layers fold and the template folders. Shared by the docked and floating panel. */
export function TemplatesContent() {
  const layerVersion = useStampStore((s) => s.layerVersion);
  void layerVersion;
  const [layersOpen, setLayersOpen] = useState(false);

  return (
    <>
      <div className="sidebar-actions">
        <DownloadDialog />
        <button type="button" className="btn sidebar-save-btn" onClick={saveCurrentTemplate}>
          <Save size={13} aria-hidden />
          Save
        </button>
      </div>
      <section aria-label="Layers">
        <button
          type="button"
          className={`fold-head ${layersOpen ? "is-open" : ""}`}
          aria-expanded={layersOpen}
          onClick={() => setLayersOpen((v) => !v)}
        >
          <span className="section-heading">Layers</span>
          <span className="fold-meta">
            {layersOpen ? <ChevronUp size={13} aria-hidden /> : <ChevronDown size={13} aria-hidden />}
          </span>
        </button>
        {layersOpen && (
          <div className="fold-body">
            <LayersPanel />
          </div>
        )}
      </section>
      <div className="my-1.5" style={{ height: 1, background: "var(--border-soft)" }} aria-hidden />
      <TemplateGallery />
    </>
  );
}

export default function LeftSidebar({
  side = "left",
  stacked = false,
  open,
  onClose,
  canCollapse = true,
}) {
  const leftOpen = useStampStore((s) => s.leftOpen);
  const toggleLeft = useStampStore((s) => s.toggleLeft);

  return (
    <DraggablePanel
      title="Templates"
      width="var(--drawer-w)"
      side={side}
      open={open ?? leftOpen}
      onClose={onClose ?? toggleLeft}
      pad={false}
      className="inspector-panel"
      dockId="templates"
      stacked={stacked}
      canCollapse={canCollapse}
    >
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-1.5">
        <TemplatesContent />
      </div>
    </DraggablePanel>
  );
}
