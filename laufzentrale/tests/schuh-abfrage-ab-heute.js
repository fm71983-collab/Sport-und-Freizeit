// Schuh-Nachfrage nur für Läufe ab 12.12.2026. Voraussetzung: page.html.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();for(const [w,h,t] of [[390,844,1],[1366,768,0]]){const p=await b.newPage({viewport:{width:w,height:h},isMobile:!!t,hasTouch:!!t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2}));});
await p.goto('http://localhost:8765/page.html');await p.waitForTimeout(3000);
const r=await p.evaluate(()=>({open:!document.getElementById('askBg').hidden,rows:document.querySelectorAll('#askSheet [data-ask]').length,list:unconfirmedRuns().map(a=>a.date),note:document.querySelector('#askSheet .note')?.textContent.slice(0,40)}));
console.log(w,JSON.stringify(r),errs);await p.close();}await b.close();})();
