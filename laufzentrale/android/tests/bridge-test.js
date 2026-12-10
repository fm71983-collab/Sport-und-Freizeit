// Test der Android-Brücke im Browser: native Schnittstelle simuliert, Coros-MCP und Claude-API per Route nachgebildet.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const WEB = process.env.LZ_WEB || '/tmp/lztest/web';
const OUT = process.argv[2] || '/tmp/lztest/shots';
fs.mkdirSync(OUT, { recursive: true });

// Coros-Testdaten aus tests/mock.js gewinnen
global.window = {};
eval(fs.readFileSync(path.join(__dirname, '../../tests/mock.js'), 'utf8'));
const mockMcp = { tools: {} };
const MOCK = global.window;

const srv = http.createServer((q, s) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(WEB, p);
  if (!fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' });
  s.end(fs.readFileSync(f));
}).listen(8899);

const nativeShim = () => {
  const store = JSON.parse(sessionStorage.getItem('__prefs') || '{}');
  const ctrl = {};
  window.__calls = [];
  window.LZNative = {
    getPref: k => store[k] || '',
    setPref: (k, v) => { if (v) store[k] = v; else delete store[k]; sessionStorage.setItem('__prefs', JSON.stringify(store)); },
    appVersion: () => '1.0.0',
    openExternal: u => window.__calls.push(['ext', u]),
    cancel: id => { ctrl[id] && ctrl[id].abort(); },
    oauth: (url, redir) => {
      window.__calls.push(['oauth', url]);
      const u = new URL(url);
      setTimeout(() => window.__lzOAuth(redir + '?code=testcode&state=' + u.searchParams.get('state')), 50);
    },
    request: (id, method, url, headers, body, stream) => {
      window.__calls.push([method, url, headers, body]);
      const ac = new AbortController(); ctrl[id] = ac;
      fetch(url, { method, headers: JSON.parse(headers), body: method === 'GET' ? undefined : body, signal: ac.signal })
        .then(async r => {
          const h = {}; r.headers.forEach((v, k) => h[k] = v);
          const t = await r.text();
          if (stream && r.status < 400) { for (const line of t.split('\n')) window.__lzNet.chunk(id, line); window.__lzNet.done(id, r.status, JSON.stringify(h), ''); }
          else window.__lzNet.done(id, r.status, JSON.stringify(h), t);
        }).catch(e => window.__lzNet.fail(id, String(e)));
    }
  };
};

async function routes(ctx, log) {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-expose-headers': '*', 'access-control-allow-methods': '*' };
  await ctx.route('https://mcp.coros.com/**', async route => {
    const r = route.request(); const u = new URL(r.url());
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const json = (o, extra) => route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json', ...(extra || {}) }, body: JSON.stringify(o) });
    if (u.pathname === '/.well-known/oauth-protected-resource/mcp') return json({ resource: 'https://mcp.coros.com/mcp', authorization_servers: ['https://mcp.coros.com'] });
    if (u.pathname === '/.well-known/oauth-authorization-server') return json({ issuer: 'https://mcp.coros.com', authorization_endpoint: 'https://mcp.coros.com/authorize', token_endpoint: 'https://mcp.coros.com/token', registration_endpoint: 'https://mcp.coros.com/register' });
    if (u.pathname === '/register') { log.push('register ' + r.postData()); return json({ client_id: 'cid-1' }); }
    if (u.pathname === '/token') { log.push('token ' + r.postData()); return json({ access_token: 'at-1', refresh_token: 'rt-1', expires_in: 3600 }); }
    if (u.pathname === '/mcp') {
      if (r.headers()['authorization'] !== 'Bearer at-1') return route.fulfill({ status: 401, headers: cors, body: '' });
      const m = JSON.parse(r.postData());
      if (m.method === 'initialize') {
        log.push('init');
        const body = `event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'coros' } } })}\n\n`;
        return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'text/event-stream', 'mcp-session-id': 'sess-1' }, body });
      }
      if (r.headers()['mcp-session-id'] !== 'sess-1') return route.fulfill({ status: 400, headers: cors, body: 'no session' });
      if (m.method === 'notifications/initialized') return route.fulfill({ status: 202, headers: cors, body: '' });
      if (m.method === 'tools/call') {
        log.push('call ' + m.params.name);
        const mc = await MOCK.claude.use('mcp'); const res = await mc.callTool('Coros', m.params.name, m.params.arguments);
        return json({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text: res.payload }] } });
      }
      if (m.method === 'tools/list') return json({ jsonrpc: '2.0', id: m.id, result: { tools: [] } });
    }
    return route.fulfill({ status: 404, headers: cors, body: '' });
  });
  await ctx.route('https://api.anthropic.com/**', async route => {
    const r = route.request();
    if (r.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const b = JSON.parse(r.postData());
    log.push('claude ' + b.model + ' stream=' + !!b.stream + ' tools=' + (b.tools ? b.tools.map(t => t.type).join(',') : '-') + ' fb=' + (b.fallbacks || '-'));
    if (r.headers()['x-api-key'] !== 'sk-ant-test') return route.fulfill({ status: 401, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }) });
    if (!b.stream) return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ content: [{ type: 'text', text: 'OK' }], stop_reason: 'end_turn' }) });
    const ev = (t, o) => `event: ${t}\ndata: ${JSON.stringify({ type: t, ...o })}\n\n`;
    const parts = ['Fazit: Ruhiger, gleichmäßiger Lauf.\n', 'Gut: Puls stabil.\n', 'Auffällig: nichts.\n', 'Tipp: so weitermachen.'];
    const body = ev('message_start', { message: {} }) + ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }) +
      parts.map(p => ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: p } })).join('') +
      ev('content_block_stop', { index: 0 }) + ev('message_delta', { delta: { stop_reason: 'end_turn' } }) + ev('message_stop', {});
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'text/event-stream' }, body });
  });
}

