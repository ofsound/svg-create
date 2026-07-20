export type Tool = "select" | "node" | "pen" | "pencil" | "line" | "rectangle" | "ellipse" | "polygon" | "star" | "text" | "hand";
export type ShapeType = "path" | "line" | "rect" | "ellipse" | "polygon" | "star" | "text" | "raw";
export type FillType = "solid" | "linear" | "radial" | "none";
export type FilterKind = "blur" | "shadow" | "noise" | "displace" | "duotone" | "posterize" | "blend" | "composite" | "morphology" | "offset" | "flood" | "convolve" | "diffuse" | "specular" | "tile" | "image" | "merge";

export interface Point { x: number; y: number; }
export interface GradientStop { id: string; offset: number; color: string; opacity: number; }
export interface Paint {
  type: FillType;
  color: string;
  opacity: number;
  angle: number;
  stops: GradientStop[];
}
export interface FilterEffect {
  id: string;
  kind: FilterKind;
  name: string;
  enabled: boolean;
  amount: number;
  secondary: number;
  color: string;
  blendMode: string;
}
export interface Layer {
  id: string;
  name: string;
  type: ShapeType;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blendMode: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  points: Point[];
  pathData: string;
  text: string;
  fontSize: number;
  fontFamily: string;
  sides: number;
  innerRadius: number;
  fill: Paint;
  stroke: Paint;
  strokeWidth: number;
  filters: FilterEffect[];
  rawSvg?: string;
}
export interface DocumentSettings {
  name: string;
  width: number;
  height: number;
  background: string;
  transparent: boolean;
  gridSize: number;
  showGrid: boolean;
  snapToGrid: boolean;
  snapToObjects: boolean;
  smoothness: number;
}
export interface SvgDocument {
  version: 1;
  settings: DocumentSettings;
  layers: Layer[];
}
