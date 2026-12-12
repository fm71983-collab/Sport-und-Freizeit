// Kachel-Ansicht: jede Kachel öffnen (Fenster offen, Inhalt da, Diagramme gezeichnet), Zurück-Taste schließt, Bereich wieder an seinem Platz; Seitenhöhe je Reiter; kein seitliches Scrollen. Voraussetzung: page.html wie in neue-funktionen.js.
const {chromium}=require('playwright');
const VPS=[[360,800],[390,844],[768,1024],[1024,768],[1366,768],[1920,1080],[2560,1440]];
(async()=>{const b=await chromium.launch();let bad=0;
for(const [w,h] of VPS){const t=w<=1024;const p=await b.newPage({viewport:{width:w,height:h},isMobile:t,hasTouch:t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{if(!sessionStorage.i){sessionStorage.i=1;localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2,skin:"pro"}));}});
await p.goto('http://localhost:8765/page.html#heute');await p.waitForTimeout(2500);await p.evaluate(()=>{try{closeAsk()}catch{}});
const res={};
for(const v of ["heute","aktivitaeten","plan","rennen","schuhe"]){
 await p.locator(`.tab[data-view="${v}"]`).first().click();await p.waitForTimeout(350);
 const H=await p.evaluate(()=>document.documentElement.scrollHeight);const sw=await p.evaluate(()=>document.documentElement.scrollWidth);
 const n=await p.locator(`#view-${v} .tile`).count();const r=[];
 for(let i=0;i<n;i++){const tl=p.locator(`#view-${v} .tile`).nth(i);const key=await tl.getAttribute('data-tile');await tl.click();await p.waitForTimeout(350);
  const o=await p.evaluate(()=>({open:!document.getElementById('secBg').hidden,title:document.getElementById('secTitle').textContent,len:document.getElementById('secBody').textContent.trim().length,charts:document.querySelectorAll('#secBody svg.chart').length,ow:document.getElementById('secSheet').scrollWidth-document.getElementById('secSheet').clientWidth}));
  if(w===390&&v==="heute"&&i===6)await p.screenshot({path:`k-sheet-${w}.png`});
  if(w===1366&&v==="heute"&&i===6)await p.screenshot({path:`k-sheet-${w}.png`});
  await p.goBack();await p.waitForTimeout(300);
  const back=await p.evaluate(([v,key])=>({closed:document.getElementById('secBg').hidden,home:[...document.querySelectorAll(`[data-sec="${key}"]`)].every(n=>n.closest('#view-'+v)),view:document.querySelector('.tab[aria-selected="true"]').dataset.view}),[v,key]);
  const ok=o.open&&o.len>0&&o.ow<=1&&back.closed&&back.home&&back.view===v; if(!ok)bad++;
  r.push((ok?"ok ":"FEHLER ")+o.title.slice(0,28)+(o.charts?` [${o.charts} Diagr.]`:"")+(ok?"":JSON.stringify({o,back})));}
 res[v]={H,sw,tiles:n,r};}
console.log(w+"x"+h,errs.length?errs:"keine Fehler",JSON.stringify(Object.fromEntries(Object.entries(res).map(([k,x])=>[k,{H:x.H,sw:x.sw,tiles:x.tiles,fail:x.r.filter(y=>!y.startsWith("ok")).length}]))));
if(w===390)console.log(JSON.stringify(res.heute.r),JSON.stringify(res.schuhe.r));
await p.close();}
console.log("Fehler gesamt:",bad);await b.close();})();
