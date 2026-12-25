// "Zur Aktivität" im Tages-Pop-up (Wochenstreifen auf Heute, Heatmap): wechselt zu Aktivitäten und zeigt die Details sichtbar. Voraussetzung: page.html.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;for(const [w,h,t] of [[360,800,1],[390,844,1],[768,1024,1],[1024,768,0],[1366,768,0],[1920,1080,0],[2560,1440,0]])for(const lay of ['tiles','long']){const p=await b.newPage({viewport:{width:w,height:h},isMobile:!!t,hasTouch:!!t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(l=>{localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2,layout:l}));},lay);
await p.goto('http://localhost:8765/page.html#heute');await p.waitForTimeout(2500);await p.evaluate(()=>{try{closeAsk()}catch{}});
// Tag mit Aktivität im Wochenstreifen
const ok1=await p.evaluate(()=>{const c=[...document.querySelectorAll('#weekStrip .wk-pg:not([inert]) [data-wk]')].find(c=>(S.records||[]).some(a=>a.date===c.dataset.wk));if(!c)return false;c.click();return true});
await p.waitForTimeout(400);const btn=p.locator('#dayPop [data-dpgo]').first();const has=await btn.count();
if(has)await btn.click();await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const d=document.getElementById('actDetail');const b=d.getBoundingClientRect();const sheet=!document.getElementById('secBg').hidden;return{view:curView,hidden:d.hidden||d.offsetParent===null,inView:b.top<innerHeight&&b.bottom>0&&b.height>20,sheet,text:d.textContent.trim().slice(0,30)}});
const ok=ok1&&has&&r.view==="aktivitaeten"&&!r.hidden&&r.inView&&!errs.length;if(!ok)bad++;
console.log(w,lay,ok,JSON.stringify(r),errs);await p.close();}console.log("Fehler gesamt:",bad);await b.close();})();
