import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Group as GroupIcon,
  MousePointerClick,
  Ungroup,
} from "lucide-react";
import useStampStore from "../../store/useStampStore";
import Tooltip from "../Tooltip";
import { Divider } from "../ui";
import { selectionKind } from "../../utils/canvas";
import { groupSelection, ungroupSelection } from "../../utils/actions";
import LayersPanel from "./LayersPanel";
import TextTool from "./TextTool";
import ShapeProperties from "./ShapeProperties";
import ImageProperties from "./ImageProperties";
import ShapesPanel from "./ShapesPanel";
import OrnamentsTool from "./OrnamentsTool";

/** Foldable folder section: header with an arrow, body shown only when open. */
function FoldSection({ label, hint, open, onToggle, children }) {
  return (
    <section aria-label={label}>
      <button
        type="button"
        className={`fold-head ${open ? "is-open" : ""}`}
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className="section-heading">{label}</span>
        <span className="fold-meta">
          {hint && <span className="fold-hint">{hint}</span>}
          {open ? <ChevronUp size={13} aria-hidden /> : <ChevronDown size={13} aria-hidden />}
        </span>
      </button>
      {open && <div className="fold-body">{children}</div>}
    </section>
  );
}

export default function EditorControls() {
  const selected = useStampStore((s) => s.selected);
  const selVersion = useStampStore((s) => s.selVersion);
  const canvas = useStampStore((s) => s.canvas);
  const layerVersion = useStampStore((s) => s.layerVersion);
  void selVersion;
  void layerVersion;

  const [open, setOpen] = useState({ layers: false, text: true, shapes: false, ornaments: false });
  const toggle = (key) => setOpen((prev) => ({ ...prev, [key]: !prev[key] }));

  const kind = selectionKind(selected);
  const layerCount = canvas?.getObjects?.().length ?? 0;

  const properties = !selected ? (
    <Tooltip label="Nothing selected" hint="Click a layer on the canvas" side="top">
      <div className="grid place-items-center py-6">
        <MousePointerClick size={26} style={{ color: "var(--text-mute)" }} aria-hidden />
      </div>
    </Tooltip>
  ) : kind === "multi" ? (
    <div className="grid grid-cols-2 gap-1.5" aria-label={`${selected.size()} layers selected`}>
      <Tooltip label="Group" shortcut="Ctrl+G" side="top">
        <button type="button" className="btn" aria-label="Group selection" onClick={groupSelection}>
          <GroupIcon size={16} />
        </button>
      </Tooltip>
      <Tooltip label="Ungroup" side="top">
        <button type="button" className="btn" aria-label="Ungroup selection" onClick={ungroupSelection}>
          <Ungroup size={16} />
        </button>
      </Tooltip>
    </div>
  ) : (
    <div className="flex flex-col gap-2">
      {kind === "shape" && <ShapeProperties obj={selected} />}
      {(kind === "image" || kind === "textured") && <ImageProperties obj={selected} />}
      {kind === "group" && (
        <Tooltip label="Ungroup layers" side="top">
          <button type="button" className="btn w-full" aria-label="Ungroup layers" onClick={ungroupSelection}>
            <Ungroup size={15} />
          </button>
        </Tooltip>
      )}
    </div>
  );

  const editingText = kind === "text" || kind === "arc";

  return (
    <div className="flex flex-col gap-2">
      <FoldSection
        label="Layers"
        hint={layerCount ? `${layerCount} ${layerCount === 1 ? "layer" : "layers"}` : "None"}
        open={open.layers}
        onToggle={() => toggle("layers")}
      >
        <LayersPanel />
      </FoldSection>
      <Divider />
      <section aria-label="Properties">
        <h3 className="section-heading">Properties</h3>
        {editingText ? <TextTool /> : properties}
      </section>
      <Divider />
      {!editingText && (
        <>
          <FoldSection label="Text" open={open.text} onToggle={() => toggle("text")}>
            <TextTool />
          </FoldSection>
          <Divider />
        </>
      )}
      <FoldSection label="Shapes" open={open.shapes} onToggle={() => toggle("shapes")}>
        <ShapesPanel />
      </FoldSection>
      <Divider />
      <FoldSection label="Ornaments" open={open.ornaments} onToggle={() => toggle("ornaments")}>
        <OrnamentsTool />
      </FoldSection>
    </div>
  );
}
