import { useRef, useState } from "react";
import { createLayer } from "../lib/defaults";
import { clientToSvg, smoothPath, snap } from "../lib/geometry";
import { filterDefinition, filterId, layerShape, paintDefinition, paintId } from "../lib/svg";
import { useStudio } from "../store";
import type { Layer, Point, ShapeType } from "../types";

type Interaction = { mode: "draw"; start: Point; points: Point[] } | { mode: "move"; start: Point; layer: Layer; historyCommitted: boolean } | { mode: "pan"; start: Point; pan: Point };

function LayerView({ layer, selected, onPointerDown }: { layer: Layer; selected: boolean; onPointerDown: (event: React.PointerEvent, layer: Layer) => void }) {
  if (!layer.visible) return null;
  const defs = paintDefinition(layer.fill, paintId(layer.id, "fill")) + paintDefinition(layer.stroke, paintId(layer.id, "stroke")) + filterDefinition(layer);
  return <g data-layer={layer.id} opacity={layer.opacity} style={{ mixBlendMode: layer.blendMode as React.CSSProperties["mixBlendMode"] }} transform={`translate(${layer.x} ${layer.y}) rotate(${layer.rotation} ${layer.width / 2} ${layer.height / 2})`} filter={layer.filters.some((effect) => effect.enabled) ? `url(#${filterId(layer.id)})` : undefined} onPointerDown={(event) => onPointerDown(event, layer)}>
    <defs dangerouslySetInnerHTML={{ __html: defs }}/>
    <g dangerouslySetInnerHTML={{ __html: layerShape(layer) }}/>
    {selected && !layer.locked && <g className="selection-box" filter="none">
      <rect x={-6} y={-6} width={Math.max(12, layer.width + 12)} height={Math.max(12, layer.height + 12)} />
      {[[0,0],[layer.width,0],[layer.width,layer.height],[0,layer.height]].map(([x,y], index) => <circle key={index} cx={x} cy={y} r={6}/>) }
    </g>}
  </g>;
}

