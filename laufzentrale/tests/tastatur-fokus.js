// Handy: Fenster setzen den Fokus nie in ein Textfeld (keine Tastatur ohne Tipp). PC: Tastaturbedienung bleibt (Fokus im Fenster). Voraussetzung: page.html.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let bad=0;for(const [w,h,t] of [[360,800,1],[390,844,1],[768,1024,1],[1366,768,0],[1920,1080,0]]){const p=await b.newPage({viewport:{width:w,height:h},isMobile:!!t,hasTouch:!!t});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem("lz-settings",JSON.stringify({splash:false,skinV:2}));});
await p.goto('http://localhost:8765/page.html#schuhe');await p.waitForTimeout(2500);await p.evaluate(()=>{try{closeAsk()}catch{}});
const out={};
const cases=[["Schuh",()=>openShoeForm(Object.keys(S.shoes)[0]),"shoeBg"],["Neuer Schuh",()=>openShoeForm(),"shoeBg"],["Tages-Editor",()=>openEditor(TODAY),"edBg"],["Phasen",()=>openPhases(),"phBg"],["Einstellungen",()=>document.getElementById('settingsBtn').click(),"settingsBg"]];
for(const [n,fn,bg] of cases){await p.evaluate(`(${fn.toString()})()`);await p.waitForTimeout(350);
 const r=await p.evaluate(bg=>{const a=document.activeElement;return{tag:a.tagName+(a.type?':'+a.type:''),typing:isTyping(a),inside:document.getElementById(bg).contains(a),coarse:TOUCH.matches}},bg);
 const ok=t?!r.typing&&r.coarse:r.inside&&!r.coarse;if(!ok)bad++;out[n]=(ok?'ok ':'FEHLER ')+r.tag;
 await p.keyboard.press('Escape');await p.waitForTimeout(250);}
// Race-Formular
await p.click('.tab[data-view="rennen"]');await p.waitForTimeout(400);await p.evaluate(()=>openRaceForm());await p.waitForTimeout(300);
const rf=await p.evaluate(()=>({tag:document.activeElement.id||document.activeElement.tagName,typing:isTyping(document.activeElement)}));
if(t?rf.typing:rf.tag!=="rfName")bad++;out.Rennformular=rf.tag;
// Tippen ins Feld öffnet weiterhin den Fokus
await p.evaluate(()=>openShoeForm(Object.keys(S.shoes)[0]));await p.waitForTimeout(300);await p.locator('#sf-name').tap?.call?.(p.locator('#sf-name')).catch(()=>{});if(!t)await p.click('#sf-name');
const tf=await p.evaluate(()=>document.activeElement.id);if(tf!=="sf-name")bad++;out.TippInsFeld=tf;
console.log(w,JSON.stringify(out),errs);if(errs.length)bad++;await p.close();}console.log("Fehler gesamt:",bad);await b.close();})();
