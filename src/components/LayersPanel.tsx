import { ChevronDown, ChevronUp, Copy, Eye, EyeOff, GripVertical, Lock, Trash2, Unlock } from "lucide-react";
import { useStudio } from "../store";

const typeGlyph: Record<string, string> = { rect: "▭", ellipse: "●", line: "╱", polygon: "⬡", star: "✦", path: "〰", text: "T", raw: "◇" };

export function LayersPanel() {
  const layers = useStudio((state) => state.document.layers);
  const selectedId = useStudio((state) => state.selectedId);
  const { select, updateLayer, removeLayer, duplicateLayer, moveLayer } = useStudio.getState();
  return <section className="panel-section layers-section">
    <div className="section-heading"><div><span className="eyebrow">STRUCTURE</span><h2>Layers</h2></div><span className="count-pill">{layers.length}</span></div>
    <div className="layer-list">
      {layers.map((layer, index) => <div key={layer.id} className={selectedId === layer.id ? "layer-row selected" : "layer-row"} onClick={() => select(layer.id)}>
        <GripVertical className="grip" size={14}/><div className="layer-thumb">{typeGlyph[layer.type]}</div>
        <div className="layer-copy"><strong>{layer.name}</strong><span>{layer.type} · {Math.round(layer.opacity * 100)}%</span></div>
        <button onClick={(event) => { event.stopPropagation(); updateLayer(layer.id, { visible: !layer.visible }); }} aria-label={layer.visible ? "Hide layer" : "Show layer"}>{layer.visible ? <Eye size={14}/> : <EyeOff size={14}/>}</button>
        <button onClick={(event) => { event.stopPropagation(); updateLayer(layer.id, { locked: !layer.locked }); }} aria-label={layer.locked ? "Unlock layer" : "Lock layer"}>{layer.locked ? <Lock size={14}/> : <Unlock size={14}/>}</button>
        {selectedId === layer.id && <div className="layer-actions">
          <button disabled={index === 0} onClick={() => moveLayer(layer.id, -1)} title="Move up"><ChevronUp size={13}/></button>
          <button disabled={index === layers.length - 1} onClick={() => moveLayer(layer.id, 1)} title="Move down"><ChevronDown size={13}/></button>
          <button onClick={() => duplicateLayer(layer.id)} title="Duplicate"><Copy size={13}/></button>
          <button onClick={() => removeLayer(layer.id)} title="Delete"><Trash2 size={13}/></button>
        </div>}
      </div>)}
    </div>
  </section>;
}