export function Canvas() {
  const svgRef = useRef<SVGSVGElement>(null);
  const document = useStudio((state) => state.document);
  const selectedId = useStudio((state) => state.selectedId);
  const tool = useStudio((state) => state.tool);
  const zoom = useStudio((state) => state.zoom);
  const pan = useStudio((state) => state.pan);
  const select = useStudio((state) => state.select);
  const addLayer = useStudio((state) => state.addLayer);
  const updateLayer = useStudio((state) => state.updateLayer);
  const setPan = useStudio((state) => state.setPan);
  const [interaction, setInteraction] = useState<Interaction | null>(null);
  const [draft, setDraft] = useState<Layer | null>(null);
  const { settings, layers } = document;
  const canvasWidth = settings.width * zoom;
  const canvasHeight = settings.height * zoom;

  const pointFromEvent = (event: React.PointerEvent) => {
    const raw = clientToSvg(svgRef.current!, event.clientX, event.clientY);
    let point = { x: snap(raw.x, settings.gridSize, settings.snapToGrid && !event.altKey), y: snap(raw.y, settings.gridSize, settings.snapToGrid && !event.altKey) };
    if (settings.snapToObjects && !event.altKey) {
      const threshold = 9 / zoom;
      const xGuides = layers.flatMap((layer) => [layer.x, layer.x + layer.width / 2, layer.x + layer.width]);
      const yGuides = layers.flatMap((layer) => [layer.y, layer.y + layer.height / 2, layer.y + layer.height]);
      const nearX = xGuides.reduce<number | null>((best, guide) => Math.abs(guide - raw.x) < threshold && (best === null || Math.abs(guide - raw.x) < Math.abs(best - raw.x)) ? guide : best, null);
      const nearY = yGuides.reduce<number | null>((best, guide) => Math.abs(guide - raw.y) < threshold && (best === null || Math.abs(guide - raw.y) < Math.abs(best - raw.y)) ? guide : best, null);
      point = { x: nearX ?? point.x, y: nearY ?? point.y };
    }
    return point;
  };

  const beginLayer = (point: Point) => {
    const typeMap: Partial<Record<typeof tool, ShapeType>> = { rectangle: "rect", ellipse: "ellipse", line: "line", polygon: "polygon", star: "star", text: "text", pen: "path", pencil: "path" };
    const type = typeMap[tool];
    if (!type) return null;
    const lineStyle = type === "line" || type === "path" ? {
      fill: { ...createLayer(type).fill, type: "none" as const },
      stroke: { ...createLayer(type).stroke, type: "solid" as const, color: "#171511" },
    } : {};
    const layer = createLayer(type, { x: point.x, y: point.y, width: type === "text" ? 480 : 1, height: type === "text" ? 90 : 1, pathData: type === "path" ? "M 0 0" : "", points: [{ x: 0, y: 0 }], ...lineStyle });
    return layer;
  };

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 && event.button !== 1) return;
    const raw = clientToSvg(svgRef.current!, event.clientX, event.clientY);
    if (tool === "hand" || event.button === 1) {
      setInteraction({ mode: "pan", start: { x: event.clientX, y: event.clientY }, pan });
      event.currentTarget.setPointerCapture(event.pointerId); return;
    }
    const point = pointFromEvent(event);
    const layer = beginLayer(point);
    if (layer) {
      setDraft(layer); setInteraction({ mode: "draw", start: point, points: [point] }); select(null);
      event.currentTarget.setPointerCapture(event.pointerId); return;
    }
    if (tool === "select" || tool === "node") select(null);
    void raw;
  };

  const onLayerPointerDown = (event: React.PointerEvent, layer: Layer) => {
    if (tool !== "select" && tool !== "node") return;
    event.stopPropagation(); select(layer.id);
    if (!layer.locked && tool === "select") {
      const point = pointFromEvent(event); setInteraction({ mode: "move", start: point, layer: structuredClone(layer), historyCommitted: false });
      svgRef.current?.setPointerCapture(event.pointerId);
    }
  };

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!interaction) return;
    if (interaction.mode === "pan") { setPan({ x: interaction.pan.x + event.clientX - interaction.start.x, y: interaction.pan.y + event.clientY - interaction.start.y }); return; }
    const point = pointFromEvent(event);
    if (interaction.mode === "move") {
      updateLayer(interaction.layer.id, { x: interaction.layer.x + point.x - interaction.start.x, y: interaction.layer.y + point.y - interaction.start.y }, !interaction.historyCommitted);
      if (!interaction.historyCommitted) setInteraction({ ...interaction, historyCommitted: true });
      return;
    }
    const dx = point.x - interaction.start.x;
    const dy = point.y - interaction.start.y;
    const nextPoints = tool === "pencil" || tool === "pen" ? [...interaction.points, point] : interaction.points;
    setInteraction({ ...interaction, points: nextPoints });
    setDraft((current) => current ? {
      ...current,
      x: dx < 0 ? point.x : interaction.start.x,
      y: dy < 0 ? point.y : interaction.start.y,
      width: Math.max(1, Math.abs(dx)), height: Math.max(1, Math.abs(dy)),
      ...(current.type === "path" ? { x: interaction.start.x, y: interaction.start.y, width: Math.max(1, Math.abs(dx)), height: Math.max(1, Math.abs(dy)), points: nextPoints.map((p) => ({ x: p.x - interaction.start.x, y: p.y - interaction.start.y })), pathData: smoothPath(nextPoints.map((p) => ({ x: p.x - interaction.start.x, y: p.y - interaction.start.y })), tool === "pen" ? .05 : settings.smoothness / 100) } : {}),
    } : null);
  };

  const endInteraction = () => {
    if (interaction?.mode === "draw" && draft && (draft.width > 3 || draft.height > 3 || draft.type === "text")) addLayer(draft);
    setDraft(null); setInteraction(null);
  };

  return <main className={tool === "hand" ? "canvas-shell panning" : "canvas-shell"} onWheel={(event) => { if (event.ctrlKey || event.metaKey) { event.preventDefault(); useStudio.getState().setZoom(zoom * (event.deltaY > 0 ? .9 : 1.1)); } }}>
    <div className="canvas-pan" style={{ transform: `translate(${pan.x}px, ${pan.y}px)`, width: canvasWidth, height: canvasHeight }}>
      <svg ref={svgRef} className="artboard" width={canvasWidth} height={canvasHeight} viewBox={`0 0 ${settings.width} ${settings.height}`} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endInteraction} onPointerCancel={endInteraction} aria-label="SVG artboard">
        <defs>
          <pattern id="small-grid" width={settings.gridSize} height={settings.gridSize} patternUnits="userSpaceOnUse"><path d={`M ${settings.gridSize} 0 L 0 0 0 ${settings.gridSize}`} fill="none" stroke="#171511" strokeOpacity=".08" strokeWidth="1"/></pattern>
          <pattern id="large-grid" width={settings.gridSize * 5} height={settings.gridSize * 5} patternUnits="userSpaceOnUse"><rect width={settings.gridSize * 5} height={settings.gridSize * 5} fill="url(#small-grid)"/><path d={`M ${settings.gridSize * 5} 0 L 0 0 0 ${settings.gridSize * 5}`} fill="none" stroke="#171511" strokeOpacity=".13" strokeWidth="1"/></pattern>
        </defs>
        {!settings.transparent && <rect width="100%" height="100%" fill={settings.background}/>} 
        {settings.transparent && <rect width="100%" height="100%" className="transparency"/>}
        {settings.showGrid && <rect width="100%" height="100%" fill="url(#large-grid)" pointerEvents="none"/>}
        {[...layers].reverse().map((layer) => <LayerView key={layer.id} layer={layer} selected={selectedId === layer.id} onPointerDown={onLayerPointerDown}/>) }
        {draft && <LayerView layer={draft} selected={false} onPointerDown={() => {}}/>}
      </svg>
    </div>
    <div className="canvas-hint">{settings.snapToGrid ? `Grid snap · ${settings.gridSize}px` : "Free drawing"}<span>⌥ bypass snap</span></div>
  </main>;
}
