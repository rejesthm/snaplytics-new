require("dotenv").config();

const { app, BrowserWindow } = require("electron");
const path = require("path");
const { spawn } = require("child_process");

let backendProcess;
let mainWindow;

// Auto-reload on file changes when running in dev mode
if (process.env.NODE_ENV === "development") {
  try {
    require("electron-reload")(path.join(__dirname, ".."), {
      electron: process.execPath,
      hardResetMethod: "exit",
    });
  } catch (e) {
    // electron-reload may not be available
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
      webSecurity: false,
    },
  });

  const isDev = process.env.NODE_ENV === "development";
  if (isDev) {
    mainWindow.loadURL("http://localhost:5173");
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }
}

app.whenReady().then(() => {
  if (process.env.AUTO_START_BACKEND === "1") {
    const backendPath = path.join(__dirname, "..", "..", "Snaplytics");
    backendProcess = spawn("python", [path.join(backendPath, "manage.py"), "runserver"], {
      cwd: backendPath,
    });
    backendProcess.stdout?.on("data", (data) => console.log(`[Backend] ${data}`));
    backendProcess.stderr?.on("data", (data) => console.error(`[Backend] ${data}`));
    setTimeout(createWindow, 2000);
  } else {
    createWindow();
  }
});

app.on("window-all-closed", () => {
  if (backendProcess) backendProcess.kill();
  app.quit();
});
