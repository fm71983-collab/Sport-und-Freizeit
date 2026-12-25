(function(){
const pad=n=>String(n).padStart(2,"0");const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const day=n=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d);};
let recs="";let i=1;
for(let n=0;n<85;n+=2){const km=n%14===0?20:8+(n%5);const pace=n%6===0?270:320;const dur=km*pace;
 const ts=Math.floor(new Date(day(n)+"T07:00:00").getTime()/1000);
 recs+=`${i++}. Run — ${day(n)}\nLocation: Testlauf ${n}\nSportType: 100\nDistance: ${km} km\nDuration: ${Math.floor(dur/3600)}:${pad(Math.floor(dur%3600/60))}:${pad(dur%60)}\nAverage Pace: ${Math.floor(pace/60)}:${pad(pace%60)}\nAvg HR: ${140+n%10}\nLabelId: 9000${n}\nstartTimestamp=${ts} endTimestamp=${ts+dur}\n\n`;}
let hrv="",rhr="",sleep="",load="";
for(let n=0;n<30;n++){hrv+=`${day(n)}:\n  HRV Avg: ${50+n%7} ms — Normal\n  Normal Range: 45 - 60 ms\n  Baseline: 52\n`;rhr+=`--- ${day(n).replace(/-/g,"")} ---\nHeart Rate: Avg 70 bpm | Min 44 bpm | Max 117 bpm\nTest RHR: ${n===3?"No data":48+n%4+" bpm"}\n\n`;load+=`${day(n)}\nComment: Optimized\nShort-Term Load: ${60+n%9}\nLong-Term Load: 58\nLoad Ratio: 1.05\n`;}
for(let n=0;n<7;n++)sleep+=`${day(n)}\nSleep Score: 78\nMain Sleep (asleep): 7h 20min\nDeep Sleep Ratio: 18%\nREM Ratio: 22%\n`;
const laps={lapGroups:[{lapDistance:100000,laps:Array.from({length:8},(_,k)=>({distance:100000,time:300+k*2,avgPace:300+k*2,adjustedPace:298,avgHr:140+k,maxHr:150+k,elevGain:5,totalDescent:4,avgCadence:172}))},{type:-1,laps:[{distance:800000,time:2460,avgPace:307,avgHr:144,maxHr:158,elevGain:40,totalDescent:32,avgCadence:172}]}]};
const T={querySportRecords:recs,querySleepHrv:hrv,queryDailyHealthData:rhr,querySleepOverview:sleep,
 queryEvoLab:i=>i.section==="recovery"?"Recovery: 92%\nLevel: Good\nEstimated Full Recovery: 3h":i.section==="trainingLoad"?load:"VO2max: 55\nRunning Level: 80\nThreshold Pace: 4:15\n5 km Prediction: 19:30\n10 km Prediction: 40:30\nHalf Marathon Prediction: 1:30:00\nMarathon Prediction: 3:10:00",queryUserInfo:"Nickname: Tester\nAge: 45\nWeight: 72\nGender: Male",
 queryActivityDetail:i=>window.__detail?window.__detail(i):`Activity detail ${i.labelId} (Outdoor Run)\nDevices: COROS PACE 4\nAccessories: not recorded\nGear: not recorded\nWeather: 6.4 °C, feels 0.5 °C, humidity 93.0 %, wind 22.2 km/h, from SE\nRecovery heart rate: stopped 2026-12-13 17:26:59 +01:00, 187 → 122 bpm; 1 min ${140+(+i.labelId)%9} bpm, 2 min 122 bpm (120 samples)\n  Seconds 1–120 (bpm): 187 186`,
 queryActivityLapData:JSON.stringify(laps)};
const store={plan:{},races:{"kandel-2027":{name:"Bienwald Marathon Kandel",date:"2027-03-07",dist:42.195,goal:11400,intent:"goal",priority:"A"},"hm-2026":{name:"HM Test",date:"2026-09-13",dist:21.0975,result:5520,useInModel:true},"zehn-2026":{name:"10k Test",date:"2026-06-01",dist:10,result:2460,useInModel:true}},analyses:{}};
store.plan[day(0)]={type:"easy",title:"Locker",km:9,date:day(0)};store.plan[day(-1)]={type:"quality",title:"5 × 1000 m",km:12,date:day(-1)};
const coll=name=>({get:async()=>({docs:Object.entries(store[name]||{}).map(([id,v])=>({id,data:()=>v}))}),doc:id=>({get:async()=>({exists:!!(store[name]||{})[id],data:()=>(store[name]||{})[id]}),set:async v=>{(store[name]=store[name]||{})[id]=v;},update:async v=>{store[name][id]={...store[name][id],...v};},delete:async()=>{delete store[name][id];}})});
window.__prompts=[];
const sample=async(p,o)=>{const t=typeof p==="string"?p:p[0].content;window.__prompts.push(t);const txt="Fazit: Test-Antwort.\nGut: alles.";if(o&&o.onText)o.onText({text:"Fazit: Test"});await new Promise(r=>setTimeout(r,50));return{text:txt};};
sample.limits=async()=>({tools:false});
window.claude={use:async k=>k==="mcp"?{callTool:async(s,t,i)=>{(window.__calls=window.__calls||[]).push(t);if(t==="querySportRecords"&&+i.startDate.slice(0,4)<2026)return{payload:window.__hist?window.__hist(i):"No sport records found"};const v=T[t];return{payload:(typeof v==="function"?v(i):v)||""};},describeTool:async()=>({})}:k==="db"?{collection:coll}:k==="sample"?sample:k==="downloads"?{save:async r=>{window.__saved=r;return{status:"saved"};}}:k==="user"?{id:async()=>"u1"}:null};
window.__store=store;
})();
