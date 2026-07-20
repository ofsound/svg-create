import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Download, FilePlus2, FolderOpen, Grid3X3, History, Redo2, Save, Settings2, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import { Canvas } from "./components/Canvas";
import { Inspector } from "./components/Inspector";
import { LayersPanel } from "./components/LayersPanel";
import { Toolbar } from "./components/Toolbar";
import { createLayer } from "./lib/defaults";
import { parseSvgDocument, sanitizeImportedSvg, serializeSvg } from "./lib/svg";
import { useStudio } from "./store";
import type { SvgDocument, Tool } from "./types";

interface Version { id: string; savedAt: string; name: string; document: SvgDocument; }
const versionKey = "svg-create.versions";
const readVersions = (): Version[] => { try { return JSON.parse(localStorage.getItem(versionKey) ?? "[]") as Version[]; } catch { return []; } };
const download = (content: string, filename: string) => { const url = URL.createObjectURL(new Blob([content], { type: "image/svg+xml" })); const anchor = window.document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };

function loadMarkup(content: string, filePath: string | null = null) {
  const native = parseSvgDocument(content);
  if (native) { useStudio.getState().loadDocument(native, filePath); return; }
  const imported = sanitizeImportedSvg(content);
  const state = useStudio.getState();
  const document: SvgDocument = { version: 1, settings: { ...state.document.settings, name: filePath?.split(/[\\/]/).pop()?.replace(/\.svg$/i, "") ?? "Imported SVG", width: imported.width, height: imported.height }, layers: [createLayer("raw", { name: "Imported artwork", x: 0, y: 0, width: imported.width, height: imported.height, rawSvg: imported.inner })] };
  state.loadDocument(document, filePath);
}

