const { app, BrowserWindow, session } = require("electron");
const path = require("node:path");
let server, win;
app.whenReady().then(async () => {
  const { startGame } = await import("./listener.mjs");
  // Use the bundled offline files without an older service worker.
  // Keep localStorage and cached model downloads across upgrades.
  let base;
  try {
    server = await startGame({
      configFile: path.join(app.getPath("userData"), "listener.json"),
      defaultPort: 47807,
      onChange: (origin) => {
        base = origin + "/";
      },
    });
  } catch (err) {
    require("electron").dialog.showErrorBox("Rokko", err.message);
    app.quit();
    return;
  }
  await session.defaultSession.clearStorageData({
    origin: base,
    storages: ["serviceworkers"],
  });
  session.defaultSession.setPermissionRequestHandler(
    (contents, permission, callback, details) =>
      callback(
        contents.getURL() === base &&
          permission === "media" &&
          details.mediaTypes?.every((v) => v === "audio"),
      ),
  );
  win = new BrowserWindow({
    width: 1380,
    height: 900,
    minWidth: 360,
    minHeight: 510,
    autoHideMenuBar: true,
    icon: path.join(__dirname, "dist/assets/icon512.png"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e, url) => {
    if (url.split("#")[0] !== base) e.preventDefault();
  });
  win.loadURL(base);
});
app.on("window-all-closed", () => {
  server?.close();
  app.quit();
});
