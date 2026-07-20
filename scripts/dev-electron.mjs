import { spawn } from "node:child_process";
import { access } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";

const require = createRequire(import.meta.url);
const electron = require("electron");
const entry = path.join(process.cwd(), "dist-electron/electron/main.js");
const children = [];
const run = (command, args, env = process.env) => { const child = spawn(command, args, { stdio: "inherit", env }); children.push(child); return child; };
const stop = (code = 0) => { children.forEach((child) => child.kill("SIGTERM")); process.exit(code); };
process.on("SIGINT", () => stop()); process.on("SIGTERM", () => stop());
run("npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "5173", "--strictPort"]);
run("npm", ["run", "build:electron:main", "--", "--watch", "--preserveWatchOutput"]);
for (let i = 0; i < 240; i++) { try { await access(entry); break; } catch { await new Promise((resolve) => setTimeout(resolve, 250)); } }
for (let i = 0; i < 240; i++) { try { if ((await fetch("http://127.0.0.1:5173")).ok) break; } catch {} await new Promise((resolve) => setTimeout(resolve, 250)); }
run(electron, [entry], { ...process.env, ELECTRON_RENDERER_URL: "http://127.0.0.1:5173" }).on("exit", (code) => stop(code ?? 0));
