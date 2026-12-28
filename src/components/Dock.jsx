import { useEffect, useRef } from "react";
import {
  GripHorizontal,
  Move,
  PanelBottom,
  PanelLeft,
  PanelRight,
  PanelTop,
} from "lucide-react";
import useStampStore from "../store/useStampStore";
import Tooltip from "./Tooltip";

/** Order in which docked items appear inside a region. */
export const DOCK_ORDER = ["templates", "adjustments", "tools", "quick", "zoom"];

const TARGETS = [
  { key: "left", label: "Dock left", Icon: PanelLeft },
  { key: "top", label: "Dock top", Icon: PanelTop },
  { key: "right", label: "Dock right", Icon: PanelRight },
  { key: "bottom", label: "Dock bottom", Icon: PanelBottom },
];

const floatEls = new Map();

export function registerFloat(id, el) {
  if (el) floatEls.set(id, el);
  else floatEls.delete(id);
}

function clampPos(id, x, y) {
  const el = floatEls.get(id);
  const w = el?.offsetWidth || 230;
  const h = el?.offsetHeight || 140;
  return {
    x: Math.min(Math.max(8, window.innerWidth - w - 8), Math.max(8, x)),
    y: Math.min(Math.max(8, window.innerHeight - h - 8), Math.max(8, y)),
  };
}

/**
 * Drag start for any panel. While docked, the first move floats the panel
 * under the pointer; while floating, it just moves it. The position is saved.
 */
export function startFloatDrag(e, id) {
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  const store = useStampStore.getState();
  const fromFloat = store.docks[id] === "float";
  const startX = e.clientX;
  const startY = e.clientY;
  let offX = 24;
  let offY = 12;
  if (fromFloat) {
    const p = store.dockPos[id] || { x: startX - 40, y: startY - 12 };
    offX = startX - p.x;
    offY = startY - p.y;
  } else {
    store.setDock(id, "float");
    store.setDockPos(id, clampPos(id, startX - offX, startY - offY));
  }
  let moved = fromFloat;
  const move = (ev) => {
    if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 3) return;
    moved = true;
    store.setDockPos(id, clampPos(id, ev.clientX - offX, ev.clientY - offY));
  };
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
}

/** Small grip: drag it to float the panel or move it; click does nothing. */
export function DockGrip({ id, className = "" }) {
  return (
    <Tooltip label="Drag to float" side="top" delay={300}>
      <button
        type="button"
        className={`dock-grip ${className}`.trim()}
        aria-label="Drag to float"
        onPointerDown={(e) => startFloatDrag(e, id)}
      >
        <GripHorizontal size={13} aria-hidden />
      </button>
    </Tooltip>
  );
}

/** Dock buttons: left, top, right, bottom, float. */
export function DockBar({ id, className = "" }) {
  const dock = useStampStore((s) => s.docks[id]);
  const setDock = useStampStore((s) => s.setDock);
  return (
    <span className={`dock-bar ${className}`.trim()} onPointerDown={(e) => e.stopPropagation()}>
      {TARGETS.map(({ key, label, Icon }) => (
        <Tooltip key={key} label={label} side="top" delay={300}>
          <button
            type="button"
            className={`dock-btn ${dock === key ? "is-on" : ""}`}
            aria-label={label}
            aria-pressed={dock === key}
            onClick={() => setDock(id, key)}
          >
            <Icon size={12} aria-hidden />
          </button>
        </Tooltip>
      ))}
      <Tooltip label="Float" side="top" delay={300}>
        <button
          type="button"
          className={`dock-btn ${dock === "float" ? "is-on" : ""}`}
          aria-label="Float panel"
          aria-pressed={dock === "float"}
          onClick={() => setDock(id, "float")}
        >
          <Move size={12} aria-hidden />
        </button>
      </Tooltip>
    </span>
  );
}

/** Floating panel shell: drag the header to move, dock buttons to place it. */
export function FloatPanel({ id, title, width = 240, className = "", children }) {
  const pos = useStampStore((s) => s.dockPos[id]);
  const ref = useRef(null);
  useEffect(() => {
    registerFloat(id, ref.current);
    const onResize = () => {
      const st = useStampStore.getState();
      const p = st.dockPos[id];
      if (p) st.setDockPos(id, clampPos(id, p.x, p.y));
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      registerFloat(id, null);
    };
  }, [id]);
  const left = pos?.x ?? Math.max(16, window.innerWidth - 540);
  const top = pos?.y ?? 96;
  const maxH = Math.max(160, window.innerHeight - top - 8);
  return (
    <div
      ref={ref}
      role="region"
      aria-label={title}
      className={`float-panel ${className}`.trim()}
      style={{ width, maxHeight: maxH, transform: `translate3d(${left}px, ${top}px, 0)` }}
    >
      <div className="float-head" onPointerDown={(e) => startFloatDrag(e, id)}>
        <GripHorizontal size={13} className="quick-grip" aria-hidden />
        <span className="float-title">{title}</span>
        <DockBar id={id} />
      </div>
      <div className="float-body">{children}</div>
    </div>
  );
}
