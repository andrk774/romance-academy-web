import { packager } from "@electron/packager";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "rokko-"));
for (const f of [
  "dist",
  "desktop.cjs",
  "server.mjs",
  "listener.mjs",
  "package.json",
])
  fs.cpSync(f, path.join(temp, f), { recursive: true });
const electronVersion = JSON.parse(
  fs.readFileSync("node_modules/electron/package.json"),
).version;
console.log(
  await packager({
    dir: temp,
    name: "Rokko",
    out: "build",
    platform: "win32",
    arch: "x64",
    electronVersion,
    overwrite: true,
    prune: false,
    asar: true,
    download: {
      cacheRoot: path.join(process.env.LOCALAPPDATA, "electron", "Cache"),
    },
  }),
);
