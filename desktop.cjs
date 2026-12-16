const { app, BrowserWindow, session } = require("electron");
const path = require("node:path");
let server, win;
app.whenReady().then(async () => {
  const { createApp } = await import("./server.mjs");
  // Use the bundled offline files without an older service worker.
  // Keep localStorage and cached model downloads across upgrades.
  const base = "http://127.0.0.1:47807/";
  await session.defaultSession.clearStorageData({
    origin: base,
    storages: ["serviceworkers"],
  });
  server = createApp();
  server.on("error", (err) => {
    require("electron").dialog.showErrorBox("Rokko", err.message);
    app.quit();
  });
  server.listen(47807, "127.0.0.1", () => {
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
      if (url !== base) e.preventDefault();
    });
    win.loadURL(base);
  });
});
app.on("window-all-closed", () => {
  server?.close();
  app.quit();
});
