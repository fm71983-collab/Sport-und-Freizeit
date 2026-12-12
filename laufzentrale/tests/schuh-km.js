// Schuh-km: Kilometerstand mit Datum, frühere "Im Einsatz seit" darf nicht doppelt zählen. Voraussetzung: shoe-neu.html/shoe-alt.html = tests/mock.js + index.html auf http://localhost:8765.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const v of ["alt","neu"]){const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/start.html');await p.evaluate(()=>localStorage.setItem("lz-settings",JSON.stringify({splash:false})));
await p.goto(`http://localhost:8765/shoe-${v}.html#heute`);await p.waitForTimeout(2500);
const r=await p.evaluate(()=>{const out={};for(const since of ["2026-12-12","2026-05-02"]){S.shoes={c01:{id:"c01",name:"Azura",role:"daily",startKm:493.25,since,source:"coros-liste",maxKm:1000,status:"active"}};const c=shoeCalc();const x=c.st.c01;out[since]={total:Math.round(x.total*10)/10,wear:Math.round(x.wearTotal),runs:x.runs.length};}
 // neu angelegter Schuh ohne Quelle: km vor "seit"
 S.shoes={n1:{id:"n1",name:"Neu",role:"daily",startKm:100,since:addDays(TODAY,-20),status:"active"}};const x=shoeCalc().st.n1;out.neuerSchuh={total:Math.round(x.total*10)/10,runs:x.runs.length,kmLaeufe:Math.round(x.km*10)/10};return out;});
console.log(v,JSON.stringify(r),'errors',errs);await p.close();}
await b.close();})();
