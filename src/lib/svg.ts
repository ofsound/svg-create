import type { FilterEffect, Layer, Paint, SvgDocument } from "../types";
import { radialPoints } from "./geometry";

const esc = (value: string) => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const n = (value: number) => Number.isFinite(value) ? Number(value.toFixed(3)) : 0;

export function paintId(layerId: string, target: "fill" | "stroke") { return `${layerId}-${target}-paint`; }
export function filterId(layerId: string) { return `${layerId}-filter`; }

export function paintValue(paint: Paint, id: string) {
  if (paint.type === "none") return "none";
  if (paint.type === "solid") return paint.color;
  return `url(#${id})`;
}

export function paintDefinition(paint: Paint, id: string) {
  if (paint.type === "linear") {
    const radians = paint.angle * Math.PI / 180;
    const x = 50 + Math.cos(radians) * 50;
    const y = 50 + Math.sin(radians) * 50;
    return `<linearGradient id="${id}" x1="${n(100 - x)}%" y1="${n(100 - y)}%" x2="${n(x)}%" y2="${n(y)}%">${paint.stops.map((stop) => `<stop offset="${n(stop.offset * 100)}%" stop-color="${esc(stop.color)}" stop-opacity="${n(stop.opacity)}"/>`).join("")}</linearGradient>`;
  }
  if (paint.type === "radial") return `<radialGradient id="${id}">${paint.stops.map((stop) => `<stop offset="${n(stop.offset * 100)}%" stop-color="${esc(stop.color)}" stop-opacity="${n(stop.opacity)}"/>`).join("")}</radialGradient>`;
  return "";
}

