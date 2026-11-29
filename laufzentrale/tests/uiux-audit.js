// UI/UX-Audit (Tippflächen, Schriftgrößen, Kontrast, Namen/Labels, seitliches Scrollen) über die 7 Größen der Testmatrix, hell und dunkel.
// Voraussetzung: race.html = tests/mock-rennen.js + index.html auf http://localhost:8765. Ergebnis: audit/result2.json
const {chromium}=require('playwright');
const VPS=[[360,800],[390,844],[768,1024],[1024,768],[1366,768],[1920,1080],[2560,1440]];
const VIEWS=["heute","aktivitaeten","plan","rennen","runpotential"];
(async()=>{const b=await chromium.launch();const out={};
for(const mode of ["dark","light"]) for(const [w,h] of VPS){
 const touch=w<=1024;const p=await b.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/start.html');await p.evaluate(m=>localStorage.setItem("lz-settings",JSON.stringify({splash:false,mode:m})),mode);
 await p.goto('http://localhost:8765/race.html#heute');await p.waitForTimeout(2200);
 for(const v of VIEWS){
  await p.evaluate(v=>showView(v,true),v);await p.waitForTimeout(v==="runpotential"?1800:700);
  if((w===390||w===1366)) await p.screenshot({path:`audit/neu-${mode}-${w}-${v}.png`,fullPage:false});
  const r=await p.evaluate(()=>{
   const vis=e=>{const s=getComputedStyle(e);if(s.visibility==="hidden"||s.display==="none"||+s.opacity===0)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&!e.closest('[hidden]');};
   const parse=c=>{const m=c.replace(/^color\(srgb/,'').match(/[\d.]+/g);if(!m)return[0,0,0,0];const v=m.map(Number);if(c.startsWith('color(')){return [v[0]*255,v[1]*255,v[2]*255,v.length>3?v[3]:1];}return v;};
   const lum=([r,g,b])=>{const f=x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
   const bgOf=e=>{for(let n=e;n;n=n.parentElement){const s=getComputedStyle(n);if(s.backgroundImage!=="none")return null;const c=parse(s.backgroundColor);if(c.length<4||c[3]>0.9)return c.slice(0,3);}return parse(getComputedStyle(document.body).backgroundColor).slice(0,3);};
   const res={small:[],tiny:[],contrast:[],noname:[],nolabel:[]};
   document.querySelectorAll('button,a[href],input,select,textarea,[role=button],[tabindex="0"]').forEach(e=>{if(!vis(e))return;const r=e.getBoundingClientRect();
     const name=(e.getAttribute('aria-label')||e.title||e.textContent||'').trim();
     if(r.width<44||r.height<44)res.small.push(`${e.tagName.toLowerCase()}${e.className?'.'+String(e.className).split(' ')[0]:''}[${Math.round(r.width)}x${Math.round(r.height)}] ${name.slice(0,22)}`);
     if(/BUTTON|A/.test(e.tagName)&&!name)res.noname.push(e.outerHTML.slice(0,90));
     if(/INPUT|SELECT|TEXTAREA/.test(e.tagName)&&e.type!=="hidden"){const id=e.id;const lab=(id&&document.querySelector(`label[for="${CSS.escape(id)}"]`))||e.closest('label')||e.getAttribute('aria-label')||e.getAttribute('aria-labelledby');if(!lab)res.nolabel.push(e.outerHTML.slice(0,90));}
   });
   const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;const seen=new Set();
   while((n=walker.nextNode())){const t=n.textContent.trim();if(!t)continue;const e=n.parentElement;if(!e||seen.has(e)||!vis(e)||e.closest('svg'))continue;seen.add(e);
     const s=getComputedStyle(e);const fs=parseFloat(s.fontSize);if(fs<12)res.tiny.push(`${fs}px "${t.slice(0,25)}" <${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]}>`);
     const bg=bgOf(e);if(bg){const fg=parse(s.color);const a=fg[3]??1;const mix=[0,1,2].map(i=>fg[i]*a+bg[i]*(1-a));const L1=lum(mix),L2=lum(bg);const cr=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
       const big=fs>=24||(fs>=18.66&&+s.fontWeight>=700);if(cr<(big?3:4.5))res.contrast.push(`${cr.toFixed(2)} ${fs}px "${t.slice(0,25)}" <${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]}>`);}
   }
   res.sw=document.documentElement.scrollWidth>innerWidth+1?document.documentElement.scrollWidth:0;
   return res;});
  out[`${mode} ${w}x${h} ${v}`]=r;
 }
 if(errs.length) out[`${mode} ${w} errors`]=errs;
 await p.close();
}
require('fs').writeFileSync('audit/result2.json',JSON.stringify(out,null,1));
await b.close();})();
