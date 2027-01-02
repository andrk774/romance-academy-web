"use strict";
const $ = (id) => document.getElementById(id),
  E = RAEngine,
  W = RAWorld,
  S = RA_STORY,
  { ids, add, cap } = W;
const saveKey = "ra7.web.save.v1",
  prefsKey = "ra7.web.settings.v1",
  modal = $("modal"),
  panel = $("content"),
  music = $("music");
const ui = L(
  "Академия~Дневник~Рюкзак~Игры~Почта~Чат~Магазин~Система~Настройки~Сохранения~Профиль~Отношения~Далее~Главное меню~Новая игра~Продолжить~Назад~Отмена~Сохранить~Загрузить~Вечеринка~День~Отдых~Подарить~Общаться~Закрыть|Academy~Diary~Bag~Games~Mail~Chat~Store~System~Settings~Saves~Profile~Bonds~Next~Main menu~New game~Continue~Back~Cancel~Save~Load~Party~Day~Rest~Give~Talk~Close|Academia~Diario~Bolsa~Juegos~Correo~Chat~Tienda~Sistema~Ajustes~Partidas~Perfil~Relaciones~Siguiente~Menú~Nueva partida~Continuar~Atrás~Cancelar~Guardar~Cargar~Fiesta~Día~Descanso~Regalar~Hablar~Cerrar|学園~日記~バッグ~ゲーム~メール~チャット~ストア~システム~設定~セーブ~プロフィール~関係~次へ~メニュー~新規開始~続きから~戻る~キャンセル~保存~読込~パーティー~日目~休憩~贈る~会話~閉じる",
);
const el = (tag, text = "", cls = "") => {
  const n = document.createElement(tag);
  n.className = cls;
  n.textContent = text;
  return n;
};
const btn = (text, fn, cls = "", id = "") => {
  const b = el("button", text, cls);
  b.type = "button";
  b.onclick = fn;
  if (id) b.id = id;
  return b;
};
const img = (file, cls = "") => {
  const n = el("img", "", cls);
  n.src = file.startsWith("data:") ? file : "assets/" + file;
  n.alt = "";
  return n;
};
function group(cls, ...kids) {
  const g = el("div", "", cls);
  g.append(...kids);
  return g;
}
const row = (...kids) => group("row", ...kids),
  para = (text) => el("p", text),
  put = (...kids) => panel.append(...kids);
function field(hint, value = "", size = 80, tag = "input") {
  const n = el(tag);
  n.maxLength = size;
  n.placeholder = hint;
  n.setAttribute("aria-label", hint);
  n.value = value;
  return n;
}
function select(labels, idx, change) {
  const n = el("select");
  labels.forEach((l, i) => n.add(new Option(l, i)));
  n.selectedIndex = idx;
  n.onchange = () => change(n.selectedIndex);
  return n;
}
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function write(key, v) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
    return true;
  } catch {
    toast(
      T(
        "Хранилище недоступно|Storage unavailable|Sin almacenamiento|保存できません",
      ),
    );
    return false;
  }
}
const prefs = {
  volume: 0.28,
  sound: false,
  speed: 25,
  voice: false,
  crt: false,
  style: "y2k",
  dark: false,
  reduced: false,
  horror: true,
  model: 0,
  ...read(prefsKey),
};
if (prefs.style !== "win98") prefs.style = "y2k";
function unpack(raw) {
  const data = E.restore(raw, S);
  data.world = W.restore(raw.world);
  return data;
}
function fresh(name = T("Новый ученик|New student|Estudiante|転校生")) {
  return { ...E.fresh(name), world: W.fresh() };
}
let s = fresh(),
  home = true,
  auto = false,
  typing = false,
  timer,
  autotimer,
  toastTimer,
  dispose = () => {},
  chatId,
  epoch = 0,
  installPrompt,
  track = "",
  manualMusic = false;
try {
  if (read(saveKey)) s = unpack(read(saveKey));
} catch {
  toast(T("Ошибка сохранения|Invalid save|Partida dañada|セーブエラー"));
}
const w = () => s.world,
  name = (id) => w().modNames[id] || S.characters[id].name;
function toast(text) {
  clearTimeout(toastTimer);
  const n = $("toast");
  (modal.open ? modal : document.body).append(n);
  n.textContent = text;
  toastTimer = setTimeout(() => (n.textContent = ""), 3200);
}
function save() {
  const savedAt = new Date().toISOString();
  const saved = write(saveKey, { ...s, savedAt });
  if (saved) s.savedAt = savedAt;
  // The HUD shows live gameplay even when offline storage fails.
  renderHUD();
  return saved;
}
function stop() {
  dispose();
  dispose = () => {};
  clearTimeout(autotimer);
  window.speechSynthesis?.cancel();
}
function openApp(title) {
  stop();
  if (typing) finish();
  clearTimeout(autotimer);
  $("modal-title").textContent = title;
  panel.replaceChildren();
  $("toast").textContent = "";
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function close() {
  stop();
  modal.close();
  document.body.append($("toast"));
  schedule();
}
modal.oncancel = (e) => {
  e.preventDefault();
  close();
};
$("close-modal").onclick = close;
function ask(text, fn) {
  openApp(text);
  put(
    row(
      btn(ui[17], close),
      btn(
        T("Подтвердить|Confirm|Confirmar|決定"),
        () => {
          close();
          fn();
        },
        "primary",
      ),
    ),
  );
}
function settingsChanged() {
  write(prefsKey, prefs);
  document.documentElement.dataset.style = prefs.style;
  document.querySelector('meta[name="theme-color"]').content =
    prefs.style === "win98"
      ? prefs.dark
        ? "#003f41"
        : "#008080"
      : prefs.dark
        ? "#3c315d"
        : "#8463d7";
  document.documentElement.className = ["dark", "crt", "reduced"]
    .filter((k) => prefs[k])
    .join(" ");
  music.volume = prefs.volume;
  if (!prefs.sound) music.pause();
  renderHUD();
}
function play(file) {
  if (file) track = file;
  if (!track) track = "menutheme.mp3";
  if (!music.src.endsWith("/" + track)) music.src = "assets/" + track;
  if (prefs.sound && !document.hidden) music.play().catch(() => {});
}
function toggleSound() {
  prefs.sound = !prefs.sound;
  settingsChanged();
  play();
}
function soundReward() {
  if (prefs.sound) {
    $("bell").volume = prefs.volume * 0.4;
    $("bell")
      .play()
      .catch(() => {});
  }
}
function say(text, id) {
  if (!prefs.voice || !window.speechSynthesis) return;
  const a = new SpeechSynthesisUtterance(text);
  a.lang = ["ru-RU", "en-US", "es-ES", "ja-JP"][lang];
  a.pitch = [1.18, 0.96, 1.05][ids.indexOf(id)] || 1;
  speechSynthesis.cancel();
  speechSynthesis.speak(a);
}
const weatherNames = L(
  "Ясно~Дождь~Снег|Clear~Rain~Snow|Despejado~Lluvia~Nieve|晴れ~雨~雪",
);
const holiday = () =>
  s.day % 7 === 0
    ? T("Фестиваль звёзд|Star festival|Festival estelar|星祭り")
    : s.day % 7 === 4
      ? T("День клуба|Club day|Día del club|部活の日")
      : "";
const date = () =>
  new Intl.DateTimeFormat(locales[lang], {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2000, 3, 2 + s.day)));
