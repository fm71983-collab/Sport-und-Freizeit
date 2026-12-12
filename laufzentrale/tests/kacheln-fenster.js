// Kachel-Ansicht: Fenster im Fenster (Phasen über Saison) mit Zurück-Taste; Schuh im offenen Fenster ändern zeichnet frisch nach. Voraussetzung: page.html.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();for(const [w,h,t] of [[390,844,1],[1366,768,0]]){const p=await b.newPage({viewport:{width:w,height:h},isMobile:!!t,hasTouch:!!t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{if(!sessionStorage.i){sessionStorage.i=1;localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2}));}});
await p.goto('http://localhost:8765/page.html#plan');await p.waitForTimeout(2500);await p.evaluate(()=>{try{closeAsk()}catch{}});
const st=()=>p.evaluate(()=>["secBg","phBg"].filter(i=>!document.getElementById(i).hidden).join(",")||"-");
await p.locator('#view-plan .tile').first().click();await p.waitForTimeout(300);const a=await st();
await p.click('#phEdit');await p.waitForTimeout(300);const b1=await st();
await p.goBack();await p.waitForTimeout(300);const c=await st();await p.goBack();await p.waitForTimeout(300);const d=await st();
// Schuhe: Zuordnungs-Fenster, Schuh für Lauf ändern -> Fenster bleibt offen mit frischem Inhalt
await p.locator('.tab[data-view="schuhe"]').first().click();await p.waitForTimeout(300);
const n=await p.locator('#view-schuhe .tile').count();let idx=-1;for(let i=0;i<n;i++){if((await p.locator('#view-schuhe .tile').nth(i).textContent()).includes("Letzte Läufe"))idx=i;}
await p.locator('#view-schuhe .tile').nth(idx).click();await p.waitForTimeout(300);
const sel=p.locator('#secBody select').first();const before=await sel.inputValue();const opts=await sel.locator('option').evaluateAll(o=>o.map(x=>x.value));const nv=opts.find(x=>x&&x!==before);
await sel.selectOption(nv);await p.waitForTimeout(600);
const after=await p.evaluate(()=>({open:!document.getElementById('secBg').hidden,rows:document.querySelectorAll('#secBody select').length,first:document.querySelector('#secBody select')?.value,inView:document.querySelectorAll('#view-schuhe [data-sec]').length,visibleStray:[...document.querySelectorAll('#view-schuhe > #shoeMain > *')].filter(x=>getComputedStyle(x).display!=="none"&&!x.hasAttribute("data-secmain")).length}));
console.log(w,{a,b1,c,d,nv,after,errs});await p.close();}await b.close();})();
