// Neue Funktionen 12/2026 über die 7 Größen der Testmatrix: Fehler, seitliches Scrollen, Schuh-Nachfrage, Jahresrückblick mit Zurück-Taste, Übernahme der Coros-Schuhliste, Schuhwahl vor dem Lauf.
// Voraussetzung: page.html = tests/mock.js + tests/mock-schuhe.js + index.html, empty.html = tests/mock.js + index.html (je mit viewport-meta), auf http://localhost:8765.
const {chromium}=require('playwright');
const VPS=[[360,800],[390,844],[768,1024],[1024,768],[1366,768],[1920,1080],[2560,1440]];
(async()=>{const b=await chromium.launch();const res=[];
for(const [w,h] of VPS){const touch=w<=1024;
 const p=await b.newPage({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch});await p.addInitScript(()=>{const o=JSON.parse(localStorage.getItem("lz-settings")||"{}");o.layout="long";o.skinV=2;if(o.splash===undefined)o.splash=false;localStorage.setItem("lz-settings",JSON.stringify(o));});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/page.html#heute');await p.waitForTimeout(2200);
 const ask=await p.evaluate(()=>!document.getElementById('askBg').hidden);
 if(w===390||w===1366) await p.screenshot({path:`ask-${w}.png`});
 await p.evaluate(()=>closeAsk());
 const sw={};for(const v of ["heute","aktivitaeten","rennen","schuhe","plan"]){await p.evaluate(v=>showView(v,true),v);await p.waitForTimeout(400);sw[v]=await p.evaluate(()=>document.documentElement.scrollWidth);}
 await p.evaluate(()=>openYear());await p.waitForTimeout(600);sw.jahr=await p.evaluate(()=>document.getElementById('yrSheet').scrollWidth-document.getElementById('yrSheet').clientWidth);
 if(w===390||w===1366) await p.screenshot({path:`jahr-${w}.png`});
 // Zurück-Taste schließt das Fenster
 await p.goBack();await p.waitForTimeout(300);const yrClosed=await p.evaluate(()=>document.getElementById('yrBg').hidden);
 res.push({w,h,ask,errs,sw,yrClosed});
 await p.close();}
// leerer Bestand: Übernahme der Coros-Liste
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await p.addInitScript(()=>{const o=JSON.parse(localStorage.getItem("lz-settings")||"{}");o.layout="long";o.skinV=2;if(o.splash===undefined)o.splash=false;localStorage.setItem("lz-settings",JSON.stringify(o));});await p.goto('http://localhost:8765/empty.html#schuhe');await p.waitForTimeout(1800);
await p.evaluate(()=>closeAsk());await p.waitForTimeout(200);await p.screenshot({path:'empty-390.png'});await p.click('[data-shseed]');await p.waitForTimeout(800);
const n=await p.evaluate(()=>Object.keys(window.__store.shoes||{}).length);const ask=await p.evaluate(()=>!document.getElementById('askBg').hidden);
await p.screenshot({path:'seeded-390.png',fullPage:true});
// Schuhwahl vor dem Lauf auf Heute
await p.evaluate(()=>showView("heute",true));await p.waitForTimeout(300);
const sel=await p.$('#sugPanel [data-shday]');await sel.selectOption({index:2});await p.waitForTimeout(300);
const days=await p.evaluate(()=>JSON.stringify(window.__store.shoeDays));
console.log(JSON.stringify(res,null,0));console.log("seed",n,"ask after seed",ask,"days",days);
await b.close();})();
