import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Folder, FolderOpen, Image as ImageIcon, Trash2 } from "lucide-react";
import { TEMPLATES } from "../../templates";
import { renderCanvasThumb, renderTemplateThumb, serialize } from "../../utils/canvas";
import { loadSavedDesign, loadTemplate } from "../../utils/actions";
import { deleteDesign, getDesigns, saveDesign } from "../../utils/storage";
import useStampStore from "../../store/useStampStore";

const cache = new Map();

// Built-in templates grouped in folders by their category.
const FOLDERS = [];
for (const tpl of TEMPLATES) {
  let folder = FOLDERS.find((f) => f.cat === tpl.cat);
  if (!folder) {
    folder = { cat: tpl.cat, items: [] };
    FOLDERS.push(folder);
  }
  folder.items.push(tpl);
}

/** Collapsible template folder: click the label to show or hide its cards. */
function TemplateFolder({ label, open, onToggle, children }) {
  return (
    <section className="template-folder" aria-label={label}>
      <button
        type="button"
        className={`fold-head ${open ? "is-open" : ""}`}
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className="section-heading">
          {open ? <FolderOpen size={12} aria-hidden /> : <Folder size={12} aria-hidden />}
          {label}
        </span>
        <span className="fold-meta">
          {open ? <ChevronUp size={13} aria-hidden /> : <ChevronDown size={13} aria-hidden />}
        </span>
      </button>
      {open && <div className="fold-body">{children}</div>}
    </section>
  );
}

export function useTemplateThumbs(list = TEMPLATES) {
  const [thumbs, setThumbs] = useState(() => Object.fromEntries(cache));

  useEffect(() => {
    let alive = true;
    const pending = list.filter((t) => !cache.has(t.id));
    if (!pending.length) return;
    (async () => {
      // CRITICAL: wait for fonts first, otherwise text is measured with
      // fallback metrics and every preview renders misaligned forever.
      try {
        if (document.fonts?.ready) {
          await Promise.race([
            document.fonts.ready,
            new Promise((r) => setTimeout(r, 2500)),
          ]);
        }
      } catch { /* continue anyway */ }
      for (const tpl of pending) {
        if (!alive) return;
        try {
          const url = await renderTemplateThumb(tpl);
          cache.set(tpl.id, url);
          if (alive) setThumbs((prev) => ({ ...prev, [tpl.id]: url }));
        } catch (e) {
          console.warn("thumb failed", tpl.id, e);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [list]);

  return thumbs;
}

/** A compact template card with a white paper preview. */
export function saveCurrentTemplate() {
  const store = useStampStore.getState();
  const canvas = store.canvas;
  if (!canvas) return;
  const json = serialize(canvas);
  if (!(json.objects || []).length) {
    store.toast("The canvas is empty — nothing to save", "info");
    return;
  }
  const name = (store.designName || "Untitled stamp").trim() || "Untitled stamp";
  const thumb = renderCanvasThumb(canvas, 150, canvas.backgroundColor || "#ffffff");
  const { persisted } = saveDesign({ name, json, thumb });
  store.touchDesigns();
  store.toast(
    persisted
      ? `Saved "${name}" as a template`
      : "Saved for this session only — browser storage is full or blocked",
    persisted ? "success" : "info"
  );
}

export function TemplateCard({ tpl, thumb, onClick, onDelete }) {
  return (
    <div
      className="template-card group relative overflow-hidden border"
      style={{ borderColor: "var(--border-soft)", background: "var(--bg-sunken)" }}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={`Use ${tpl.name} template`}
        title={tpl.name}
        className="block w-full"
      >
        <span
          className="template-paper grid aspect-square w-full place-items-center p-2"
        >
          {thumb ? (
            <img
              src={thumb}
              alt={tpl.name}
              className="h-full w-full object-contain transition-transform duration-150 group-hover:scale-[1.04]"
              loading="lazy"
            />
          ) : (
            <span
              className="h-2.5 w-2.5 animate-pulse"
              style={{ background: "var(--border)" }}
            />
          )}
        </span>
        <span className="template-card-label" title={tpl.name}>{tpl.name}</span>
      </button>

      {tpl.logo && (
        <span
          className="absolute left-0.5 top-0.5 grid h-5 w-5 place-items-center border"
          style={{
            background: "var(--bg-panel)",
            borderColor: "var(--accent)",
            color: "var(--accent)",
          }}
          title="Has a logo slot"
          aria-label="Template includes a logo slot"
        >
          <ImageIcon size={11} />
        </span>
      )}

      {onDelete && (
        <button
          type="button"
          className="template-delete"
          aria-label={`Delete ${tpl.name}`}
          title="Delete template"
          onClick={onDelete}
        >
          <Trash2 size={11} />
        </button>
      )}
    </div>
  );
}

export default function TemplateGallery() {
  const thumbs = useTemplateThumbs();
  const designVersion = useStampStore((s) => s.designVersion);
  const [saved, setSaved] = useState(() => getDesigns());
  const [closed, setClosed] = useState({});
  const toggleFolder = (key) => setClosed((prev) => ({ ...prev, [key]: !prev[key] }));

  useEffect(() => {
    setSaved(getDesigns());
  }, [designVersion]);

  const handleDelete = (id) => {
    setSaved(deleteDesign(id));
    useStampStore.getState().toast("Template deleted", "info");
  };

  return (
    <div className="template-gallery">

      {saved.length > 0 && (
        <TemplateFolder label="My templates" open={!closed.saved} onToggle={() => toggleFolder("saved")}>
          <div className="template-showcase">
            {saved.map((design) => (
              <TemplateCard
                key={design.id}
                tpl={design}
                thumb={design.thumb}
                onClick={() => loadSavedDesign(design)}
                onDelete={() => handleDelete(design.id)}
              />
            ))}
          </div>
        </TemplateFolder>
      )}

      {FOLDERS.map((folder) => (
        <TemplateFolder
          key={folder.cat}
          label={folder.cat}
          open={!closed[folder.cat]}
          onToggle={() => toggleFolder(folder.cat)}
        >
          <div className="template-showcase">
            {folder.items.map((tpl) => (
              <TemplateCard
                key={tpl.id}
                tpl={tpl}
                thumb={thumbs[tpl.id]}
                onClick={() => loadTemplate(tpl)}
              />
            ))}
          </div>
        </TemplateFolder>
      ))}
    </div>
  );
}
