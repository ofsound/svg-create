import type { FilterEffect, Layer, Paint, ShapeType, SvgDocument } from "../types";
import { makeId } from "./id";

export const defaultPaint = (color = "#ff5f38"): Paint => ({
  type: "solid", color, opacity: 1, angle: 45,
  stops: [
    { id: makeId("stop"), offset: 0, color, opacity: 1 },
    { id: makeId("stop"), offset: 1, color: "#ffd166", opacity: 1 },
  ],
});

export const createLayer = (type: ShapeType, patch: Partial<Layer> = {}): Layer => ({
  id: makeId("layer"), name: type[0].toUpperCase() + type.slice(1), type,
  visible: true, locked: false, opacity: 1, blendMode: "normal",
  x: 160, y: 120, width: 240, height: 180, rotation: 0, points: [], pathData: "",
  text: "Type something", fontSize: 64, fontFamily: "Inter, sans-serif", sides: 6, innerRadius: .46,
  fill: defaultPaint(), stroke: { ...defaultPaint("#171511"), type: "none" }, strokeWidth: 3,
  filters: [], ...patch,
});

export const createEffect = (kind: FilterEffect["kind"]): FilterEffect => ({
  id: makeId("fx"), kind,
  name: ({ blur: "Gaussian blur", shadow: "Drop shadow", noise: "Turbulence grain", displace: "Displacement", duotone: "Color matrix", posterize: "Component transfer", blend: "Blend", composite: "Composite", morphology: "Morphology", offset: "Offset", flood: "Flood", convolve: "Convolve", diffuse: "Diffuse lighting", specular: "Specular lighting", tile: "Tile", image: "Image texture", merge: "Merge" })[kind],
  enabled: true, amount: kind === "blur" ? 8 : 24, secondary: 8, color: "#ff5f38", blendMode: "screen",
});

export const createDocument = (): SvgDocument => ({
  version: 1,
  settings: { name: "Wild Garden", width: 1200, height: 800, background: "#f2efe7", transparent: false, gridSize: 24, showGrid: true, snapToGrid: true, snapToObjects: true, smoothness: 54 },
  layers: [
    createLayer("ellipse", { name: "Sun bloom", x: 710, y: 118, width: 310, height: 310, fill: { ...defaultPaint("#ff5f38"), type: "radial" }, filters: [createEffect("noise"), createEffect("displace")] }),
    createLayer("star", { name: "Electric star", x: 330, y: 230, width: 390, height: 390, sides: 9, innerRadius: .58, rotation: -8, fill: { ...defaultPaint("#7756ff"), type: "linear" }, filters: [createEffect("shadow")] }),
    createLayer("text", { name: "Title", x: 116, y: 590, width: 900, height: 100, text: "SVG / CREATE", fontSize: 92, fill: defaultPaint("#171511") }),
  ],
});
