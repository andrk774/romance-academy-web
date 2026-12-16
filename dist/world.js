(function (root) {
  const ids = ["giffany", "sully", "monika"],
    levels = [0, 100, 300, 600, 1000, 2000, 5000];
  const cap = (v, max = 100) =>
    Math.max(0, Math.min(max, Math.trunc(Number(v) || 0)));
  const names = (v) => Object.fromEntries(ids.map((k) => [k, v]));
  const prices = [35, 35, 35, 20, 80, 90, 120, 160, 200, 240];
  function fresh() {
    return {
      room: 0,
      time: 0,
      weather: 0,
      energy: 100,
      health: 100,
      intellect: 0,
      coins: 120,
      trust: names(0),
      friend: names(0),
      jealous: names(0),
      bag: prices.map(() => 0),
      clothes: names(0),
      decor: 0,
      pet: 60,
      days: [],
      badges: [],
      mail: [],
      visits: [],
      read: [],
      secrets: [],
      endings: [],
      keepsakes: [],
      memory: names(""),
      poems: [],
      notes: [],
      runs: 0,
      route: "",
      finished: false,
      mods: [],
      diary: "",
      modNames: names(""),
      favourite: "",
      pages: [],
      activities: 0,
    };
  }
  function restore(data) {
    const w = fresh();
    if (!data) return w;
    for (const key of Object.keys(w)) {
      const x = data[key];
      if (x == null) continue;
      if (Array.isArray(w[key]) && Array.isArray(x))
        w[key] = x
          .filter((v) => typeof v === "string")
          .slice(-100)
          .map((v) => v.slice(0, 600));
      else if (typeof w[key] === "number")
        w[key] = cap(
          x,
          {
            room: 9,
            time: 3,
            weather: 2,
            coins: 999999,
            activities: 99999,
            runs: 9999,
            decor: 1,
          }[key] ?? 100,
        );
      else if (typeof w[key] === "string" && typeof x === "string")
        w[key] = x.slice(0, 2000);
      else if (typeof w[key] === "boolean") w[key] = x === true;
      else if (!Array.isArray(w[key]) && typeof w[key] === "object")
        for (const id of ids)
          w[key][id] =
            typeof w[key][id] === "string"
              ? String(x[id] || "").slice(0, key === "memory" ? 500 : 24)
              : cap(x[id], key === "clothes" ? 2 : 100);
    }
    w.bag = prices.map((_, i) => cap(data.bag?.[i], 99));
    w.mods = validMods(data.mods);
    return w;
  }
  function validMods(list) {
    return Array.isArray(list)
      ? list
          .filter(
            (m) =>
              m &&
              ids.includes(m.id) &&
              typeof m.text === "string" &&
              m.text.trim(),
          )
          .slice(0, 32)
          .map((m) => ({ id: m.id, text: m.text.trim().slice(0, 450) }))
      : [];
  }
  function add(arr, item) {
    if (!arr.includes(item)) arr.push(item);
  }
  function level(n) {
    return levels.findLastIndex((v) => n >= v);
  }
  function bond(s, id, points, faith = 4) {
    const w = s.world;
    s.affection[id] = cap(s.affection[id] + points, 99999);
    w.trust[id] = cap(w.trust[id] + faith);
    w.friend[id] = cap(w.friend[id] + Math.ceil(points / 15));
    w.jealous[id] = cap(w.jealous[id] - 8);
    for (const other of ids)
      if (other !== id && s.affection[other] >= 100)
        w.jealous[other] = cap(w.jealous[other] + 3);
    for (let i = 1; i <= level(s.affection[id]); i++)
      add(w.keepsakes, id + ":" + i);
    if (points >= 100) add(w.badges, "bond");
  }
  function buy(s, i) {
    const w = s.world;
    if (
      !Number.isInteger(i) ||
      !prices[i] ||
      w.coins < prices[i] ||
      w.bag[i] >= 99
    )
      return false;
    w.coins -= prices[i];
    w.bag[i]++;
    return true;
  }
  function give(s, i, id) {
    const w = s.world;
    if (!w.bag[i] || !ids.includes(id) || ![0, 1, 2, 5, 6, 7, 8, 9].includes(i))
      return 0;
    if (i >= 5 && level(s.affection[id]) < i - 4) return 0;
    const points = i === ids.indexOf(id) ? 150 : i >= 5 ? i * 60 : 70;
    w.bag[i]--;
    bond(s, id, points, 9);
    add(w.badges, "gift");
    return points;
  }
  function advance(s) {
    const w = s.world;
    if (w.time === 3) {
      s.day++;
      w.time = 0;
      w.weather = Math.floor(Math.random() * 3);
      w.energy = 100;
      w.health = cap(w.health + 20);
      w.days = [];
      w.pet = cap(w.pet - 12);
      for (const id of ids) w.jealous[id] = cap(w.jealous[id] - 5);
      add(w.mail, "day" + s.day);
      w.mail = w.mail.slice(-12);
      return true;
    }
    w.time++;
    return false;
  }
  function win(s, i) {
    const w = s.world;
    add(w.badges, "game" + i);
    if (w.days.includes("game" + i)) return 0;
    w.days.push("game" + i);
    w.coins += 40;
    bond(s, ids[[1, 2, 0, 0, 0, 1, 2, 0, 1][i]], 75);
    return 40;
  }
  root.RAWorld = {
    fresh,
    restore,
    ids,
    levels,
    prices,
    buy,
    give,
    bond,
    level,
    advance,
    add,
    win,
    cap,
    validMods,
  };
  if (typeof module !== "undefined") module.exports = root.RAWorld;
})(globalThis);
