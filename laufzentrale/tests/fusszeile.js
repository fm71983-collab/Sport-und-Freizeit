// Handy: Reiterleiste schließt bündig mit dem Bildschirmende ab (alle Looks, hoch und quer, alle Reiter). Voraussetzung: page.html.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;for(const [w,h] of [[360,800],[390,844],[412,915],[844,390],[800,360]])for(const sk of ['pro','watch','clean','mag']){const p=await b.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(s=>{localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2,skin:s}));},sk);
await p.goto('http://localhost:8765/page.html#rennen');await p.waitForTimeout(1800);await p.evaluate(()=>{try{closeAsk()}catch{}});
const r=await p.evaluate(()=>{const t=document.querySelector('.tabs');const b=t.getBoundingClientRect();return{pos:getComputedStyle(t).position,gap:Math.round((innerHeight-b.bottom)*10)/10,lr:[Math.round(b.left),Math.round(innerWidth-b.right)]}});
await p.evaluate(()=>scrollTo(0,document.body.scrollHeight));await p.waitForTimeout(200);
const r2=await p.evaluate(()=>{const b=document.querySelector('.tabs').getBoundingClientRect();return Math.round((innerHeight-b.bottom)*10)/10});
const ok=r.pos!=="fixed"||(r.gap===0&&r2===0&&r.lr[0]===0&&r.lr[1]===0);if(!ok||errs.length)bad++;
if(!ok)console.log(w+'x'+h,sk,JSON.stringify(r),r2,errs);await p.close();}console.log("Fehler gesamt:",bad);await b.close();})();
