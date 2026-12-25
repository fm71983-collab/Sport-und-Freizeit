// 3D-Strecke in der Rennanalyse: künstliche FIT-Datei (Rundkurs mit zwei Anstiegen, Einbruch am zweiten), alle Größen der Testmatrix.
// Aufruf in einem Ordner mit race.html = tests/mock-rennen.js (in <script>) + index.html; Ausgabe: Screenshots und Prüfwerte.
const {chromium}=require('playwright');const path=require('path');const file='file://'+path.resolve(process.argv[2]||'race.html');const out=process.argv[3]||'.';
function fit(noAlt){ // Definition + Datensätze: Zeit, Lat, Lon, Distanz, Höhe (enhanced), Puls
 const f=[[253,4,0x86],[0,4,0x85],[1,4,0x85],[5,4,0x86],...(noAlt?[]:[[78,4,0x86]]),[3,1,0x02]];const rec=1+f.reduce((s,x)=>s+x[1],0);
 const L=20000,rows=[];let d=0,t=0;const alt=k=>300+70*Math.exp(-(((k-6)/1.6)**2))+95*Math.exp(-(((k-14)/1.7)**2))+6*Math.sin(k*2);
 while(d<L){const k=d/1000,g=(alt(k+.02)-alt(k-.02))/40;let p=285*(1+(g>0?3.6:1.7)*g);if(k>12.4&&k<13.8)p*=1.13;const a=k/20*2*Math.PI,R=2900*(1+.22*Math.sin(3*a)+.1*Math.cos(5*a));
  rows.push([1000000+t,(50.58+(R*Math.sin(a))/111320),(6.38+(R*1.25*Math.cos(a))/70700),d,alt(k),Math.round(158+g*260+k*.5)]);d+=1000/p;t++;}
 const def=Buffer.from([0x40,0,0,20,0,f.length,...f.flat()]);const b=Buffer.alloc(rows.length*rec);let o=0;
 for(const r of rows){b[o++]=0;b.writeUInt32LE(r[0],o);o+=4;b.writeInt32LE(Math.round(r[1]*2147483648/180),o);o+=4;b.writeInt32LE(Math.round(r[2]*2147483648/180),o);o+=4;b.writeUInt32LE(Math.round(r[3]*100),o);o+=4;if(!noAlt){b.writeUInt32LE(Math.round((r[4]+500)*5),o);o+=4;}b[o++]=r[5];}
 const h=Buffer.alloc(14);h[0]=14;h[1]=16;h.writeUInt32LE(def.length+b.length,4);h.write('.FIT',8);return Buffer.concat([h,def,b,Buffer.alloc(2)]).toString('base64');}
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const open=async(vp,opt={})=>{const c=await b.newContext({viewport:vp,hasTouch:!!opt.touch,colorScheme:'dark'});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))p.errs.push(m.text())});
 await p.addInitScript(([fitB64,mode])=>{try{localStorage.setItem('lz-settings',JSON.stringify({splash:false,skinV:2,mode}))}catch{}window.__fit=fitB64;window.__fitCalls=0;},[fit(opt.noAlt),opt.mode||'dark']);
 await p.route(/^https?:/,r=>r.abort());await p.goto(file+'#rennen');await p.waitForTimeout(700);
 await p.evaluate(()=>{const o=S.mcp;S.mcp={...o,callTool:async(s,t,i)=>{if(t==='downloadActivityFitFiles'){window.__fitCalls++;return{content:[{type:'resource',resource:{blob:window.__fit}}]};}return o.callTool(s,t,i);}};try{closeAsk()}catch{}});
 const y=p.locator('[data-resyes="rt"]');if(await y.count())await y.click();await p.waitForTimeout(200);return p;};
