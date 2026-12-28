import { Pipette } from "lucide-react";
import useStampStore from "../store/useStampStore";
import { CANVAS_COLORS } from "../utils/canvas";
import Tooltip from "./Tooltip";

/** One surface colour for the canvas, the stamp background and saved templates. */
export default function SurfaceColorPicker() {
  const canvasColor = useStampStore((s) => s.canvasColor);
  const setCanvasColor = useStampStore((s) => s.setCanvasColor);
  const current = (canvasColor || "").toLowerCase();

  return (
    <div className="surface-picker" role="group" aria-label="Surface color">
      <Tooltip label="Surface color" hint="Canvas, background and template" side="top">
        <label className="surface-swatch">
          <Pipette size={12} aria-hidden />
          <span className="surface-hex">{canvasColor ? canvasColor.toUpperCase() : "Transparent"}</span>
          <input
            type="color"
            aria-label="Pick surface color"
            value={canvasColor || "#ffffff"}
            onChange={(e) => setCanvasColor(e.target.value)}
          />
        </label>
      </Tooltip>
      <div className="surface-presets">
        {CANVAS_COLORS.map((c) => {
          const on = (c.hex || "").toLowerCase() === current;
          return (
            <Tooltip key={c.name} label={c.name} side="top">
              <button
                type="button"
                className={`surface-dot ${!c.hex ? "surface-dot--clear" : ""} ${on ? "is-on" : ""}`}
                style={c.hex ? { background: c.hex } : undefined}
                aria-label={`${c.name} surface`}
                aria-pressed={on}
                onClick={() => setCanvasColor(c.hex)}
              />
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}
