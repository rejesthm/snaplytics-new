// Expose API base URL to renderer (configurable via SNAPLYTICS_API_URL in .env)
const { contextBridge } = require("electron");
const base = (process.env.SNAPLYTICS_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
contextBridge.exposeInMainWorld("API_BASE", base + "/api");
