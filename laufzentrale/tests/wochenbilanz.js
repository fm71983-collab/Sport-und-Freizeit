// Wochenbilanz im Plan: vier Werte in einer Zeile, flach, kein Überlauf. Voraussetzung: page.html.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();for(const [w,h,t] of [[360,800,1],[390,844,1],[768,1024,1],[1024,768,0],[1366,768,0],[1920,1080,0],[2560,1440,0]]){const p=await b.newPage({viewport:{width:w,height:h},isMobile:!!t,hasTouch:!!t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2}));});
await p.goto('http://localhost:8765/page.html#plan');await p.waitForTimeout(2500);await p.evaluate(()=>{try{closeAsk()}catch{}});
const top=await p.evaluate(()=>document.getElementById('wkLabel').closest('.panel').getBoundingClientRect().top+scrollY);await p.evaluate(y=>scrollTo(0,y-70),top);await p.waitForTimeout(200);
if([390,1366].includes(w))await p.screenshot({path:`/tmp/lzs/wk-${w}.png`});
const r=await p.evaluate(()=>{const k=[...document.querySelectorAll('#wkSummary .kpi')].map(e=>e.getBoundingClientRect());const v=[...document.querySelectorAll('#wkSummary .k-v')];return{sw:document.documentElement.scrollWidth,rows:new Set(k.map(x=>Math.round(x.top))).size,h:Math.round(document.getElementById('wkSummary').getBoundingClientRect().height),gridTop:Math.round(document.getElementById('weekGrid').getBoundingClientRect().top-document.getElementById('wkLabel').closest('.panel').getBoundingClientRect().top),clip:v.filter(e=>e.scrollWidth>e.clientWidth+1).length}});
console.log(w,JSON.stringify(r),errs);await p.close();}await b.close();})();
