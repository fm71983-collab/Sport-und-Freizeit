// Tastatur in Fenstern: Fokus hinein, Tab bleibt drin, Esc gibt Fokus an den Auslöser zurück.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:768}});
await p.goto('http://localhost:8765/start.html');await p.evaluate(()=>localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2,layout:"long"})));
await p.goto('http://localhost:8765/race.html#heute');await p.waitForTimeout(2200);
const inside=sel=>p.evaluate(s=>!!document.activeElement.closest(s),sel);
for(const [name,open,box] of [["Einstellungen",async()=>{await p.focus('#settingsBtn');await p.keyboard.press('Enter')},"#settingsBg"],
  ["Tages-Editor",async()=>{await p.evaluate(()=>showView('plan',true));await p.waitForTimeout(500);await p.locator('#weekGrid [data-day]').first().focus();await p.keyboard.press('Enter')},"#edBg"],
  ["Phasen",async()=>{await p.focus('#phEdit');await p.keyboard.press('Enter')},"#phBg"]]){
 await open();await p.waitForTimeout(400);
 const f0=await inside(box);let leaked=0;for(let i=0;i<40;i++){await p.keyboard.press('Tab');if(!(await inside(box)))leaked++;}
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 const back=await p.evaluate(()=>document.activeElement.id||document.activeElement.className||document.activeElement.tagName);
 console.log(name,'Fokus beim Öffnen drin:',f0,'| Tab verlässt Fenster:',leaked,'von 40 | nach Esc Fokus auf:',back);
}
await b.close();})();
