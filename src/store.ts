import { create } from "zustand";
import type { DocumentSettings, FilterEffect, Layer, SvgDocument, Tool } from "./types";
import { createDocument, createLayer } from "./lib/defaults";

interface Snapshot { document: SvgDocument; selectedId: string | null; }
interface StudioState {
  document: SvgDocument;
  selectedId: string | null;
  tool: Tool;
  zoom: number;
  pan: { x: number; y: number };
  past: Snapshot[];
  future: Snapshot[];
  filePath: string | null;
  dirty: boolean;
  setTool: (tool: Tool) => void;
  select: (id: string | null) => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  updateSettings: (patch: Partial<DocumentSettings>) => void;
  addLayer: (layer: Layer) => void;
  updateLayer: (id: string, patch: Partial<Layer>, commit?: boolean) => void;
  removeLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;
  moveLayer: (id: string, direction: -1 | 1) => void;
  addEffect: (layerId: string, effect: FilterEffect) => void;
  updateEffect: (layerId: string, effectId: string, patch: Partial<FilterEffect>) => void;
  removeEffect: (layerId: string, effectId: string) => void;
  undo: () => void;
  redo: () => void;
  newDocument: () => void;
  loadDocument: (document: SvgDocument, filePath?: string | null) => void;
  markSaved: (filePath?: string | null) => void;
}

const clone = <T,>(value: T): T => structuredClone(value);
const initialDocument = (() => {
  try { const saved = localStorage.getItem("svg-create.autosave"); return saved ? JSON.parse(saved) as SvgDocument : createDocument(); }
  catch { return createDocument(); }
})();

function persist(document: SvgDocument) {
  try { localStorage.setItem("svg-create.autosave", JSON.stringify(document)); } catch { /* private mode */ }
}

export const useStudio = create<StudioState>((set) => {
  const mutate = (recipe: (document: SvgDocument) => SvgDocument, commit = true) => set((state) => {
    const document = recipe(clone(state.document));
    persist(document);
    return { document, dirty: true, ...(commit ? { past: [...state.past.slice(-59), { document: clone(state.document), selectedId: state.selectedId }], future: [] } : {}) };
  });
  return {
    document: initialDocument, selectedId: initialDocument.layers[0]?.id ?? null, tool: "select", zoom: .78, pan: { x: 0, y: 0 }, past: [], future: [], filePath: null, dirty: false,
    setTool: (tool) => set({ tool }), select: (selectedId) => set({ selectedId }),
    setZoom: (zoom) => set({ zoom: Math.max(.1, Math.min(4, zoom)) }), setPan: (pan) => set({ pan }),
    updateSettings: (patch) => mutate((document) => ({ ...document, settings: { ...document.settings, ...patch } })),
    addLayer: (layer) => { mutate((document) => ({ ...document, layers: [layer, ...document.layers] })); set({ selectedId: layer.id, tool: "select" }); },
    updateLayer: (id, patch, commit = true) => mutate((document) => ({ ...document, layers: document.layers.map((layer) => layer.id === id ? { ...layer, ...patch } : layer) }), commit),
    removeLayer: (id) => { mutate((document) => ({ ...document, layers: document.layers.filter((layer) => layer.id !== id) })); set((state) => ({ selectedId: state.document.layers[0]?.id ?? null })); },
    duplicateLayer: (id) => mutate((document) => { const index = document.layers.findIndex((layer) => layer.id === id); if (index < 0) return document; const copy = createLayer(document.layers[index].type, { ...clone(document.layers[index]), id: crypto.randomUUID(), name: `${document.layers[index].name} copy`, x: document.layers[index].x + 24, y: document.layers[index].y + 24 }); document.layers.splice(index, 0, copy); set({ selectedId: copy.id }); return document; }),
    moveLayer: (id, direction) => mutate((document) => { const index = document.layers.findIndex((layer) => layer.id === id); const target = index + direction; if (index >= 0 && target >= 0 && target < document.layers.length) [document.layers[index], document.layers[target]] = [document.layers[target], document.layers[index]]; return document; }),
    addEffect: (layerId, effect) => mutate((document) => ({ ...document, layers: document.layers.map((layer) => layer.id === layerId ? { ...layer, filters: [...layer.filters, effect] } : layer) })),
    updateEffect: (layerId, effectId, patch) => mutate((document) => ({ ...document, layers: document.layers.map((layer) => layer.id === layerId ? { ...layer, filters: layer.filters.map((effect) => effect.id === effectId ? { ...effect, ...patch } : effect) } : layer) })),
    removeEffect: (layerId, effectId) => mutate((document) => ({ ...document, layers: document.layers.map((layer) => layer.id === layerId ? { ...layer, filters: layer.filters.filter((effect) => effect.id !== effectId) } : layer) })),
    undo: () => set((state) => { const previous = state.past.at(-1); if (!previous) return state; persist(previous.document); return { document: clone(previous.document), selectedId: previous.selectedId, past: state.past.slice(0, -1), future: [{ document: clone(state.document), selectedId: state.selectedId }, ...state.future], dirty: true }; }),
    redo: () => set((state) => { const next = state.future[0]; if (!next) return state; persist(next.document); return { document: clone(next.document), selectedId: next.selectedId, past: [...state.past, { document: clone(state.document), selectedId: state.selectedId }], future: state.future.slice(1), dirty: true }; }),
    newDocument: () => { const document = createDocument(); persist(document); set({ document, selectedId: document.layers[0]?.id ?? null, filePath: null, dirty: false, past: [], future: [] }); },
    loadDocument: (document, filePath = null) => { persist(document); set({ document, selectedId: document.layers[0]?.id ?? null, filePath, dirty: false, past: [], future: [] }); },
    markSaved: (filePath) => set((state) => ({ dirty: false, filePath: filePath === undefined ? state.filePath : filePath })),
  };
});
