const path = require("node:path");
const http = require("node:http");
const fs = require("node:fs/promises");
const os = require("node:os");
const assert = require("node:assert/strict");
const { chromium, _electron } = require(
  process.env.PLAYWRIGHT_PATH ||
    path.join(process.env.APPDATA, "npm/node_modules/playwright"),
);
async function listen(server) {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return server.address().port;
}
async function availablePort() {
  const server = http.createServer();
  const port = await listen(server);
  await new Promise((resolve) => server.close(resolve));
  return port;
}
async function run() {
  const { startGame } = await import("../listener.mjs");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "ra-network-"));
  const options = {
    configFile: path.join(dir, "game.json"),
    defaultPort: await availablePort(),
    env: {
      LLM_API_KEY: "unused",
      LLM_MODEL: "unused",
      LLM_API_URL: "http://localhost:1/",
    },
  };
  const requests = [];
  const api = http.createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "content-type");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    if (req.method === "OPTIONS") {
      res.end();
      return;
    }
    let data = "";
    for await (const part of req) data += part;
    requests.push({
      body: JSON.parse(data),
      auth: req.headers.authorization,
      path: req.url,
    });
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        choices: [{ message: { content: "Ответ от модели" } }],
      }),
    );
  });
  const apiPort = await listen(api);
  const desktop = process.argv.includes("--desktop");
  let server, browser, app, p;
  const launch = async () => {
    if (desktop) {
      app = await _electron.launch({
        executablePath: path.resolve("build/Rokko-win32-x64/Rokko.exe"),
        args: ["--user-data-dir=" + dir],
        timeout: 15000,
      });
      p = await app.firstWindow({ timeout: 10000 });
    } else {
      server = await startGame(options);
      browser = await chromium.launchPersistentContext(dir, {
        headless: true,
        viewport: { width: 390, height: 844 },
        reducedMotion: "reduce",
      });
      p = await browser.newPage();
      await p.goto(server.origin);
    }
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => console.log(e.message));
    await p.waitForFunction(() => !!localGame);
  };
  const close = async () => {
    if (app) await app.close();
    if (browser) await browser.close();
    server?.close();
  };
  const settings = async () => {
    await p.click("#settings-button");
    await p.click("#connections-button");
  };
  try {
    await launch();
    await p.click("#start-button");
    await p.fill("[autocomplete=nickname]", "Мира");
    await p.click("#content .primary");
    await p.click("#save-button");
    await p.locator("#content .row button").first().click();
    await p.click("#close-modal");
    await settings();
    await p.fill("#ai-port", "65536");
    await p.click("#ai-save");
    assert.match(await p.innerText("#ai-status"), /65535/);
    await p.fill("#ai-port", String(apiPort));
    await p.fill("#ai-model", "test-model");
    await p.click("#ai-test");
    await p.waitForFunction(() =>
      document.querySelector("#ai-status").innerText.includes("✓"),
    );
    assert.equal(requests[0].body.messages.length, 1);
    assert.equal(requests[0].body.messages[0].content, "Reply OK");
    await p.click("#ai-save");
    if (process.env.RA_SCREENSHOT)
      await p.screenshot({ path: process.env.RA_SCREENSHOT });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.click("#close-modal");
    await p.click("#chat-button");
    await p.locator("#content .row button").first().click();
    await p.fill(".chat-form input", "Привет");
    await p.click(".chat-form .primary");
    await p.getByText("Ответ от модели", { exact: true }).waitFor();
    assert.equal(requests[1].body.model, "test-model");
    assert.equal(requests[1].path, "/v1/chat/completions");
    assert.equal(requests[1].auth, undefined);
    await p.click("#close-modal");
    await settings();
    await p.fill("#game-port", String(apiPort));
    await p.click("#game-apply");
    await p.waitForFunction(() =>
      document.querySelector("#game-status").innerText.includes("занят"),
    );
    const samePort = new URL(p.url()).port;
    await p.fill("#game-host", "localhost");
    await p.fill("#game-port", samePort);
    await p.click("#game-apply");
    await p.waitForURL("http://localhost:" + samePort + "/");
    await p.waitForFunction(
      () => localStorage.getItem("ra.slot.1") && !!localGame,
    );
    await settings();
    const port = await availablePort();
    await p.fill("#game-host", "localhost");
    await p.fill("#game-port", String(port));
    await p.click("#game-apply");
    await p.waitForURL("http://localhost:" + port + "/");
    await p.waitForFunction(
      () => localStorage.getItem("ra.slot.1") && !!localGame,
    );
    const verify = async () => {
      assert.equal(new URL(p.url()).port, String(port));
      assert.equal(
        await p.evaluate(
          () => JSON.parse(localStorage.getItem("ra.slot.1")).name,
        ),
        "Мира",
      );
      assert.equal(
        await p.evaluate(
          () => JSON.parse(localStorage.getItem("ra7.web.save.v1")).name,
        ),
        "Мира",
      );
      await settings();
      assert.equal(await p.inputValue("#ai-port"), String(apiPort));
      assert.equal(await p.inputValue("#ai-model"), "test-model");
      assert.equal(await p.inputValue("#game-host"), "localhost");
      assert.equal(await p.inputValue("#game-port"), String(port));
    };
    await verify();
    await close();
    await launch();
    await verify();
    console.log(
      "Passed",
      desktop ? "Windows" : "browser",
      "AI chat, validation, port conflict, change host and port, transferred saves, restart",
    );
  } finally {
    await close();
    api.close();
    api.closeAllConnections();
  }
}
run().catch((e) => {
  console.error(e.stack.slice(0, 800));
  process.exitCode = 1;
});