function effectMarkup(effect: FilterEffect, index: number) {
  const input = index === 0 ? "SourceGraphic" : `fx${index - 1}`;
  const result = `fx${index}`;
  const amount = Math.max(0, effect.amount);
  switch (effect.kind) {
    case "blur": return `<feGaussianBlur in="${input}" stdDeviation="${n(amount)}" result="${result}"/>`;
    case "shadow": return `<feDropShadow in="${input}" dx="${n(effect.secondary)}" dy="${n(effect.secondary)}" stdDeviation="${n(amount / 3)}" flood-color="${esc(effect.color)}" flood-opacity="0.7" result="${result}"/>`;
    case "noise": return `<feTurbulence type="fractalNoise" baseFrequency="${n(.006 + amount / 1600)}" numOctaves="${Math.max(1, Math.round(effect.secondary / 3))}" seed="4" result="noise${index}"/><feBlend in="${input}" in2="noise${index}" mode="${esc(effect.blendMode)}" result="${result}"/>`;
    case "displace": return `<feTurbulence type="fractalNoise" baseFrequency="${n(.004 + effect.secondary / 1000)}" numOctaves="2" seed="7" result="noise${index}"/><feDisplacementMap in="${input}" in2="noise${index}" scale="${n(amount)}" xChannelSelector="R" yChannelSelector="B" result="${result}"/>`;
    case "duotone": return `<feColorMatrix in="${input}" type="matrix" values="0.55 0.15 0.1 0 0.08  0.1 0.35 0.15 0 0.02  0.15 0.05 0.55 0 0.15  0 0 0 1 0" result="${result}"/>`;
    case "posterize": { const levels = Math.max(2, Math.round(amount / 10)); const table = Array.from({ length: levels }, (_, i) => n(i / (levels - 1))).join(" "); return `<feComponentTransfer in="${input}" result="${result}"><feFuncR type="discrete" tableValues="${table}"/><feFuncG type="discrete" tableValues="${table}"/><feFuncB type="discrete" tableValues="${table}"/></feComponentTransfer>`; }
    case "blend": return `<feFlood flood-color="${esc(effect.color)}" flood-opacity="${n(Math.min(1, amount / 100))}" result="wash${index}"/><feBlend in="${input}" in2="wash${index}" mode="${esc(effect.blendMode)}" result="${result}"/>`;
    case "composite": return `<feComposite in="${input}" in2="SourceGraphic" operator="arithmetic" k1="0" k2="1" k3="${n(amount / 100)}" k4="0" result="${result}"/>`;
    case "morphology": return `<feMorphology in="${input}" operator="${effect.secondary < 0 ? "erode" : "dilate"}" radius="${n(amount / 8)}" result="${result}"/>`;
    case "offset": return `<feOffset in="${input}" dx="${n(amount)}" dy="${n(effect.secondary)}" result="${result}"/>`;
    case "flood": return `<feFlood flood-color="${esc(effect.color)}" flood-opacity="${n(Math.min(1, amount / 100))}" result="flood${index}"/><feComposite in="flood${index}" in2="${input}" operator="in" result="${result}"/>`;
    case "convolve": return `<feConvolveMatrix in="${input}" order="3" kernelMatrix="0 ${n(-amount / 25)} 0 ${n(-amount / 25)} ${n(1 + amount * .16)} ${n(-amount / 25)} 0 ${n(-amount / 25)} 0" preserveAlpha="true" result="${result}"/>`;
    case "diffuse": return `<feDiffuseLighting in="SourceAlpha" surfaceScale="${n(amount / 4)}" diffuseConstant="1" lighting-color="${esc(effect.color)}" result="light${index}"><feDistantLight azimuth="${n(effect.secondary * 4)}" elevation="55"/></feDiffuseLighting><feComposite in="light${index}" in2="${input}" operator="in" result="lit${index}"/><feBlend in="${input}" in2="lit${index}" mode="multiply" result="${result}"/>`;
    case "specular": return `<feSpecularLighting in="SourceAlpha" surfaceScale="${n(amount / 4)}" specularConstant="1" specularExponent="${n(Math.max(1, effect.secondary))}" lighting-color="${esc(effect.color)}" result="light${index}"><fePointLight x="-5000" y="-10000" z="20000"/></feSpecularLighting><feComposite in="light${index}" in2="SourceAlpha" operator="in" result="spec${index}"/><feComposite in="${input}" in2="spec${index}" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="${result}"/>`;
    case "tile": return `<feTile in="${input}" x="0" y="0" width="${n(Math.max(8, amount * 2))}" height="${n(Math.max(8, amount * 2))}" result="${result}"/>`;
    case "image": return `<feImage href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Cpath fill='${encodeURIComponent(effect.color)}' d='M0 0h12v12H0zm12 12h12v12H12z'/%3E%3C/svg%3E" preserveAspectRatio="none" result="image${index}"/><feTile in="image${index}" result="tile${index}"/><feComposite in="tile${index}" in2="${input}" operator="in" result="${result}"/>`;
    case "merge": return `<feMerge result="${result}"><feMergeNode in="${input}"/><feMergeNode in="SourceGraphic"/></feMerge>`;
  }
}

export function filterDefinition(layer: Layer) {
  const effects = layer.filters.filter((effect) => effect.enabled);
  if (!effects.length) return "";
  return `<filter id="${filterId(layer.id)}" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">${effects.map(effectMarkup).join("")}</filter>`;
}

