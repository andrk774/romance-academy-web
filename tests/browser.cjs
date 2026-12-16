const assert = require("node:assert/strict");
const path = require("node:path");
async function run() {
  const { chromium } = require(
    process.env.PLAYWRIGHT_PATH ||
      path.join(process.env.APPDATA, "npm/node_modules/playwright"),
  );
  const { createApp } = await import("../server.mjs");
  const server = createApp({});
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
        viewport: { width: 1366, height: 880 },
        reducedMotion: "reduce",
      }),
      p = await context.newPage(),
      errors = [];
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => errors.push(e.message));
    const click = (sel) => p.locator(sel).first().click(),
      by = (t) =>
        p.locator("#content").getByText(t, { exact: true }).first().click(),
      button = (t) =>
        p.getByRole("button", { name: t, exact: true }).first().click(),
      close = () => click("#close-modal"),
      state = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("ra7.web.save.v1")));
    await p.goto("http://127.0.0.1:" + server.address().port);
    const skin = () => p.locator("html").getAttribute("data-style");
    assert.equal(await skin(), "y2k");
    await click("#start-button");
    await p.locator("[autocomplete=nickname]").fill("Мира");
    await click("#content .primary");
    const initialSave = await state();
    await click("#settings-button");
    await p.getByRole("radio", { name: "Windows 98" }).check();
    assert.equal(await skin(), "win98");
    assert.equal(await p.locator("#sky").isVisible(), false);
    await close();
    assert.deepEqual(await state(), initialSave);
    const play = async () => {
      for (
        let i = 0;
        i < 24 && !(await p.locator("dialog").evaluate((n) => n.open));
        i++
      ) {
        if (await p.locator("#choices button").count())
          await click("#choices button");
        else await click("#next-button");
      }
    };
    await play();
    assert.ok((await state()).completed.includes("giffanyIntro"));
    assert.equal(await p.locator(".map-card").count(), 10);
    for (const [room, n] of [
      ["Спортивный зал", "Sully"],
      ["Литературный клуб", "Monika"],
    ]) {
      await by(room);
      await button(n);
      await play();
    }
    assert.equal((await state()).completed.length, 3);
    await close();
    await click("#start-menu");
    await by("Security");
    await by("R0KK0");
    await by("Назад");
    await by("ECHO.TXT");
    await by("Назад");
    await p.locator("#content input").fill("TIME");
    await by("Enter");
    for (let i = 0; i < 3; i++) await by("Дождаться следующего периода");
    await close();
    await click("#start-menu");
    await by("Terminal");
    await p.locator("#content input").fill("ECHO 9/10");
    await by("Enter");
    assert.ok((await state()).world.secrets.includes("key"));
    await close();
    for (const n of ["Giffany", "Sully", "Monika"]) {
      await click("#start-menu");
      await by("Store");
      await click("#content .grid button");
      await by("Рюкзак");
      await by("♥ " + n);
      await close();
    }
    await click("#friends .person");
    await click("#content > button:last-child");
    await click("#content .primary");
    assert.equal((await state()).world.notes.length, 1);
    await close();
    await click("#map-button");
    await by("Крыша академии");
    await click("#content .primary");
    await by("Записать завтра");
    assert.ok((await state()).world.endings.includes("spring"));
    await close();
    await click("#start-menu");
    await by("Store");
    await click("#content .grid button");
    await by("Рюкзак");
    await by("♥ Giffany");
    assert.equal((await state()).world.bag[0], 0);
    await close();
    await click("#start-menu");
    await by("Gallery");
    await click("#content .primary");
    await click(".boxart");
    await p.locator('img[src$="box-back.png"]').waitFor();
    await close();
    await click("#chat-button");
    await click("#content .row button");
    await p
      .locator(".chat-form input")
      .fill("Запомни: люблю музыку <img src=x>");
    await click(".chat-form .primary");
    await p.waitForFunction(
      () => document.querySelectorAll(".bubble").length === 2,
    );
    assert.equal(await p.locator(".bubble img").count(), 0);
    await close();
    await click("#save-button");
    await click("#content .row button");
    await close();
    await p.reload();
    assert.equal(await skin(), "win98");
    await click("#continue-button");
    assert.equal((await state()).name, "Мира");
    await p.setViewportSize({ width: 390, height: 844 });
    await click("#settings-button");
    await p.getByText(/Тёмная тема/).click();
    assert.ok(await p.getByRole("radio", { name: "Windows 98" }).isChecked());
    await p.getByRole("radio", { name: "Y2K" }).check();
    assert.equal(await skin(), "y2k");
    assert.equal(await p.locator("#sky").isVisible(), true);
    assert.ok(await p.locator("html.dark").count());
    await close();
    await click("#tools button:nth-child(4)");
    for (let i = 0; i < 9; i++) {
      await p.locator("#content .grid button").nth(i).click();
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await click("#content .row button");
    }
    await p.locator("#content .grid button").nth(1).click();
    for (let j = 0; j < 3; j++) await click(".board button");
    assert.equal((await state()).world.poems.length, 1);
    await close();
    await click("#start-menu");
    await by("Studio");
    await p.locator("#content textarea").fill("Мой мод");
    await by("Сохранить");
    await by("▶ Play");
    await p.getByText("Мой мод", { exact: true }).waitFor();
    await close();
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await context.setOffline(true);
    await p.reload();
    assert.equal(await skin(), "y2k");
    assert.ok(await p.locator("html.dark").count());
    await click("#continue-button");
    assert.equal(await p.locator("#speaker").textContent(), "Monika");
    for (const lang of ["en", "es", "ja"]) {
      await p.evaluate((l) => localStorage.setItem("ra.lang", l), lang);
      await p.reload();
      assert.equal(await p.evaluate(() => document.documentElement.lang), lang);
      assert.ok(
        await p.evaluate(() =>
          Object.values(RA_STORY.nodes).every(
            (n) => n.text && (!n.choices || n.choices.every((c) => c.text)),
          ),
        ),
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      "Browser passed: all intros, map, secret ending, shop, chat, slots, 9 games opened, poem, Studio, mobile, offline, languages.",
    );
  } finally {
    await browser.close();
    server.closeAllConnections();
    server.close();
  }
}
module.exports = run;
if (require.main === module)
  run().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