const start=async p=>{await p.locator('.r3tile').first().click();await p.waitForFunction(()=>R3.v&&R3.v.c.t||!document.getElementById('r3Msg').hidden&&!/geladen/.test(document.getElementById('r3Msg').textContent));await p.waitForTimeout(400);};
for(const [w,h] of [[360,800],[390,844],[844,390],[768,1024],[1024,768],[1366,768],[1920,1080],[2560,1440]]){
 const p=await open({width:w,height:h},{touch:w<800||h<500});await start(p);const n=`${w}x${h}`;
 await p.screenshot({path:`${out}/r3-${n}.png`});
 const q=await p.evaluate(()=>{const R=id=>document.getElementById(id).getBoundingClientRect(),st=R('r3Stage');const bad=[...document.querySelectorAll('#r3Sheet button,#r3Hud,#r3Pos')].filter(e=>{if(e.closest('.r3spots')||!e.offsetParent)return false;const r=e.getBoundingClientRect();return r.right>innerWidth+1||r.bottom>innerHeight+1||r.left<-1||r.top<-1||(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+1);}).map(e=>e.id||e.textContent);
  return{buehne:[Math.round(st.width),Math.round(st.height)],ueberlauf:document.documentElement.scrollWidth-innerWidth,abgeschnitten:bad,stellen:document.querySelectorAll('.r3spot').length};});
 console.log(n,JSON.stringify(q),'Fehler',p.errs);await p.context().close();}
// Bedienung
for(const [name,vp,touch] of [['pc',{width:1366,height:768},false],['handy',{width:390,height:844},true]]){
 const p=await open(vp,{touch});await start(p);const ok=(t,v)=>console.log(name,v?'ok  ':'FEHL',t);
 console.log(name,await p.locator('.r3spot').allInnerTexts());
 ok('steht nach dem Öffnen still',await p.evaluate(async()=>{await new Promise(r=>setTimeout(r,1500));return !R3.v.raf&&!R3.v.play;}));
 await p.click('#r3Cam [data-k="fly"]');await p.click('#r3Play');await p.waitForTimeout(2500);const i=await p.evaluate(()=>R3.v.i);ok('Lauf fährt los',i>5);await p.screenshot({path:`${out}/r3-${name}-flug.png`});
 await p.click('#r3Play');const j=await p.evaluate(()=>R3.v.i);await p.waitForTimeout(400);ok('Pause hält an',await p.evaluate(()=>R3.v.i)===j);
 await p.click('#r3Col [data-c="hr"]');await p.locator('.r3spot').first().click();await p.waitForTimeout(2500);await p.screenshot({path:`${out}/r3-${name}-puls.png`});
 ok('Stelle angesprungen',await p.evaluate(()=>Math.abs(R3.v.i-R3.v.spots[0].a)<.01));
 await p.evaluate(()=>{const e=document.getElementById('r3Pos');e.value=1000;e.dispatchEvent(new Event('input',{bubbles:true}));});await p.click('#r3Play');await p.waitForTimeout(200);ok('am Ziel beginnt es von vorn',await p.evaluate(()=>R3.v.i<50));
 await p.goBack().catch(()=>{});await p.waitForTimeout(300);ok('Zurück-Taste schließt nur das Fenster',await p.evaluate(()=>document.getElementById('r3Bg').hidden&&curView==='rennen'&&!R3.v));
 await start(p);ok('zweites Öffnen ohne neuen Download',await p.evaluate(()=>window.__fitCalls)===1);
 if(!touch){await p.click('#r3Full');await p.waitForTimeout(400);ok('Vollbild',await p.evaluate(()=>{const r=document.getElementById('r3Stage').getBoundingClientRect();return document.getElementById('r3Sheet').classList.contains('full')&&r.width>innerWidth-320;}));await p.click('#r3Full');await p.waitForTimeout(300);await p.keyboard.press('Escape');await p.waitForTimeout(200);ok('Esc schließt',await p.evaluate(()=>document.getElementById('r3Bg').hidden));}
 else await p.click('#r3X');
 await p.evaluate(()=>{for(const r of Object.values(S.races))delete r.resultCand;});ok('3D auch bei früheren Rennen',await p.locator('#pastRaces [data-r3]').count()>0);console.log(name,'Fehler',p.errs);await p.context().close();}
{const p=await open({width:1366,height:768},{mode:'light'});await start(p);await p.screenshot({path:`${out}/r3-hell.png`});console.log('hell',p.errs);await p.context().close();}
{const p=await open({width:390,height:844},{noAlt:true,touch:true});await start(p);await p.screenshot({path:`${out}/r3-ohne-hoehe.png`});console.log('ohne Höhe',await p.locator('#r3Side .note').innerText(),p.errs);await p.context().close();}
{const p=await open({width:390,height:844},{touch:true});await p.evaluate(()=>{S.mcp={callTool:async()=>({content:[]})};});await start(p);console.log('ohne Datei:',await p.locator('#r3Msg').innerText(),p.errs);await p.context().close();}
await b.close();})();
