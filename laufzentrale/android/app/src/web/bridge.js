/* Laufzentrale – Android-Brücke
 * Stellt die Laufzeit bereit, die das Artefakt in claude.ai von "window.claude" bekommt:
 *   mcp    → Coros direkt über https://mcp.coros.com/mcp (eigene Anmeldung mit OAuth/PKCE)
 *   sample → Claude über die Anthropic-API mit eigenem API-Schlüssel (Streaming, Websuche serverseitig)
 *   db     → Datenspeicher auf dem Gerät (localStorage)
 *   user   → feste Geräte-ID
 * Netzwerk und Zugangsdaten laufen über die native Schnittstelle "LZNative" (MainActivity.java).
 */
(function () {
  "use strict";
  const N = window.LZNative;
  if (!N) return; // im normalen Browser nichts tun

  const MCP_URL = "https://mcp.coros.com/mcp";
  const REDIRECT = "http://localhost:8976/laufzentrale/callback";
  const API_URL = "https://api.anthropic.com/v1/messages";
  const MODELS = {
    default: [["claude-opus-5-5", "Claude Opus 5.5 (beste Qualität)"], ["claude-sonnet-5-5", "Claude Sonnet 5.5 (schneller, günstiger)"]],
    quick: [["claude-haiku-5-5", "Claude Haiku 5.5"], ["claude-sonnet-5-5", "Claude Sonnet 5.5"]]
  };
  const WEB = "Parallel Search";

  /* ---------- Einstellungen (app-privat, nicht im Cloud-Backup) ---------- */
  const pref = k => { try { return N.getPref(k) || ""; } catch { return ""; } };
  const setPref = (k, v) => N.setPref(k, v == null ? "" : String(v));
  const prefJson = k => { try { return JSON.parse(pref(k) || "null"); } catch { return null; } };
  const setPrefJson = (k, v) => setPref(k, v == null ? "" : JSON.stringify(v));

  /* ---------- HTTP über die native Schnittstelle ---------- */
  const pend = {};
  let seq = 0;
  window.__lzNet = {
    chunk(id, line) { const p = pend[id]; if (p && p.onLine) { try { p.onLine(line); } catch (e) { console.error(e); } } },
    done(id, status, headers, body) {
      const p = pend[id]; if (!p) return; delete pend[id];
      let h = {}; try { h = JSON.parse(headers || "{}"); } catch {}
      p.resolve({status, headers: h, body: body || ""});
    },
    fail(id, msg) { const p = pend[id]; if (!p) return; delete pend[id]; p.reject({code: "network", message: "Keine Verbindung (" + msg + ")", retryable: true}); }
  };
  function http(method, url, headers, body, onLine, signal) {
    return new Promise((resolve, reject) => {
      const id = "r" + (++seq);
      pend[id] = {resolve, reject, onLine};
      if (signal) {
        if (signal.aborted) { delete pend[id]; reject({name: "AbortError", code: "aborted", message: "Abgebrochen"}); return; }
        signal.addEventListener("abort", () => { if (!pend[id]) return; delete pend[id]; N.cancel(id); reject({name: "AbortError", code: "aborted", message: "Abgebrochen"}); }, {once: true});
      }
      N.request(id, method, url, JSON.stringify(headers || {}), body || "", !!onLine);
    });
  }
  const parseJson = t => { try { return JSON.parse(t); } catch { return null; } };
  async function getJson(url) {
    try { const r = await http("GET", url, {accept: "application/json"}); return r.status < 300 ? parseJson(r.body) : null; } catch { return null; }
  }

  /* ---------- Coros: OAuth (Discovery, dynamische Registrierung, PKCE) ---------- */
  const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const rand = n => b64url(crypto.getRandomValues(new Uint8Array(n)));
  const form = o => Object.entries(o).filter(([, v]) => v != null && v !== "").map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(v)).join("&");

  async function discover() {
    const u = new URL(MCP_URL);
    let prm = await getJson(u.origin + "/.well-known/oauth-protected-resource" + u.pathname) || await getJson(u.origin + "/.well-known/oauth-protected-resource");
    if (!prm) {
      // Hinweis aus dem 401 der MCP-Adresse lesen
      try {
        const r = await http("POST", MCP_URL, {"content-type": "application/json", accept: "application/json, text/event-stream"}, JSON.stringify({jsonrpc: "2.0", id: 0, method: "ping"}));
        const m = /resource_metadata="([^"]+)"/.exec(r.headers["www-authenticate"] || "");
        if (m) prm = await getJson(m[1]);
      } catch {}
    }
    const as = ((prm && prm.authorization_servers && prm.authorization_servers[0]) || u.origin).replace(/\/$/, "");
    const asu = new URL(as);
    const path = asu.pathname === "/" ? "" : asu.pathname;
    const meta = await getJson(asu.origin + "/.well-known/oauth-authorization-server" + path)
      || await getJson(asu.origin + "/.well-known/openid-configuration" + path)
      || await getJson(as + "/.well-known/openid-configuration");
    if (!meta || !meta.authorization_endpoint || !meta.token_endpoint) throw {code: "oauth", message: "Die Coros-Anmeldung konnte nicht gefunden werden."};
    return {prm, meta, issuer: as};
  }

  async function register(meta, issuer) {
    const saved = prefJson("coros_client");
    if (saved && saved.issuer === issuer && saved.client_id) return saved;
    if (!meta.registration_endpoint) throw {code: "oauth", message: "Coros erlaubt keine Anmeldung neuer Apps (keine dynamische Registrierung)."};
    const r = await http("POST", meta.registration_endpoint, {"content-type": "application/json", accept: "application/json"}, JSON.stringify({
      client_name: "Laufzentrale (Android)", redirect_uris: [REDIRECT], grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"], token_endpoint_auth_method: "none"
    }));
    const j = parseJson(r.body);
    if (r.status >= 300 || !j || !j.client_id) throw {code: "oauth", message: "Registrierung bei Coros fehlgeschlagen (" + r.status + ")."};
    const c = {issuer, client_id: j.client_id, client_secret: j.client_secret || ""};
    setPrefJson("coros_client", c);
    return c;
  }

  function waitOAuth(url) {
    return new Promise(resolve => { window.__lzOAuth = res => { window.__lzOAuth = null; resolve(res || ""); }; N.oauth(url, REDIRECT); });
  }

  async function corosConnect() {
    const {prm, meta, issuer} = await discover();
    const client = await register(meta, issuer);
    const verifier = rand(48);
    const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
    const state = rand(16);
    const scope = (prm && prm.scopes_supported && prm.scopes_supported.join(" ")) || "";
    const auth = meta.authorization_endpoint + (meta.authorization_endpoint.includes("?") ? "&" : "?") + form({
      response_type: "code", client_id: client.client_id, redirect_uri: REDIRECT, code_challenge: challenge,
      code_challenge_method: "S256", state, scope, resource: MCP_URL
    });
    const back = await waitOAuth(auth);
    if (!back) throw {code: "cancelled", message: "Anmeldung abgebrochen."};
    const p = new URL(back).searchParams;
    if (p.get("error")) throw {code: "oauth", message: "Coros: " + (p.get("error_description") || p.get("error"))};
    if (p.get("state") !== state || !p.get("code")) throw {code: "oauth", message: "Ungültige Antwort von Coros."};
    const r = await http("POST", meta.token_endpoint, {"content-type": "application/x-www-form-urlencoded", accept: "application/json"}, form({
      grant_type: "authorization_code", code: p.get("code"), redirect_uri: REDIRECT, client_id: client.client_id,
      client_secret: client.client_secret, code_verifier: verifier, resource: MCP_URL
    }));
    saveToken(r, meta.token_endpoint, client, null);
    mcpSession = null;
  }

  function saveToken(r, endpoint, client, old) {
    const j = parseJson(r.body);
    if (r.status >= 300 || !j || !j.access_token) throw {code: "needs_reauth", message: "Coros-Anmeldung fehlgeschlagen (" + r.status + ")."};
    const t = {access_token: j.access_token, refresh_token: j.refresh_token || (old && old.refresh_token) || "",
      expires_at: j.expires_in ? Date.now() + j.expires_in * 1000 : 0, token_endpoint: endpoint,
      client_id: client.client_id, client_secret: client.client_secret || ""};
    setPrefJson("coros_token", t);
    return t;
  }

  let refreshing = null;
  async function refreshToken() {
    const t = prefJson("coros_token");
    if (!t || !t.refresh_token) throw {code: "needs_reauth", message: "Bitte Coros neu verbinden."};
    if (!refreshing) refreshing = (async () => {
      const r = await http("POST", t.token_endpoint, {"content-type": "application/x-www-form-urlencoded", accept: "application/json"},
        form({grant_type: "refresh_token", refresh_token: t.refresh_token, client_id: t.client_id, client_secret: t.client_secret, resource: MCP_URL}));
      if (r.status >= 300) { setPref("coros_token", ""); throw {code: "needs_reauth", message: "Die Coros-Anmeldung ist abgelaufen. Bitte neu verbinden."}; }
      return saveToken(r, t.token_endpoint, t, t);
    })().finally(() => { refreshing = null; });
    return refreshing;
  }

  async function accessToken() {
    let t = prefJson("coros_token");
    if (!t || !t.access_token) throw {code: "server_not_connected", message: "Coros ist noch nicht verbunden."};
    if (t.expires_at && t.expires_at - Date.now() < 60000) t = await refreshToken();
    return t.access_token;
  }
  const corosConnected = () => !!(prefJson("coros_token") || {}).access_token;

  /* ---------- Coros: MCP über Streamable HTTP ---------- */
  let mcpSession = null, rpcId = 1, initP = null;
  const PROTO = "2025-06-18";

  function readRpc(r, id) {
    const ct = r.headers["content-type"] || "";
    if (ct.includes("text/event-stream")) {
      let data = [], found = null;
      for (const line of (r.body + "\n\n").split(/\r?\n/)) {
        if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
        else if (line === "" && data.length) { const j = parseJson(data.join("\n")); data = []; if (j && j.id === id) found = j; }
      }
      return found;
    }
    const j = parseJson(r.body);
    return Array.isArray(j) ? j.find(x => x.id === id) : j;
  }

  async function rpcRaw(method, params, isNote, retry) {
    const id = isNote ? undefined : rpcId++;
    const msg = {jsonrpc: "2.0", method}; if (params) msg.params = params; if (!isNote) msg.id = id;
    const h = {"content-type": "application/json", accept: "application/json, text/event-stream", authorization: "Bearer " + await accessToken(), "mcp-protocol-version": PROTO};
    if (mcpSession) h["mcp-session-id"] = mcpSession;
    const r = await http("POST", MCP_URL, h, JSON.stringify(msg));
    if (r.status === 401 && !retry) { await refreshToken(); return rpcRaw(method, params, isNote, true); }
    if (r.status === 401 || r.status === 403) throw {code: "needs_reauth", message: "Coros hat die Anmeldung abgelehnt. Bitte neu verbinden."};
    if (r.status === 404 && mcpSession && !retry) { mcpSession = null; initP = null; await ensureInit(); return rpcRaw(method, params, isNote, true); }
    if (r.status === 429 || r.status >= 500) throw {code: "server_unavailable", message: "Coros antwortet gerade nicht (" + r.status + ").", retryable: true, retryAfterMs: 2000};
    if (r.status >= 400) throw {code: "upstream_error", message: "Coros-Fehler " + r.status};
    if (r.headers["mcp-session-id"]) mcpSession = r.headers["mcp-session-id"];
    if (isNote) return null;
    const j = readRpc(r, id);
    if (!j) throw {code: "upstream_error", message: "Leere Antwort von Coros."};
    if (j.error) throw {code: "tool_error", message: j.error.message || "Coros-Fehler"};
    return j.result;
  }

  function ensureInit() {
    if (!initP) initP = (async () => {
      await rpcRaw("initialize", {protocolVersion: PROTO, capabilities: {}, clientInfo: {name: "Laufzentrale Android", version: window.LZ_APP_VERSION || "1"}});
      await rpcRaw("notifications/initialized", null, true);
    })().catch(e => { initP = null; throw e; });
    return initP;
  }

  const cache = new Map();
  const mcp = {
    async callTool(server, tool, input, opts) {
      if (server !== "Coros") throw {code: "not_in_manifest", message: server + " ist in der App nicht verfügbar."};
      opts = opts || {};
      const key = tool + ":" + JSON.stringify(input || {});
      const c = opts.cache;
      const stale = c && typeof c === "object" ? (c.staleTime || 300000) : 0;
      const hit = cache.get(key);
      if (c && !(c.refresh) && hit && Date.now() - hit.at < stale) return {...hit.res, cache: {storedAt: hit.at}};
      await ensureInit();
      const result = await rpcRaw("tools/call", {name: tool, arguments: input || {}});
      const content = (result && result.content) || [];
      const text = content.filter(x => x.type === "text").map(x => x.text).join("\n");
      if (result && result.isError) throw {code: "tool_error", message: text || "Coros hat einen Fehler gemeldet."};
      const res = {content, payload: result && result.structuredContent != null && !text ? result.structuredContent : text};
      const at = Date.now();
      if (c) cache.set(key, {res, at});
      return {...res, cache: {storedAt: at}};
    },
    async describeTool(server, name) {
      if (server === WEB) return {description: name === "web_search" ? "Websuche" : "Webseite lesen"};
      await ensureInit();
      const r = await rpcRaw("tools/list", {});
      const t = ((r && r.tools) || []).find(x => x.name === name);
      if (!t) throw {code: "not_in_manifest", message: "Unbekanntes Werkzeug"};
      return {description: t.description, inputSchema: t.inputSchema};
    }
  };

  /* ---------- Claude über die Anthropic-API ---------- */
  function modelFor(tier) {
    const t = tier === "quick" ? "quick" : "default";
    const v = pref("model_" + t);
    return MODELS[t].some(m => m[0] === v) ? v : MODELS[t][0][0];
  }
  function apiHeaders(model) {
    const h = {"content-type": "application/json", "x-api-key": pref("api_key"), "anthropic-version": "2023-06-01"};
    if (/^claude-(opus-5-5|sonnet-5-5)/.test(model)) h["anthropic-beta"] = "server-side-fallback-2026-07-01";
    return h;
  }
  function apiError(status, body) {
    const j = parseJson(body) || {};
    const msg = (j.error && j.error.message) || body || "";
    if (status === 401) return {code: "auth", message: "Der Claude-API-Schlüssel ist ungültig. Bitte in den Einstellungen prüfen."};
    if (status === 402 || /credit/i.test(msg)) return {code: "billing", message: "Das API-Guthaben reicht nicht. Bitte in der Claude Console aufladen."};
    if (status === 429 || status === 529 || status >= 500) return {code: "overloaded", message: "Claude ist gerade ausgelastet. Bitte gleich noch einmal versuchen.", retryable: true};
    return {code: "api", message: "Claude-Fehler " + status + (msg ? ": " + msg : "")};
  }
  const toMessages = p => typeof p === "string" ? [{role: "user", content: p}] : p.map(m => ({role: m.role, content: m.content}));

  async function sample(prompt, opts) {
    opts = opts || {};
    if (!pref("api_key")) throw {code: "no_key", message: "Für KI-Funktionen bitte in den Einstellungen unter „Claude & Coros“ einen Claude-API-Schlüssel hinterlegen."};
    const model = modelFor(opts.modelTier);
    const body = {model, max_tokens: 16000, messages: toMessages(prompt), output_config: {effort: opts.modelTier === "quick" ? "low" : "medium"}};
    if (/^claude-(opus-5-5|sonnet-5-5)/.test(model)) body.fallbacks = "default";

    if (opts.tools && opts.tools.length) {
      // Websuche läuft serverseitig bei Anthropic; die Werkzeuge der Seite werden dafür ersetzt.
      body.tools = [{type: "web_search_20260318", name: "web_search", max_uses: 5}, {type: "web_fetch_20260318", name: "web_fetch", max_uses: 5}];
      let msgs = body.messages, text = "";
      for (let i = 0; i < 6; i++) {
        const r = await http("POST", API_URL, apiHeaders(model), JSON.stringify({...body, messages: msgs}), null, opts.signal);
        if (r.status >= 300) throw apiError(r.status, r.body);
        const j = parseJson(r.body) || {};
        if (j.stop_reason === "refusal") throw {code: "refusal", message: "Claude hat diese Anfrage abgelehnt."};
        text = (j.content || []).filter(b => b.type === "text").map(b => b.text).join("");
        if (opts.onText) opts.onText({text});
        if (j.stop_reason !== "pause_turn") break;
        msgs = [...msgs, {role: "assistant", content: j.content}];
      }
      return {text};
    }

    body.stream = true;
    let text = "", stop = "", errEv = null;
    const r = await http("POST", API_URL, apiHeaders(model), JSON.stringify(body), line => {
      if (!line.startsWith("data:")) return;
      const ev = parseJson(line.slice(5).trim()); if (!ev) return;
      if (ev.type === "content_block_delta" && ev.delta && ev.delta.type === "text_delta") {
        text += ev.delta.text;
        if (opts.onText) opts.onText({text});
      } else if (ev.type === "message_delta" && ev.delta && ev.delta.stop_reason) stop = ev.delta.stop_reason;
      else if (ev.type === "error") errEv = ev.error || {};
    }, opts.signal);
    if (r.status >= 300) throw apiError(r.status, r.body);
    if (errEv) throw {code: "overloaded", message: "Claude-Fehler: " + (errEv.message || errEv.type), retryable: true};
    if (stop === "refusal") throw {code: "refusal", message: "Claude hat diese Anfrage abgelehnt."};
    return {text, stopReason: stop};
  }
  sample.limits = async () => ({tools: !!pref("api_key")});

  async function testKey(key) {
    const r = await http("POST", API_URL, {"content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01"},
      JSON.stringify({model: "claude-haiku-5-5", max_tokens: 16, messages: [{role: "user", content: "Antworte nur mit OK."}]}));
    if (r.status >= 300) throw apiError(r.status, r.body);
  }

  /* ---------- Datenspeicher auf dem Gerät ---------- */
  const DBK = n => "lzdb:" + n;
  const readColl = n => { try { return JSON.parse(localStorage.getItem(DBK(n)) || "{}"); } catch { return {}; } };
  const writeColl = (n, o) => localStorage.setItem(DBK(n), JSON.stringify(o));
  const clone = v => v == null ? v : JSON.parse(JSON.stringify(v));
  const db = {
    collection(name) {
      return {
        async get() { const o = readColl(name); return {docs: Object.keys(o).map(id => ({id, exists: true, data: () => clone(o[id])}))}; },
        doc(id) {
          return {
            async get() { const o = readColl(name); return {id, exists: id in o, data: () => clone(o[id])}; },
            async set(v) { const o = readColl(name); o[id] = clone(v); writeColl(name, o); },
            async update(v) { const o = readColl(name); if (!(id in o)) throw {code: "not_found", message: "Eintrag fehlt"}; o[id] = {...o[id], ...clone(v)}; writeColl(name, o); },
            async delete() { const o = readColl(name); delete o[id]; writeColl(name, o); }
          };
        }
      };
    }
  };
  const user = {async id() { let u = localStorage.getItem("lz-device-user"); if (!u) { u = "android-" + rand(9); localStorage.setItem("lz-device-user", u); } return u; }};

  /* ---------- Oberfläche: Verbindung einrichten ---------- */
  const css = `
  #lzConn{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px}
  #lzConn[hidden]{display:none}
  #lzConn .box{background:var(--surface,#0f151b);color:var(--ink,#e6f0f2);border:1px solid var(--line,#212c36);border-radius:var(--radius,18px);width:min(560px,100%);max-height:calc(100dvh - 32px);overflow:auto;font-family:var(--font-body,system-ui,sans-serif)}
  #lzConn .bar{display:flex;align-items:center;gap:8px;padding:12px 16px;border-bottom:1px solid var(--line,#212c36);position:sticky;top:0;background:inherit}
  #lzConn .bar h2{flex:1;margin:0;font:700 20px/1.2 var(--font-display,system-ui,sans-serif)}
  #lzConn .in{padding:16px;display:grid;gap:18px}
  #lzConn .st{display:grid;gap:8px}
  #lzConn h3{margin:0;font-size:15px}
  #lzConn p{margin:0;color:var(--muted,#8494a0);font-size:14px;line-height:1.45}
  #lzConn .ok{color:var(--accent,#21e6a6);font-weight:600}
  #lzConn .bad{color:#ff6b6b}
  #lzConn input,#lzConn select{width:100%;box-sizing:border-box;padding:12px;border-radius:var(--radius-s,10px);border:1px solid var(--line,#212c36);background:var(--surface-2,#161e26);color:inherit;font:inherit;font-size:16px}
  #lzConn .row{display:flex;gap:8px;flex-wrap:wrap}
  #lzConn button{min-height:44px;padding:0 16px;border-radius:var(--radius-s,10px);border:1px solid var(--line,#212c36);background:var(--surface-2,#161e26);color:inherit;font:inherit;font-weight:600;cursor:pointer}
  #lzConn button.pri{background:var(--accent,#21e6a6);color:#04110c;border-color:transparent}
  #lzConn button.x{min-height:40px;width:40px;padding:0;font-size:20px}
  #lzConn a{color:var(--accent,#21e6a6)}
  @media (min-width:900px){#lzConn .box{width:620px}}`;

  let setupResolve = null;
  function el(html) { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; }
  function ensureUi() {
    if (document.getElementById("lzConn")) return;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const opt = list => list.map(([v, l]) => `<option value="${v}">${l}</option>`).join("");
    document.body.appendChild(el(`<div id="lzConn" hidden role="dialog" aria-modal="true" aria-labelledby="lzConnT"><div class="box">
      <div class="bar"><h2 id="lzConnT">Claude &amp; Coros verbinden</h2><button type="button" class="x" id="lzConnX" aria-label="Schließen">×</button></div>
      <div class="in">
        <div class="st"><h3>1 · Coros</h3><p id="lzCorosSt"></p><div class="row"><button type="button" class="pri" id="lzCorosBtn">Mit Coros anmelden</button><button type="button" id="lzCorosOff" hidden>Trennen</button></div></div>
        <div class="st"><h3>2 · Claude (für KI-Analysen, Briefing, Rennrecherche)</h3>
          <p>Die App spricht direkt mit der Claude-API. Dafür brauchst du einen API-Schlüssel aus der <a href="https://console.anthropic.com/settings/keys" id="lzConsole">Claude Console</a>. Die Kosten laufen über dein API-Guthaben, nicht über das claude.ai-Abo. Der Schlüssel bleibt nur auf diesem Gerät.</p>
          <p id="lzKeySt"></p>
          <input id="lzKey" type="password" autocomplete="off" placeholder="sk-ant-…" spellcheck="false">
          <div class="row"><button type="button" class="pri" id="lzKeyBtn">Schlüssel prüfen &amp; speichern</button><button type="button" id="lzKeyOff" hidden>Entfernen</button></div>
          <label><p style="margin-bottom:6px">Modell für Analysen</p><select id="lzModelD">${opt(MODELS.default)}</select></label>
          <label><p style="margin-bottom:6px">Modell für das kurze Briefing</p><select id="lzModelQ">${opt(MODELS.quick)}</select></label>
        </div>
        <div class="row"><button type="button" class="pri" id="lzDone">Fertig</button></div>
        <p>Laufzentrale für Android ${window.LZ_APP_VERSION || ""} · Pläne, Rennen und Analysen werden in dieser App auf dem Gerät gespeichert.</p>
      </div></div></div>`));
    const $ = id => document.getElementById(id);
    $("lzConsole").addEventListener("click", e => { e.preventDefault(); N.openExternal(e.target.href); });
    $("lzConnX").addEventListener("click", closeSetup);
    $("lzDone").addEventListener("click", closeSetup);
    $("lzCorosBtn").addEventListener("click", async () => {
      const b = $("lzCorosBtn"); b.disabled = true; $("lzCorosSt").textContent = "Anmeldefenster wird geöffnet …"; $("lzCorosSt").className = "";
      try { await corosConnect(); refreshUi(); }
      catch (e) { $("lzCorosSt").textContent = (e && e.message) || "Anmeldung fehlgeschlagen."; $("lzCorosSt").className = "bad"; }
      b.disabled = false;
    });
    $("lzCorosOff").addEventListener("click", () => { setPref("coros_token", ""); mcpSession = null; initP = null; cache.clear(); refreshUi(); });
    $("lzKeyBtn").addEventListener("click", async () => {
      const k = $("lzKey").value.trim(); if (!k) return;
      const b = $("lzKeyBtn"); b.disabled = true; $("lzKeySt").textContent = "Prüfe Schlüssel …"; $("lzKeySt").className = "";
      try { await testKey(k); setPref("api_key", k); $("lzKey").value = ""; refreshUi(); }
      catch (e) { $("lzKeySt").textContent = (e && e.message) || "Prüfung fehlgeschlagen."; $("lzKeySt").className = "bad"; }
      b.disabled = false;
    });
    $("lzKeyOff").addEventListener("click", () => { setPref("api_key", ""); refreshUi(); });
    $("lzModelD").addEventListener("change", e => setPref("model_default", e.target.value));
    $("lzModelQ").addEventListener("change", e => setPref("model_quick", e.target.value));
  }
  function refreshUi() {
    const $ = id => document.getElementById(id); if (!$("lzConn")) return;
    const c = corosConnected(), k = !!pref("api_key");
    $("lzCorosSt").textContent = c ? "Verbunden." : "Nicht verbunden. Melde dich mit deinem Coros-Konto an, damit Aktivitäten, Schlaf, HRV und Plan geladen werden.";
    $("lzCorosSt").className = c ? "ok" : "";
    $("lzCorosBtn").textContent = c ? "Neu anmelden" : "Mit Coros anmelden";
    $("lzCorosOff").hidden = !c;
    $("lzKeySt").textContent = k ? "Schlüssel gespeichert (…" + pref("api_key").slice(-4) + ")." : "Noch kein Schlüssel hinterlegt (optional).";
    $("lzKeySt").className = k ? "ok" : "";
    $("lzKeyOff").hidden = !k;
    $("lzModelD").value = modelFor("default"); $("lzModelQ").value = modelFor("quick");
    $("lzDone").disabled = !c;
    $("lzConnX").hidden = !c;
    const s = document.getElementById("lzSetSt");
    if (s) s.textContent = (c ? "Coros verbunden" : "Coros nicht verbunden") + " · " + (k ? "Claude-Schlüssel hinterlegt" : "kein Claude-Schlüssel");
  }
  function openSetup() { ensureUi(); refreshUi(); document.getElementById("lzConn").hidden = false; history.pushState({lz: "conn"}, ""); }
  function closeSetup() {
    const d = document.getElementById("lzConn"); if (!d || d.hidden) return;
    if (!corosConnected()) return;
    d.hidden = true;
    if (setupResolve) { const r = setupResolve; setupResolve = null; r(); }
  }
  function waitForSetup() { return corosConnected() ? Promise.resolve() : new Promise(r => { setupResolve = r; openSetup(); }); }

  // Abschnitt in den Einstellungen der App
  function addSettingsSection() {
    const saved = document.getElementById("setSaved");
    if (!saved || document.getElementById("lzSetSec")) return;
    const sec = el(`<div class="set-sec" id="lzSetSec"><h3>Claude &amp; Coros</h3><p class="note" id="lzSetSt"></p><div class="actions" style="margin-top:8px"><button class="btn" type="button" id="lzSetBtn">Verbindungen verwalten</button></div></div>`);
    saved.parentNode.insertBefore(sec, saved);
    document.getElementById("lzSetBtn").addEventListener("click", openSetup);
    ensureUi(); refreshUi();
  }

  /* ---------- Zurück-Taste (von MainActivity aufgerufen) ---------- */
  const viewHist = [];
  let backNav = false;
  document.addEventListener("click", e => {
    const t = e.target.closest && e.target.closest(".tab[data-view]"); if (!t) return;
    const v = t.dataset.view;
    if (!backNav && viewHist[viewHist.length - 1] !== v) viewHist.push(v);
  }, true);
  const visible = n => !!n && !n.hidden && n.getClientRects().length > 0;
  window.__lzBack = function () {
    const conn = document.getElementById("lzConn");
    if (visible(conn)) { if (corosConnected()) closeSetup(); return true; }
    const open = [...document.querySelectorAll(".sheet-bg, .daypop, [role=dialog]")].filter(n => n.id !== "lzConn" && visible(n) && !n.closest("#lzConn"));
    if (open.length) {
      const top = open[open.length - 1];
      document.dispatchEvent(new KeyboardEvent("keydown", {key: "Escape", bubbles: true}));
      if (visible(top)) { const x = top.querySelector('[aria-label="Schließen"], [id$="Close"]'); if (x) x.click(); }
      if (visible(top)) { const bg = top.closest(".sheet-bg") || top; bg.hidden = true; }
      return true;
    }
    if (viewHist.length > 1) {
      viewHist.pop();
      const prev = viewHist[viewHist.length - 1];
      const tab = document.querySelector(`.tab[data-view="${prev}"]`);
      if (tab) { backNav = true; try { tab.click(); } finally { backNav = false; } return true; }
    }
    return false;
  };
  // Browser-Zurück (Verlaufseintrag beim Öffnen des Verbindungsfensters)
  window.addEventListener("popstate", () => { const d = document.getElementById("lzConn"); if (visible(d) && corosConnected()) closeSetup(); });

  /* ---------- window.claude ---------- */
  window.claude = {
    async use(cap) {
      if (cap === "mcp") { await waitForSetup(); return mcp; }
      if (cap === "db") return db;
      if (cap === "sample") return sample;
      if (cap === "user") return user;
      return null; // permissions u. a. werden in der App nicht gebraucht
    }
  };
  window.LZApp = {openSetup, version: window.LZ_APP_VERSION || ""};

  document.addEventListener("DOMContentLoaded", () => {
    addSettingsSection();
    const tab = document.querySelector('.tab[aria-selected="true"]');
    if (tab && tab.dataset.view) viewHist.push(tab.dataset.view);
  });
})();
