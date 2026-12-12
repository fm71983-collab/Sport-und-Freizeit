// km-Stand: frueherer Ersteinsatz darf importierte km nicht doppelt zaehlen (Coros-Liste), 390 und 1366. Voraussetzung: empty.html wie in neue-funktionen.js.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [w,h,t] of [[390,844,1],[1366,768,0]]){
const p=await b.newPage({viewport:{width:w,height:h},isMobile:!!t,hasTouch:!!t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/empty.html#schuhe');await p.waitForTimeout(1800);await p.evaluate(()=>closeAsk&&closeAsk());
await p.click('[data-shseed]');await p.waitForTimeout(800);await p.evaluate(()=>{try{closeAsk()}catch{}});
const tot=()=>p.evaluate(()=>{const c=shoeCalc();return {km:+c.st.c01.total.toFixed(2),wear:+c.st.c01.wearTotal.toFixed(1),runs:c.st.c01.runs.length}});
const before=await tot();
await p.evaluate(()=>openShoeForm("c01"));await p.waitForTimeout(200);
const kmAtShown=await p.inputValue('#sf-kmAt');
await p.fill('#sf-since','2026-06-01');await p.click('[data-sfsave]');await p.waitForTimeout(500);
const after=await tot();const doc=await p.evaluate(()=>JSON.stringify(window.__store.shoes.c01));
// Stichtag zurücksetzen auf früher -> km zählen dazu
await p.evaluate(()=>openShoeForm("c01"));await p.waitForTimeout(200);await p.fill('#sf-kmAt','');await p.click('[data-sfsave]');await p.waitForTimeout(500);
const legacy=await tot();
await p.evaluate(()=>openShoeForm("c01"));await p.waitForTimeout(200);await p.screenshot({path:`form-${w}.png`});
const ov=await p.evaluate(()=>document.documentElement.scrollWidth);
console.log(w,JSON.stringify({before,kmAtShown,after,doc,legacy,ov,errs}));await p.close();}
await b.close();})();