const hour = () => ["08:00", "13:00", "18:00", "22:00"][w().time];
function meter(title, n, i) {
  const bar = el("div", "", "track"),
    v = el("i");
  v.style.width = cap(n) + "%";
  v.style.setProperty(
    "--tint",
    ["#f8bc4d", "#fa739f", "#a18aff", "#51d5e6"][i],
  );
  bar.append(v);
  return group("stat", el("span", title), bar, el("span", n));
}
function mission() {
  if (w().finished)
    return T(
      "Финал записан в галерее.|Ending saved to Gallery.|Final guardado en Galería.|結末を保存しました。",
    );
  if (!met())
    return T(
      "Познакомься с тремя героинями на карте.|Meet all three students on the map.|Conoce a las tres chicas del mapa.|マップで3人に会おう。",
    );
  if (!w().secrets.includes("scan"))
    return T(
      "Открой Rokko Security и найди сбой.|Find the anomaly in Rokko Security.|Busca el fallo en Rokko Security.|Securityで異常を探そう。",
    );
  if (!w().secrets.includes("key"))
    return T(
      "Прочти ECHO.TXT и открой терминал ночью.|Read ECHO.TXT and use Terminal at night.|Lee ECHO.TXT y usa Terminal de noche.|ECHO.TXTを読み夜に端末を開こう。",
    );
  return T(
    "Собери друзей на крыше вечером или ночью.|Meet on the roof after sunset.|Reúnete en la azotea al anochecer.|夕方か夜に屋上へ。",
  );
}
function met() {
  return ids.every((id) => s.completed.includes(id + "Intro"));
}
const iconCache = new Map();
function decorate(button, shape) {
  if (!iconCache.has(shape)) iconCache.set(shape, icon(shape));
  button.prepend(img(iconCache.get(shape), "pixel"));
}
function renderHUD() {
  const a = w();
  document.body.classList.toggle(
    "glitch",
    prefs.horror && a.time === 3 && a.secrets.length > 0,
  );
  paint($("sky"), "sky", a.time, a.weather);
  $("weather").className = ["", "rain", "snow"][a.weather];
  $("profile-head").textContent = ui[10] + "  /  " + ui[21] + " " + s.day;
  $("friends-head").textContent = ui[11];
  $("profile").replaceChildren(
    el("strong", s.name),
    para(date() + " · " + phases[a.time] + " · " + weatherNames[a.weather]),
    ...[a.energy, a.health, s.charisma, a.intellect].map((v, i) =>
      meter(stats[i], v, i),
    ),
    row(btn("◷ " + hour(), calendar), btn("🪙 " + a.coins, storeApp)),
  );
  $("friends").replaceChildren(
    ...ids.map((id) => {
      const b = btn("", () => friend(id), "person"),
        label = el("span", name(id));
      label.append(el("small", ranks[W.level(s.affection[id])]));
      b.dataset.actor = id;
      b.append(
        group("avatar-cut", img(S.characters[id].portrait)),
        label,
        el("b", "♥ " + s.affection[id]),
      );
      return b;
    }),
  );
  $("memo").replaceChildren(
    el("strong", holiday() || "✦ " + T("Задача дня|Today|Hoy|今日")),
    para(mission()),
    btn(ui[4] + " (" + unread() + ")", mail),
  );
  $("tray").replaceChildren(
    btn(prefs.sound ? "♫ ON" : "♫ OFF", toggleSound, "", "sound-button"),
    btn("▣", saves, "", "save-button"),
    btn("⚙", settings, "", "settings-button"),
    el("span", hour()),
  );
  $("caption").textContent = home
    ? a.secrets.length && prefs.horror
      ? "ECHO_07"
      : "Rokko OS 2.0"
    : places[a.room];
  $("menu").replaceChildren(
    ...(s.started ? [btn(ui[15], resume, "primary", "continue-button")] : []),
    btn(ui[14], start, "", "start-button"),
    btn(ui[9], saves),
  );
  $("tools").replaceChildren(
    btn(ui[0], map, "", "map-button"),
    btn(ui[5], messenger, "", "chat-button"),
    btn(ui[1], journal, "", "journal-button"),
    btn(ui[3], arcade),
    btn(
      "AUTO",
      () => {
        auto = !auto;
        renderHUD();
        schedule();
      },
      auto ? "on" : "",
      "auto-button",
    ),
  );
  const toolIcons = [
    "map:69eabe",
    "chat:ff87c1",
    "book:bb98ff",
    "pad:83dbff",
    "play:ffc96c",
  ];
  Array.from($("tools").children).forEach((b, i) => decorate(b, toolIcons[i]));
  for (const b of $("menu").children)
    decorate(
      b,
      b.id === "continue-button"
        ? "play:71edce"
        : b.id === "start-button"
          ? "heart:ff4988"
          : "disk:ac96ff",
    );
  decorate($("memo").querySelector("button"), "mail:ffb74b");
  for (const [id, title] of [
    ["sound-button", T("Музыка|Music|Música|音楽")],
    ["save-button", ui[9]],
    ["settings-button", ui[8]],
  ]) {
    $(id).title = title;
    $(id).setAttribute("aria-label", title);
  }
  $("save-button").replaceChildren(img(icon("disk:c294ff"), "pixel"));
  $("settings-button").replaceChildren(img(icon("gear:93d7ff"), "pixel"));
}
const apps = () => [
  [ui[0], "map:59e4bf", map],
  ["Messenger", "chat:fc7bc5", messenger],
  ["Mail", "mail:ffbf52", mail],
  ["Explorer", "folder:ffd049", explorer],
  ["Music", "note:5fe9ff", player],
  ["Gallery", "star:ffc14b", gallery],
  ["Diary", "book:cb88fb", journal],
  ["Terminal", "pc:55dbac", terminal],
  ["Settings", "disk:83bbff", settings],
  ["Store", "bag:ff89ad", storeApp],
  ["Security", "pc:f0759e", security],
  [ui[3], "pad:71c9fa", arcade],
  [ui[2], "bag:8beac3", bag],
  [ui[9], "disk:ff93d2", saves],
  ["Studio", "book:ff995c", studio],
  [ui[10], "heart", profile],
];
function shortcut(i, label) {
  const [title, shape, fn] = apps()[i],
    b = btn("", () => fn());
  b.append(img(icon(shape)), el("span", label || title));
  return b;
}
function launch() {
  openApp("Rokko System 2.0");
  put(group("appgrid", ...apps().map((_, i) => shortcut(i))));
}
function display() {
  $("game").classList.remove("restored");
  void $("game").offsetWidth;
  $("game").classList.add("restored");
  $("game").hidden = false;
  $("stage").classList.toggle("playing", !home);
  $("dialogue-panel").hidden = home;
  $("welcome").hidden = !home;
  const a = w(),
    room = home ? 0 : a.room;
  paint($("back"), room, a.time, a.weather, a.decor);
  if (!room) {
    const c = $("back").getContext("2d");
    c.clearRect(0, 0, 320, 200);
    c.fillStyle = ["#e9bbff18", "#ffdc9727", "#f0764c50", "#130c65a6"][a.time];
    c.fillRect(0, 0, 320, 200);
  }
  resetPose();
  renderHUD();
  if (!manualMusic)
    play(home ? "menutheme.mp3" : S.characters[s.character].music);
}
function goHome() {
  close();
  clearInterval(timer);
  typing = false;
  home = true;
  auto = false;
  display();
}
function start() {
  if (s.started || w().activities || w().badges.length || w().mods.length)
    ask(
      T(
        "Начать заново? Автосохранение заменится.|Replace autosave and restart?|¿Reiniciar y sustituir el autoguardado?|自動保存を上書きして再開しますか？",
      ),
      () => profile(true),
    );
  else profile(true);
}
function profile(begin = false) {
  openApp(ui[10]);
  const n = field(
    T("Имя|Name|Nombre|名前"),
    begin && !s.started ? "" : s.name,
    24,
  );
  n.autocomplete = "nickname";
  const f = field(
    T("Что тебе нравится?|What do you like?|¿Qué te gusta?|好きなもの"),
    w().favourite,
    100,
  );
  function submit() {
    if (!n.value.trim()) {
      n.focus();
      return;
    }
    const old = w();
    if (begin) {
      epoch++;
      s = fresh(n.value.trim());
      w().runs = old.runs + (old.finished ? 1 : 0);
      w().endings = old.endings;
      w().mods = old.mods;
      w().modNames = old.modNames;
      if (old.finished) w().memory = old.memory;
    }
    s.name = n.value.trim();
    w().favourite = f.value.trim();
    close();
    if (begin) enter("intro");
    else save();
  }
  n.onkeydown = (e) => {
    if (e.key === "Enter") submit();
  };
  put(n, f, btn(begin ? ui[14] : ui[18], submit, "primary"));
  n.focus();
}
function resetPose() {
  const id = home ? "giffany" : s.character,
    c = S.characters[id];
  const angry = w().jealous[id] >= 15;
  $("character-sprite").src =
    "assets/" +
    (id === "giffany" && !home
      ? prefs.horror && w().time === 3 && w().secrets.length
        ? "glitchglare_01.png"
        : angry
          ? "recrimination_1.png"
          : S.nodes[s.node]?.pose === "happy"
            ? "carryingamused_3.png"
            : s.affection[id] >= 300
              ? "normalcute_01.png"
              : c.idle
      : c.idle);
  $("character-sprite").alt = name(id);
  drawCostume();
}
function enter(id) {
  E.enter(s, id, S);
  if (S.nodes[id].complete) {
    const key = "done:" + S.nodes[id].complete;
    if (!w().badges.includes(key)) {
      add(w().badges, key);
      W.bond(s, s.character, 100);
      w().coins += 50;
      add(w().mail, s.character);
    }
  }
  save();
  resume(true);
}
function resume(animate = false) {
  close();
  clearInterval(timer);
  clearTimeout(autotimer);
  home = false;
  typing = false;
  display();
  const n = S.nodes[s.node],
    line =
      (s.node === "intro" && w().runs
        ? T(
            "Я помню прошлую весну. |I remember last spring. |Recuerdo la primavera pasada. |去年の春を覚えてる。",
          )
        : "") + n.text.replaceAll("{name}", s.name);
  $("speaker").textContent = name(s.character);
  $("choices").replaceChildren();
  $("next-button").hidden = false;
  $("next-button").textContent = ui[12];
  $("dialogue-text").textContent = "";
  $("dialogue-text").dataset.full = line;
  $("dialogue-panel").scrollTop = 0;
  say(line, s.character);
  if (
    animate === true &&
    prefs.speed &&
    !prefs.reduced &&
    !matchMedia("(prefers-reduced-motion:reduce)").matches
  ) {
    typing = true;
    let k = 0;
    timer = setInterval(() => {
      if (document.hidden) return;
      $("dialogue-text").textContent = line.slice(0, ++k);
      if (k >= line.length) finish();
    }, prefs.speed);
  } else finish();
}
function finish() {
  clearInterval(timer);
  typing = false;
  resetPose();
  const n = S.nodes[s.node];
  $("dialogue-text").textContent = $("dialogue-text").dataset.full;
  $("next-button").hidden = !!n.choices;
  $("choices").replaceChildren(
    ...(n.choices || []).map((c, i) =>
      btn(c.text, () => {
        const r = E.choose(s, i, S);
        if (r.awarded) {
          W.bond(s, s.character, r.awarded * 3);
          soundReward();
        }
        save();
        route(r.next);
      }),
    ),
  );
  schedule();
}
function schedule() {
  clearTimeout(autotimer);
  if (!document.hidden && auto && !home && !modal.open && !typing && !S.nodes[s.node].choices)
    autotimer = setTimeout(
      next,
      Math.max(2700, $("dialogue-text").textContent.length * 58),
    );
}
function next() {
  if (typing) return finish();
  if (!home && !modal.open && S.nodes[s.node].next) route(S.nodes[s.node].next);
}
function route(target) {
  if (target === "@map") {
    auto = false;
    renderHUD();
    map();
  } else if (target === "@chat") chat(s.character);
  else enter(target);
}
function visit(id) {
  w().room = ids.indexOf(id);
  enter(
    s.completed.includes(id + "Intro") ? id + "Return" : S.characters[id].intro,
  );
}
function clock() {
  if (W.advance(s)) {
    const id = ids[s.day % 3];
    s.chats[id].push({ role: "assistant", content: invitation(id) });
    s.chats[id] = s.chats[id].slice(-40);
    add(w().mail, id + "-" + s.day);
  }
  save();
  display();
}
function calendar() {
  openApp(date() + " · " + phases[w().time]);
  put(
    para(holiday() || weatherNames[w().weather]),
    ...phases.map((p, i) =>
      btn(
        p + " · " + places[[0, 1, 2, 8][i]],
        () => locationApp([0, 1, 2, 8][i]),
        i === w().time ? "on" : "",
      ),
    ),
    row(
      btn(
        T(
          "Дождаться следующего периода|Wait one period|Esperar un turno|次の時間へ",
        ),
        () => {
          clock();
          calendar();
        },
      ),
      btn(ui[22], rest),
    ),
  );
}
function rest() {
  if (w().room === 8 && (s.day - 1) % 10 === 8 && !w().days.includes("task")) {
    w().coins += 90;
    add(w().badges, "task");
  }
  add(w().visits, "8");
  w().time = 3;
  clock();
  calendar();
}
function map() {
  openApp(ui[0] + " · " + date() + " · " + hour());
  put(
    row(
      btn("◷ " + phases[w().time], calendar),
      btn(ui[2], bag),
      btn(ui[22], rest),
    ),
    group(
      "grid",
      ...places.map((p, i) => {
        const b = btn("", () => locationApp(i), "map-card"),
          c = scene(i);
        b.append(c, el("strong", p));
        return b;
      }),
    ),
  );
}
function scene(i) {
  const c = el("canvas", "", "landscape");
  c.width = 320;
  c.height = 200;
  if (i === 0) {
    c.style.background = "url(assets/classroom.png) center/cover";
    c.style.filter = "brightness(" + (w().time === 3 ? 0.5 : 1) + ")";
  } else paint(c, i, w().time, w().weather, w().decor);
  return c;
}
function result(title, text, back = map) {
  openApp(title);
  put(para(text), btn(ui[16], back));
}
function activity(i, id = null) {
  const a = w();
  if (a.energy < 15)
    return result(
      places[i],
      T(
        "Нужен отдых в общежитии.|Rest at the dorm.|Descansa en la residencia.|寮で休もう。",
      ),
      calendar,
    );
  a.energy -= 15;
  a.activities++;
  let bonus = holiday() ? 50 : 25;
  const daily = (s.day - 1) % 10 === i && !a.days.includes("task");
  if (i === [0, 1, 2, 8][a.time]) bonus += 15;
  if (daily) {
    bonus += 90;
    add(a.days, "task");
    add(a.badges, "task");
  }
  a.coins += bonus;
  add(a.visits, String(i));
  if (a.visits.length === 10) add(a.badges, "map");
  if ([0, 2, 3, 7].includes(i)) a.intellect = cap(a.intellect + 8);
  if (i === 1) a.health = cap(a.health + 10);
  if (a.energy < 20) a.health = cap(a.health - 8);
  if (i === 4) {
    a.energy = cap(a.energy + 40);
    a.health = cap(a.health + 8);
  }
  if ([5, 6, 9].includes(i)) s.charisma = cap(s.charisma + 6);
  if (id) W.bond(s, id, 100 + (i === 5 ? 80 : 0) + Math.floor(s.charisma / 5));
  let extra = "";
  if (i === 6) {
    const prize = Math.floor(Math.random() * 3);
    a.bag[prize] = cap(a.bag[prize] + 1, 99);
    extra = " + " + items[prize];
  }
  const messages = L(
    "На доске проступило число 07.~Последний бросок попал в кольцо!~В журнале появилась новая строфа.~Между страницами лежит записка «ECHO».~За обедом вы обменялись историями.~Вы смотрите на город и держитесь за руки.~Под сакурой нашёлся подарок.~На мониторе мигает ECHO.TXT.~Комната стала уютнее.~После кино вы гуляете под неоном.|07 appears on the blackboard.~A perfect shot!~A new stanza fills the page.~A note says ECHO.~You share stories over lunch.~You hold hands above the city.~A gift under the cherry tree!~ECHO.TXT blinks on screen.~A cosy room.~A neon walk after the movies.|Aparece 07 en la pizarra.~¡Encestaste!~Una estrofa nueva.~Una nota dice ECHO.~Historias durante el almuerzo.~De la mano ante la ciudad.~Un regalo bajo el cerezo.~Parpadea ECHO.TXT.~Un cuarto acogedor.~Paseo después del cine.|黒板に07が浮かぶ。~シュート成功！~新しい一節。~紙にECHOとある。~昼食とお話。~手をつないで街を眺めた。~桜の下に贈り物！~画面にECHO.TXT。~居心地のよい部屋。~映画の後で散歩した。",
  );
  clock();
  result(
    places[i],
    messages[i] +
      "\n+" +
      bonus +
      " 🪙 " +
      extra +
      (id ? " · ♥ " + name(id) : ""),
    () => locationApp(i),
  );
}
function locationApp(i) {
  w().room = i;
  add(w().visits, String(i));
  if (w().visits.length === 10) add(w().badges, "map");
  save();
  display();
  openApp(places[i] + " · " + phases[w().time]);
  put(scene(i));
  const id = ids[i];
  if (id)
    put(
      row(
        btn(name(id), () => visit(id), "primary"),
        btn(games[[4, 0, 1][i]], () => mini([4, 0, 1][i])),
        btn(ui[5], () => chat(id)),
      ),
    );
  const actions = L(
    "Урок~Тренировка~Чтение~Учиться~Обед~Свидание~Прогулка~Программирование~Сон~Кино и прогулка|Lesson~Practice~Reading~Study~Lunch~Date~Walk~Programming~Sleep~Movie and walk|Clase~Entrenar~Lectura~Estudiar~Almuerzo~Cita~Paseo~Programar~Dormir~Cine y paseo|授業~練習~読書~勉強~昼食~デート~散歩~プログラミング~睡眠~映画と散歩",
  );
  if ([4, 5, 9].includes(i)) {
    put(
      para(actions[i] + " · −15 ⚡"),
      row(...ids.map((c) => btn(name(c), () => activity(i, c)))),
    );
  } else if (i !== 8)
    put(btn(actions[i] + " · −15 ⚡", () => activity(i, id), "primary"));
  if (i === 7)
    put(
      row(
        btn("Explorer", explorer),
        btn("Security", security),
        btn("Terminal", terminal),
      ),
    );
  if (i === 9)
    put(
      row(
        btn(ui[6], storeApp),
        btn(games[8], () => mini(8)),
      ),
    );
  if (i === 8)
    put(
      row(
        btn(ui[22], rest),
        btn(ui[2], bag),
        btn(games[7], () => mini(7)),
      ),
    );
  if (i === 5 && w().time >= 2 && met())
    put(
      btn(
        "✦ " + T("Последний звонок|Last bell|Última campana|最後の鐘"),
        finale,
        "primary",
      ),
    );
  if (i === 6) put(btn(games[3], () => mini(3)));
  put(row(btn(ui[0], map), btn(ui[1], journal)));
}
function friend(id) {
  const a = w(),
    r = W.level(s.affection[id]);
  openApp(name(id) + " · " + ranks[r]);
  const art = img(S.characters[id].portrait, "gallery");
  const suit = el("canvas");
  art.onload = () => costume(art, suit, id, a.clothes[id], false);
  put(
    group("outfit", art, suit),
    para("♥ " + s.affection[id] + (r < 6 ? " / " + W.levels[r + 1] : "")),
    ...["friend", "trust", "jealous"].map((k, i) =>
      meter(stats[5 + i], a[k][id], i),
    ),
  );
  const lines = L(
    "Кажется, мы ещё не знакомы.~Я уже узнаю твои шаги в коридоре.~У меня для тебя место у окна!~Я тебе доверяю. Даже седьмую кассету.~Я ждала тебя на крыше.~Хочу встретить с тобой следующий рассвет.~Даже если весна повторится, мы узнаем друг друга.|We haven’t met yet.~I know your footsteps.~I saved a seat for you!~I trust you with tape seven.~I waited on the roof.~Stay until sunrise?~Even in another spring we will meet again.|Aún no nos conocemos.~Reconozco tus pasos.~¡Te guardé un asiento!~Te confío la cinta siete.~Te esperé en la azotea.~¿Hasta el amanecer?~Nos veremos en otra primavera.|初めまして。~足音でわかるよ。~席を取ったよ！~七番のテープを託すね。~屋上で待ってたよ。~朝まで一緒にいよう。~次の春にも会おう。",
  );
  put(
    para(lines[r]),
    row(
      btn(places[ids.indexOf(id)], () => visit(id)),
      btn(ui[24], () => chat(id)),
      btn(ui[23] + " ♥", () => bag(id)),
    ),
    row(
      ...[0, 1, 2].map((i) =>
        btn(
          ["Original", "Mint", "Sunset"][i],
          () => {
            a.clothes[id] = i;
            save();
            resetPose();
            friend(id);
          },
          a.clothes[id] === i ? "on" : "",
        ),
      ),
    ),
  );
  for (let index = r; index > 0; index--)
    put(
      btn(
        (a.pages.includes("rank" + id + index) ? "✓ " : "✦ ") +
          ranks[index] +
          " · " +
          places[[0, 4, 6, 3, 5, 9, 5][index]],
        () => rendezvous(id, index),
      ),
    );
}
function storeApp() {
  openApp("Rokko Store · 🪙 " + w().coins);
  const grid = group("grid");
  items.forEach((n, i) => {
    const b = btn(n + " · 🪙 " + W.prices[i], () => {
      if (W.buy(s, i)) {
        save();
        storeApp();
        toast("+1 " + n);
      }
    });
    b.disabled = w().coins < W.prices[i] || w().bag[i] >= 99;
    grid.append(b);
  });
  put(
    grid,
    row(
      btn(ui[2], () => bag()),
      btn(ui[3], arcade),
    ),
  );
}
function bag(preferred) {
  openApp(ui[2]);
  if (!w().bag.some(Boolean))
    put(para(T("Рюкзак пуст.|Your bag is empty.|Bolsa vacía.|空です。")));
  w().bag.forEach((count, i) => {
    if (!count) return;
    put(el("strong", items[i] + " × " + count));
    if (i === 3 || i === 4) {
      put(
        row(
          btn(i === 3 ? "+35 ⚡" : places[8] + " ✦", () => {
            if (i === 4) {
              w().decor = 1;
            } else w().energy = cap(w().energy + 35);
            w().bag[i]--;
            save();
            display();
            bag();
          }),
        ),
      );
      return;
    }
    const options = (preferred ? [preferred] : ids).map((id) => {
      const b = btn("♥ " + name(id), () => {
        const gain = W.give(s, i, id);
        if (gain) {
          soundReward();
          save();
          bag(preferred);
          toast("♥ +" + gain);
        }
      });
      b.disabled = i >= 5 && W.level(s.affection[id]) < i - 4;
      return b;
    });
    if (i >= 5) put(el("small", ranks[i - 4] + " +"));
    put(row(...options));
  });
  put(row(btn(ui[6], storeApp), btn(ui[0], map)));
}
function journal() {
  openApp("Rokko Diary · " + date());
  const note = field(ui[1], w().diary, 2000, "textarea");
  note.oninput = () => {
    w().diary = note.value;
    save();
  };
  put(
    note,
    row(btn(ui[9], saves), btn("Gallery", gallery)),
    ...w().notes.slice().reverse().map(para),
    ...w().poems.map(para),
    ...s.history
      .slice()
      .reverse()
      .map((m) => el("div", m.speaker + " · " + m.text, "entry")),
  );
}
function player() {
  openApp("Rokko Music");
  for (const f of [
    "menutheme.mp3",
    "conversationtheme.mp3",
    "Sully.mp3",
    "yourreality.mp3",
  ])
    put(
      row(
        btn(
          (track === f ? "♫ " : "") + f,
          () => {
            prefs.sound = true;
            manualMusic = true;
            settingsChanged();
            play(f);
            player();
          },
          track === f ? "on" : "",
        ),
      ),
    );
  put(
    row(
      btn(prefs.sound ? "Ⅱ" : "▶", () => {
        toggleSound();
        player();
      }),
      btn("Auto", () => {
        manualMusic = false;
        display();
        player();
      }),
    ),
  );
}
function invitation(id) {
  return [
    T(
      "В классе осталась твоя кассета. Увидимся?|You left a tape in class. Meet me?|Dejaste una cinta en clase. ¿Nos vemos?|教室にテープを忘れたよ。会える？",
    ),
    T(
      "На площадке свободно. Сыграем?|The court is free. Play a round?|La cancha está libre. ¿Jugamos?|コートが空いたよ。遊ぼう？",
    ),
    T(
      "У меня новая строчка для нашего стихотворения.|I wrote a line for our poem.|Escribí un verso para nuestro poema.|詩に一行書いたよ。",
    ),
  ][ids.indexOf(id)];
}
function unread() {
  return w().mail.filter((m) => !w().read.includes(m)).length;
}
function mail() {
  openApp("Rokko Mail");
  const a = w();
  put(
    para(mission()),
    btn(
      (a.days.includes("task") ? "✓ " : "+90 🪙 ") + places[(s.day - 1) % 10],
      () => locationApp((s.day - 1) % 10),
    ),
    para(
      T(
        "Выполни занятие в указанном месте. Награда придёт автоматически.|Do an activity there to earn the reward.|Haz una actividad allí para cobrar.|その場所で活動すると報酬がもらえる。",
      ),
    ),
  );
  if (met())
    put(
      btn("??? · 07", () =>
        result(
          "???",
          T(
            "Меня нет в списке учеников. Найди число на обороте коробки. В Security я оставил только одну ошибку.|I am missing from the roster. Check the back of the box. I left one error in Security.|No estoy en la lista. Mira el reverso de la caja y busca el error en Security.|名簿に名前がない。箱の裏とSecurityの異常を調べて。",
          ),
          security,
        ),
      ),
    );
  for (const m of a.mail.slice().reverse()) {
    const id = ids.find((k) => m.startsWith(k));
    add(a.read, m);
    if (id) put(row(btn(name(id) + " · " + invitation(id), () => chat(id))));
    else put(para("Rokko · " + m));
  }
  save();
}
function gallery() {
  openApp("Rokko Gallery");
  put(btn("Romance Academy 7 · BOX_07", () => boxArt(false), "primary"));
  const g = group("grid");
  for (const id of ids) {
    const b = btn(name(id), () => friend(id));
    if (s.affection[id] > 0)
      b.append(img(S.characters[id].portrait, "gallery"));
    else b.append(el("small", "🔒 ♥ 1"));
    g.append(b);
  }
  put(g, el("h3", T("Награды|Achievements|Logros|実績")));
  const badges = {
    bond: "♥ 100",
    task: "✓ " + ui[21],
    gift: "🎁 " + ui[23],
    map: "10 / 10 " + ui[0],
    echo: "ECHO 07",
  };
  for (const key of w().badges)
    put(
      el(
        "div",
        "★ " +
          (badges[key] ||
            (/^game\d/.test(key)
              ? games[+key.slice(4)]
              : key.replace("done:", ""))),
        "entry",
      ),
    );
  for (const key of w().keepsakes) {
    const [id, r] = key.split(":");
    if (ids.includes(id)) put(para("♦ " + name(id) + " · " + ranks[r]));
  }
  for (const key of w().endings)
    if (["spring", "echo", "solo"].includes(key))
      put(btn("★ " + key, () => ending(key, true)));
}
function boxArt(back) {
  openApp("Romance Academy 7 · VHS / 07");
  const card = btn("", null, "boxart");
  card.onclick = () => boxArt(!back);
  const cover = img(back ? "box-back.png" : "box-front.png");
  cover.alt = back ? "Romance Academy 7 · 9/10" : "Romance Academy 7";
  card.append(cover);
  put(
    card,
    row(
      btn(T("Перевернуть коробку|Flip the box|Girar la caja|箱を裏返す"), () =>
        boxArt(!back),
      ),
      btn("Explorer", explorer),
    ),
    el(
      "small",
      T(
        "«Гравити Фолз» · сезон 2, серия 5 · «Зус и настоящая девушка»|Gravity Falls · S2 E5 · Soos and the Real Girl|Gravity Falls · T2 E5 · Soos y la chica real|怪奇ゾーン グラビティフォールズ · 第2期 第5話",
      ),
    ),
  );
}
function explorer() {
  openApp("Rokko Explorer · R:/ACADEMY");
  put(
    group(
      "list",
      btn("BOX_07.PNG", () => boxArt(false)),
      btn("ECHO.TXT", () => {
        add(w().secrets, "file");
        save();
        result(
          "ECHO.TXT",
          T(
            "В 22:00 напиши ECHO и дробь с коробки через пробел. Первая запись хранит голоса тех, кто закончил игру.|At 22:00 type ECHO, a space, and the fraction on the box. The first tape holds past players’ voices.|A las 22:00 escribe ECHO, espacio y la fracción de la caja. La cinta guarda voces antiguas.|22時にECHO、空白、箱の分数を入力。テープに昔の声がある。",
          ),
          terminal,
        );
      }),
      btn("STUDIO.JSON", studio),
      btn("ROKKO.LOG", () =>
        result(
          "ROKKO.LOG",
          T(
            "2000. Создатели собрали академию из школьных дневников. Седьмой выпуск помнит каждое прощание.|2000. Built from school diaries. Version seven remembers every goodbye.|2000. Creada con diarios escolares. La séptima versión recuerda cada despedida.|2000年、日記から生まれた学園。第七版はすべての別れを覚えている。",
          ),
          explorer,
        ),
      ),
    ),
  );
}
function security() {
  openApp("Rokko Security");
  put(
    para(
      T(
        "Выбери испорченную запись.|Find the corrupted record.|Busca el registro dañado.|壊れた記録を探して。",
      ),
    ),
  );
  const bad = Math.floor(Math.random() * 9);
  put(
    group(
      "board",
      ...Array.from({ length: 9 }, (_, i) =>
        btn(i === bad ? "R0KK0" : "ROKKO", () => {
          if (i !== bad) {
            toast("×");
            return;
          }
          add(w().secrets, "scan");
          save();
          result("R0KK0", "✓ ECHO.TXT · 22:00", explorer);
        }),
      ),
    ),
  );
}
function terminal() {
  openApp("Rokko Terminal");
  const input = field("ECHO …"),
    out = el("div", "R:/ACADEMY> HELP · DIR · TIME · ECHO", "terminal");
  function run() {
    const cmd = input.value.trim().toUpperCase();
    input.value = "";
    if (cmd === "DIR") return explorer();
    if (cmd === "TIME") return calendar();
    if (
      cmd === "ECHO 9/10" &&
      w().time === 3 &&
      ["scan", "file"].every((k) => w().secrets.includes(k))
    ) {
      add(w().secrets, "key");
      add(w().badges, "echo");
      save();
      out.textContent = T(
        "Голос 07 — это ты из прошлого прохождения. Чтобы разорвать петлю, собери трёх друзей на крыше. Каждому нужно 10 доверия.|Voice 07 is you from a past run. Break the loop on the roof with all three friends at 10 trust each.|La voz 07 eres tú en otra partida. Reúne a tus amigas en la azotea con 10 de confianza cada una.|声07は前のあなた。3人の信頼を10にして屋上へ。",
      );
      return;
    }
    out.textContent =
      "R:/ > Security + ECHO.TXT + BOX_07.PNG · 22:00\nDIR / TIME";
  }
  input.onkeydown = (e) => {
    if (e.key === "Enter") run();
  };
  put(
    out,
    input,
    row(
      btn("Enter", run),
      btn("Security", security),
      btn("Explorer", explorer),
    ),
  );
  input.focus();
}
function finale() {
  openApp("07 · " + places[5]);
  put(
    scene(5),
    para(
      T(
        "Giffany · Если стереть запись, мы перестанем помнить друг друга!\nMonika · А если оставить, мы так и будем повторять этот день.\nSully · Хватит спорить. Давайте запишем завтрашний день вместе.|Giffany · Erase the tape and we forget each other!\nMonika · Keep it and today repeats forever.\nSully · Stop fighting. Let’s record tomorrow together.|Giffany · ¡Si borramos la cinta, olvidaremos todo!\nMonika · Si la guardamos, este día se repite.\nSully · Grabemos el mañana juntas.|Giffany · 消したら忘れちゃう！\nMonika · 残すと今日が繰り返す。\nSully · みんなで明日を録ろう。",
      ),
    ),
  );
  put(
    row(
      btn(T("Стереть|Erase|Borrar|消去"), () => ending("solo")),
      btn(T("Оставить|Keep|Guardar|残す"), () => ending("echo")),
    ),
  );
  if (w().secrets.includes("key") && ids.every((id) => w().trust[id] >= 10))
    put(
      btn(
        T("Записать завтра|Record tomorrow|Grabar mañana|明日を録る"),
        () => ending("spring"),
        "primary",
      ),
    );
  else put(para("🔒 ECHO · " + stats[6] + " ≥ 10 × 3"));
}
function ending(key, replay = false) {
  if (!replay) {
    w().finished = true;
    add(w().endings, key);
    save();
  }
  openApp("END · " + key.toUpperCase());
  put(
    scene(key === "spring" ? 6 : 5),
    para(
      T(
        {
          solo: "Впервые в классе тихо. На чистой доске ты пишешь своё имя. В коридоре кто-то отвечает новым «привет».|A quiet classroom. You write your name. A new hello echoes outside.|Un aula vacía. Escribes tu nombre. Afuera alguien te saluda.|静かな教室に名前を書く。廊下から新しい挨拶が響く。",
          echo: "Восемь утра. Те же книги падают на пол. Giffany улыбается и называет тебя по имени до знакомства.|Eight again. The same books fall. Giffany knows your name already.|Las ocho otra vez. Caen los libros. Giffany ya sabe tu nombre.|また朝八時。本が落ちる。ギファニーはもう名前を知っている。",
          spring:
            "Седьмая кассета заканчивается. За окном распускается сакура. Вы втроём слышите смех Giffany на следующей, ещё не записанной дорожке. Завтра наступило.|Tape seven ends. Cherry blossoms open. You hear Giffany laugh on a blank track. Tomorrow arrived.|Termina la cinta siete. Florecen los cerezos. Giffany ríe en una pista en blanco. Llegó el mañana.|七番のテープが終わり、桜が咲く。空白の音声に笑い声。明日が来た。",
        }[key],
      ),
    ),
    row(btn(ui[13], goHome), btn(ui[14], start)),
  );
}
function arcade() {
  openApp("Rokko Arcade");
  put(
    group(
      "grid",
      ...games.map((g, i) =>
        btn((w().badges.includes("game" + i) ? "★ " : "") + g, () => mini(i)),
      ),
    ),
    para(
      T(
        "Первая победа в каждой игре за день даёт 40 монет и 75 очков отношений.|First win per game each day earns 40 coins and 75 bond points.|La primera victoria diaria por juego da 40 monedas y 75 puntos.|各ゲームの初勝利で毎日40コインと75ポイント。",
      ),
    ),
  );
}
function mini(i) {
  openApp(games[i]);
  const board = group("board"),
    status = para(""),
    again = () => mini(i),
    random = (n) => Math.floor(Math.random() * n);
  const win = () => {
    const gain = W.win(s, i);
    save();
    soundReward();
    result(
      "★ " + games[i],
      gain
        ? "♥ +75 · 🪙 +40"
        : T(
            "Сегодня награда уже получена.|Reward claimed today.|Premio ya recibido.|本日受取済み。",
          ),
      arcade,
    );
  };
  const lose = () =>
    result(
      games[i],
      T("Попробовать ещё раз?|Try again?|¿Otra vez?|再挑戦？"),
      again,
    );
  put(row(btn(ui[3], arcade), btn("↻", again)), status);
  if (i === 0 || i === 2) {
    const rhythm = i === 2,
      goal = rhythm ? 5 : 3;
    let score = 0,
      attempts = 0,
      raf,
      last = -1,
      beatIndex = -1;
    const audio =
      rhythm && prefs.sound && window.AudioContext ? new AudioContext() : null;
    const prior = music.paused;
    if (audio) music.pause();
    function pulse(index) {
      if (!audio) return;
      const tone = audio.createOscillator(),
        gain = audio.createGain();
      tone.type = "triangle";
      tone.frequency.value = [392, 494, 587, 784, 659, 587, 494, 440][
        index % 8
      ];
      gain.gain.value = prefs.volume * 0.5;
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.32);
      tone.connect(gain);
      gain.connect(audio.destination);
      tone.start();
      tone.stop(audio.currentTime + 0.35);
    }
    const lane = group("lane"),
      ball = el("b", rhythm ? "♫" : "🏀");
    lane.append(ball);
    const playClock = PageLifecycle.clock(document);
    const start = playClock.now(),
      period = rhythm ? 750 : 1050;
    function beat() {
      const t = (playClock.now() - start) / period;
      const index = Math.floor(t - 0.5);
      if (!document.hidden && index > beatIndex) {
        pulse(index);
        beatIndex = index;
      }
      ball.style.left = 50 - 44 * Math.cos(t * Math.PI) + "%";
      raf = requestAnimationFrame(beat);
    }
    beat();
    dispose = () => {
      playClock.close();
      cancelAnimationFrame(raf);
      if (audio) {
        audio.close();
        if (!prior) play();
      }
    };
    status.textContent =
      T(
        "Нажимай в зелёной зоне.|Tap in the green zone.|Pulsa en la zona verde.|緑のゾーンで押して。",
      ) +
      " × " +
      goal;
    const hit = btn(
      rhythm ? "♫" : "🏀",
      () => {
        const turn = Math.floor((playClock.now() - start) / period);
        if (last === turn) return;
        last = turn;
        attempts++;
        if (Math.abs(parseFloat(ball.style.left) - 50) < 13) {
          score++;
          soundReward();
        }
        status.textContent =
          score + " / " + goal + " · " + (goal + 3 - attempts) + " ♡";
        if (score === goal) win();
        else if (attempts === goal + 3) lose();
      },
      "primary",
    );
    put(lane, row(hit));
    hit.focus();
    return;
  }
  if (i === 1) {
    let poem = [];
    const sets = L(
      "Луна~Ветер~Дождь~шепчет~рисует~хранит~наши сны~след весны~тихий свет|Moon~Wind~Rain~whispers~paints~keeps~our dreams~spring traces~soft light|La luna~El viento~La lluvia~susurra~pinta~guarda~sueños~la primavera~una luz|月~風~雨~ささやく~描く~守る~夢~春~光",
    );
    const step = () => {
      status.textContent = poem.join(" ");
      board.replaceChildren(
        ...sets.slice(poem.length * 3, poem.length * 3 + 3).map((v) =>
          btn(v, () => {
            poem.push(v);
            if (poem.length === 3) {
              w().poems.unshift(poem.join(" "));
              w().poems = w().poems.slice(0, 20);
              win();
            } else step();
          }),
        ),
      );
    };
    step();
    put(board);
    return;
  }
  if (i === 3) {
    let count = 0;
    const targets = new Set();
    while (targets.size < 3) targets.add(random(24));
    status.textContent = "✦ × 3";
    board.style.gridTemplateColumns = "repeat(6,1fr)";
    for (let k = 0; k < 24; k++) {
      let b = btn(targets.has(k) ? "✦" : "✧", () => {
        if (!targets.has(k)) return;
        b.disabled = true;
        b.textContent = "✓";
        if (++count === 3) win();
      });
      board.append(b);
    }
    put(board);
    return;
  }
  if (i === 4) {
    let q = 0;
    const step = () => {
      const a = 2 + random(10),
        b = 2 + random(9),
        answer = q ? a * b : a + b;
      status.textContent =
        q + 1 + "/3 · " + a + (q ? " × " : " + ") + b + " = ?";
      let pos = random(3);
      board.replaceChildren(
        ...[0, 1, 2].map((j) =>
          btn(answer + j - pos, () => {
            if (j !== pos) return lose();
            if (++q === 3) win();
            else step();
          }),
        ),
      );
    };
    step();
    put(board);
    return;
  }
  if (i === 5 || i === 8) {
    let score = 0,
      moves = 0,
      pos = -1;
    const symbol = i === 5 ? "♥" : "★",
      cells = Array.from({ length: 9 }, (_, j) =>
        btn("·", () => {
          if (pos === j) {
            if (i === 5 && cells[j].textContent === "🪙") {
              w().coins += 3;
              save();
            }
            score++;
            pos = -1;
            cells[j].textContent = "✓";
            if (score === 6) win();
          } else if (i === 8 && cells[j].textContent === "×") lose();
        }),
      );
    board.append(...cells);
    put(board);
    const tick = () => {
      if (document.hidden) return;
      if (moves++ >= 14) return lose();
      status.textContent = symbol + " " + score + " / 6 · " + moves + " / 14";
      pos = random(9);
      cells.forEach((b, j) => {
        b.textContent =
          pos === j
            ? i === 5 && moves % 3 === 0
              ? "🪙"
              : symbol
            : i === 8 && random(3) === 0
              ? "×"
              : "·";
        b.className = pos === j ? "primary" : "";
      });
    };
    tick();
    const handle = setInterval(tick, 850);
    dispose = () => clearInterval(handle);
    return;
  }
  if (i === 6) {
    let tiles = [1, 2, 3, 4, 5, 6, 7, 8, 0],
      blank = 8;
    const near = (j) =>
      Math.abs((j % 3) - (blank % 3)) +
        Math.abs(Math.floor(j / 3) - Math.floor(blank / 3)) ===
      1;
    function move(j) {
      if (!near(j)) return;
      tiles[blank] = tiles[j];
      tiles[j] = 0;
      blank = j;
    }
    do {
      for (let j = 0; j < 35; j++) move(random(9));
    } while (tiles.join("") === "123456780");
    function draw() {
      board.replaceChildren(
        ...tiles.map((v, j) =>
          btn(v || " ", () => {
            move(j);
            if (tiles.join("") === "123456780") win();
            else draw();
          }),
        ),
      );
    }
    draw();
    status.textContent = "1 2 3 / 4 5 6 / 7 8 □";
    put(board);
    return;
  }
  if (i === 7) {
    const pet = img("cat.png", "gallery");
    pet.style.width = "140px";
    status.textContent = "♥ " + w().pet + " / 100";
    put(
      pet,
      row(
        btn("🍙 +20", () => {
          w().pet = cap(w().pet + 20);
          save();
          if (w().pet === 100) win();
          else again();
        }),
        btn("⚽ +10", () => {
          w().pet = cap(w().pet + 10);
          save();
          if (w().pet === 100) win();
          else again();
        }),
      ),
    );
    return;
  }
}
function messenger() {
  openApp("Rokko Messenger");
  for (const id of ids)
    put(
      row(
        btn(
          name(id) +
            " · " +
            (s.chats[id].at(-1)?.content || invitation(id)).slice(0, 72),
          () => chat(id),
        ),
      ),
    );
  put(
    row(
      btn("Giffany + Sully + Monika", () =>
        result(
          "Rokko · #07",
          met()
            ? T(
                "Monika · Седьмая кассета опять в классе.\nGiffany · Не трогай её!\nSully · Давайте встретимся вечером на крыше.|Monika · Tape seven is back.\nGiffany · Leave it alone!\nSully · Meet on the roof tonight.|Monika · Volvió la cinta.\nGiffany · ¡No la toques!\nSully · Nos vemos en la azotea.|Monika · テープが戻った。\nGiffany · 触らないで！\nSully · 今晩屋上で。",
              )
            : mission(),
          messenger,
        ),
      ),
      btn(ui[8], settings),
    ),
  );
}
let model = null,
  loading = false,
  serverAI = false;
