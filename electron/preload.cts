import { contextBridge, ipcRenderer } from "electron";
import type { SvgCreateElectronApi } from "./contract.js";

const api: SvgCreateElectronApi = {
  openSvg: () => ipcRenderer.invoke("svg:open"),
  saveSvg: (options) => ipcRenderer.invoke("svg:save", options),
  setEdited: (edited) => ipcRenderer.invoke("svg:set-edited", edited),
};
contextBridge.exposeInMainWorld("svgCreateElectron", api);
