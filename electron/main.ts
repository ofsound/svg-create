import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registerAppProtocol } from "./protocol.js";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const rendererRoot = path.resolve(dirname, "../../dist/client");
const preloadPath = path.resolve(dirname, "preload.cjs");
const devUrl = process.env.ELECTRON_RENDERER_URL?.trim() || null;
let mainWindow: BrowserWindow | null = null;

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1560, height: 980, minWidth: 1180, minHeight: 760, show: false, backgroundColor: "#12110f",
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    webPreferences: { preload: preloadPath, contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) void shell.openExternal(url); return { action: "deny" }; });
  mainWindow.webContents.on("will-navigate", (event) => event.preventDefault());
  mainWindow.once("ready-to-show", () => mainWindow?.show());
  if (devUrl) await mainWindow.loadURL(devUrl); else await mainWindow.loadURL("app://-/");
}

ipcMain.handle("svg:open", async () => {
  const result = await dialog.showOpenDialog(mainWindow!, { title: "Open SVG", filters: [{ name: "Scalable Vector Graphics", extensions: ["svg"] }], properties: ["openFile"] });
  const filePath = result.filePaths[0];
  if (result.canceled || !filePath) return null;
  return { content: await readFile(filePath, "utf8"), filePath };
});
ipcMain.handle("svg:save", async (_event, options: { content: string; filePath: string | null; saveAs?: boolean }) => {
  let filePath = options.filePath;
  if (!filePath || options.saveAs) {
    const result = await dialog.showSaveDialog(mainWindow!, { title: "Save SVG", defaultPath: filePath ?? "Untitled.svg", filters: [{ name: "Scalable Vector Graphics", extensions: ["svg"] }] });
    if (result.canceled || !result.filePath) return { filePath: filePath ?? "", canceled: true };
    filePath = result.filePath.toLowerCase().endsWith(".svg") ? result.filePath : `${result.filePath}.svg`;
  }
  await writeFile(filePath, options.content, "utf8");
  mainWindow?.setDocumentEdited(false);
  mainWindow?.setRepresentedFilename(filePath);
  return { filePath, canceled: false };
});
ipcMain.handle("svg:set-edited", (_event, edited: boolean) => { mainWindow?.setDocumentEdited(edited); });

app.whenReady().then(async () => { if (!devUrl) await registerAppProtocol(rendererRoot); await createWindow(); app.on("activate", () => { if (!BrowserWindow.getAllWindows().length) void createWindow(); }); });
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