async function loadAI() {
  if (loading || model) return;
  loading = true;
  const lbl = $("ai-state");
  try {
    if (!navigator.gpu) throw Error("WebGPU");
    const lib = await import("./webllm.mjs");
    model = await lib.CreateMLCEngine("Qwen2.5-0.5B-Instruct-q4f32_1-MLC", {
      initProgressCallback: (p) => {
        if (lbl) lbl.textContent = p.text;
      },
    });
    prefs.model = 1;
    settingsChanged();
    toast("Qwen 2.5 ✓");
    if (lbl) lbl.textContent = "Qwen 2.5 ✓";
  } catch {
    const msg = T(
      "Модель не загрузилась. Проверь интернет и WebGPU.|Model unavailable. Check WebGPU and network.|Revisa la red y WebGPU.|WebGPUと通信を確認して。",
    );
    if (lbl) lbl.textContent = msg;
    toast(msg);
  } finally {
    loading = false;
  }
}
const aiMode = () =>
  prefs.model === 1 && model
    ? "Qwen 2.5"
    : prefs.model === 0 && connection.model
      ? "API · " + connection.model
      : prefs.model === 0 && serverAI
        ? "API"
        : T("Сценарный чат|Scripted chat|Chat sin IA|定型会話");
const tongues = ["ru-RU", "en-US", "es-ES", "ja-JP"];
function chat(id) {
  openApp("Messenger · " + name(id));
  const log = el("div", "", "chat-log"),
    input = field(ui[5], "", 500),
    send = btn(T("Отправить|Send|Enviar|送信"), submit, "primary"),
    mic = btn("🎙", listen),
    avatar = img(S.characters[id].portrait),
    form = group("chat-form", input, mic, send);
  const label = el("small", aiMode()),
    memory = field(
      T(
        "Что мне запомнить?|What should I remember?|¿Qué debo recordar?|覚えてほしいこと",
      ),
      w().memory[id],
      500,
    );
  memory.onchange = () => {
    w().memory[id] = memory.value;
    save();
  };
  const recognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  mic.disabled = !recognition;
  mic.title = recognition
    ? T("Диктовка|Dictate|Dictar|音声入力")
    : T(
        "Браузер не поддерживает диктовку|Dictation unavailable|Dictado no disponible|音声入力なし",
      );
  function listen() {
    const r = new recognition();
    r.lang = tongues[lang];
    mic.disabled = true;
    r.onresult = (e) => {
      input.value = e.results[0][0].transcript.slice(0, 500);
      input.focus();
    };
    r.onerror = () => toast(mic.title + " ×");
    r.onend = () => (mic.disabled = false);
    dispose = () => r.abort();
    try {
      r.start();
    } catch {
      mic.disabled = false;
    }
  }
  put(group("chat-head", avatar, label, btn("⚙", settings)), log, form, memory);
  function draw() {
    log.replaceChildren();
    for (const m of s.chats[id])
      log.append(el("div", m.content, "bubble " + m.role));
    if (!log.childElementCount) log.append(para(invitation(id)));
    log.scrollTop = log.scrollHeight;
  }
  draw();
  input.onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) submit();
  };
  input.focus();
  async function submit() {
    const text = input.value.trim();
    if (!text || send.disabled) return;
    const run = epoch,
      arr = s.chats[id];
    input.value = "";
    send.disabled = true;
    arr.push({ role: "user", content: text });
    draw();
    label.textContent = "…";
    const fact = text.match(
      /(?:запомни|люблю|мне нравится|remember|i love|recuerda|me gusta|好き|覚えて)[,:：\s]*(.{1,150})/i,
    );
    if (fact)
      w().memory[id] = (w().memory[id] + " " + fact[1]).trim().slice(-500);
    memory.value = w().memory[id];
    save();
    const context = [
      s.name,
      w().favourite,
      w().memory[id],
      ranks[W.level(s.affection[id])],
      s.flags.join(", "),
      w().runs,
    ].join(" / ");
    const messages = arr
      .slice(-10)
      .map((m) => ({ ...m, content: m.content.slice(0, 500) }));
    let reply;
    try {
      if (
        (model && prefs.model === 1) ||
        (prefs.model === 0 && connection.model)
      ) {
        const role = [
          "a playful exchange student who loves music",
          "a direct and kind basketball player",
          "a thoughtful poet",
        ][ids.indexOf(id)];
        const conversation = [
          {
            role: "system",
            content: `You are ${name(id)}, ${role} in Romance Academy. Reply briefly in ${locales[lang]}. Student name, interests, memories, bond, choices and past runs: ${context}`,
          },
          ...messages,
        ];
        if (prefs.model === 0)
          reply = await connectAI(connection, conversation);
        else {
          const res = await model.chat.completions.create({
            messages: conversation,
            max_tokens: 128,
          });
          reply = res.choices[0].message.content;
        }
      } else if (serverAI && prefs.model === 0) {
        const r = await fetch("./api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            character: id,
            context,
            language: locales[lang],
            messages,
          }),
          signal: AbortSignal.timeout(35000),
        });
        if (!r.ok) throw Error();
        reply = (await r.json()).reply;
      } else if (/помни|люблю|remember|recuerda|覚え|好き/i.test(text))
        reply =
          T("Я запомню, |I remember, |Lo recuerdo, |覚えてるよ、") +
          s.name +
          " · " +
          (w().memory[id] || w().favourite || "♥");
      else if (!lang) reply = E.offlineReply(id, text, s);
      else {
        const other = L(
          "Привет!~Рада тебя видеть!~Я рядом.~Спасибо!~Как прошёл день?|Hi!~Good to see you!~I’m here. We can take a break together.~Thank you for telling me!~How was your day?|¡Hola!~¡Qué alegría verte!~Aquí estoy. Podemos descansar un rato.~¡Gracias por contármelo!~¿Cómo te fue hoy?|こんにちは！~会えて嬉しい！~そばにいるよ。少し休もう。~話してくれてありがとう！~今日はどうだった？",
        );
        reply = /sad|tired|triste|cansad|悲|疲/i.test(text)
          ? other[2]
          : /thank|gracias|ありがとう/i.test(text)
            ? other[3]
            : [
                other[0] + " " + s.name + " " + other[1],
                invitation(id),
                other[4],
              ][Math.floor(arr.length / 2) % 3];
      }
      if (!reply?.trim()) throw Error();
    } catch {
      reply = T(
        "Не удалось получить ответ модели. Настройки позволяют сменить режим.|Model unavailable. Change mode in Settings.|Modelo no disponible. Cambia el modo en Ajustes.|モデルに接続できません。設定をご確認ください。",
      );
    }
    if (run !== epoch) return;
    arr.push({ role: "assistant", content: reply.slice(0, 1600) });
    arr.splice(0, Math.max(0, arr.length - 40));
    save();
    if (log.isConnected) {
      send.disabled = false;
      label.textContent = aiMode();
      draw();
      say(reply, id);
      const happy = /♥|рад|love|спасиб|gracias|嬉/.test(reply.toLowerCase());
      avatar.src =
        "assets/" +
        (id === "giffany"
          ? happy
            ? "superhappy_03.png"
            : /зл|обид|angry/.test(text)
              ? "recrimination_1.png"
              : "normalcute_01.png"
          : S.characters[id].frames[happy ? 1 : 0]);
      input.focus();
    }
  }
}
function stylePicker() {
  const picker = el("fieldset", "", "style-picker");
  picker.append(
    el(
      "legend",
      T("Стиль интерфейса|Interface style|Estilo de interfaz|画面スタイル"),
    ),
  );
  for (const [value, title] of [
    ["y2k", "Y2K"],
    ["win98", "Windows 98"],
  ]) {
    const radio = el("input");
    radio.type = "radio";
    radio.name = "interface-style";
    radio.value = value;
    radio.checked = prefs.style === value;
    radio.onchange = () => {
      prefs.style = value;
      settingsChanged();
      drawCostume();
    };
    const preview = el("span", "", "sample " + value);
    preview.setAttribute("aria-hidden", "true");
    const option = el("label");
    option.append(preview, radio, el("span", title));
    picker.append(option);
  }
  return picker;
}
function settings() {
  openApp("Rokko Settings");
  const langs = select(
    ["Русский", "English", "Español", "日本語"],
    lang,
    (i) => {
      localStorage.setItem("ra.lang", locales[i]);
      location.reload();
    },
  );
  put(
    stylePicker(),
    row(
      btn(connectionTitle(), connections, "", "connections-button"),
      langs,
      btn(ui[9], saves),
      btn("Studio", studio),
    ),
  );
  for (const [key, label] of [
    ["dark", "Тёмная тема|Dark theme|Tema oscuro|ダーク"],
    ["crt", "CRT"],
    ["reduced", "Меньше движения|Reduce motion|Menos movimiento|動きを減らす"],
    ["horror", "Глитчи|Glitches|Fallos visuales|グリッチ"],
    ["sound", "Музыка|Music|Música|音楽"],
    ["voice", "Озвучка|Speech|Voz|読み上げ"],
  ]) {
    const b = btn((prefs[key] ? "☑ " : "☐ ") + T(label), () => {
      prefs[key] = !prefs[key];
      settingsChanged();
      play();
      settings();
    });
    if (key === "voice" && !window.speechSynthesis) b.disabled = true;
    put(b);
  }
  const vol = field("Volume");
  vol.type = "range";
  vol.min = 0;
  vol.max = 1;
  vol.step = 0.05;
  vol.value = prefs.volume;
  vol.oninput = () => {
    prefs.volume = +vol.value;
    settingsChanged();
  };
  put(
    vol,
    row(
      el("span", T("Скорость текста|Text speed|Velocidad|文字速度")),
      select(
        ["0", "1", "2", "3"],
        [0, 45, 25, 12].indexOf(prefs.speed),
        (i) => {
          prefs.speed = [0, 45, 25, 12][i];
          settingsChanged();
        },
      ),
    ),
  );
  const status = el("p", aiMode());
  status.id = "ai-state";
  put(
    el("h3", "AI · " + T("Режим чата|Chat mode|Modo de chat|チャット")),
    status,
    select(["Auto / API", "Qwen 2.5 · WebGPU", "Offline"], prefs.model, (i) => {
      prefs.model = i;
      settingsChanged();
      settings();
    }),
    para(
      T(
        "Модель загружается отдельно, несколько сотен МБ. Нужна поддержка WebGPU.|Separate model download, several hundred MB. WebGPU required.|Descarga de varios cientos de MB. Requiere WebGPU.|モデルは数百MB。WebGPUが必要です。",
      ),
    ),
    btn("Qwen 2.5 · " + ui[19], loadAI),
  );
  if (installPrompt)
    put(
      btn(T("Установить|Install|Instalar|インストール"), async () => {
        await installPrompt.prompt();
        installPrompt = null;
        settings();
      }),
    );
}
function download(file, value) {
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(value)], { type: "application/json" }),
    ),
    a = el("a");
  a.href = url;
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function upload(fn) {
  const f = el("input");
  f.type = "file";
  f.accept = ".json";
  f.onchange = async () => {
    try {
      if (!f.files[0] || f.files[0].size > 3000000) throw Error();
      fn(JSON.parse(await f.files[0].text()));
    } catch {
      toast("JSON ×");
    }
  };
  f.click();
}
function replace(raw) {
  const state = unpack(raw);
  ask(ui[19] + " · " + state.name + "?", () => {
    epoch++;
    s = state;
    save();
    if (s.started) resume();
    else goHome();
  });
}
function saves() {
  openApp(ui[9]);
  for (let i = 1; i <= 3; i++) {
    const key = "ra.slot." + i,
      data = read(key),
      load = btn(ui[19], () => replace(data));
    load.disabled = !data;
    const store = () => {
      // Reopening the dialog clears the storage error toast.
      if (save() && write(key, s)) saves();
    };
    put(
      row(
        el(
          "span",
          i +
            " · " +
            (data ? data.name + " / " + ui[21] + " " + data.day : "—"),
        ),
        btn(ui[18], () =>
          data ? ask(ui[18] + " #" + i + "?", store) : store(),
        ),
        load,
      ),
    );
  }
  put(
    row(
      btn(T("Экспорт сохранения|Export save|Exportar|書き出し"), () =>
        download("romance-academy-save.json", s),
      ),
      btn(T("Импорт сохранения|Import save|Importar|読み込み"), () =>
        upload(replace),
      ),
    ),
    el("h3", "WebDAV · HTTPS"),
  );
  const url = field(
      "https://…/rokko.json",
      localStorage.getItem("ra.dav") || "",
      1000,
    ),
    user = field("Login"),
    password = field("Password");
  password.type = "password";
  async function sync(push) {
    try {
      const target = new URL(url.value);
      if (target.protocol !== "https:" || target.username || target.password)
        throw Error("HTTPS");
      const headers = {};
      if (user.value) {
        const bytes = new TextEncoder().encode(
          user.value + ":" + password.value,
        );
        headers.Authorization = "Basic " + btoa(String.fromCharCode(...bytes));
      }
      const r = await fetch(target, {
        method: push ? "PUT" : "GET",
        headers,
        body: push ? JSON.stringify(s) : undefined,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) throw Error(r.status);
      if (!target.search) localStorage.setItem("ra.dav", target.href);
      if (!push) replace(await r.json());
      else toast("WebDAV ✓");
    } catch (e) {
      toast("WebDAV × " + e.message);
    }
  }
  put(
    para(
      T(
        "Свой сервер с CORS. Запись заменит файл, включая переписку. Пароль не сохраняется.|Use a CORS-enabled server. Upload replaces the file and includes chats. Password is not saved.|Servidor con CORS. Se reemplaza el archivo con los chats. No se guarda la contraseña.|CORS対応サーバー。会話を含むファイルを上書き。パスワードは保存されません。",
      ),
    ),
    url,
    user,
    password,
    row(
      btn("☁ " + ui[18], () =>
        ask("WebDAV · " + ui[18] + "?", () => sync(true)),
      ),
      btn("☁ " + ui[19], () => sync(false)),
    ),
  );
}
function studio() {
  openApp("Rokko Studio");
  let id = "giffany";
  const who = select(ids.map(name), 0, (i) => {
      id = ids[i];
      alias.value = name(id);
    }),
    alias = field(ui[10], name(id), 24),
    line = field(ui[5], "", 450, "textarea");
  put(
    who,
    alias,
    line,
    row(
      btn(ui[18], () => {
        w().modNames[id] = alias.value.trim();
        if (line.value.trim())
          w().mods = W.validMods([...w().mods, { id, text: line.value }]);
        save();
        studio();
      }),
      btn("Export JSON", () =>
        download("rokko-mod.json", { mods: w().mods, modNames: w().modNames }),
      ),
      btn("Import JSON", () =>
        upload((data) => {
          if (!Array.isArray(data.mods)) throw Error();
          const v = W.restore(data);
          ask("Studio · " + ui[19] + "?", () => {
            w().mods = v.mods;
            w().modNames = v.modNames;
            save();
            studio();
          });
        }),
      ),
    ),
  );
  if (w().mods.length) put(btn("▶ Play", () => customScene(0), "primary"));
  w().mods.forEach((m, i) =>
    put(
      row(
        btn(name(m.id) + " · " + m.text, () => {
          id = m.id;
          who.selectedIndex = ids.indexOf(id);
          alias.value = name(id);
          line.value = m.text;
          line.focus();
          const update = btn(ui[18] + " #" + (i + 1), () => {
            if (line.value.trim()) {
              m.text = line.value.trim();
              m.id = id;
              save();
              studio();
            }
          });
          line.after(update);
        }),
        btn("×", () => {
          w().mods.splice(i, 1);
          save();
          studio();
        }),
      ),
    ),
  );
}
function customScene(i) {
  const m = w().mods[i];
  if (!m) return studio();
  openApp(name(m.id));
  put(
    img(S.characters[m.id].portrait, "gallery"),
    para(m.text.replaceAll("{name}", s.name)),
    btn(ui[12], () => customScene(i + 1)),
  );
  say(m.text, m.id);
}
function drawCostume(blink = false) {
  const id = home ? "giffany" : s.character;
  costume($("character-sprite"), $("costume"), id, w().clothes[id], blink);
}
function init() {
  $("character-sprite").onload = () => drawCostume();
  window.addEventListener("resize", () => drawCostume());
  $("shortcuts").replaceChildren(
    ...[0, 1, 2, 3, 4, 5, 11, 12].map((k, j) =>
      shortcut(
        k,
        [ui[0], ui[5], ui[4], "Explorer", "Music", "Gallery", ui[3], ui[2]][j],
      ),
    ),
  );
  $("start-menu").onclick = launch;
  $("home-button").onclick = goHome;
  $("profile-button").onclick = () => profile();
  $("game-tab").onclick = () => {
    $("game").hidden = false;
  };
  $("minimize").onclick = () => {
    document.body.classList.remove("full");
    $("game").hidden = true;
    if (innerWidth <= 890) {
      $("game").hidden = false;
      launch();
    }
  };
  $("fullscreen-button").onclick = async () => {
    const full = document.body.classList.toggle("full");
    try {
      if (full) await document.documentElement.requestFullscreen();
      else if (document.fullscreenElement) await document.exitFullscreen();
    } catch {}
  };
  document.onfullscreenchange = () => {
    if (!document.fullscreenElement) document.body.classList.remove("full");
  };
  $("next-button").onclick = next;
  $("dialogue-text").onclick = next;
  document.onkeydown = (e) => {
    if (e.key === "Escape" && !modal.open)
      document.body.classList.remove("full");
    if (
      e.code === "Space" &&
      !modal.open &&
      !home &&
      !["BUTTON", "INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)
    ) {
      e.preventDefault();
      next();
    }
  };
  for (let i = 0; i < 35; i++) {
    const p = el("i");
    p.style.left = Math.random() * 115 + "%";
    p.style.animationDelay = -Math.random() * 12 + "s";
    $("weather").append(p);
  }
  let frame = 0;
  setInterval(() => {
    if (
      prefs.reduced ||
      document.hidden ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    if (!typing && ++frame % 28 === 0) {
      drawCostume(true);
      setTimeout(() => drawCostume(), 145);
    }
    if (typing) {
      const frames = S.characters[s.character].frames;
      $("character-sprite").src = "assets/" + frames[frame++ % frames.length];
    }
  }, 165);
  document.onvisibilitychange = () => {
    if (document.hidden) {
      save();
      window.speechSynthesis?.cancel();
      music.pause();
      clearTimeout(autotimer);
    } else {
      play();
      schedule();
    }
  };
  window.addEventListener('pagehide', () => { save(); music.pause(); clearTimeout(autotimer); window.speechSynthesis?.cancel(); });
  for (const [id, label] of Object.entries({
    minimize: "Minimize",
    "home-button": ui[13],
    "fullscreen-button": "Fullscreen",
    "profile-button": ui[10],
    "close-modal": ui[25],
  }))
    $(id).setAttribute("aria-label", label);
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installPrompt = e;
  });
  if (
    "serviceWorker" in navigator &&
    location.protocol !== "file:" &&
    !navigator.userAgent.includes("Electron/")
  )
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  document.documentElement.lang = locales[lang];
  settingsChanged();
  display();
}

function rendezvous(id, rank) {
  const a = w(),
    mark = "rank" + id + rank,
    place = [0, 4, 6, 3, 5, 9, 5][rank];
  const sceneLines = L(
    "На обратной стороне чека кто-то написал наши имена. Положим его в дневник?~Помнишь эту сакуру? На фотографии под ней стоят четверо. Но мы же ещё не встречались…~В книге нашлась седьмая кассета. Здесь твой голос просит меня забыть эту весну.~Если мы перемотаем плёнку, я могу тебя забыть. Хочешь услышать, что там дальше?~После титров на экране показали наш первый день. Какой момент тебе хотелось бы сохранить?~Завтра в восемь я снова буду у окна. Как мы узнаем друг друга?|Our names are on the receipt. Shall we keep it?~All four of us under the cherry tree in this old photo. We hadn’t met yet…~Tape seven was inside a book. Your voice asks me to forget spring.~If we rewind, I might forget you. Listen on?~After the credits I saw our first day. What shall we keep?~At eight I’ll be by the window. How will we recognise each other?|Nuestros nombres en el recibo. ¿Lo guardamos?~En esta foto estamos bajo el cerezo. Aún no nos conocíamos…~Encontré la cinta siete en un libro. Tu voz me pide olvidar la primavera.~Si rebobinamos, podría olvidarte. ¿Seguimos?~Tras los créditos vi nuestro primer día. ¿Qué guardamos?~A las ocho estaré junto a la ventana. ¿Cómo nos reconoceremos?|レシートに二人の名前。残す？~桜の下に四人の写真。まだ会ってないはずなのに。~本にテープが。春を忘れて、とあなたの声。~巻き戻したら忘れるかも。聴く？~映画の最後に初日が映った。何を残す？~明日八時、窓のそばで。合図は何にする？",
  );
  const tokens = L(
    "Песню~Наш победный жест~Первую строчку|A song~Our victory sign~The first verse|Una canción~Nuestro gesto de victoria~El primer verso|歌~勝利のポーズ~最初の一行",
  );
  const memory = tokens[ids.indexOf(id)];
  openApp(name(id) + " · " + ranks[rank]);
  put(scene(place), para(sceneLines[rank - 1]));
  const shared = T(
    "Сохраним это вместе|Keep it together|Guardarlo juntos|一緒に残そう",
  );
  const privateLine = T(
    "Пусть это будет наш секрет|Our secret|Nuestro secreto|二人の秘密",
  );
  const choice = rank >= 5 ? memory : shared;
  const complete = (keep) => {
    const item = Math.min(9, 4 + rank);
    if (!a.pages.includes(mark)) {
      add(a.pages, mark);
      a.bag[item] = cap(a.bag[item] + 1, 99);
      W.bond(s, id, keep ? 60 : 100, keep ? 12 : 5);
      const answer = keep ? choice : privateLine;
      a.notes.push(
        name(id) +
          " · " +
          ranks[rank] +
          "\n" +
          sceneLines[rank - 1] +
          "\n" +
          s.name +
          " · " +
          answer,
      );
      a.route = id;
      s.flags.push(mark + " " + answer);
      save();
    }
    result(
      name(id),
      T(
        "Я запомню. До встречи!|I’ll remember. See you!|Lo recordaré. ¡Nos vemos!|覚えておくね。",
      ) +
        "\n🎁 " +
        items[item],
      () => friend(id),
    );
  };
  if (a.pages.includes(mark)) put(btn(ui[1], journal));
  else
    put(
      row(
        btn(choice, () => complete(true), "primary"),
        btn(privateLine, () => complete(false)),
      ),
    );
  put(btn(ui[16], () => friend(id)));
}
