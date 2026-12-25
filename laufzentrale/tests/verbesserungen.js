// Zehn Verbesserungen (12/2026) über die Testmatrix: Coros-Werkzeuge, Schuh aus Coros, Wetter, Pulserholung, Monotonie, Fragen nach dem Lauf, Drift, Verpflegung, Meilensteine, Datensicherung.
// Voraussetzung: http://localhost:8765/page10.html = viewport-meta + mock.js + mock-schuhe.js + mock-verbesserungen.js + index.html
const {chromium}=require('playwright');const fs=require('fs');const OUT=process.env.OUT||'.';
const VPS=[[360,800],[390,844],[768,1024],[1024,768],[1366,768],[1920,1080],[2560,1440]];
let bad=0;const ok=(c,t)=>{if(!c){bad++;console.log("  FEHLER",t);}};
(async()=>{const b=await chromium.launch();
for(const [w,h] of VPS){const t=w<=1024;const p=await b.newPage({viewport:{width:w,height:h},isMobile:t,hasTouch:t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
const shot=n=>(w===390||w===1366)&&p.screenshot({path:`${OUT}/v-${n}-${w}.png`});
await p.addInitScript(()=>{if(!sessionStorage.i){sessionStorage.i=1;localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2,skin:"pro"}));}});
await p.goto('http://localhost:8765/page10.html#heute');await p.waitForTimeout(3500);
const calls=await p.evaluate(()=>[...new Set(window.__calls)]);
ok(!calls.some(c=>["queryRestingHeartRate","queryRecoveryStatus","queryTrainingLoadAssessment","queryFitnessAssessmentOverview"].includes(c)),"alte Coros-Namen "+calls);
const d=await p.evaluate(()=>({rhr:Object.keys(S.rhr).length,rec:S.recovery.pct,load:Object.keys(S.load).length,vo:S.fitness.vo2,thr:S.fitness.thr,det:Object.keys(S.details).length}));
ok(d.rhr===29&&d.rec===92&&d.load===30&&d.vo===55&&d.thr===255&&d.det>10,"Ladewerte "+JSON.stringify(d));
// Fragefenster
const ask=await p.evaluate(()=>({open:!$("askBg").hidden,title:$("askTitle")&&$("askTitle").textContent,rows:[...document.querySelectorAll("[data-askrow]")].map(r=>[r.dataset.askrow,!!r.querySelector("[data-ask]"),!!r.querySelector("[data-fb]")]),ow:$("askSheet").scrollWidth-$("askSheet").clientWidth}));
ok(ask.open&&ask.ow<=0&&ask.rows.some(r=>r[0]==="90000"&&!r[1]&&r[2])&&ask.rows.some(r=>r[0]==="90002"&&r[1]&&r[2])&&ask.rows.some(r=>r[0]==="90004"&&r[1]&&!r[2]),"Fragen "+JSON.stringify(ask));
await p.click('[data-askrow="90000"] [data-fbk="feel"][data-fbv="4"]');await p.click('[data-askrow="90000"] [data-fbk="tired"][data-fbv="2"]');await p.click('[data-askrow="90000"] [data-fbk="pain"][data-fbv="1"]');
await p.fill('[data-askrow="90000"] [data-fbnote]','Achilles');await shot("ask");
await p.locator('[data-askok]').first().click();await p.waitForTimeout(400);
const sr=await p.evaluate(()=>[$("askBg").hidden,window.__store.shoeRuns["90000"],window.__store.shoeRuns["90002"]]);
ok(sr[0]&&sr[1].feel===4&&sr[1].tired===2&&sr[1].pain===1&&sr[1].note==="Achilles"&&!("shoe" in sr[1])&&sr[2].fbSkip&&sr[2].shoe,"Antworten "+JSON.stringify(sr));
ok(await p.evaluate(()=>{S.askDone=false;maybeAskShoes();return $("askBg").hidden;}),"fragt erneut");
// Reiter: Breite, Kacheln, Fenster
for(const v of ["heute","aktivitaeten","plan","rennen","schuhe"]){await p.evaluate(v=>showView(v,true),v);await p.waitForTimeout(300);ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"seitliches Scrollen "+v);await shot(v);}
const sec=async(v,sel,n)=>{await p.evaluate(v=>showView(v,true),v);await p.waitForTimeout(200);const key=await p.evaluate(s=>document.querySelector(s).closest("[data-sec]").dataset.sec,sel);await p.click(`[data-tile="${key}"]`);await p.waitForTimeout(500);
 if(n)await p.evaluate(s=>{$("secSheet").scrollTop=0;const e=document.querySelector(s);$("secSheet").scrollTop=e.offsetTop-80;},sel);
 const o=await p.evaluate(s=>({t:document.querySelector(s).innerText,ow:$("secSheet").scrollWidth-$("secSheet").clientWidth}),sel);ok(o.ow<=0,"Fensterbreite "+sel);await shot(sel.slice(1));await p.goBack();await p.waitForTimeout(250);ok(await p.evaluate(()=>$("secBg").hidden),"zurück "+sel);return o.t;};
const mono=await sec("heute","#monoBox",1);ok(/Diese Woche/i.test(mono),"Monotonie "+mono);
const hrr=await sec("aktivitaeten","#hrrBox");ok(/−\d+/.test(hrr),"Pulserholung "+hrr);
const ms=await sec("aktivitaeten","#msBox");ok(/seit 2024/.test(ms),"Meilensteine "+ms);
const fu=await sec("plan","#fuelList");ok(/Langer Lauf/.test(fu),"Verpflegung "+fu);
if(w===390)console.log(mono,"\n",hrr,"\n",ms,"\n",fu);
// Verpflegungsfenster über dem Kachelfenster: Zurück und Esc schließen nur das oberste
const fk=await p.evaluate(()=>document.querySelector("#fuelList").closest("[data-sec]").dataset.sec);await p.click(`[data-tile="${fk}"]`);await p.waitForTimeout(300);await p.locator('#fuelList [data-fuel^="d:"]').first().click();await p.waitForTimeout(400);
await p.click('[data-ftemp="warm"]');await p.fill('#fuelGel','30');await p.locator('#fuelGel').blur();await p.waitForTimeout(150);
const f=await p.evaluate(()=>({t:$("fuelBody").innerText,ow:$("fuelSheet").scrollWidth-$("fuelSheet").clientWidth,g:S.settings.fuelGel}));ok(f.ow<=0&&f.g===30&&/km \d/.test(f.t),"Verpflegungsplan");await shot("fuel");if(w===390)console.log(f.t);
await p.keyboard.press("Escape");await p.waitForTimeout(250);ok(await p.evaluate(()=>$("fuelBg").hidden&&!$("secBg").hidden),"Esc schließt nur oben");
await p.locator('#fuelList [data-fuel]').first().click();await p.waitForTimeout(250);await p.goBack();await p.waitForTimeout(250);ok(await p.evaluate(()=>$("fuelBg").hidden&&!$("secBg").hidden),"Zurück schließt nur oben");await p.goBack();await p.waitForTimeout(250);
// Lauf-Details
await p.evaluate(()=>{showView("aktivitaeten",true);openActivity("90000");});await p.waitForTimeout(700);
const a=await p.evaluate(()=>({t:document.querySelector(".detail-metrics:has(#actShoe)").innerText,shoe:$("actShoe").innerText,sw:document.documentElement.scrollWidth<=innerWidth,fb:[...document.querySelectorAll('#actFb [aria-pressed="true"]')].map(x=>x.textContent)}));
ok(/Wetter/i.test(a.t)&&/-1|−1/.test(a.t)&&/Pulserholung/i.test(a.t)&&/Endorphin Speed/.test(a.shoe)&&/aus Coros/.test(a.shoe)&&a.sw&&a.fb.join()==="gut,wenig,leicht","Details "+JSON.stringify(a));await shot("details");
await p.click('#actFb [data-fbk="feel"][data-fbv="5"]');await p.waitForTimeout(200);ok(await p.evaluate(()=>window.__store.shoeRuns["90000"].feel===5&&document.querySelector('#actFb [data-fbk="feel"][data-fbv="5"]').getAttribute("aria-pressed")==="true"),"Details: Gefühl speichern");
const ai=await p.evaluate(async()=>{const a=S.records[0];return sessionBlock(a,S.laps[a.label])+statusBlock()+contextBlock();});ok(/Wetter: -1,4/.test(ai)&&/Mein Empfinden/.test(ai)&&/monotonie/.test(ai)&&/Schuh: Endorphin/.test(ai),"KI-Kontext "+ai.slice(-900));
// Datensicherung: sichern, ändern, einspielen
await p.evaluate(()=>{$("settingsBtn").click();$("bkSave").scrollIntoView();});await p.waitForTimeout(200);await p.click('#bkSave');await p.waitForTimeout(500);await shot("settings");
const bk=await p.evaluate(()=>window.__saved);const js=JSON.parse(bk.data);ok(/^laufzentrale-sicherung-.*\.json$/.test(bk.filename)&&js.data.shoeRuns["90000"].feel===5&&js.data.details["90000"]&&js.data.history["2025"],"Sicherung");
await p.evaluate(()=>{delete window.__store.shoeRuns["90000"];window.__store.plan["2030-01-01"]={type:"easy",title:"bleibt",km:5};});
fs.writeFileSync('/tmp/bk.json',bk.data);fs.writeFileSync('/tmp/bk-bad.json','{"x":1}');
await p.setInputFiles('#bkFile','/tmp/bk-bad.json');await p.waitForTimeout(150);ok(await p.evaluate(()=>$("bkAsk").hidden&&/keine Sicherung/.test($("bkMsg").textContent)),"falsche Datei");
await p.setInputFiles('#bkFile','/tmp/bk.json');await p.waitForTimeout(150);await p.click('#bkYes');await p.waitForTimeout(900);
ok(await p.evaluate(()=>window.__store.shoeRuns["90000"].feel===5&&!!window.__store.plan["2030-01-01"]&&/Eingespielt/.test($("bkMsg").textContent)),"Einspielen");
ok(!errs.length,"Seitenfehler "+errs);console.log(w+"x"+h,"geprüft");await p.close();}
// reine Rechenprüfungen
const p=await b.newPage();await p.goto('http://localhost:8765/page10.html');await p.waitForTimeout(1500);
const u=await p.evaluate(()=>{const n=(g,m)=>{const s=matchGear(g,m);return s&&s.id;};const o=S.shoes;
 S.shoes=Object.fromEntries([["c01","Azura","Saucony","Endorphin Azura"],["c02","NB Venym","New Balance","FuelCell Venym"],["c03","Speed 3","Saucony","Endorphin Speed 3"],["c04","Pro 2","Saucony","Endorphin Pro 2"],["c05","Endor. Edge","Saucony","Endorphin Edge"],["c08","Pro 5","Saucony","Endorphin Pro 5"],["c09","Pro 4","Saucony","Endorphin Pro 4"],["c12","Rebel V4","New Balance","FuelCell Rebel v4"],["c14","Peregrine 12","Saucony","Peregrine 12 ST"]].map(([id,name,brand,model])=>[id,{id,name,brand,model}]));
 const g=[n("Azura","Saucony Endorphin Azura"),n("NB Venym","New Balance Venym"),n("Endorphin Speed 3","Saucony Endorphin Speed 3"),n("Endorphin Edge","Saucony Endorphin Edge"),n("Endorphin Pro 4","Saucony Endorphin Pro 4"),n("Rebel V4","New Balance FuelCell Rebel v4"),n("Peregrine 12","Saucony Peregrine 12"),n("Endorphin Speed 5","Saucony Endorphin Speed 5"),n("Saucony","Saucony")];S.shoes=o;
 const k=(p,g,h)=>({km:1.0,hr:h,pace:p,gap:g});const hill=[...Array(5)].map(()=>k(300,300,150)).concat([...Array(4)].map(()=>k(330,300,150)));
 return {g,ed:[eddington([5,5,5,5,5]).e,eddington([10,1,2,3]).e,eddington([]).e,eddington([3,3,3,2]).need],drift:driftOf(hill),driftRaw:driftOf(hill.map(x=>({...x,gap:0})))};});
ok(u.g.join()==="c01,c02,c03,c05,c09,c12,c14,,","Schuhabgleich "+u.g);ok(u.ed.join()==="5,2,0,4","Eddington "+u.ed);ok(Math.abs(u.drift)<.01&&u.driftRaw>5,"Drift "+u.drift+" "+u.driftRaw);
console.log("Fehler gesamt:",bad);await b.close();})();
