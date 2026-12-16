import { readFile, writeFile, rename } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { createApp } from "./server.mjs";

function normalize(host, port) {
  if (
    typeof host !== "string" ||
    !/^(localhost|127(?:\.\d{1,3}){3}|\[::1\]|::1)$/.test(host) ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  )
    throw Error("Invalid local address");
  if (host === "::1") host = "[::1]";
  const url = new URL("http://" + host + ":" + port);
  if (url.hostname !== host) throw Error("Invalid address");
  return { host, port, origin: url.origin };
}
function bindHost(host) {
  return host === "[::1]" ? "::1" : host === "localhost" ? "127.0.0.1" : host;
}
function bind(server, { host, port }) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, bindHost(host), () => {
      server.off("error", reject);
      resolve();
    });
  });
}
const transferKeys = [
  "ra7.web.save.v1",
  "ra7.web.settings.v1",
  "ra.lang",
  "ra.slot.1",
  "ra.slot.2",
  "ra.slot.3",
  "ra.connection",
];
export async function startGame({
  configFile,
  defaultPort,
  env = process.env,
  onChange = () => {},
}) {
  let current,
    busy = false,
    handoff = null;
  const defaults = normalize("127.0.0.1", defaultPort);
  function create(address) {
    const instance = createApp(env, async (req, res, url, send) => {
      const reply = (status, data) => send(res, status, data);
      if (
        !req.headers.host ||
        req.headers.host !== new URL(address.origin).host
      ) {
        reply(403, { error: "Host" });
        return true;
      }
      if (url.pathname === "/api/status") {
        reply(200, {
          ai: !!(env.LLM_MODEL && env.LLM_API_URL),
          game: { host: address.host, port: address.port, defaultPort },
        });
        return true;
      }
      if (url.pathname !== "/api/listener" && url.pathname !== "/api/transfer")
        return false;
      if (
        req.method !== "POST" ||
        req.headers.origin !== address.origin ||
        req.headers["content-type"] !== "application/json"
      ) {
        reply(403, { error: "Origin" });
        return true;
      }
      try {
        let raw = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 5000000) {
            reply(413, { error: "Size" });
            return true;
          }
        }
        const data = JSON.parse(raw);
        if (instance !== current?.instance || busy) {
          reply(409, { error: "Busy" });
          return true;
        }
        if (url.pathname === "/api/transfer") {
          if (
            !handoff ||
            data.id !== handoff.id ||
            Date.now() > handoff.until
          ) {
            reply(404, { error: "Expired" });
            return true;
          }
          reply(200, handoff.values);
          handoff = null;
          return true;
        }
        const next = normalize(data.host, data.port);
        if (next.origin === address.origin) {
          reply(200, { origin: address.origin });
          return true;
        }
        const values = Object.fromEntries(
          transferKeys
            .filter((k) => typeof data.values?.[k] === "string")
            .map((k) => [k, data.values[k]]),
        );
        busy = true;
        const reuse =
          next.port === address.port &&
          bindHost(next.host) === bindHost(address.host);
        const nextServer = reuse ? current : create(next);
        try {
          if (!reuse) await bind(nextServer.instance, next);
          const tmp = configFile + ".tmp";
          await writeFile(
            tmp,
            JSON.stringify({ host: next.host, port: next.port }),
            { mode: 0o600 },
          );
          await rename(tmp, configFile);
        } catch (e) {
          if (!reuse) nextServer.instance.close();
          reply(e.code === "EADDRINUSE" ? 409 : 422, {
            error: "Cannot change address",
          });
          return true;
        } finally {
          busy = false;
        }
        if (reuse) Object.assign(address, next);
        current = nextServer;
        const id = randomUUID();
        handoff = { id, values, until: Date.now() + 60000 };
        setTimeout(() => {
          if (handoff?.id === id) handoff = null;
        }, 61000).unref();
        onChange(next.origin);
        reply(200, { origin: next.origin, id });
        if (!reuse) instance.close();
      } catch {
        reply(400, { error: "Invalid settings" });
      }
      return true;
    });
    return { instance, address };
  }
  let initial = { ...defaults };
  try {
    const config = JSON.parse(await readFile(configFile, "utf8"));
    initial = normalize(config.host, config.port);
  } catch {}
  current = create(initial);
  try {
    await bind(current.instance, initial);
  } catch (err) {
    if (initial.origin === defaults.origin) throw err;
    current = create(defaults);
    await bind(current.instance, defaults);
  }
  onChange(current.address.origin);
  return {
    get origin() {
      return current.address.origin;
    },
    close() {
      current.instance.close();
      current.instance.closeAllConnections();
      handoff = null;
    },
  };
}
