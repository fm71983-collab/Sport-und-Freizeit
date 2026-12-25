// Wochenleiste auf „Heute“: wischen (echte Touch-Geste), Pfeile, Heute-Knopf, Neuzeichnen und Größenwechsel behalten die Woche.
// Aufruf: node wochenleiste.js race.html Ausgabeordner
const {chromium}=require('playwright');const path=require('path');const file='file://'+path.resolve(process.argv[2]||'race.html'),out=process.argv[3]||'.';
(async()=>{const b=await chromium.launch();await Promise.all([[360,800],[390,844],[844,390],[768,1024],[1024,768],[1366,768],[1920,1080],[2560,1440]].map(async([w,h])=>{const touch=w<1000;
 const c=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,colorScheme:'dark'});const p=await c.newPage();p.setDefaultTimeout(5000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('lz-settings','{"splash":false,"skinV":2,"mode":"dark","askFb":false}')}catch{}});await p.route(/^https?:/,r=>r.abort());await p.goto(file+'#heute');await p.waitForTimeout(900);await p.evaluate(()=>{try{closeAsk()}catch{}});
 const st=()=>p.evaluate(()=>{const s=document.getElementById('wkSc');return{w:STRIP.w,lab:document.getElementById('wkLab').textContent,ok:Math.abs(s.scrollLeft-(STRIP.w-STRIP.min)*s.clientWidth)<2};});const r=[];const T=(n,v)=>r.push((v?'ok ':'FEHL ')+n);
 let a=await st();T('Start diese Woche',a.w===0&&a.ok);await p.screenshot({path:`${out}/wl-${w}.png`});
 await p.evaluate(()=>window.scrollTo(0,document.getElementById('weekStrip').offsetTop-120));await p.waitForTimeout(150);
 if(touch){const q=await p.locator('#wkSc').boundingBox();const s=await c.newCDPSession(p);const y=q.y+q.height/2;const sw=async(x0,x1)=>{await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y}]});for(let i=1;i<=8;i++){await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*i/8,y}]});await p.waitForTimeout(16);}await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(900);};
  await sw(q.x+q.width*.2,q.x+q.width*.85);a=await st();T('Wisch nach rechts: letzte Woche',a.w===-1&&a.ok);T('Pop-up bleibt zu',await p.evaluate(()=>document.getElementById('dayPop').hidden));
 }else{await p.click('[data-wkgo="-1"]');await p.waitForTimeout(900);a=await st();T('Pfeil: letzte Woche',a.w===-1&&a.ok);}
 await p.screenshot({path:`${out}/wl-${w}-vor.png`});
 await p.evaluate(()=>{S.plan[TODAY]={...(S.plan[TODAY]||{type:'easy'}),title:'neu'};renderAll();});await p.waitForTimeout(200);a=await st();T('Neuzeichnen behält Woche',a.w===-1&&a.ok);
 await p.setViewportSize({width:w-20,height:h});await p.waitForTimeout(400);a=await st();T('Größenwechsel behält Woche',a.w===-1&&a.ok);await p.setViewportSize({width:w,height:h});await p.waitForTimeout(300);
 await p.locator('.wk-pg:not([inert]) [data-wk]').nth(2).click();await p.waitForTimeout(200);T('Tipp öffnet Tag der letzten Woche',await p.evaluate(()=>!document.getElementById('dayPop').hidden));await p.evaluate(()=>closeDayPop());await p.waitForTimeout(200);
 await p.evaluate(()=>{showView('plan',true);showView('heute',true);});await p.waitForTimeout(300);a=await st();T('Reiterwechsel behält Woche',a.w===-1&&a.ok);
 await p.click('[data-wkgo="0"]');await p.waitForTimeout(900);a=await st();T('Heute-Knopf',a.w===0&&a.ok);
 T('kein seitlicher Überlauf',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log(w+'x'+h,r.every(x=>x.startsWith('ok'))?'alles ok ('+r.length+')':r,a.lab,errs);await c.close();}));
await b.close();})();
