import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export function useIsMobile(breakpoint = 768) {
  // Narrow phones use the mobile layout, and so do phones turned sideways
  // (wide but very short viewports).
  const query = `(max-width:${breakpoint - 1}px), (max-height:499px)`;
  const [mobile, setMobile] = useState(
    typeof window !== "undefined" ? window.matchMedia(query).matches : false
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e) => setMobile(e.matches);
    setMobile(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return mobile;
}

/**
 * Anchored side panel with a named header and a clear collapse control.
 */
export default function DraggablePanel({
  title,
  width = 300,
  side = "left",
  open,
  onClose,
  children,
  pad = true,
  background,
  className = "",
}) {
  const mobile = useIsMobile();
  const hoverTimer = useRef(null);

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  useEffect(() => {
    if (!mobile || !open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobile, open, onClose]);

  const collapseBtn = (
    <button
      type="button"
      onClick={onClose}
      className="btn btn-ghost btn-icon"
      title="Collapse panel"
      aria-label={`Collapse ${title} panel`}
    >
      {mobile ? (
        <X size={15} />
      ) : side === "right" ? (
        <ChevronRight size={15} />
      ) : (
        <ChevronLeft size={15} />
      )}
    </button>
  );

  const header = (
    <div
      className="panel-header flex h-10 shrink-0 items-center justify-between gap-2 border-b px-3"
      style={{ borderColor: "var(--border)", background: "var(--bg-raised)" }}
    >
      <h2 className="panel-heading min-w-0 flex-1 truncate">{title}</h2>
      {collapseBtn}
    </div>
  );

  const body = pad ? (
    <div className="scroll-thin flex-1 overflow-y-auto p-3.5">{children}</div>
  ) : (
    <div className="flex min-h-0 flex-1 flex-col">{children}</div>
  );

  if (mobile) {
    return (
      <>
        {open && (
          <div className="fixed inset-0 z-[49] bg-black/50" onClick={onClose} aria-hidden />
        )}
        <aside
          aria-label={title}
          aria-hidden={!open}
          className={`mobile-sheet fixed inset-x-0 z-[50] flex flex-col rounded-t-xl border-t shadow-2xl ${className}`}
          style={{
            background: background || "var(--bg-panel)",
            borderColor: "var(--border)",
            // Sit above the mobile bar (and its safe area) so the sheet's last
            // controls stay visible.
            bottom: "calc(var(--mbar-h) + env(safe-area-inset-bottom, 0px))",
            transform: open
              ? "translateY(0)"
              : "translateY(calc(100% + var(--mbar-h) + env(safe-area-inset-bottom, 0px)))",
            transition: "transform 0.2s ease",
            pointerEvents: open ? "auto" : "none",
            visibility: open ? "visible" : "hidden",
          }}
        >
          {header}
          {body}
        </aside>
      </>
    );
  }

  if (!open) {
    const Arrow = side === "right" ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        onClick={onClose}
        onMouseEnter={() => {
          clearTimeout(hoverTimer.current);
          hoverTimer.current = setTimeout(onClose, 450);
        }}
        onMouseLeave={() => clearTimeout(hoverTimer.current)}
        aria-label={`Open ${title} panel`}
        title={`Open ${title}`}
        className="flex h-full w-8 shrink-0 flex-col items-center justify-center gap-2 border"
        style={{ background: "var(--bg-panel)", borderColor: "var(--border)" }}
      >
        <Arrow size={15} style={{ color: "var(--text-dim)" }} />
      </button>
    );
  }

  return (
    <aside
      aria-label={title}
      className={`flex h-full shrink-0 flex-col overflow-hidden border ${className}`}
      style={{ width: typeof width === "number" ? `min(${width}px, 36vw)` : width, background: background || "var(--bg-panel)", borderColor: "var(--border)" }}
    >
      {header}
      {body}
    </aside>
  );
}
