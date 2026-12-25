/* Zusatz zu mock.js + mock-schuhe.js: Schuhe aus Coros, langer Lauf im Plan, frühere Jahre für die Eddington-Zahl */
(function(){const st=window.__store,p=n=>String(n).padStart(2,"0"),day=n=>{const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;};
st.plan[day(3)]={type:"long",title:"Langer Lauf",km:28,date:day(3)};
const base=i=>`Activity detail ${i.labelId} (Outdoor Run)\nDevices: COROS PACE 4\nAccessories: not recorded\nGear: ${+i.labelId===90002?"not recorded":+i.labelId===90004?"Unbekannt 7, shoes, Marke Unbekannt 7":"Mein Speed, shoes, Saucony Endorphin Speed 4"}\nWeather: ${+i.labelId===90006?"not recorded":"-1.4 °C, feels -5.5 °C, humidity 93.0 %, wind 22.2 km/h, from SE"}\nRecovery heart rate: stopped 2026-12-13 17:26:59 +01:00, 187 → 122 bpm; 1 min ${140+(+i.labelId)%9} bpm, 2 min 122 bpm (120 samples)`;
window.__detail=base;
window.__hist=i=>{const y=+i.startDate.slice(0,4);if(y<2024)return "No sport records found";const m=+i.startDate.slice(4,6);let o="";for(let d=1;d<=10;d++)o+=`${d}. Outdoor Run — ${y}-${p(m)}-${p(d)}\n   Location: X\n   Time Window: startTimestamp=1 | endTimestamp=2\n   Duration: 1:00:00 | Distance: ${10+d*(m===3?4.3:1)} km\n   Average Pace: 5:00 /km | Avg HR: 150 bpm\n   LabelId: ${y}${m}${d} | SportType: 100\n\n`;return o;};
})();
