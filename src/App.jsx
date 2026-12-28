import { useEffect, useRef, useState } from "react";
import { AlignCenterVertical, Layers, Sliders } from "lucide-react";
import TopBar from "./components/TopBar";
import LeftSidebar, { TemplatesContent } from "./components/LeftSidebar";
import AdjustmentsSidebar, { AdjustmentsContent } from "./components/AdjustmentsSidebar";
import CanvasArea from "./components/CanvasArea";
import ToastHost from "./components/Toast";
import ErrorBoundary from "./components/ErrorBoundary";
import DraggablePanel, { useIsMobile } from "./components/DraggablePanel";
import QuickTools from "./components/QuickTools";
import ContextToolbar from "./components/ContextToolbar";
import ZoomControls from "./components/CanvasArea/ZoomControls";
import SurfaceColorPicker from "./components/SurfaceColorPicker";
import ArrangeRow from "./components/EditorControls/ArrangeRow";
import { DOCK_ORDER, DockBar, DockGrip, FloatPanel } from "./components/Dock";
import useStampStore from "./store/useStampStore";
import useKeyboard from "./hooks/useKeyboard";
import useAutoSave from "./hooks/useAutoSave";

const MOBILE_DOCKS = {
  templates: "left",
  adjustments: "right",
  tools: "top",
  quick: "float",
  zoom: "bottom",
};

function MobileBar({ adjustmentsOpen, setAdjustmentsOpen, alignOpen, setAlignOpen }) {
  const { leftOpen, toggleLeft } = useStampStore();
  const activeStyle = (on) => (on ? { color: "var(--accent)" } : undefined);

  const openEditor = () => {
    setAdjustmentsOpen(false);
    setAlignOpen(false);
    toggleLeft();
  };
  const openAdjustments = () => {
    if (leftOpen) toggleLeft();
    setAlignOpen(false);
    setAdjustmentsOpen(!adjustmentsOpen);
  };
  const openAlign = () => {
    if (leftOpen) toggleLeft();
    setAdjustmentsOpen(false);
    setAlignOpen(!alignOpen);
  };

  return (
    <nav
      className="z-[60] flex shrink-0 items-center justify-around border-t"
      aria-label="Mobile tools"
      style={{
        height: "calc(var(--mbar-h) + env(safe-area-inset-bottom, 0px))",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        background: "var(--bg-panel)",
        borderColor: "var(--border)",
      }}
    >
      <button
        type="button"
        className="btn btn-ghost h-full flex-1 border-0"
        aria-label="Adjustments"
        title="Adjustments"
        aria-pressed={adjustmentsOpen}
        onClick={openAdjustments}
        style={activeStyle(adjustmentsOpen)}
      >
        <Sliders size={20} aria-hidden />
      </button>
      <button
        type="button"
        className="btn btn-ghost h-full flex-1 border-0"
        aria-label="Align"
        title="Align"
        aria-pressed={alignOpen}
        onClick={openAlign}
        style={activeStyle(alignOpen)}
      >
        <AlignCenterVertical size={20} aria-hidden />
      </button>
      <button
        type="button"
        className="btn btn-ghost h-full flex-1 border-0"
        aria-label="Layers and tools"
        title="Layers and tools"
        aria-pressed={leftOpen}
        onClick={openEditor}
        style={activeStyle(leftOpen)}
      >
        <Layers size={20} aria-hidden />
      </button>
    </nav>
  );
}

function BandHead({ id, title }) {
  return (
    <div className="dock-band-head">
      <DockGrip id={id} />
      <span className="dock-band-title">{title}</span>
      <DockBar id={id} />
    </div>
  );
}

