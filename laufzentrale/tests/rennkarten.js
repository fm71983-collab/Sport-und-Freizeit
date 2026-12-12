// Rennkarten kompakt: Höhe, kein Überlauf in allen Größen. Voraussetzung: page.html.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;for(const [w,h,t] of [[360,800,1],[390,844,1],[768,1024,1],[1024,768,0],[1366,768,0],[1920,1080,0],[2560,1440,0]]){const p=await b.newPage({viewport:{width:w,height:h},isMobile:!!t,hasTouch:!!t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2}));});
await p.goto('http://localhost:8765/page.html#rennen');await p.waitForTimeout(2500);await p.evaluate(()=>{try{closeAsk()}catch{}});
const r=await p.evaluate(()=>{const a=document.querySelector('#raceCards article.race');const over=[...a.querySelectorAll('*')].filter(e=>{const b=e.getBoundingClientRect(),c=a.getBoundingClientRect();return b.width&&!e.closest('.ractions')&&(b.right>c.right+1||b.left<c.left-1)}).length;return{sw:document.documentElement.scrollWidth,h:Math.round(a.getBoundingClientRect().height),w:Math.round(a.getBoundingClientRect().width),over}});
const ok=r.sw===w&&r.over===0&&!errs.length;if(!ok)bad++;console.log(w,JSON.stringify(r),errs);await p.close();}console.log("Fehler gesamt:",bad);await b.close();})();
