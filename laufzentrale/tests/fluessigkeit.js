// Flüssigkeit: Start (lange Aufgaben, 4-fach gedrosselte CPU am Handy), Reiterwechsel in ms, Scroll-Bilder pro Sekunde. Voraussetzung: page.html wie in neue-funktionen.js.
const {chromium}=require('playwright');const page=process.argv[2]||'page.html';
(async()=>{const b=await chromium.launch();
for(const [w,h,t] of [[390,844,1],[1366,768,0]]){const p=await b.newPage({viewport:{width:w,height:h},isMobile:!!t,hasTouch:!!t});
await p.addInitScript(()=>{const s=JSON.parse(localStorage.getItem("lz-settings")||"{}");s.splash=false;localStorage.setItem("lz-settings",JSON.stringify(s));
 window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>window.__lt.push(Math.round(e.duration)))).observe({type:'longtask',buffered:true});});
const c=await p.context().newCDPSession(p);await c.send('Performance.enable');if(t)await c.send('Emulation.setCPUThrottlingRate',{rate:4});
const t0=Date.now();await p.goto('http://localhost:8765/'+page+'#heute');await p.waitForTimeout(4000);await p.evaluate(()=>{try{closeAsk()}catch{}});
const m0=Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
const sw={};for(const v of ["aktivitaeten","plan","rennen","schuhe","heute"]){const s=await p.evaluate(v=>{const a=performance.now();showView(v,true);document.body.offsetHeight;return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(Math.round(performance.now()-a)))));},v);sw[v]=s;}
// scroll fps
const fps=await p.evaluate(()=>new Promise(r=>{showView("aktivitaeten",true);let n=0,y=0;const a=performance.now();function f(){n++;y+=40;scrollTo(0,y);if(performance.now()-a<2000)requestAnimationFrame(f);else r(Math.round(n/2));}requestAnimationFrame(f);}));
const m1=Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
const lt=await p.evaluate(()=>window.__lt);
console.log(w,JSON.stringify({script:+m0.ScriptDuration.toFixed(2),layout:+m0.LayoutDuration.toFixed(2),style:+m0.RecalcStyleDuration.toFixed(2),nodes:m0.Nodes,switch:sw,fps,longtasks:lt.length,maxLT:Math.max(0,...lt),styleAfter:+(m1.RecalcStyleDuration-m0.RecalcStyleDuration).toFixed(2),layoutAfter:+(m1.LayoutDuration-m0.LayoutDuration).toFixed(2)}));await p.close();}
await b.close();})();