export default function App() {
  const theme = useStampStore((s) => s.theme);
  const applyTheme = useStampStore((s) => s.applyTheme);
  const storedDocks = useStampStore((s) => s.docks);
  const leftOpen = useStampStore((s) => s.leftOpen);
  const toggleLeft = useStampStore((s) => s.toggleLeft);
  const mobile = useIsMobile();
  const wasMobile = useRef(mobile);
  const [adjustmentsOpen, setAdjustmentsOpen] = useState(false);
  const [alignOpen, setAlignOpen] = useState(false);

  useKeyboard();
  useAutoSave(2000);

  useEffect(() => {
    applyTheme(theme);
    useStampStore.getState().applyPersonalisation();
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => {
      const t = useStampStore.getState().theme;
      if (t === "system") applyTheme("system");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const store = useStampStore.getState();
    setAdjustmentsOpen(false);
    setAlignOpen(false);
    if (mobile) {
      // Controls and Adjustments live in bottom sheets on phones.
      if (store.leftOpen) store.toggleLeft();
    } else if (wasMobile.current && !store.leftOpen) {
      // Coming back to a wide screen: bring the editor panel back.
      store.toggleLeft();
    }
    wasMobile.current = mobile;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobile]);

  const docks = mobile ? MOBILE_DOCKS : storedDocks;
  const byDock = (target) => DOCK_ORDER.filter((id) => docks[id] === target);

  const renderCard = (id) => {
    if (id === "tools") {
      return (
        <div className="dock-card" key={id}>
          <ContextToolbar />
        </div>
      );
    }
    if (id === "quick") {
      return (
        <div className="dock-card" key={id}>
          <QuickTools />
        </div>
      );
    }
    if (id === "zoom") {
      return (
        <div className="dock-card" key={id}>
          <ZoomControls />
        </div>
      );
    }
    return null;
  };

  const renderPanel = (id, side, stacked) => {
    if (id === "templates") {
      const isLeft = side === "left";
      return (
        <LeftSidebar
          key={id}
          side={side}
          stacked={stacked}
          open={isLeft ? leftOpen : true}
          onClose={isLeft ? toggleLeft : undefined}
          canCollapse={isLeft}
        />
      );
    }
    return (
      <AdjustmentsSidebar
        key={id}
        mobile={mobile}
        side={side}
        stacked={stacked}
        open={adjustmentsOpen}
        onClose={() => setAdjustmentsOpen(false)}
      />
    );
  };

  const renderColumn = (side) => {
    const ids = byDock(side);
    if (!ids.length) return null;
    const panels = ids.filter((id) => id === "templates" || id === "adjustments");
    const cards = ids.filter((id) => id !== "templates" && id !== "adjustments");
    const stacked = panels.length > 1;
    return (
      <div
        className={`side-column side-column--${side} ${
          panels.length ? "" : "side-column--cards"
        } ${stacked ? "side-column--stack" : ""}`}
      >
        {cards.length > 0 && (
          <div className="side-column-cards">{cards.map((id) => renderCard(id))}</div>
        )}
        {panels.map((id) => renderPanel(id, side, stacked))}
      </div>
    );
  };

  const topBands = ["templates", "adjustments"].filter((id) => docks[id] === "top");
  const bottomIds = byDock("bottom");
  const floatIds = mobile ? [] : DOCK_ORDER.filter((id) => docks[id] === "float");

  const footer = bottomIds.length ? (
    <div className="dock-bands dock-bands--bottom">
      {bottomIds.map((id) => {
        if (id === "zoom") return <ZoomControls key={id} />;
        if (id === "tools") {
          return (
            <div className="dock-row" key={id}>
              <ContextToolbar />
            </div>
          );
        }
        if (id === "quick") {
          return (
            <div className="dock-row" key={id}>
              <QuickTools row />
            </div>
          );
        }
        const title = id === "templates" ? "Templates" : "Adjustments";
        return (
          <div className="dock-band dock-band--footer" key={id}>
            <BandHead id={id} title={title} />
            <div className="dock-band-body scroll-thin">
              {id === "templates" ? (
                <TemplatesContent />
              ) : (
                <>
                  <AdjustmentsContent />
                  <div className="panel-footer">
                    <SurfaceColorPicker />
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  ) : null;

  const renderFloat = (id) => {
    if (id === "templates") {
      return (
        <FloatPanel key={id} id="templates" title="Templates" width={280}>
          <div className="float-scroll">
            <TemplatesContent />
          </div>
        </FloatPanel>
      );
    }
    if (id === "adjustments") {
      return (
        <FloatPanel key={id} id="adjustments" title="Adjustments" width={300}>
          <div className="float-scroll">
            <AdjustmentsContent />
          </div>
          <footer className="panel-footer">
            <SurfaceColorPicker />
          </footer>
        </FloatPanel>
      );
    }
    if (id === "tools") {
      return (
        <FloatPanel key={id} id="tools" title="Tools" width={252}>
          <ContextToolbar chrome={false} />
        </FloatPanel>
      );
    }
    if (id === "zoom") {
      return (
        <FloatPanel key={id} id="zoom" title="Zoom" width={260}>
          <ZoomControls chrome={false} />
        </FloatPanel>
      );
    }
    if (id === "quick") {
      return (
        <FloatPanel key={id} id="quick" title="Quick tools" width={204}>
          <QuickTools chrome={false} />
        </FloatPanel>
      );
    }
    return null;
  };

  return (
   <ErrorBoundary>
    <div className="flex h-full w-full flex-col overflow-hidden" style={{ background: "var(--bg-primary)" }}>
      <a href="#canvas-workspace" className="skip-link">Skip to canvas</a>
      <TopBar />
      {topBands.length > 0 && (
        <div className="dock-bands dock-bands--top">
          {topBands.map((id) => (
            <div className="dock-band" key={id}>
              <BandHead id={id} title={id === "templates" ? "Templates" : "Adjustments"} />
              <div className="dock-band-body scroll-thin">
                {id === "templates" ? (
                  <TemplatesContent />
                ) : (
                  <>
                    <AdjustmentsContent />
                    <div className="panel-footer">
                      <SurfaceColorPicker />
                    </div>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {renderColumn("left")}
        <CanvasArea footer={footer} />
        {renderColumn("right")}
        {mobile && (
          <DraggablePanel title="Align" side="left" open={alignOpen} onClose={() => setAlignOpen(false)}>
            <ArrangeRow />
          </DraggablePanel>
        )}
      </div>
      {mobile && (
        <MobileBar
          adjustmentsOpen={adjustmentsOpen}
          setAdjustmentsOpen={setAdjustmentsOpen}
          alignOpen={alignOpen}
          setAlignOpen={setAlignOpen}
        />
      )}
      {floatIds.map((id) => renderFloat(id))}

      <ToastHost />
    </div>
   </ErrorBoundary>
  );
}
