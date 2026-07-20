import type { Point } from "../types";

export function snap(value: number, size: number, enabled: boolean) {
  return enabled ? Math.round(value / size) * size : value;
}

export function smoothPath(points: Point[], smoothing = 0.5) {
  if (points.length < 2) return "";
  if (points.length === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  const factor = Math.max(0, Math.min(1, smoothing));
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const current = points[i];
    const next = points[i + 1];
    const midX = current.x + (next.x - current.x) * factor * .5;
    const midY = current.y + (next.y - current.y) * factor * .5;
    d += ` Q ${current.x.toFixed(2)} ${current.y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`;
  }
  const last = points.at(-1)!;
  d += ` L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`;
  return d;
}

export function radialPoints(sides: number, width: number, height: number, innerRadius = 1) {
  const count = innerRadius < 1 ? sides * 2 : sides;
  return Array.from({ length: count }, (_, index) => {
    const angle = -Math.PI / 2 + (index / count) * Math.PI * 2;
    const radius = innerRadius < 1 && index % 2 ? innerRadius : 1;
    return `${(width / 2 + Math.cos(angle) * width / 2 * radius).toFixed(2)},${(height / 2 + Math.sin(angle) * height / 2 * radius).toFixed(2)}`;
  }).join(" ");
}

export function clientToSvg(svg: SVGSVGElement, clientX: number, clientY: number): Point {
  const point = svg.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const matrix = svg.getScreenCTM();
  return matrix ? point.matrixTransform(matrix.inverse()) : { x: clientX, y: clientY };
}
