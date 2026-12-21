import { useEffect, useRef, useState } from "react";
import useStampStore from "../../store/useStampStore";
import useCanvas from "../../hooks/useCanvas";
import { CANVAS_SIZE, addImageFromFile, applyStampFilter, clipObjectToRing } from "../../utils/canvas";
import {
  alignSelection,
  bringToFront,
  clearCanvas,
  deleteSelection,
  duplicateSelection,
  selectAll,
  sendToBack,
} from "../../utils/actions";
import { selectionKind, toggleTextCurve } from "../../utils/canvas";
import ZoomControls from "./ZoomControls";
import ContextToolbar from "../ContextToolbar";

export default function CanvasArea() {
  const elRef = useRef(null);
  const scrollRef = useRef(null);
  const [dropping, setDropping] = useState(false);
  const [panning, setPanning] = useState(false);
  const store = useStampStore();
  const workspaceColor = store.workspaceColor;
  const canvasColor = store.canvasColor;
  const showGuides = store.showGuides;
  const [menu, setMenu] = useState(null);

  useCanvas(elRef);

  /* wheel zoom + spacebar pan */
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    const onWheel = (e) => {
      if (e.shiftKey) return;
      e.preventDefault();
      const store = useStampStore.getState();
      store.setZoom(store.zoom + (e.deltaY > 0 ? -0.1 : 0.1));
    };
    node.addEventListener("wheel", onWheel, { passive: false });

    let space = false;
    let drag = null;
    const down = (e) => {
      if (e.code === "Space" && !space) {
        const t = e.target;
        if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
        space = true;
        setPanning(true);
        e.preventDefault();
      }
    };
    const up = (e) => {
      if (e.code === "Space") {
        space = false;
        setPanning(false);
      }
    };
    const mdown = (e) => {
      if (!space) return;
      drag = { x: e.clientX, y: e.clientY, l: node.scrollLeft, t: node.scrollTop };
      e.preventDefault();
      e.stopPropagation();
    };
    const mmove = (e) => {
      if (!drag) return;
      node.scrollLeft = drag.l - (e.clientX - drag.x);
      node.scrollTop = drag.t - (e.clientY - drag.y);
    };
    const mup = () => (drag = null);

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    node.addEventListener("mousedown", mdown, true);
    window.addEventListener("mousemove", mmove);
    window.addEventListener("mouseup", mup);
    return () => {
      node.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      node.removeEventListener("mousedown", mdown, true);
      window.removeEventListener("mousemove", mmove);
      window.removeEventListener("mouseup", mup);
    };
  }, []);

  /* Fit the artboard to the workspace when it is too small for 100%.
     Runs on first paint and on resize; a manual zoom is left alone. */
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    let lastFit = null;

    const applyFit = () => {
      const store = useStampStore.getState();
      if (!store.canvas) return;
      const inner = node.firstElementChild;
      if (!inner) return;
      const cs = getComputedStyle(inner);
      const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      const availW = node.clientWidth - padX;
      const availH = node.clientHeight - padY;
      if (availW <= 0 || availH <= 0) return;
      const current = store.zoom;
      // Only refit when the user is at 100% or at the previous auto-fit zoom.
      if (current !== 1 && current !== lastFit) return;
      const fit = Math.min(1, availW / CANVAS_SIZE, availH / CANVAS_SIZE);
      const next = Math.max(0.25, Math.floor(fit * 100) / 100);
      if (next !== current) store.setZoom(next);
      lastFit = next;
    };

    applyFit();
    const ro = new ResizeObserver(applyFit);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  /* Touch: pinch with two fingers zooms the workspace, one finger scrolls
     (Fabric keeps touch scrolling on for the empty canvas area). */
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    let pinch = null;
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

    const onStart = (e) => {
      if (e.touches.length !== 2) return;
      pinch = { d: dist(e.touches), zoom: useStampStore.getState().zoom };
      e.preventDefault();
      e.stopPropagation();
    };
    const onMove = (e) => {
      if (!pinch) return;
      if (e.touches.length !== 2) return;
      e.preventDefault();
      e.stopPropagation();
      const d = dist(e.touches);
      if (!d || !pinch.d) return;
      useStampStore.getState().setZoom(pinch.zoom * (d / pinch.d));
    };
    const onEnd = (e) => {
      if (e.touches.length < 2) pinch = null;
    };
    const noGesture = (e) => e.preventDefault();

    node.addEventListener("touchstart", onStart, { capture: true, passive: false });
    node.addEventListener("touchmove", onMove, { capture: true, passive: false });
    node.addEventListener("touchend", onEnd, { capture: true });
    node.addEventListener("touchcancel", onEnd, { capture: true });
    node.addEventListener("gesturestart", noGesture);
    node.addEventListener("gesturechange", noGesture);
    return () => {
      node.removeEventListener("touchstart", onStart, { capture: true });
      node.removeEventListener("touchmove", onMove, { capture: true });
      node.removeEventListener("touchend", onEnd, { capture: true });
      node.removeEventListener("touchcancel", onEnd, { capture: true });
      node.removeEventListener("gesturestart", noGesture);
      node.removeEventListener("gesturechange", noGesture);
    };
  }, []);

  const onDrop = async (e) => {
    e.preventDefault();
    setDropping(false);
    const store = useStampStore.getState();
    const file = e.dataTransfer.files?.[0];
    if (!file || !store.canvas) return;
    try {
      const obj = await addImageFromFile(store.canvas, file);
      if (obj.type === "image") await applyStampFilter(store.canvas, obj, true);
      try {
        await clipObjectToRing(store.canvas, obj);
      } catch {
        /* no frame yet */
      }
      store.commit();
      store.syncSelection();
      store.toast(`Imported ${file.name}`, "success");
    } catch (err) {
      store.toast(`Import failed: ${err.message}`, "error");
    }
  };

  const onContextMenu = (e) => {
    e.preventDefault();
    // Right-click selects the object under the cursor, like desktop editors.
    const canvas = store.canvas;
    if (canvas) {
      try {
        const target = canvas.findTarget(e.nativeEvent || e);
        if (target && target.selectable !== false) {
          canvas.setActiveObject(target);
          canvas.requestRenderAll();
          store.syncSelection();
        }
      } catch { /* findTarget can throw on edge coords — menu still opens */ }
    }
    setMenu({ x: e.clientX, y: e.clientY });
  };

  const closeMenu = () => setMenu(null);

  // Menu adapts: object tools when something is under the cursor,
  // canvas tools otherwise. "—" entries render as separators.
  const sel = store.selected;
  const selKind = selectionKind(sel);
  const isTextSel = selKind === "text" || selKind === "arc";

  const mutateSel = (patch) => {
    if (!sel || !store.canvas) return;
    sel.set(patch);
    sel.setCoords();
    store.canvas.requestRenderAll();
    store.commit();
  };

  const menuItems = sel
    ? [
        { label: "Duplicate", shortcut: "Ctrl+D", action: duplicateSelection },
        ...(isTextSel
          ? [{
              label: selKind === "arc" ? "Make straight" : "Make curved",
              shortcut: "",
              action: () => {
                toggleTextCurve(store.canvas, sel);
                store.commit();
                store.syncSelection();
              },
            }]
          : []),
        { label: "Flip horizontal", shortcut: "", action: () => mutateSel({ flipX: !sel.flipX }) },
        { label: "Flip vertical", shortcut: "", action: () => mutateSel({ flipY: !sel.flipY }) },
        { label: "Rotate 90°", shortcut: "", action: () => mutateSel({ angle: ((sel.angle || 0) + 90) % 360 }) },
        { sep: true },
        { label: "Centre on stamp", shortcut: "", action: () => alignSelection("both") },
        { label: "Bring to front", shortcut: "Ctrl+]", action: bringToFront },
        { label: "Send to back", shortcut: "Ctrl+[", action: sendToBack },
        { sep: true },
        { label: "Delete", shortcut: "Del", danger: true, action: deleteSelection },
      ]
    : [
        { label: "Undo", shortcut: "Ctrl+Z", action: () => store.undo() },
        { label: "Redo", shortcut: "Ctrl+Shift+Z", action: () => store.redo() },
        { label: "Select all", shortcut: "Ctrl+A", action: selectAll },
        { sep: true },
        { label: "Clear canvas", shortcut: "Ctrl+N", danger: true, action: clearCanvas },
      ];

  return (
    // Outer shell never scrolls, so overlays (zoom HUD, context toolbar)
    // stay pinned to the viewport instead of drifting with the artboard.
    <main
      id="canvas-workspace"
      tabIndex={-1}
      className="relative flex min-w-0 flex-1 flex-col overflow-hidden border"
      style={{ borderColor: "var(--border)" }}
    >
      <ContextToolbar />
      <div
        ref={scrollRef}
        onContextMenu={onContextMenu}
        onDragOver={(e) => {
          e.preventDefault();
          setDropping(true);
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={onDrop}
        onMouseDown={(e) => {
          if (e.target.tagName === "CANVAS") return;
          const canvas = useStampStore.getState().canvas;
          if (!canvas?.getActiveObject()) return;
          canvas.discardActiveObject();
          canvas.requestRenderAll();
          useStampStore.getState().syncSelection();
        }}
        className={`scroll-thin relative min-h-0 flex-1 overflow-auto ${
          workspaceColor === "checkerboard" ? "workspace-checkerboard" : ""
        }`}
        style={{
          cursor: panning ? "grab" : "default",
          background:
            workspaceColor && workspaceColor !== "checkerboard"
              ? workspaceColor
              : workspaceColor === "checkerboard"
              ? undefined
              : "var(--bg-primary)",
        }}
      >
        {/* m-auto centres the artboard when it fits and falls back to start
            alignment when it is larger, so the left/top edges stay reachable
            by scrolling on narrow screens. */}
        <div className="flex min-h-full min-w-full p-3 sm:p-8">
          <div className="relative m-auto">
            <div
              className={`relative shadow-2xl ${
                !canvasColor ? "canvas-checkerboard" : ""
              }`}
              style={{
                outline: "1px solid var(--border)",
                backgroundColor: canvasColor || undefined,
              }}
            >
              <canvas ref={elRef} width={CANVAS_SIZE} height={CANVAS_SIZE} aria-label="Stamp canvas" />
              {showGuides && (
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2" style={{ background: "var(--accent)", opacity: 0.45 }} />
                  <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2" style={{ background: "var(--accent)", opacity: 0.45 }} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {dropping && (
        <div
          className="pointer-events-none absolute inset-0 z-30 grid place-items-center border-2 border-dashed"
          style={{
            borderColor: "var(--accent)",
            background: "var(--bg-raised)",
          }}
        >
          <p
            className="border px-4 py-2 text-sm font-semibold shadow-lg"
            style={{
              background: "var(--bg-panel)",
              borderColor: "var(--border)",
              color: "var(--accent)",
            }}
          >
            Drop image or SVG to place on the stamp
          </p>
        </div>
      )}

      <ZoomControls />

      {menu && (
        <>
          <div
            className="fixed inset-0 z-[58]"
            onClick={closeMenu}
            onContextMenu={(e) => {
              e.preventDefault();
              closeMenu();
            }}
          />
          <div
            className="fixed z-[60] border py-0.5 shadow-2xl"
            style={{
              background: "var(--bg-panel)",
              borderColor: "var(--border)",
              left: Math.min(window.innerWidth - 190, menu.x),
              top: Math.min(window.innerHeight - 330, menu.y),
              minWidth: 160,
            }}
          >
            {menuItems.map((item, i) =>
              item.sep ? (
                <div key={i} className="h-px" style={{ background: "var(--border)" }} />
              ) : (
                <button
                  key={i}
                  type="button"
                  className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[12px] transition-colors ${
                    item.danger ? "danger-hover" : "hover:bg-[var(--bg-raised)]"
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    item.action();
                    closeMenu();
                  }}
                  style={{ color: item.danger ? "#f87171" : "var(--text)" }}
                >
                  <span>{item.label}</span>
                  <span className="text-[11px] font-mono" style={{ color: "var(--text-dim)" }}>
                    {item.shortcut}
                  </span>
                </button>
              )
            )}
          </div>
        </>
      )}
    </main>
  );
}
