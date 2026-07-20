import type { SvgCreateElectronApi } from "../electron/contract";
declare global { interface Window { svgCreateElectron?: SvgCreateElectronApi; } }
export {};
