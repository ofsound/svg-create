import { Plus, X } from "lucide-react";
import { createEffect } from "../lib/defaults";
import { useStudio } from "../store";
import type { FillType, FilterKind, Layer, Paint } from "../types";

function Field({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (value: number) => void; step?: number }) {
  return <label className="field"><span>{label}</span><input type="number" value={Number(value.toFixed(2))} step={step} onChange={(event) => onChange(Number(event.target.value))}/></label>;
}

function PaintEditor({ label, paint, onChange }: { label: string; paint: Paint; onChange: (paint: Paint) => void }) {
  const types: { id: FillType; label: string }[] = [{ id: "solid", label: "Solid" }, { id: "linear", label: "Linear" }, { id: "radial", label: "Radial" }, { id: "none", label: "None" }];
  return <div className="paint-editor">
    <div className="subheading"><span>{label}</span>{paint.type !== "none" && <span>{Math.round(paint.opacity * 100)}%</span>}</div>
    <div className="segmented small">{types.map((type) => <button key={type.id} className={paint.type === type.id ? "active" : ""} onClick={() => onChange({ ...paint, type: type.id })}>{type.label}</button>)}</div>
    {paint.type !== "none" && <>
      <div className="color-row"><input type="color" value={paint.color} onChange={(event) => onChange({ ...paint, color: event.target.value, stops: paint.stops.map((stop, index) => index === 0 ? { ...stop, color: event.target.value } : stop) })}/><input value={paint.color} onChange={(event) => onChange({ ...paint, color: event.target.value })}/></div>
      {paint.type !== "solid" && <div className="gradient-line">{paint.stops.map((stop, index) => <label key={stop.id} className="gradient-stop" style={{ left: `${stop.offset * 100}%` }}><input type="color" value={stop.color} onChange={(event) => onChange({ ...paint, stops: paint.stops.map((candidate, i) => i === index ? { ...candidate, color: event.target.value } : candidate) })}/></label>)}</div>}
      <label className="slider-field"><span>Opacity</span><input type="range" min="0" max="1" step=".01" value={paint.opacity} onChange={(event) => onChange({ ...paint, opacity: Number(event.target.value) })}/></label>
    </>}
  </div>;
}

const filters: { id: FilterKind; label: string; tag: string }[] = [
  { id: "blur", label: "Gaussian blur", tag: "feGaussianBlur" }, { id: "shadow", label: "Drop shadow", tag: "feDropShadow" },
  { id: "noise", label: "Turbulence grain", tag: "feTurbulence" }, { id: "displace", label: "Displacement", tag: "feDisplacementMap" },
  { id: "duotone", label: "Color matrix", tag: "feColorMatrix" }, { id: "posterize", label: "Posterize", tag: "feComponentTransfer" },
  { id: "blend", label: "Blend color", tag: "feBlend" }, { id: "composite", label: "Composite", tag: "feComposite" },
  { id: "morphology", label: "Erode / dilate", tag: "feMorphology" }, { id: "offset", label: "Offset", tag: "feOffset" },
  { id: "flood", label: "Flood fill", tag: "feFlood" }, { id: "convolve", label: "Sharpen / edge", tag: "feConvolveMatrix" },
  { id: "diffuse", label: "Diffuse lighting", tag: "feDiffuseLighting" }, { id: "specular", label: "Specular lighting", tag: "feSpecularLighting" },
  { id: "tile", label: "Tile", tag: "feTile" }, { id: "image", label: "Image texture", tag: "feImage" }, { id: "merge", label: "Merge source", tag: "feMerge" },
];