(async () => {
  const browser = await chromium.launch();
  const results = [];
  for (const [name, vp] of [['handy', { width: 390, height: 844 }], ['pc', { width: 1366, height: 768 }]]) {
    const log = [], errors = [];
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
    await routes(ctx, log);
    await ctx.addInitScript(nativeShim);
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://localhost:8899/index.html');
    await page.waitForSelector('#lzConn:not([hidden])', { timeout: 15000 });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/${name}-1-verbinden.png` });
    const backBlocked = await page.evaluate(() => window.__lzBack());
    await page.click('#lzCorosBtn');
    await page.waitForSelector('#lzCorosSt.ok', { timeout: 10000 });
    await page.fill('#lzKey', 'sk-ant-falsch'); await page.click('#lzKeyBtn');
    await page.waitForSelector('#lzKeySt.bad', { timeout: 10000 });
    const badMsg = await page.textContent('#lzKeySt');
    await page.fill('#lzKey', 'sk-ant-test'); await page.click('#lzKeyBtn');
    await page.waitForFunction(() => document.getElementById('lzKeySt').className === 'ok', null, { timeout: 10000 });
    await page.screenshot({ path: `${OUT}/${name}-2-verbunden.png` });
    await page.click('#lzDone');
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${OUT}/${name}-3-heute.png`, fullPage: false });
    const msg = await page.evaluate(() => (document.getElementById('globalMsg') || {}).innerText || '');
    const fresh = await page.textContent('#freshLabel');
    // KI-Analyse anstoßen, falls Knopf vorhanden
    const anaBtn = await page.$('#anaPanel button.btn, [data-ana], #anaGo');
    let anaText = '';
    if (anaBtn) { await anaBtn.click().catch(() => {}); await page.waitForTimeout(1500); anaText = await page.evaluate(() => { const e = document.querySelector('#anaBox, #anaOut, .ana-out'); return e ? e.innerText.slice(0, 120) : ''; }); }
    // Zurück-Taste: Einstellungen öffnen und mit Zurück schließen, dann Reiterwechsel zurück
    await page.click('#settingsBtn');
    await page.waitForTimeout(300);
    const setSec = await page.textContent('#lzSetSt').catch(() => '');
    await page.screenshot({ path: `${OUT}/${name}-4-einstellungen.png` });
    const b1 = await page.evaluate(() => window.__lzBack());
    const settingsHidden = await page.evaluate(() => document.getElementById('settingsBg').hidden);
    await page.click('.tab[data-view="plan"]'); await page.waitForTimeout(300);
    await page.click('.tab[data-view="rennen"]'); await page.waitForTimeout(300);
    const b2 = await page.evaluate(() => window.__lzBack()); await page.waitForTimeout(200);
    const v2 = await page.evaluate(() => document.querySelector('.tab[aria-selected="true"]').dataset.view);
    const b3 = await page.evaluate(() => window.__lzBack()); await page.waitForTimeout(200);
    const v3 = await page.evaluate(() => document.querySelector('.tab[aria-selected="true"]').dataset.view);
    const b4 = await page.evaluate(() => window.__lzBack());
    const hScroll = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    const dbKeys = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('lzdb:')));
    results.push({ name, errors, backBlocked, badMsg, msg: msg.slice(0, 200), fresh, anaFound: !!anaBtn, anaText, setSec, b1, settingsHidden, b2, v2, b3, v3, b4, hScroll, dbKeys, log: log.slice(0, 30) });
    await ctx.close();
  }
  console.log(JSON.stringify(results, null, 1));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
