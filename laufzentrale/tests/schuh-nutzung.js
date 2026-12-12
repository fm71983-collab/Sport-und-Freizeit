// Schuh-Nutzung: Vorgaben entsprechen dem alten Verhalten, Auswahl wirkt auf den Vorschlag, Formular speichert use. Voraussetzung: page.html.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;for(const [w,h,t] of [[360,800,1],[390,844,1],[1366,768,0],[1920,1080,0]]){const p=await b.newPage({viewport:{width:w,height:h},isMobile:!!t,hasTouch:!!t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2}));});
await p.goto('http://localhost:8765/page.html#schuhe');await p.waitForTimeout(2500);await p.evaluate(()=>{try{closeAsk()}catch{}});
const r=await p.evaluate(()=>{const D=S.TODAY||TODAY;const lu={};const nm=s=>s?shoeName(s):null;
 const before={race10:nm(pickShoe("race",D,lu,null,10)),race42:nm(pickShoe("race",D,lu,null,42)),quality:nm(pickShoe("quality",D,lu)),long:nm(pickShoe("long",D,lu)),easy:nm(pickShoe("easy",D,lu))};
 const defs=Object.fromEntries(Object.keys(SHOE_ROLE).map(r=>[r,shoeUseDefault(r).join(",")]));return{before,defs}});
// Formular des ersten Rennschuhs öffnen, "Lange Läufe" dazu, nur Rennen ab HM
const raceId=await p.evaluate(()=>Object.values(S.shoes).find(s=>s.role==="race"&&s.status!=="retired")?.id);
await p.evaluate(id=>openShoeForm(id),raceId);await p.waitForTimeout(300);
const n=await p.locator('[data-sfuse]').count();
const fs=await p.evaluate(()=>{const f=document.querySelector('.sf-use').getBoundingClientRect();return{w:Math.round(f.width),h:Math.round(f.height),sw:document.documentElement.scrollWidth}});
if(w===390||w===1366){await p.locator('.sf-use').scrollIntoViewIfNeeded();await p.screenshot({path:`/tmp/lzs/use-${w}.png`});}
await p.click('[data-sfuseset="race"]');await p.locator('[data-sfuse="raceS"]').uncheck();await p.locator('[data-sfuse="long"]').check();
await p.click('[data-sfsave]');await p.waitForTimeout(600);
const after=await p.evaluate(id=>{const D=TODAY;const lu={};const s=S.shoes[id];return{use:s.use,raceUse:s.raceUse,long:shoeName(pickShoe("long",D,lu)),race10:shoeName(pickShoe("race",D,lu,null,10)),race42:shoeName(pickShoe("race",D,lu,null,42)),name:shoeName(s)}},raceId);
const ok=n===6&&fs.sw<=w&&JSON.stringify(after.use)==='["raceL","long"]'&&after.long===after.name&&after.race10!==after.name&&!errs.length;if(!ok)bad++;
console.log(w,ok,JSON.stringify({r,n,fs,after}),errs);await p.close();}console.log("Fehler gesamt:",bad);await b.close();})();
