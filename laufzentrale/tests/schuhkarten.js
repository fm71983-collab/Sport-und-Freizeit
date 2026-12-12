// Schuhkarten: zwei pro Zeile am Handy, kein Überlauf, Läufe-Liste spannt über die Zeile. Voraussetzung: page.html.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();for(const [w,h,t] of [[390,844,1],[360,800,1],[1366,768,0]]){const p=await b.newPage({viewport:{width:w,height:h},isMobile:!!t,hasTouch:!!t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2}));});
await p.goto('http://localhost:8765/page.html#schuhe');await p.waitForTimeout(2500);await p.evaluate(()=>{try{closeAsk()}catch{}});
const top=await p.evaluate(()=>document.querySelector('.shoes').getBoundingClientRect().top+scrollY);await p.evaluate(y=>scrollTo(0,y-80),top);await p.waitForTimeout(200);
await p.screenshot({path:`shoe-${w}.png`});
await p.locator('[data-shruns]').first().click();await p.waitForTimeout(300);
const r=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cardW:Math.round(document.querySelector('.shoe').getBoundingClientRect().width),cardH:Math.round(document.querySelectorAll('.shoe')[1].getBoundingClientRect().height),open:document.querySelector('.shoe.open')?.getBoundingClientRect().width|0,actH:Math.round(document.querySelector('.sh-act').getBoundingClientRect().height)}));
console.log(w,r,errs);await p.close();}await b.close();})();
