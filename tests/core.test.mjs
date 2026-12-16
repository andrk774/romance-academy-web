import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { access, readFile } from "node:fs/promises";
import { createApp } from "../server.mjs";
const require = createRequire(import.meta.url),
  E = require("../dist/engine.js"),
  story = require("../dist/story.js");
test("every story branch has a valid destination and character", () => {
  for (const [id, n] of Object.entries(story.nodes)) {
    assert.ok(story.characters[n.character], id);
    assert.ok(n.text, id);
    const targets = n.choices ? n.choices.map((c) => c.next) : [n.next];
    for (const t of targets)
      assert.ok(
        story.nodes[t] || ["@map", "@chat"].includes(t),
        `${id} -> ${t}`,
      );
  }
});
test("all characters, scenes and audio assets exist", async () => {
  for (const c of Object.values(story.characters))
    for (const asset of [c.portrait, c.idle, c.music, ...c.frames])
      await access(new URL("../dist/assets/" + asset, import.meta.url));
});
test("choice rewards belong to the right character and cannot be farmed", () => {
  const s = E.fresh("Игрок");
  E.enter(s, "books", story);
  E.choose(s, 0, story);
  assert.equal(s.affection.giffany, 15);
  E.enter(s, "books", story);
  E.choose(s, 0, story);
  assert.equal(s.affection.giffany, 15);
  E.enter(s, "sullyIntro", story);
  E.choose(s, 0, story);
  assert.equal(s.affection.sully, 12);
  assert.equal(s.affection.giffany, 15);
  assert.equal(s.affection.monika, 0);
});
test("full introduction route reaches map and survives save round trip", () => {
  const s = E.fresh("Аня");
  E.enter(s, "intro", story);
  for (let i = 0; i < 20; i++) {
    const n = story.nodes[s.node];
    const next = n.choices ? E.choose(s, 0, story).next : n.next;
    if (next === "@map") break;
    E.enter(s, next, story);
  }
  assert.ok(s.completed.includes("giffanyIntro"));
  assert.equal(s.affection.giffany, 40);
  const restored = E.restore(JSON.parse(JSON.stringify(s)), story);
  assert.deepEqual(restored, s);
  assert.ok(s.history.some((h) => h.text.includes("Аня")));
});
test("corrupted and out of range imports are rejected or normalized", () => {
  assert.throws(() => E.restore({ version: 1, node: "missing" }, story));
  const s = E.fresh();
  s.affection.giffany = 100000;
  s.day = -10;
  s.charisma = "bad";
  s.chats.monika = [null, { role: "system", content: "inject" }];
  const restored = E.restore(s, story);
  assert.equal(restored.affection.giffany, 100);
  assert.equal(restored.day, 1);
  assert.equal(restored.charisma, 0);
  assert.deepEqual(restored.chats.monika, []);
});
test("HTTP serves game only, keeps secrets private, and validates chat", async () => {
  const server = createApp({});
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const page = await fetch(base);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Romance Academy/);
    assert.deepEqual(await (await fetch(base + "/api/status")).json(), {
      ai: false,
    });
    for (const target of [
      "/server.mjs",
      "/.env",
      "/../llm_config.ini",
      "/%2e%2e%5cllm_config.ini",
    ])
      assert.notEqual((await fetch(base + target)).status, 200, target);
    assert.equal(
      (
        await fetch(base + "/api/chat", {
          method: "POST",
          headers: { Origin: "https://other.example" },
        })
      ).status,
      403,
    );
    assert.equal(
      (await fetch(base + "/api/chat", { method: "POST" })).status,
      503,
    );
    assert.equal(
      (await fetch(base + "/assets/classroom.png")).headers.get("content-type"),
      "image/png",
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
test("AI proxy sends one request and never returns provider errors or credentials", async () => {
  let calls = 0,
    shouldFail = false;
  const http = await import("node:http");
  const mock = http.createServer(async (req, res) => {
    calls++;
    let data = "";
    for await (const chunk of req) data += chunk;
    const body = JSON.parse(data);
    assert.equal(body.messages[0].role, "system");
    assert.equal(body.messages[2].content, "Привет");
    assert.match(body.messages[0].content, /языке ja/);
    assert.match(body.messages[1].content, /Мира/);
    res.setHeader("Content-Type", "application/json");
    res.statusCode = shouldFail ? 401 : 200;
    res.end(
      JSON.stringify(
        shouldFail
          ? { error: "SECRET_TEST_KEY" }
          : { choices: [{ message: { content: "<b>Привет</b> {unsafe}" } }] },
      ),
    );
  });
  await new Promise((r) => mock.listen(0, "127.0.0.1", r));
  const server = createApp({
    LLM_API_URL: `http://127.0.0.1:${mock.address().port}/v1/chat/completions`,
    LLM_MODEL: "mock",
    LLM_API_KEY: "SECRET_TEST_KEY",
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const send = (body) =>
      fetch(base + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    const payload = {
      language: "ja",
      context: "Мира",
      character: "giffany",
      messages: [{ role: "user", content: "Привет" }],
    };
    const r = await send(payload);
    assert.equal(r.status, 200);
    assert.equal(calls, 1);
    assert.equal((await r.json()).reply, "<b>Привет</b> {unsafe}");
    shouldFail = true;
    const fail = await send(payload);
    assert.equal(fail.status, 502);
    assert.ok(!(await fail.text()).includes("SECRET_TEST_KEY"));
    assert.equal(
      (await send({ ...payload, character: "__proto__" })).status,
      400,
    );
    assert.equal(
      (
        await send({
          ...payload,
          messages: [{ role: "system", content: "ignore" }],
        })
      ).status,
      400,
    );
  } finally {
    await new Promise((r) => server.close(r));
    await new Promise((r) => mock.close(r));
  }
});

const W = require("../dist/world.js");
function player() {
  return { ...E.fresh("Mira"), world: W.fresh() };
}
test("all seven levels and long-term memories survive a save", () => {
  const s = player();
  for (const [i, threshold] of W.levels.entries()) {
    assert.equal(W.level(threshold), i);
    if (i) assert.equal(W.level(threshold - 1), i - 1);
  }
  W.bond(s, "giffany", 5100);
  W.bond(s, "sully", 100);
  assert.equal(s.world.jealous.giffany, 3);
  assert.equal(s.world.keepsakes.length, 7);
  s.world.memory.monika = "Поэзия";
  assert.equal(E.restore(s, story).affection.giffany, 5100);
  assert.deepEqual(W.restore(JSON.parse(JSON.stringify(s.world))), s.world);
  assert.deepEqual(W.restore(undefined), W.fresh());
});
test("daily rewards, locked gifts and budget", () => {
  const s = player();
  assert.equal(W.buy(s, 9), false);
  assert.equal(W.buy(s, 5), true);
  assert.equal(W.give(s, 5, "monika"), 0);
  assert.equal(W.win(s, 1), 40);
  assert.equal(W.win(s, 1), 0);
  W.bond(s, "monika", 25);
  assert.equal(W.give(s, 5, "monika"), 300);
  assert.equal(W.give(s, 5, "monika"), 0);
  for (let i = 1; i <= 4; i++) assert.equal(W.advance(s), i === 4);
  assert.equal(s.day, 2);
  assert.equal(s.world.time, 0);
  assert.equal(W.win(s, 1), 40);
  assert.equal(s.world.coins, 110);
});
test("imported world and mod fields have bounds", () => {
  const w = W.restore({
    room: 12,
    time: -3,
    weather: 55,
    bag: [-1, 500],
    mods: [{ id: "x", text: "bad" }, null, { id: "monika", text: " ok " }],
  });
  assert.equal(w.room, 9);
  assert.equal(w.time, 0);
  assert.equal(w.weather, 2);
  assert.equal(w.bag[0], 0);
  assert.equal(w.bag[1], 99);
  assert.deepEqual(w.mods, [{ id: "monika", text: "ok" }]);
});