export default function App() {
  const fileInput = useRef<HTMLInputElement>(null);
  const document = useStudio((state) => state.document);
  const { settings } = document;
  const zoom = useStudio((state) => state.zoom);
  const dirty = useStudio((state) => state.dirty);
  const past = useStudio((state) => state.past);
  const future = useStudio((state) => state.future);
  const filePath = useStudio((state) => state.filePath);
  const [versions, setVersions] = useState<Version[]>(readVersions);
  const [showVersions, setShowVersions] = useState(false);
  const [showDocument, setShowDocument] = useState(false);
  const updateSettings = useStudio((state) => state.updateSettings);

  const snapshot = () => {
    const version: Version = { id: crypto.randomUUID(), savedAt: new Date().toISOString(), name: document.settings.name, document: structuredClone(document) };
    const next = [version, ...versions].slice(0, 20); setVersions(next); localStorage.setItem(versionKey, JSON.stringify(next));
  };

  const save = async (saveAs = false) => {
    const content = serializeSvg(document);
    if (window.svgCreateElectron) {
      const result = await window.svgCreateElectron.saveSvg({ content, filePath, saveAs });
      if (!result.canceled) { snapshot(); useStudio.getState().markSaved(result.filePath); }
    } else { download(content, `${settings.name.replace(/[^a-z0-9-_]+/gi, "-") || "untitled"}.svg`); snapshot(); useStudio.getState().markSaved(); }
  };

  const open = async () => {
    if (window.svgCreateElectron) { const result = await window.svgCreateElectron.openSvg(); if (result) loadMarkup(result.content, result.filePath); }
    else fileInput.current?.click();
  };

  useEffect(() => { void window.svgCreateElectron?.setEdited(dirty); }, [dirty]);
  useEffect(() => {
    const keys: Partial<Record<string, Tool>> = { v: "select", a: "node", p: "pen", n: "pencil", l: "line", r: "rectangle", e: "ellipse", y: "polygon", s: "star", t: "text", h: "hand" };
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.matches("input, textarea, select")) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") { event.preventDefault(); event.shiftKey ? useStudio.getState().redo() : useStudio.getState().undo(); return; }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") { event.preventDefault(); void save(event.shiftKey); return; }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "o") { event.preventDefault(); void open(); return; }
      if (event.key === "Delete" || event.key === "Backspace") { const id = useStudio.getState().selectedId; if (id) useStudio.getState().removeLayer(id); return; }
      const tool = keys[event.key.toLowerCase()]; if (tool) useStudio.getState().setTool(tool);
    };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  });

  return <div className="app-shell">
    <header className="topbar">
      <div className="brand"><div className="brand-symbol"><span/><span/><span/></div><div><strong>SVG Create</strong><small>Native vector laboratory</small></div></div>
      <div className="file-actions">
        <button className="top-button" onClick={() => useStudio.getState().newDocument()} title="New"><FilePlus2 size={15}/></button>
        <button className="top-button" onClick={open} title="Open SVG"><FolderOpen size={15}/></button>
        <button className="top-button" onClick={() => void save()} title="Save SVG"><Save size={15}/></button>
        <span className="divider"/>
        <button className="top-button" onClick={() => useStudio.getState().undo()} disabled={!past.length} title="Undo"><Undo2 size={15}/></button>
        <button className="top-button" onClick={() => useStudio.getState().redo()} disabled={!future.length} title="Redo"><Redo2 size={15}/></button>
      </div>
      <div className="document-name"><input value={settings.name} onChange={(event) => updateSettings({ name: event.target.value })}/>{dirty ? <span className="dirty-dot" title="Unsaved changes"/> : <Check size={13}/>}</div>
      <div className="view-actions">
        <button className={settings.showGrid ? "top-button active" : "top-button"} onClick={() => updateSettings({ showGrid: !settings.showGrid })} title="Toggle grid"><Grid3X3 size={15}/></button>
        <div className="zoom-control"><button onClick={() => useStudio.getState().setZoom(zoom / 1.15)}><ZoomOut size={14}/></button><span>{Math.round(zoom * 100)}%</span><button onClick={() => useStudio.getState().setZoom(zoom * 1.15)}><ZoomIn size={14}/></button></div>
        <div className="popover-wrap"><button className="top-button labeled" onClick={() => setShowVersions(!showVersions)}><History size={14}/> Versions <ChevronDown size={12}/></button>{showVersions && <div className="popover versions-popover"><div className="popover-head"><strong>Saved versions</strong><button onClick={snapshot}>Save snapshot</button></div>{versions.length ? versions.map((version) => <button className="version-row" key={version.id} onClick={() => { useStudio.getState().loadDocument(version.document); setShowVersions(false); }}><span>{new Date(version.savedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span><strong>{new Date(version.savedAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</strong><small>{version.document.layers.length} layers</small></button>) : <p className="empty-copy">Versions are captured whenever you save.</p>}</div>}</div>
        <div className="popover-wrap"><button className="top-button" onClick={() => setShowDocument(!showDocument)} title="Document settings"><Settings2 size={15}/></button>{showDocument && <div className="popover document-popover"><strong>Document</strong><label>Width <input type="number" value={settings.width} onChange={(event) => updateSettings({ width: Math.max(1, Number(event.target.value)) })}/></label><label>Height <input type="number" value={settings.height} onChange={(event) => updateSettings({ height: Math.max(1, Number(event.target.value)) })}/></label><label>Background <input type="color" value={settings.background} onChange={(event) => updateSettings({ background: event.target.value })}/></label><label className="check-row"><input type="checkbox" checked={settings.transparent} onChange={(event) => updateSettings({ transparent: event.target.checked })}/> Transparent</label><label>Grid size <input type="number" value={settings.gridSize} onChange={(event) => updateSettings({ gridSize: Math.max(2, Number(event.target.value)) })}/></label><label className="check-row"><input type="checkbox" checked={settings.snapToGrid} onChange={(event) => updateSettings({ snapToGrid: event.target.checked })}/> Snap to grid</label><label className="check-row"><input type="checkbox" checked={settings.snapToObjects} onChange={(event) => updateSettings({ snapToObjects: event.target.checked })}/> Smart guides</label><label>Smoothing <input type="range" min="0" max="100" value={settings.smoothness} onChange={(event) => updateSettings({ smoothness: Number(event.target.value) })}/></label></div>}</div>
        <button className="export-button" onClick={() => void save(true)}><Download size={14}/> Export SVG</button>
      </div>
    </header>
    <div className="studio-layout"><Toolbar/><aside className="left-panel"><LayersPanel/><div className="native-note"><span>100% NATIVE</span><p>Every shape, gradient, and effect stays editable SVG.</p></div></aside><Canvas/><Inspector/></div>
    <footer className="statusbar"><span>{settings.width} × {settings.height}</span><span>SVG 2</span><span>{document.layers.length} layers</span><span className="status-accent">{settings.snapToGrid ? "SNAP ON" : "SNAP OFF"}</span><span className="status-spacer"/><span>{window.svgCreateElectron ? "Electron workspace" : "Browser autosave"}</span></footer>
    <input ref={fileInput} hidden type="file" accept=".svg,image/svg+xml" onChange={async (event) => { const file = event.target.files?.[0]; if (file) loadMarkup(await file.text()); event.target.value = ""; }}/>
  </div>;
}
