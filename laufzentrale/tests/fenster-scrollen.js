// Offenes Fenster: nur das Fenster scrollt, der Hintergrund bleibt stehen; nach dem Schließen gleiche Position. Voraussetzung: page.html.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;for(const [w,h,t] of [[360,800,1],[390,844,1],[768,1024,1],[1024,768,0],[1366,768,0],[1920,1080,0],[2560,1440,0]]){const p=await b.newPage({viewport:{width:w,height:h},isMobile:!!t,hasTouch:!!t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2}));});
await p.goto('http://localhost:8765/page.html#plan');await p.waitForTimeout(2500);await p.evaluate(()=>{try{closeAsk()}catch{}});await p.waitForTimeout(200);
const out={};
// Tages-Editor
await p.locator('#weekGrid .day').nth(1).scrollIntoViewIfNeeded();await p.locator('#weekGrid .day').nth(1).click({position:{x:20,y:12}});await p.waitForTimeout(400);
for(const [name,sel] of [["Tages-Editor","#dayEditor"]]){
 const y0=await p.evaluate(()=>scrollY);const box=await p.locator(sel).boundingBox();
 await p.mouse.move(box.x+box.width/2,box.y+Math.min(box.height-10,60));for(let i=0;i<6;i++){await p.mouse.wheel(0,400);await p.waitForTimeout(60);}
 // auch auf den abgedunkelten Rand
 await p.mouse.move(5,5);await p.mouse.wheel(0,600);await p.waitForTimeout(150);
 const r=await p.evaluate(s=>({y:scrollY,st:document.querySelector(s).scrollTop,sh:document.querySelector(s).scrollHeight,ch:document.querySelector(s).clientHeight,lock:document.documentElement.classList.contains('ov-on')}),sel);
 await p.keyboard.press('Escape');await p.waitForTimeout(300);const y1=await p.evaluate(()=>({y:scrollY,lock:document.documentElement.classList.contains('ov-on')}));
 const ok=r.y===y0&&y1.y===y0&&r.lock&&!y1.lock&&(r.sh<=r.ch||r.st>0);if(!ok)bad++;
 out[name]={ok,y0,during:r.y,after:y1.y,innerScroll:r.st,canScroll:r.sh>r.ch};
}
// Einstellungen
await p.evaluate(()=>scrollTo(0,300));const ys=await p.evaluate(()=>scrollY);await p.click('#settingsBtn');await p.waitForTimeout(400);
await p.mouse.move(w/2,h/2);for(let i=0;i<4;i++){await p.mouse.wheel(0,500);await p.waitForTimeout(60);}
const rs=await p.evaluate(()=>scrollY);await p.keyboard.press('Escape');await p.waitForTimeout(300);const ys2=await p.evaluate(()=>scrollY);
const ok2=rs===ys&&ys2===ys;if(!ok2)bad++;out.Einstellungen={ok:ok2,y0:ys,during:rs,after:ys2};
console.log(w,JSON.stringify(out),errs);if(errs.length)bad++;await p.close();}console.log("Fehler gesamt:",bad);await b.close();})();
