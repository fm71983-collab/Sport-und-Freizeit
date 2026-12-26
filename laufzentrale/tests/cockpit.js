// Reiter „Heute“ als Cockpit (v55): passt ohne Scrollen in die Testmatrix (Handy ab 360×640), jedes Fenster der zweiten Ebene öffnet und schließt mit Zurück, lange Seite unverändert vollständig.
// Voraussetzung: http://localhost:8765/page.html wie in neue-funktionen.js (mit mock-verbesserungen.js). Handy quer (844×390) darf scrollen.
const {chromium}=require('playwright');let bad=0;const ok=(c,t)=>{if(!c){bad++;console.log('  FEHLER',t);}};
(async()=>{const b=await chromium.launch();
await Promise.all([[360,640],[360,800],[390,700],[390,844],[844,390],[768,1024],[1024,768],[1366,768],[1920,1080],[2560,1440]].map(async([w,h])=>{const t=w<=1024,n=`${w}x${h}`;const p=await b.newPage({viewport:{width:w,height:h},isMobile:t,hasTouch:t});p.on('pageerror',e=>ok(false,n+' '+e.message));
 await p.addInitScript(()=>{if(!localStorage.getItem("lz-settings"))localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2,skin:"pro",askFb:false}));});
 await p.goto('http://localhost:8765/page.html#heute');await p.waitForFunction(()=>document.querySelectorAll('#view-heute .tile .tl-v').length>=4,null,{timeout:20000});await p.waitForTimeout(1500);
 await p.evaluate(()=>{try{closeAsk()}catch{}S.brief={date:TODAY,text:"Du bist gut erholt, HRV und Ruhepuls liegen nah am Normalwert. Heute steht der lange Lauf mit 20 km an, bleib dabei unter 145 Puls und nimm ab Kilometer 8 alle 5 km ein Gel."};renderAll();});await p.waitForTimeout(300);
 const m=await p.evaluate(()=>{const d=document.documentElement,bar=document.querySelector('.tabs').getBoundingClientRect(),last=document.querySelector('.tiles.cock').getBoundingClientRect().bottom;return {H:d.scrollHeight,sw:d.scrollWidth,covered:bar.top>innerHeight/2&&last>bar.top,cut:[...document.querySelectorAll('#view-heute .tile')].filter(x=>x.scrollWidth>x.clientWidth+1).length};});
 ok(m.sw<=w,n+' seitliches Scrollen');ok(m.cut===0,n+' Kachel läuft über');if(h>390){ok(m.H<=h,`${n} scrollt (${m.H})`);ok(!m.covered,n+' Kacheln unter der Reiterleiste');}
 const tl=p.locator('#view-heute .tile');ok(await tl.count()===5,n+' fünf Kacheln');
 for(const [i,title] of [[-1,'Bereitschaft'],[0,'Heute'],[1,'Erholung'],[2,'Belastung und Umfang'],[3,'Nächstes Rennen'],[4,'Letzte Einheit']]){
  await (i<0?p.locator('#heroMore'):tl.nth(i)).click();await p.waitForTimeout(250);
  const o=await p.evaluate(()=>({t:$('secTitle').textContent,open:!$('secBg').hidden,ow:$('secSheet').scrollWidth-$('secSheet').clientWidth}));ok(o.open&&o.t===title&&o.ow<=1,`${n} Fenster ${title}: ${JSON.stringify(o)}`);
  await p.goBack();await p.waitForTimeout(250);ok(await p.evaluate(()=>$('secBg').hidden&&curView==='heute'),`${n} Zurück aus ${title}`);}
 await p.evaluate(()=>{S.settings.layout='long';applySettings();renderAll();});
 ok(await p.evaluate(()=>['morning','sugPanel','anaPanel','todayPlan','nextRace','kpis','hrvChart','loadChart','sleepChart'].every(i=>$(i).offsetParent)&&!$('whyPanel').offsetParent&&!$('cockDay').offsetParent&&!$('heroMore').offsetParent),n+' lange Seite');
 console.log(n,'Höhe',m.H);await p.close();}));
console.log('Fehler gesamt:',bad);await b.close();process.exit(bad?1:0);})();
