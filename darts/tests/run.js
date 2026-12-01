// Tests für die Darts-App: node darts/tests/run.js
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = path.resolve(__dirname, 'screenshots');
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('FEHLER:', m); } };

(async () => {
  const browser = await chromium.launch();
  const errors = [];

  // ---------- 1. Regeltests (Engine) ----------
  {
    const page = await browser.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL);
    const r = await page.evaluate(() => {
      const D = (s, m = 1) => ({ s, m }), M = { s: 0, m: 1 };
      const G = (v, o, n, turns) => ({ v, o, p: Array.from({ length: n }, (_, i) => 'p' + i), t: turns });
      const out = {};
      // X01 501 Double-Out: 9-Darter
      let g = G('x01', { start: 501, in: 's', out: 'd', legs: 1, sets: 1 }, 1, [
        { d: [D(20, 3), D(20, 3), D(20, 3)], c: true }, { d: [D(20, 3), D(20, 3), D(20, 3)], c: true }, { d: [D(20, 3), D(19, 3), D(12, 2)], c: false }]);
      let s = sim(g); out.nine = s.over && s.win[0] === 0 && s.st[0].darts === 9 && s.st[0].t180 === 2 && s.st[0].hiCo === 141;
      // Bust: Rest 32, wirft 20 + 12 -> 0 ohne Double => überworfen
      g = G('x01', { start: 32, in: 's', out: 'd', legs: 1, sets: 1 }, 2, [{ d: [D(20), D(12)], c: false }]);
      s = sim(g); out.bust = s.turn.bust && s.rest[0] === 32 && s.turn.done;
      // Rest 1 bei Double-Out = Bust
      g = G('x01', { start: 32, in: 's', out: 'd', legs: 1, sets: 1 }, 1, [{ d: [D(31 > 20 ? 20 : 20), D(11)], c: false }]);
      s = sim(g); out.rest1 = s.turn.bust && s.rest[0] === 32;
      // Double-In: Single zählt nicht, Double startet
      g = G('x01', { start: 501, in: 'd', out: 'd', legs: 1, sets: 1 }, 1, [{ d: [D(20, 3), D(10, 2), D(20)], c: false }]);
      s = sim(g); out.din = s.rest[0] === 501 - 20 - 20;
      // Master-Out mit Triple
      g = G('x01', { start: 60, in: 's', out: 'm', legs: 1, sets: 1 }, 1, [{ d: [D(20, 3)], c: false }]);
      s = sim(g); out.mout = s.over;
      // Legs: first to 2, Anwurf wechselt
      g = G('x01', { start: 40, in: 's', out: 'd', legs: 2, sets: 1 }, 2, [{ d: [D(20, 2)], c: true }, { d: [], c: false }]);
      s = sim(g); out.legs = !s.over && s.legs[0] === 1 && s.cur === 1 && s.rest[0] === 40;
      // Summeneingabe
      g = G('x01', { start: 501, in: 's', out: 'd', legs: 1, sets: 1 }, 1, [{ d: [], sum: 180, n: 3, c: true }, { d: [], c: false }]);
      s = sim(g); out.sum = s.rest[0] === 321 && s.st[0].t180 === 1;
      // Checkouts
      out.co = [checkout(170, 3, 'd'), checkout(100, 3, 'd'), checkout(40, 1, 'd'), checkout(50, 1, 'd'), checkout(169, 3, 'd'), checkout(61, 2, 'd'), checkout(3, 1, 'd')];
      // Cricket: schließen und punkten
      g = G('cricket', { mode: 'std' }, 2, [{ d: [D(20, 3), D(20, 3), D(19, 3)], c: true }, { d: [M, M, M], c: false }]);
      s = sim(g); out.ck = s.mk[0][0] === 3 && s.pt[0] === 60 && s.mk[0][1] === 3;
      // Cricket Sieg: alles zu und vorne
      const all = [D(20, 3), D(19, 3), D(18, 3), D(17, 3), D(16, 3), D(15, 3), D(25, 2), D(25)];
      g = G('cricket', { mode: 'std' }, 2, [{ d: all.slice(0, 3), c: true }, { d: [M, M, M], c: true }, { d: all.slice(3, 6), c: true }, { d: [M, M, M], c: true }, { d: all.slice(6, 8), c: false }]);
      s = sim(g); out.ckWin = s.over && s.win[0] === 0;
      // Cut-Throat: Punkte an Gegner
      g = G('cut', { mode: 'cut' }, 3, [{ d: [D(20, 3), D(20, 2), M], c: false }]);
      s = sim(g); out.cut = s.pt[0] === 0 && s.pt[1] === 40 && s.pt[2] === 40;
      // Shanghai: Sofortsieg
      g = G('shanghai', { rounds: 7, sh: true, bull: false }, 2, [{ d: [D(1, 2), D(1), D(1, 3)], c: false }]);
      s = sim(g); out.sh = s.over && s.win[0] === 0;
      // Shanghai: Ende nach Runden, Gleichstand
      const t = []; for (let r = 1; r <= 7; r++) { t.push({ d: [D(r), M, M], c: true }); t.push({ d: [D(r), M, M], c: true }); } t.push({ d: [], c: false });
      g = G('shanghai', { rounds: 7, sh: true, bull: false }, 2, t);
      s = sim(g); out.shEnd = s.over && s.win.length === 2;
      // Around the Clock mit Sprüngen
      g = G('atc', { mode: 'skip', bull: true }, 1, [{ d: [D(1, 3), D(4, 2), D(6)], c: false }]);
      s = sim(g); out.atc = s.pos[0] === 6;
      // ATC nur Double
      g = G('atc', { mode: 'double', bull: false }, 1, [{ d: [D(1), D(1, 3), D(1, 2)], c: false }]);
      s = sim(g); out.atcD = s.pos[0] === 1;
      // Count-Up
      g = G('countup', { rounds: 5 }, 1, [{ d: [D(20, 3), D(20, 3), D(25, 2)], c: false }]);
      s = sim(g); out.cu = s.turn.pts === 170;
      return out;
    });
    for (const [k, v] of Object.entries(r)) if (k !== 'co') ok(v === true, 'Regel ' + k);
    console.log('Checkouts 170/100/40/50/169/61/3:', r.co.join(' | '));
    ok(r.co[0] === 'T20 T20 Bull' && r.co[1] === 'T20 D20' && r.co[2] === 'D20' && r.co[3] === 'Bull' && r.co[4] === null && r.co[6] === null, 'Checkout-Tabelle');
    await page.close();
  }

  // ---------- 2. Übernahme aus Version 1 ----------
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL);
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('shanghai', JSON.stringify({ players: ['Anna', 'Ben'], cfg: { rounds: 9, sh: true, bull: true },
        G: { t: [1,2,3,4,5,6,7,8,9,25], r: 1, p: 1, darts: [2], scores: [[{ pts: 3, sh: false }, { pts: 4, sh: false }], [{ pts: 2, sh: false }]], over: false, history: [] } }));
    });
    await page.reload();
    const m = await page.evaluate(() => { const s = sim(S.game); return { players: S.players.map(p => p.name), v: S.game.v, r: s.r, cur: s.cur, tot: [VAR.shanghai.total(s, 0), VAR.shanghai.total(s, 1)], darts: s.turn.d.length, rounds: S.game.o.rounds, bull: S.game.o.bull, old: !!localStorage.getItem('shanghai') }; });
    ok(m.players.join() === 'Anna,Ben' && m.v === 'shanghai' && m.r === 1 && m.cur === 1 && m.tot[0] === 7 && m.tot[1] === 2 && m.darts === 1 && m.rounds === 9 && m.bull && m.old, 'Migration v1 ' + JSON.stringify(m));
    ok(await page.isVisible('text=Weiterspielen'), 'Fortsetzen-Karte nach Migration');
    await ctx.close();
  }

  // ---------- 3. Bedienablauf Handy + Zurück-Taste ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL); await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.click('.tile[data-v="x01"]');
    await page.fill('#newName', 'Anna'); await page.press('#newName', 'Enter');
    await page.fill('#newName', 'Ben'); await page.click('[data-act="addSetupPlayer"]');
    ok(await page.isVisible('text=Spiel starten · 2 Spieler'), 'Startknopf zeigt 2 Spieler');
    await page.click('[data-act="start"]');
    ok(await page.evaluate(() => document.body.dataset.view) === 'game', 'Spiel gestartet');
    await page.click('[data-act="mult"][data-m="3"]'); await page.click('[data-act="seg"][data-s="20"]');
    await page.click('[data-act="mult"][data-m="3"]'); await page.click('[data-act="seg"][data-s="20"]');
    await page.click('[data-act="seg"][data-s="5"]');
    ok(await page.isVisible('.pend'), 'Bestätigungsfeld nach 3 Pfeilen');
    ok((await page.textContent('.pend-msg')).includes('125'), 'Aufnahme 125');
    await page.click('.pend [data-act="undo"]');
    ok(!(await page.isVisible('.pend')) && (await page.textContent('.big')).trim() === '381', 'Korrigieren entfernt letzten Pfeil');
    await page.click('[data-act="seg"][data-s="20"]');
    await page.waitForTimeout(1900); // automatisch weiter
    ok((await page.textContent('.act-who')).includes('Ben'), 'Automatisch zu Ben');
    await page.screenshot({ path: SHOT + '/ablauf-handy-x01.png' });
    // Zurück-Taste: Menü offen -> schließt nur Menü
    await page.click('[data-act="gameMenu"]');
    ok(await page.isVisible('.dlg'), 'Menü offen');
    await page.goBack();
    ok(!(await page.isVisible('.dlg')) && await page.evaluate(() => document.body.dataset.view) === 'game', 'Zurück schließt Menü, bleibt im Spiel');
    await page.goBack();
    ok(await page.evaluate(() => document.body.dataset.view) === 'play', 'Zurück vom Spiel zur Übersicht (Einrichtung übersprungen)');
    ok(await page.isVisible('text=Weiterspielen'), 'Spiel bleibt gespeichert');
    await page.click('[data-act="tab"][data-t="players"]');
    await page.click('[data-act="tab"][data-t="stats"]');
    await page.goBack();
    ok(await page.evaluate(() => document.body.dataset.view) === 'players', 'Zurück zum vorherigen Reiter');
    await page.goBack();
    ok(await page.evaluate(() => document.body.dataset.view) === 'play', 'Zurück zur Startseite');
    // Fortsetzen und zu Ende spielen (Cricket-Variante separat)
    await page.click('[data-act="resume"]');
    ok((await page.textContent('.act-who')).includes('Ben'), 'Fortsetzen bei Ben');
    // Vollbild-Ersatz (file:// in Headless meist ohne echtes Vollbild)
    await page.click('[data-act="fs"]');
    await page.waitForTimeout(300);
    ok(await page.evaluate(() => fsActive()), 'Vollbild oder Ersatz aktiv');
    await page.click('[data-act="fs"]'); await page.waitForTimeout(300);
    ok(!(await page.evaluate(() => fsActive())), 'Vollbild beendet');
    // Summen-Eingabe mit Checkout-Abfrage
    await page.evaluate(() => { S.game = null; save('game'); });
    await page.goto(URL);
    await page.click('.tile[data-v="x01"]');
    await page.click('[data-act="setOpt"][data-k="start"][data-val="301"]');
    await page.click('[data-act="start"]');
    await page.click('.mini-seg [data-m="sum"]');
    for (const k of ['1', '4', '0']) await page.click(`[data-act="sumKey"][data-x="${k}"]`);
    await page.click('[data-act="sumOk"]');
    await page.click('.pend'); // Weiter
    await page.click('[data-act="sumQuick"][data-x="60"]'); await page.click('.pend');
    ok((await page.textContent('.big')).trim() === '161', 'Summeneingabe: 301-140 = 161 (Anna)');
    await page.screenshot({ path: SHOT + '/ablauf-handy-summe.png' });
    await ctx.close();
  }

  // ---------- 4. Spielende, Ergebnis, Statistik ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL); await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.click('.tile[data-v="shanghai"]');
    await page.fill('#newName', 'Anna'); await page.press('#newName', 'Enter');
    await page.click('[data-act="start"]');
    await page.click('[data-act="tgt"][data-m="1"]'); await page.click('[data-act="tgt"][data-m="2"]'); await page.click('[data-act="tgt"][data-m="3"]');
    await page.waitForTimeout(600);
    ok(await page.isVisible('.res-head'), 'Ergebnisfenster bei Shanghai');
    await page.screenshot({ path: SHOT + '/ergebnis-handy.png' });
    await page.goBack();
    ok(!(await page.isVisible('.res-head')), 'Zurück schließt Ergebnis');
    await page.click('[data-act="rematch"]');
    ok(await page.evaluate(() => !sim(S.game).over), 'Revanche gestartet');
    await page.click('[data-act="back"]');
    await page.click('[data-act="tab"][data-t="stats"]');
    ok(await page.isVisible('text=1 Spiele · 1 Siege'), 'Statistik zählt Spiel');
    await ctx.close();
  }

  // ---------- 4b. Befunde aus dem Code-Review ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL); await page.evaluate(() => localStorage.clear()); await page.reload();
    // R1: defekte meta-Kennung darf keine Daten löschen
    await page.evaluate(() => { S.players = [{ id: 'a', name: 'Anna', color: COLORS[0] }]; S.history = [{ id: 'h1', v: 'x01', o: {}, ts: 1, p: ['a'], names: ['Anna'], win: ['a'], stats: [] }]; save(); localStorage.setItem('darts-app:meta', '{kaputt'); });
    await page.reload();
    ok(await page.evaluate(() => S.players.length === 1 && S.history.length === 1), 'R1 defekte meta löscht keine Daten');
    // R7: Cut-Throat-Sieg auch bei Fehlwurf
    ok(await page.evaluate(() => {
      const D = (s, m = 1) => ({ s, m }), M = { s: 0, m: 1 };
      const all = [[D(20,3),D(19,3),D(18,3)],[D(17,3),D(16,3),D(15,3)],[D(25,2),D(25)]];
      const t = []; all.forEach(a => { t.push({ d: a, c: true }); t.push({ d: [D(20,3),D(20,3),M], c: true }); t.push({ d: [D(19,3),D(19,3),M], c: true }); });
      t.push({ d: [M], c: false });
      const s = sim({ v: 'cut', o: { mode: 'cut' }, p: ['a','b','c'], t });
      return s.over && s.win[0] === 0;
    }), 'R7 Cut-Throat Sieg ohne Cricket-Treffer');
    // R4: unmögliches Finish per Summe = überworfen
    ok(await page.evaluate(() => { const s = sim({ v: 'x01', o: { start: 159, in: 's', out: 'd', legs: 1, sets: 1 }, p: ['a'], t: [{ d: [], sum: 159, n: 3, c: false }] }); return !s.over && s.turn.bust; }), 'R4 159 per Summe ist kein Finish');
    ok(await page.evaluate(() => checkout(180, 3, 'm') === 'T20 T20 T20' && checkout(171, 3, 'd') === null), 'R12 Master-Out bis 180');
    // R6: Import mit Schadcode und fehlerhaften Einträgen
    await page.evaluate(() => {
      localStorage.setItem('darts-app:players', JSON.stringify([{ id: 'x', name: 'Böse', color: 'red"><img src=x onerror="window.__xss=1">' }, { id: '"><b>', name: 'Y' }]));
      localStorage.setItem('darts-app:history', JSON.stringify([{ id: 'h', v: 'x01' }, { id: 'h2', v: 'x01', o: { start: '<img src=x onerror="window.__xss=1">' }, p: ['x'] }]));
      localStorage.setItem('darts-app:setups', JSON.stringify({ x01: { o: {}, p: 5 } }));
    });
    await page.reload();
    await page.click('[data-act="tab"][data-t="players"]'); await page.click('[data-act="tab"][data-t="stats"]');
    await page.click('[data-act="tab"][data-t="play"]'); await page.click('.tile[data-v="x01"]');
    ok(await page.evaluate(() => !window.__xss && S.players.length === 1 && S.history.length === 1), 'R5/R6 bereinigte Daten, kein Skript');
    // R2: Doppelklick auf Schließen geht nur einen Schritt zurück
    await page.evaluate(() => sessionStorage.clear()); await page.goto(URL);
    await page.click('[data-act="tab"][data-t="players"]'); await page.click('[data-act="tab"][data-t="more"]');
    await page.click('[data-act="changelog"]');
    await page.click('[data-act="dlgClose"]'); await page.evaluate(() => ACT.dlgClose()); await page.waitForTimeout(700);
    ok(await page.evaluate(() => document.body.dataset.view) === 'more', 'R2 Doppelklick schließt nur das Fenster');
    // R11: Zurück nach Neuladen
    await page.reload();
    ok(await page.evaluate(() => document.body.dataset.view) === 'more', 'R11 Ansicht nach Neuladen wiederhergestellt');
    await page.goBack(); await page.waitForTimeout(200);
    ok(await page.evaluate(() => document.body.dataset.view) === 'players', 'R11 Zurück nach Neuladen wirkt sofort');
    // R3: Migration nutzt Ziele der laufenden Partie
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('shanghai', JSON.stringify({ players: ['A'], cfg: { rounds: 9, sh: true, bull: false }, G: { t: [1,2,3,4,5,6,7], r: 6, p: 0, darts: [], scores: [[{pts:1},{pts:2},{pts:3},{pts:4},{pts:5},{pts:6}]], over: false } })); });
    await page.reload();
    ok(await page.evaluate(() => S.game.o.rounds === 7 && S.setups.shanghai.o.rounds === 9 && sim(S.game).T.length === 7), 'R3 Migration behält 7 Runden');
    // R13: Summe ersetzt keine geworfenen Pfeile
    await page.evaluate(() => { S.players = [{ id: 'a', name: 'Anna', color: COLORS[0] }]; save('players'); S.settings.input = 'seg'; newGame('x01', { start: 501, in: 's', out: 'd', legs: 1, sets: 1 }, ['a']); go('game'); });
    await page.click('[data-act="seg"][data-s="20"]');
    await page.evaluate(() => { S.settings.input = 'sum'; render(); ACT.sumKey({ x: '5' }); ACT.sumOk(); });
    ok(await page.evaluate(() => lastT().d.length === 1 && lastT().sum == null), 'R13 Pfeile bleiben erhalten');
    await ctx.close();
  }

  // ---------- 4c. Eingabe über die Dartscheibe ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL); await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await page.reload();
    await page.evaluate(() => { S.players = [{ id: 'a', name: 'Anna', color: COLORS[0] }, { id: 'b', name: 'Ben', color: COLORS[1] }]; save('players');
      newGame('x01', { start: 501, in: 's', out: 'd', legs: 1, sets: 1 }, ['a', 'b']); go('game'); });
    await page.click('.mini-seg [data-m="board"]');
    ok(await page.isVisible('svg.dboard'), 'Scheibe sichtbar nach Umschalten');
    // Bildschirmkoordinaten eines Feldes (Winkel in Grad ab oben im Uhrzeigersinn, Radius)
    const at = (deg, r) => page.evaluate(([deg, r]) => { const svg = document.querySelector('svg.dboard'), a = deg * Math.PI / 180;
      const p = new DOMPoint(r * Math.sin(a), -r * Math.cos(a)).matrixTransform(svg.getScreenCTM()); return [p.x, p.y]; }, [deg, r]);
    const tap = async (deg, r, slide) => { const [x, y] = await at(deg, r); await page.mouse.move(x, y); await page.mouse.down();
      if (slide) { const [x2, y2] = await at(slide[0], slide[1]); await page.mouse.move(x2, y2, { steps: 4 }); }
      await page.mouse.up(); };
    await tap(0, .55);                       // T20
    await tap(13 * 18, .88);                 // D16
    let st = await page.evaluate(() => lastT().d.map(lab).join(' '));
    ok(st === 'T20 D16', 'Scheibe: T20 und D16 erkannt (' + st + ')');
    // Bubble beim Auflegen, Verrutschen korrigiert das Feld
    const [x, y] = await at(18, .55); await page.mouse.move(x, y); await page.mouse.down();
    ok((await page.textContent('.bubble b')).trim() === 'T1', 'Lupe zeigt T1 beim Auflegen');
    await page.screenshot({ path: SHOT + '/scheibe-lupe-handy.png' });
    const [x2, y2] = await at(0, .04); await page.mouse.move(x2, y2, { steps: 4 }); await page.mouse.up();
    st = await page.evaluate(() => lastT().d.map(lab).join(' '));
    ok(st === 'T20 D16 Bull', 'Verrutschen zum Bullseye zählt Bull (' + st + ')');
    // Abbrechen neben der Scheibe
    await page.evaluate(() => confirmTurn());
    const [x3, y3] = await at(90, .5); await page.mouse.move(x3, y3); await page.mouse.down();
    const box = await page.locator('.bwrap').boundingBox(); await page.mouse.move(box.x + 2, box.y + 2, { steps: 3 }); await page.mouse.up();
    ok(await page.evaluate(() => lastT().d.length === 0), 'Loslassen neben der Scheibe bricht ab');
    // Hervorhebung: Cricket offene Felder, Shanghai-Ziel
    await page.evaluate(() => { newGame('shanghai', { rounds: 7, sh: true, bull: false }, ['a', 'b']); render(); });
    ok(await page.evaluate(() => document.querySelectorAll('.b-hl').length === 4), 'Shanghai: Ziel 1 hervorgehoben');
    await tap(18, .3);   // Single 1
    ok(await page.evaluate(() => ST.turn.pts === 1), 'Shanghai über Scheibe zählt');
    await page.screenshot({ path: SHOT + '/scheibe-handy-shanghai.png' });
    await ctx.close();
  }

  // ---------- 5. Testmatrix: Layout ----------
  const VP = [['handy-klein', 360, 800, true], ['handy-gross', 390, 844, true], ['handy-quer', 800, 360, true], ['tablet-hoch', 768, 1024, true],
    ['tablet-quer', 1024, 768, true], ['notebook', 1366, 768, false], ['desktop', 1920, 1080, false], ['gross', 2560, 1440, false]];
  const setupGame = async (page, v, o, n = 2) => {
    await page.evaluate(([v, o, n]) => {
      const meta = localStorage.getItem('darts-app:meta'), st = localStorage.getItem('darts-app:settings'); localStorage.clear();
      localStorage.setItem('darts-app:meta', meta); if (st) localStorage.setItem('darts-app:settings', st);
      const names = ['Anna', 'Ben', 'Carla', 'Dieter', 'Eva', 'Fritz', 'Gabi', 'Hans'];
      S.players = names.slice(0, n).map((x, i) => ({ id: 'p' + i, name: x, color: COLORS[i] })); save('players');
      newGame(v, o, S.players.map(p => p.id));
      if (v === 'x01') S.game.t = [{ d: [{ s: 20, m: 3 }, { s: 20, m: 1 }, { s: 5, m: 1 }], c: true }, { d: [{ s: 19, m: 3 }], c: false }];
      if (v === 'cricket') S.game.t = [{ d: [{ s: 20, m: 3 }, { s: 19, m: 2 }, { s: 25, m: 1 }], c: true }, { d: [{ s: 18, m: 1 }], c: false }];
      save('game');
    }, [v, o, n]);
    await page.reload();
    await page.evaluate(() => go('game'));
  };
  for (const [name, w, h, touch] of VP) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: touch && w < 1100, hasTouch: touch });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL);
    const check = async (label) => {
      const r = await page.evaluate(() => {
        const sw = document.documentElement.scrollWidth, cw = document.documentElement.clientWidth;
        const keys = [...document.querySelectorAll('.k, .btn, .ib, .tile, .chip, #bnav button, .tab, .seg button')].filter(e => e.offsetParent);
        const small = keys.filter(e => { const b = e.getBoundingClientRect(); return b.height < 36 || b.width < 32; }).map(e => (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 12) + ':' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
        let off = [];
        if (document.body.dataset.view === 'game') off = [...document.querySelectorAll('.g-pad .k, .act')].filter(e => { const b = e.getBoundingClientRect(); return b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.top < 0; }).map(e => e.textContent.trim().slice(0, 10));
        return { hscroll: sw > cw + 1, small, off, pc: document.documentElement.classList.contains('pc') };
      });
      ok(!r.hscroll, `${name} ${label}: horizontale Scrollleiste`);
      ok(r.small.length === 0, `${name} ${label}: zu kleine Bedienelemente ${r.small.slice(0, 6).join(', ')}`);
      ok(r.off.length === 0, `${name} ${label}: Elemente außerhalb des Bildschirms ${r.off.slice(0, 6).join(', ')}`);
      return r;
    };
    await page.evaluate(() => { localStorage.clear(); }); await page.reload();
    await page.evaluate(() => { S.players = ['Anna', 'Ben'].map((x, i) => ({ id: 'p' + i, name: x, color: COLORS[i] })); save('players'); render(); });
    const r0 = await check('Start'); await page.screenshot({ path: `${SHOT}/${name}-1-start.png` });
    ok(r0.pc === !touch, `${name}: PC-Ansicht ${r0.pc}`);
    await page.click('.tile[data-v="x01"]'); await page.click('.chip >> nth=0'); await page.click('.chip >> nth=1');
    await check('Einrichtung'); await page.screenshot({ path: `${SHOT}/${name}-2-einrichtung.png` });
    await setupGame(page, 'x01', { start: 501, in: 's', out: 'd', legs: 3, sets: 1 }, 4);
    await check('X01'); await page.screenshot({ path: `${SHOT}/${name}-3-x01.png` });
    await page.click('[data-act="mult"][data-m="3"]');
    await page.screenshot({ path: `${SHOT}/${name}-3b-x01-triple.png` });
    await setupGame(page, 'cricket', { mode: 'std' }, 3);
    await check('Cricket'); await page.screenshot({ path: `${SHOT}/${name}-4-cricket.png` });
    await setupGame(page, 'shanghai', { rounds: 20, sh: true, bull: true }, 8);
    await check('Shanghai 8 Spieler'); await page.screenshot({ path: `${SHOT}/${name}-5-shanghai.png` });
    await page.evaluate(() => { S.settings.input = 'sum'; save('settings'); });
    await setupGame(page, 'x01', { start: 501, in: 's', out: 'd', legs: 1, sets: 1 }, 2);
    await check('X01 Summe'); await page.screenshot({ path: `${SHOT}/${name}-6-summe.png` });
    await page.evaluate(() => { S.settings.input = 'seg'; S.settings.board = true; save('settings'); });
    await setupGame(page, 'cricket', { mode: 'std' }, 3);
    await check('Cricket Scheibe'); await page.screenshot({ path: `${SHOT}/${name}-6b-scheibe.png` });
    const br = await page.evaluate(() => { const b = document.querySelector('svg.dboard').getBoundingClientRect(); return Math.min(b.width, b.height); });
    ok(br >= 240, `${name}: Scheibe groß genug (${Math.round(br)} px)`);
    await page.evaluate(() => { S.settings.board = false; save('settings'); go('more'); });
    await check('Mehr'); await page.screenshot({ path: `${SHOT}/${name}-7-mehr.png` });
    await page.click('[data-act="rules"][data-v="x01"]');
    await page.screenshot({ path: `${SHOT}/${name}-8-dialog.png` });
    await ctx.close();
  }

  // ---------- 6. Tastatur am PC ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(URL); await page.evaluate(() => localStorage.clear()); await page.reload();
    await page.evaluate(() => { S.players = [{ id: 'a', name: 'Anna', color: COLORS[0] }]; save('players'); newGame('x01', { start: 501, in: 's', out: 'd', legs: 1, sets: 1 }, ['a']); go('game'); });
    await page.keyboard.press('t'); await page.keyboard.type('20');
    await page.keyboard.press('d'); await page.keyboard.type('5');
    await page.keyboard.type('1'); await page.keyboard.press('Enter');
    ok((await page.textContent('.big')).trim() === String(501 - 60 - 10 - 1), 'Tastatureingabe T20, D5, 1');
    await page.keyboard.press('Backspace');
    ok((await page.textContent('.big')).trim() === String(501 - 70), 'Rücktaste macht rückgängig');
    // Theme hell
    await page.evaluate(() => { S.settings.theme = 'light'; applyTheme(); render(); });
    await page.screenshot({ path: SHOT + '/notebook-hell-x01.png' });
    await ctx.close();
  }

  await browser.close();
  ok(errors.length === 0, 'JavaScript-Fehler: ' + errors.join(' | '));
  console.log(`\n${passes} bestanden, ${fails} fehlgeschlagen`);
  process.exit(fails ? 1 : 0);
})();