export function layerShape(layer: Layer) {
  const common = `fill="${paintValue(layer.fill, paintId(layer.id, "fill"))}" fill-opacity="${n(layer.fill.opacity)}" stroke="${paintValue(layer.stroke, paintId(layer.id, "stroke"))}" stroke-opacity="${n(layer.stroke.opacity)}" stroke-width="${n(layer.strokeWidth)}" vector-effect="non-scaling-stroke"`;
  switch (layer.type) {
    case "rect": return `<rect width="${n(layer.width)}" height="${n(layer.height)}" rx="${n(Math.min(layer.width, layer.height) * .06)}" ${common}/>`;
    case "ellipse": return `<ellipse cx="${n(layer.width / 2)}" cy="${n(layer.height / 2)}" rx="${n(layer.width / 2)}" ry="${n(layer.height / 2)}" ${common}/>`;
    case "line": return `<line x1="0" y1="0" x2="${n(layer.width)}" y2="${n(layer.height)}" ${common}/>`;
    case "polygon": return `<polygon points="${radialPoints(layer.sides, layer.width, layer.height)}" ${common}/>`;
    case "star": return `<polygon points="${radialPoints(layer.sides, layer.width, layer.height, layer.innerRadius)}" ${common}/>`;
    case "path": return `<path d="${esc(layer.pathData)}" ${common} stroke-linecap="round" stroke-linejoin="round"/>`;
    case "text": return `<text x="0" y="${n(layer.fontSize)}" font-family="${esc(layer.fontFamily)}" font-size="${n(layer.fontSize)}" font-weight="700" letter-spacing="-0.035em" ${common}>${esc(layer.text)}</text>`;
    case "raw": return layer.rawSvg ?? "";
  }
}

export function serializeSvg(doc: SvgDocument) {
  const { settings, layers } = doc;
  const defs = layers.map((layer) => paintDefinition(layer.fill, paintId(layer.id, "fill")) + paintDefinition(layer.stroke, paintId(layer.id, "stroke")) + filterDefinition(layer)).join("");
  const body = [...layers].reverse().filter((layer) => layer.visible).map((layer) => `<g id="${esc(layer.id)}" data-name="${esc(layer.name)}" opacity="${n(layer.opacity)}" style="mix-blend-mode:${esc(layer.blendMode)}" transform="translate(${n(layer.x)} ${n(layer.y)}) rotate(${n(layer.rotation)} ${n(layer.width / 2)} ${n(layer.height / 2)})"${layer.filters.some((effect) => effect.enabled) ? ` filter="url(#${filterId(layer.id)})"` : ""}>${layerShape(layer)}</g>`).join("\n  ");
  const background = settings.transparent ? "" : `<rect width="100%" height="100%" fill="${esc(settings.background)}"/>`;
  const metadata = esc(JSON.stringify(doc));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${settings.width}" height="${settings.height}" viewBox="0 0 ${settings.width} ${settings.height}">\n  <title>${esc(settings.name)}</title>\n  <metadata id="svg-create-document">${metadata}</metadata>\n  <defs>${defs}</defs>\n  ${background}\n  ${body}\n</svg>`;
}

export function parseSvgDocument(markup: string): SvgDocument | null {
  const xml = new DOMParser().parseFromString(markup, "image/svg+xml");
  const metadata = xml.querySelector("metadata#svg-create-document")?.textContent;
  if (!metadata) return null;
  try {
    const document = JSON.parse(metadata) as SvgDocument;
    if (document.version !== 1 || !Array.isArray(document.layers)) return null;
    document.layers = document.layers.map((layer) => layer.type === "raw" && layer.rawSvg
      ? { ...layer, rawSvg: sanitizeImportedSvg(`<svg xmlns="http://www.w3.org/2000/svg">${layer.rawSvg}</svg>`).inner }
      : layer);
    return document;
  } catch { return null; }
}

export function sanitizeImportedSvg(markup: string) {
  const parser = new DOMParser();
  const xml = parser.parseFromString(markup, "image/svg+xml");
  const svg = xml.documentElement;
  if (svg.tagName.toLowerCase() !== "svg" || xml.querySelector("parsererror")) throw new Error("This file is not valid SVG.");
  svg.querySelectorAll("script, foreignObject").forEach((node) => node.remove());
  svg.querySelectorAll("*").forEach((node) => {
    [...node.attributes].forEach((attr) => {
      const value = attr.value.trim().toLowerCase();
      if (attr.name.toLowerCase().startsWith("on") || ((attr.name === "href" || attr.name.endsWith(":href")) && !value.startsWith("#") && !value.startsWith("data:image/"))) node.removeAttribute(attr.name);
    });
  });
  return { inner: svg.innerHTML, width: Number(svg.getAttribute("width")) || 800, height: Number(svg.getAttribute("height")) || 600 };
}
