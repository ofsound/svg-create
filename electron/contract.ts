export interface OpenSvgResult { content: string; filePath: string; }
export interface SaveSvgResult { filePath: string; canceled: boolean; }
export interface SvgCreateElectronApi {
  openSvg: () => Promise<OpenSvgResult | null>;
  saveSvg: (options: { content: string; filePath: string | null; saveAs?: boolean }) => Promise<SaveSvgResult>;
  setEdited: (edited: boolean) => Promise<void>;
}
