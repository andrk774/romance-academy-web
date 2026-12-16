"use strict";
const connectionKey = "ra.connection";
let connection = read(connectionKey) || {};
let localGame = null;
const connectionTitle = () => T("Подключения|Connections|Conexiones|接続");
const localOnly = (host) =>
  host === "localhost" ||
  host === "[::1]" ||
  /^127(?:\.\d{1,3}){3}$/.test(host);
const transferKeys = [
  saveKey,
  prefsKey,
  "ra.lang",
  "ra.slot.1",
  "ra.slot.2",
  "ra.slot.3",
  connectionKey,
];
function parseAddress(host, port, local = false) {
  host = host.trim();
  if (host === "::1") host = "[::1]";
  if (!host || !/^\d{1,5}$/.test(port) || +port < 1 || +port > 65535)
    throw Error();
  if (!/^https?:\/\//i.test(host)) host = "http://" + host;
  if (!/^https?:\/\/(?:\[[0-9a-f:]+\]|[a-z0-9._-]+)\/?$/i.test(host))
    throw Error();
  const url = new URL(host);
  if (local && (!localOnly(url.hostname) || url.protocol !== "http:"))
    throw Error();
  url.port = port;
  if (
    local &&
    [
      1, 7, 9, 11, 13, 15, 17, 19, 20, 21, 22, 23, 25, 37, 42, 43, 53, 69, 77,
      79, 87, 95, 101, 102, 103, 104, 109, 110, 111, 113, 115, 117, 119, 123,
      135, 137, 139, 143, 161, 179, 389, 427, 465, 512, 513, 514, 515, 526, 530,
      531, 532, 540, 548, 554, 556, 563, 587, 601, 636, 989, 990, 993, 995,
      1719, 1720, 1723, 2049, 3659, 4045, 5060, 5061, 6000, 6566, 6665, 6666,
      6667, 6668, 6669, 6697, 10080,
    ].includes(+port)
  )
    throw Error();
  return url.origin;
}
async function transfer() {
  const match = location.hash.match(/^#rokko=([a-f0-9-]{36})$/);
  if (!match || !localOnly(location.hostname)) return;
  try {
    const r = await fetch("./api/transfer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: match[1] }),
    });
    if (!r.ok) throw Error();
    const data = await r.json();
    for (const key of transferKeys)
      if (typeof data[key] === "string") localStorage.setItem(key, data[key]);
    history.replaceState(null, "", location.pathname);
    location.reload();
  } catch {
    history.replaceState(null, "", location.pathname);
    toast(
      T(
        "Перенос не выполнен. Исходная копия сохранена.|Transfer failed. Original data retained.|No se pudo transferir. Se conserva el original.|転送できません。元のデータは残っています。",
      ),
    );
  }
}
function connectAI(config, messages) {
  const origin = parseAddress(config.host, config.port);
  if (origin.startsWith("http:") && !localOnly(new URL(origin).hostname))
    throw Error();
  if (!config.model?.trim()) throw Error();
  return fetch(origin + "/v1/chat/completions", {
    method: "POST",
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: config.model.trim(),
      messages,
      stream: false,
      max_tokens: 300,
    }),
    signal: AbortSignal.timeout(35000),
  }).then(async (r) => {
    if (!r.ok) throw Error();
    const answer = (await r.json()).choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) throw Error();
    return answer.slice(0, 2000);
  });
}
function connections() {
  openApp(connectionTitle());
  const hostText = T("Адрес|Address|Dirección|アドレス");
  const portText = T("Порт|Port|Puerto|ポート");
  const invalid = T(
    "Проверьте адрес и порт от 1 до 65535.|Check address and port (1–65535).|Comprueba dirección y puerto (1–65535).|アドレスとポート（1–65535）を確認してください。",
  );
  const reset = T("Сбросить|Reset|Restablecer|リセット");
  function fields(prefix, host, port) {
    const h = field("127.0.0.1", host, 255),
      p = field("11434", port, 5);
    h.id = prefix + "-host";
    p.id = prefix + "-port";
    p.inputMode = "numeric";
    h.setAttribute("aria-label", hostText);
    p.setAttribute("aria-label", portText);
    const left = el("label", hostText),
      right = el("label", portText);
    left.append(h);
    right.append(p);
    const hint = el("small", "", "url-preview");
    const refresh = () => {
      try {
        hint.textContent =
          parseAddress(h.value, p.value, prefix === "game" && !!localGame) +
          (prefix === "ai" ? "/v1/chat/completions" : "/");
      } catch {
        hint.textContent = invalid;
      }
    };
    h.oninput = p.oninput = refresh;
    refresh();
    return { h, p, refresh, hint, controls: group("net-fields", left, right) };
  }
  const ai = fields(
    "ai",
    connection.host || "127.0.0.1",
    connection.port || "11434",
  );
  const modelInput = field(
    T("Имя модели|Model name|Modelo|モデル名"),
    connection.model || "",
    128,
  );
  modelInput.id = "ai-model";
  const label = el("label", modelInput.placeholder);
  modelInput.placeholder = "qwen2.5:7b";
  label.append(modelInput);
  const aiStatus = el("p", aiMode(), "net-status");
  aiStatus.id = "ai-status";
  aiStatus.setAttribute("role", "status");
  function config() {
    let origin;
    try {
      origin = parseAddress(ai.h.value, ai.p.value);
    } catch {
      aiStatus.textContent = invalid;
      return;
    }
    if (origin.startsWith("http:") && !localOnly(new URL(origin).hostname)) {
      aiStatus.textContent = T(
        "Для удалённого ИИ укажите https:// в адресе.|Use https:// for a remote AI host.|Usa https:// para IA remota.|外部AIには https:// を使用してください。",
      );
      return;
    }
    if (!modelInput.value.trim()) {
      aiStatus.textContent = modelInput.getAttribute("aria-label");
      modelInput.focus();
      return;
    }
    return {
      host: ai.h.value.trim(),
      port: ai.p.value,
      model: modelInput.value.trim(),
    };
  }
  const saveAI = btn(
    ui[18],
    () => {
      const data = config();
      if (!data || !write(connectionKey, data)) return;
      connection = data;
      prefs.model = 0;
      settingsChanged();
      aiStatus.textContent = "✓ " + aiMode();
    },
    "primary",
    "ai-save",
  );
  const check = btn(
    T("Проверить|Test|Probar|テスト"),
    async () => {
      const data = config();
      if (!data) return;
      check.disabled = true;
      aiStatus.textContent = "…";
      try {
        await connectAI(data, [{ role: "user", content: "Reply OK" }]);
        aiStatus.textContent = "✓ " + data.model;
      } catch {
        aiStatus.textContent = T(
          "Нет ответа. Проверьте модель, адрес и разрешения CORS.|No response. Check model, host and CORS.|Sin respuesta. Revisa el modelo, la dirección y CORS.|モデル、アドレス、CORSを確認してください。",
        );
      } finally {
        check.disabled = false;
      }
    },
    "",
    "ai-test",
  );
  const resetAI = btn(
    reset,
    () => {
      localStorage.removeItem(connectionKey);
      connection = {};
      connections();
    },
    "",
    "ai-reset",
  );
  const aiCard = group(
    "net-card",
    el(
      "h3",
      T("Сервер ИИ|AI server|Servidor de IA|AIサーバー") + " · Ollama / API",
    ),
    ai.controls,
    ai.hint,
    label,
    el(
      "small",
      T(
        "Проверка отправит «Reply OK». После сохранения чат и память будут передаваться этому серверу без ключа из .env. Нужна поддержка CORS.|Test sends “Reply OK”. Saving sends future chats and memory to this server without the .env key. CORS required.|La prueba envía «Reply OK». Al guardar, el servidor recibirá chats y recuerdos sin clave .env. Requiere CORS.|テストで「Reply OK」を送信します。保存後、会話と記憶は.envキーなしで送られます。CORSが必要です。",
      ),
    ),
    row(saveAI, check, resetAI),
    aiStatus,
  );
  const defaultPort = localGame?.defaultPort || 4173;
  const previous = localGame ||
    read("ra.gameTarget") || { host: "127.0.0.1", port: defaultPort };
  const game = fields("game", previous.host, String(previous.port));
  const gameStatus = el("p", "", "net-status");
  gameStatus.id = "game-status";
  gameStatus.setAttribute("role", "status");
  const apply = btn(
    localGame
      ? T("Применить и перейти|Apply and open|Aplicar y abrir|適用して開く")
      : T("Открыть игру|Open game|Abrir juego|ゲームを開く"),
    async () => {
      let target;
      try {
        target = parseAddress(game.h.value, game.p.value, !!localGame);
      } catch {
        gameStatus.textContent = invalid;
        return;
      }
      if (!localGame) {
        write("ra.gameTarget", {
          host: game.h.value.trim(),
          port: game.p.value,
        });
        location.assign(target + "/");
        return;
      }
      if (target === location.origin) {
        gameStatus.textContent = "✓ " + target;
        return;
      }
      apply.disabled = true;
      gameStatus.textContent = "…";
      try {
        const values = Object.fromEntries(
          transferKeys.map((k) => [k, localStorage.getItem(k)]),
        );
        const r = await fetch("./api/listener", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            host: new URL(target).hostname,
            port: +game.p.value,
            values,
          }),
        });
        if (!r.ok) throw Error();
        const { origin, id } = await r.json();
        if (origin !== target || !id) throw Error();
        location.replace(origin + "/#rokko=" + id);
      } catch {
        apply.disabled = false;
        gameStatus.textContent = T(
          "Не удалось сменить адрес. Возможно, порт занят.|Could not switch. The port may be busy.|No se pudo cambiar. El puerto puede estar ocupado.|変更できません。ポートが使用中の可能性があります。",
        );
      }
    },
    "primary",
    "game-apply",
  );
  const resetGame = btn(reset, () => {
    game.h.value = "127.0.0.1";
    game.p.value = String(defaultPort);
    game.refresh();
    gameStatus.textContent = "";
    localStorage.removeItem("ra.gameTarget");
  });
  const gameCard = group(
    "net-card",
    el("h3", T("Сервер игры|Game server|Servidor del juego|ゲームサーバー")),
    game.controls,
    game.hint,
    el(
      "small",
      localGame
        ? T(
            "Только этот компьютер (localhost, 127.x.x.x или ::1). Переход скопирует настройки и сохранения поверх одноимённых данных по новому адресу.|Local only (localhost, 127.x.x.x or ::1). Copied settings and saves replace matching entries at the new address.|Solo local (localhost, 127.x.x.x o ::1). Se reemplazarán los datos coincidentes en el destino.|ローカルのみ。移動先の同名セーブと設定は上書きされます。",
          )
        : T(
            "Адрес этого сайта фиксирован. Можно открыть свою запущенную копию игры. Сохранения останутся на этом сайте.|This site has a fixed URL. Open your own running game server. Saves stay here.|URL fija. Abre tu propio servidor activo. Las partidas se quedan aquí.|このサイトのURLは固定です。起動済みのゲームを開きます。セーブはここに残ります。",
          ),
    ),
    row(apply, resetGame),
    gameStatus,
  );
  put(aiCard, gameCard, btn(ui[16], settings));
}

init();
if (location.hash.startsWith("#rokko=")) transfer();
if (
  location.protocol !== "file:" &&
  !location.hostname.endsWith("github.io") &&
  !location.hostname.endsWith("chatgpt.site")
) {
  fetch("./api/status", { cache: "no-store" })
    .then((r) => r.json())
    .then((data) => {
      serverAI = data.ai === true;
      if (data.game && localOnly(location.hostname)) {
        localGame = data.game;
        if ($("game-apply")) connections();
      }
    })
    .catch(() => {});
}
