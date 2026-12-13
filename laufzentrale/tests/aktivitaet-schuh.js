// Aktivitätsdetails zeigen den Schuh der Einheit und lassen ihn ändern. Voraussetzung: page.html.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;for(const [w,h,t] of [[360,800,1],[390,844,1],[768,1024,1],[1024,768,0],[1366,768,0],[1920,1080,0],[2560,1440,0]]){const p=await b.newPage({viewport:{width:w,height:h},isMobile:!!t,hasTouch:!!t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2}));});
await p.goto('http://localhost:8765/page.html#aktivitaeten');await p.waitForTimeout(2500);await p.evaluate(()=>{try{closeAsk()}catch{}});
const label=await p.evaluate(()=>{const a=(S.records||[]).filter(isShoeRun).sort((x,y)=>y.start-x.start)[0];openActivity(a.label);return a.label});await p.waitForTimeout(1500);
const r1=await p.evaluate(()=>{const c=document.getElementById('actShoe');return c?{v:c.querySelector('.v').textContent,s:c.querySelector('.s').textContent,sw:document.documentElement.scrollWidth}:null});
if([390,1366].includes(w)){await p.locator('#actShoe').scrollIntoViewIfNeeded();await p.screenshot({path:`/tmp/lzs/actshoe-${w}.png`});}
const other=await p.evaluate(()=>{const s=document.querySelector('#actShoe select');const cur=document.querySelector('#actShoe .v').textContent;return [...s.options].filter(o=>o.value&&o.value!=="none"&&o.textContent!==cur)[0].value});
await p.selectOption('#actShoe select',other);await p.waitForTimeout(700);
const r2=await p.evaluate(l=>({v:document.querySelector('#actShoe .v').textContent,s:document.querySelector('#actShoe .s').textContent,saved:(S.shoeRuns[l]||{}).shoe,want:null}),label);
const ok=r1&&r1.v!=="–"&&r2.v!==r1.v&&r1.sw<=w&&r2.saved===other&&r2.s==="von dir zugeordnet"&&!errs.length;if(!ok)bad++;
console.log(w,ok,JSON.stringify({r1,other,r2}),errs);await p.close();}console.log("Fehler gesamt:",bad);await b.close();})();