function Effects({ layer }: { layer: Layer }) {
  const { addEffect, updateEffect, removeEffect } = useStudio.getState();
  return <div className="effects">
    <div className="section-heading compact"><div><span className="eyebrow">SVG PIPELINE</span><h2>Effects</h2></div><span className="count-pill coral">{layer.filters.length}</span></div>
    {layer.filters.map((effect, index) => <div className="effect-card" key={effect.id}>
      <div className="effect-head"><span className="effect-index">{index + 1}</span><button className={effect.enabled ? "effect-name" : "effect-name muted"} onClick={() => updateEffect(layer.id, effect.id, { enabled: !effect.enabled })}>{effect.name}</button><button onClick={() => removeEffect(layer.id, effect.id)} aria-label="Remove effect"><X size={14}/></button></div>
      <label className="slider-field"><span>Amount</span><input type="range" min="0" max="100" value={effect.amount} onChange={(event) => updateEffect(layer.id, effect.id, { amount: Number(event.target.value) })}/><output>{Math.round(effect.amount)}</output></label>
      <label className="slider-field"><span>Detail</span><input type="range" min="-20" max="40" value={effect.secondary} onChange={(event) => updateEffect(layer.id, effect.id, { secondary: Number(event.target.value) })}/><output>{Math.round(effect.secondary)}</output></label>
      {(["shadow","blend","flood","diffuse","specular"] as FilterKind[]).includes(effect.kind) && <div className="color-row tight"><input type="color" value={effect.color} onChange={(event) => updateEffect(layer.id, effect.id, { color: event.target.value })}/><span>{effect.color}</span></div>}
    </div>)}
    <div className="effect-picker"><select defaultValue="" onChange={(event) => { if (event.target.value) { addEffect(layer.id, createEffect(event.target.value as FilterKind)); event.target.value = ""; } }}><option value="" disabled>Add SVG filter primitive…</option>{filters.map((filter) => <option value={filter.id} key={filter.id}>{filter.label} · &lt;{filter.tag}&gt;</option>)}</select><Plus size={14}/></div>
  </div>;
}

export function Inspector() {
  const selectedId = useStudio((state) => state.selectedId);
  const layer = useStudio((state) => state.document.layers.find((candidate) => candidate.id === selectedId));
  const updateLayer = useStudio((state) => state.updateLayer);
  if (!layer) return <aside className="inspector empty-inspector"><div><span className="eyebrow">INSPECTOR</span><h2>Nothing selected</h2><p>Select a layer or draw a shape to edit its geometry, paint, and SVG filter stack.</p></div></aside>;
  const update = (patch: Partial<Layer>) => updateLayer(layer.id, patch);
  return <aside className="inspector">
    <section className="panel-section"><span className="eyebrow">INSPECTOR</span><input className="layer-title-input" value={layer.name} onChange={(event) => update({ name: event.target.value })}/>
      <div className="field-grid"><Field label="X" value={layer.x} onChange={(x) => update({ x })}/><Field label="Y" value={layer.y} onChange={(y) => update({ y })}/><Field label="W" value={layer.width} onChange={(width) => update({ width: Math.max(1, width) })}/><Field label="H" value={layer.height} onChange={(height) => update({ height: Math.max(1, height) })}/><Field label="Rotate" value={layer.rotation} onChange={(rotation) => update({ rotation })}/><Field label="Stroke" value={layer.strokeWidth} onChange={(strokeWidth) => update({ strokeWidth: Math.max(0, strokeWidth) })}/></div>
      {layer.type === "text" && <><label className="text-field"><span>Text</span><textarea value={layer.text} onChange={(event) => update({ text: event.target.value })}/></label><div className="field-grid"><Field label="Size" value={layer.fontSize} onChange={(fontSize) => update({ fontSize })}/></div></>}
      {(layer.type === "polygon" || layer.type === "star") && <div className="field-grid"><Field label="Points" value={layer.sides} onChange={(sides) => update({ sides: Math.max(3, Math.round(sides)) })}/>{layer.type === "star" && <Field label="Inner" value={layer.innerRadius} step={.05} onChange={(innerRadius) => update({ innerRadius: Math.max(.05, Math.min(.95, innerRadius)) })}/>}</div>}
      <label className="slider-field"><span>Layer opacity</span><input type="range" min="0" max="1" step=".01" value={layer.opacity} onChange={(event) => update({ opacity: Number(event.target.value) })}/><output>{Math.round(layer.opacity * 100)}%</output></label>
      <label className="select-field"><span>Blend mode</span><select value={layer.blendMode} onChange={(event) => update({ blendMode: event.target.value })}>{["normal","multiply","screen","overlay","darken","lighten","color-dodge","color-burn","hard-light","soft-light","difference","exclusion","hue","saturation","color","luminosity"].map((mode) => <option key={mode}>{mode}</option>)}</select></label>
    </section>
    <section className="panel-section"><PaintEditor label="Fill" paint={layer.fill} onChange={(fill) => update({ fill })}/><PaintEditor label="Stroke" paint={layer.stroke} onChange={(stroke) => update({ stroke })}/></section>
    <section className="panel-section"><Effects layer={layer}/></section>
  </aside>;
}
