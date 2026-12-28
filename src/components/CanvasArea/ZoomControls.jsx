import { Maximize2, Minus, Plus } from "lucide-react";
import useStampStore from "../../store/useStampStore";
import Tooltip from "../Tooltip";
import { DockBar, DockGrip } from "../Dock";

export default function ZoomControls({ chrome = true }) {
  const zoom = useStampStore((s) => s.zoom);
  const setZoom = useStampStore((s) => s.setZoom);
  const zoomBy = useStampStore((s) => s.zoomBy);

  return (
    <div
      className="zoom-controls no-scrollbar flex h-9 shrink-0 items-center overflow-x-auto overscroll-x-contain border-t px-1.5"
      style={{
        background: "var(--bg-panel)",
        borderColor: "var(--border)",
      }}
    >
      <div className="mx-auto flex shrink-0 items-center gap-1">
        {chrome && <DockGrip id="zoom" />}
        <Tooltip label="Zoom out" side="top">
          <button
            type="button"
            className="btn btn-icon h-7 w-7 p-0"
            aria-label="Zoom out"
            onClick={() => zoomBy(-0.25)}
          >
            <Minus size={14} />
          </button>
        </Tooltip>
        <div className="slider-row zoom-range">
          <input
            type="range"
            min={25}
            max={400}
            step={5}
            value={Math.round(zoom * 100)}
            aria-label="Zoom"
            onChange={(e) => setZoom(Number(e.target.value) / 100)}
          />
        </div>
        <Tooltip label="Zoom in" side="top">
          <button
            type="button"
            className="btn btn-icon h-7 w-7 p-0"
            aria-label="Zoom in"
            onClick={() => zoomBy(0.25)}
          >
            <Plus size={14} />
          </button>
        </Tooltip>
        <output className="zoom-percent" aria-live="polite">{Math.round(zoom * 100)}%</output>
        <Tooltip label="100%" side="top">
          <button
            type="button"
            className="btn btn-icon h-7 w-7 p-0"
            aria-label="Reset zoom to 100%"
            onClick={() => setZoom(1)}
          >
            <Maximize2 size={14} />
          </button>
        </Tooltip>
        {chrome && <DockBar id="zoom" />}
      </div>
    </div>
  );
}
