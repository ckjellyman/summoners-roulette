(function(){
/* 🌙 / ☀️ / 🤍 Themes (button in the top-right corner, saved on this phone).
   - Dark: the normal site.
   - Light: every color in the site's stylesheets is flipped to its light version (same hue, lightness
     mirrored), so the whole site turns light without touching images, emoji or the wheel's colors.
   - Super Light (a joke): everything washed out to almost pure white, and the wheel flashbangs you when it lands.
   The site's CSS lives in many <style> tags (some added later by scripts), so new ones and inline styles
   on new elements are converted as they appear. Changing the theme reloads the page. */
const THEMES={dark:"🌙 Dark",light:"☀️ Light",superlight:"🤍 Super Light"};
let theme="dark";try{const v=localStorage.getItem("srTheme");if(THEMES[v])theme=v;}catch(e){}

/* ---- color math ---- */
function parse(c){
 let m=c.match(/^#([0-9a-f]{3,8})$/i);
 if(m){let h=m[1];if(h.length<5)h=h.split("").map(x=>x+x).join("");
  return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),h.length===8?parseInt(h.slice(6,8),16)/255:1];}
 m=c.match(/^rgba?\(([^)]+)\)$/i);
 if(m){const p=m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);return [p[0],p[1],p[2],p.length>3?p[3]:1];}
 return null;
}
function toHsl(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;
 if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6;}return [h,s,l];}
function fromHsl(h,s,l){if(!s)return [l,l,l].map(x=>Math.round(x*255));
 const q=l<.5?l*(1+s):l+s-l*s,p=2*l-q,f=t=>{t=(t+1)%1;return t<1/6?p+(q-p)*6*t:t<.5?q:t<2/3?p+(q-p)*(2/3-t)*6:p;};
 return [f(h+1/3),f(h),f(h-1/3)].map(x=>Math.round(x*255));}
function flip(c){
 const v=parse(c);if(!v)return c;
 let [h,s,l]=toHsl(v[0],v[1],v[2]),a=v[3];
 if(theme==="light"){if(l<.3)s*=.35;l=1-l;if(l>.5)l=.5+(l-.5)*.92;} // mirror lightness; dark navy backgrounds become soft near-white, not baby blue
 else{l=1-l*.22;s*=.45;}                                         // super light: everything near white
 const [r,g,b]=fromHsl(h,s,Math.max(0,Math.min(1,l)));
 return a<1?"rgba("+r+","+g+","+b+","+Math.round(a*1000)/1000+")":"rgb("+r+","+g+","+b+")";
}
const done=new WeakSet();
const COLOR=/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi;
const convert=val=>val.replace(COLOR,m=>flip(m));
const COLOR_PROPS=/color|background|border|shadow|outline|fill|stroke|^--|caret|accent/;
function fixStyle(style){
 for(let i=0;i<style.length;i++){const p=style[i];if(!COLOR_PROPS.test(p))continue;
  const v=style.getPropertyValue(p);if(!v||!COLOR.test(v)){COLOR.lastIndex=0;continue;}COLOR.lastIndex=0;
  style.setProperty(p,convert(v),style.getPropertyPriority(p));}
}
function fixRules(rules){for(const r of rules){if(r.style)fixStyle(r.style);if(r.cssRules)fixRules(r.cssRules);}}
function fixSheet(el){if(done.has(el)||!el.sheet)return;done.add(el);try{fixRules(el.sheet.cssRules);}catch(e){}}
function fixTree(n){if(n.nodeType!==1)return;if(n.tagName==="STYLE")fixSheet(n);
 if(n.hasAttribute&&n.hasAttribute("style"))fixStyle(n.style);n.querySelectorAll&&n.querySelectorAll("[style]").forEach(e=>fixStyle(e.style));}

/* ---- theme button ---- */
const css=document.createElement("style");css.textContent=`
.th-pick{position:fixed;top:8px;right:8px;z-index:1050}
.th-btn{border:1px solid #45566d;background:#0b1421cc;color:#f0e6d2;border-radius:99px;padding:5px 10px;font:700 .8rem system-ui;cursor:pointer}
.th-menu{position:absolute;right:0;top:110%;display:flex;flex-direction:column;gap:3px;padding:8px;min-width:170px;background:#0b1421;border:1px solid #8e7547;border-radius:10px;box-shadow:0 8px 24px #000a}
.th-menu h4{margin:4px 6px 2px;color:#c8aa6e;font:800 .7rem system-ui;letter-spacing:.08em;text-transform:uppercase}
.th-menu h4+button{margin-top:0}.th-menu hr{border:0;border-top:1px solid #2a3a50;margin:5px 2px;width:auto}
.th-menu button{white-space:nowrap;text-align:left;border:1px solid transparent;background:none;color:#f0e6d2;padding:6px 10px;border-radius:7px;font:700 .85rem system-ui;cursor:pointer}
.th-menu button.on{border-color:#c8aa6e;background:#152238}
.th-menu{max-height:82vh;overflow-y:auto}.th-who{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}.th-who button{text-align:center;padding:6px 4px}
`;
document.head.appendChild(css);
/* Styles that must not be converted (the flash has to stay pure white). */
const raw=document.createElement("style");raw.textContent=`
.th-flash{position:fixed;inset:0;z-index:5000;background:#fff;pointer-events:none;opacity:1;transition:opacity 3.4s cubic-bezier(.5,0,.8,.4) 1.3s}
.th-flash.go{opacity:0}
html.th-blind body{filter:brightness(2.6) contrast(.55) blur(5px)!important;transition:none!important}
html.th-recover body{transition:filter 3.8s ease-in!important}
html.th-superlight img,html.th-superlight canvas{filter:brightness(1.35) saturate(.45) contrast(.85)!important}`;
document.head.appendChild(raw);done.add(raw);
const box=document.createElement("div");box.className="th-pick";document.body.appendChild(box);
let open=false;
/* ⚙️ Settings: wheel sound and theme. The odds picker stays on the wheel. */
function draw(){const snd=window.srSound;
 box.innerHTML='<button class="th-btn" type="button" aria-label="Settings" aria-expanded="'+open+'">⚙️</button>'+
 (open?'<div class="th-menu" role="menu">'+
  (typeof playerNames!=="undefined"?'<h4>👤 You are</h4><div class="th-who">'+Object.keys(playerNames).map(id=>'<button type="button" data-who="'+id+'" class="'+(id===currentPlayer?'on':'')+'">'+playerNames[id]+'</button>').join("")+'</div><hr>':'')+
  (snd?'<h4>🔊 Wheel sound</h4>'+Object.keys(snd.list).map(k=>'<button type="button" data-s="'+k+'" class="'+(k===snd.get()?'on':'')+'">'+snd.list[k]+'</button>').join("")+'<hr>':'')+
  (function(){let off=false;try{off=localStorage.getItem("srNudges")==="off";}catch(e){}
   return '<h4>🔔 Bet &amp; shop reminders</h4><button type="button" data-nd="on" class="'+(off?'':'on')+'">On</button><button type="button" data-nd="off" class="'+(off?'on':'')+'">Off (results still show)</button><hr>';})()+
  '<h4>🎨 Look</h4>'+Object.keys(THEMES).map(k=>'<button type="button" data-t="'+k+'" class="'+(k===theme?'on':'')+'">'+THEMES[k]+'</button>').join("")+
  '<hr>'+(window.srIntro?'<button type="button" data-tut="1">📖 Tutorial</button>':'')+(window.srAch?'<button type="button" data-ach="1">🏆 Achievements <small style="color:#a09b8c">'+window.srAch.count().join("/")+'</small></button>':'')+'</div>':'');
 if(theme!=="dark")fixTree(box);}
box.addEventListener("click",e=>{e.stopPropagation();
 if(e.target.closest("[data-tut]")){open=false;draw();window.scrollTo({top:0});window.srIntro.start();return;}
 if(e.target.closest("[data-ach]")){open=false;draw();window.srAch.open();return;}
 const w=e.target.closest("[data-who]");if(w){if(w.dataset.who!==currentPlayer&&window.srBecomeWho)window.srBecomeWho(w.dataset.who);open=false;draw();return;}
 const nd=e.target.closest("[data-nd]");if(nd){try{localStorage.setItem("srNudges",nd.dataset.nd);}catch(x){}draw();return;}
 const s=e.target.closest("[data-s]");if(s){window.srSound.set(s.dataset.s);draw();return;}
 const b=e.target.closest("[data-t]");
 if(!b){if(e.target.closest(".th-btn")){open=!open;draw();}return;}
 if(b.dataset.t===theme){open=false;draw();return;}
 try{localStorage.setItem("srTheme",b.dataset.t);}catch(x){}location.reload();});
document.addEventListener("click",e=>{if(open&&!box.contains(e.target)){open=false;draw();}});
document.addEventListener("keydown",e=>{if(open&&e.key==="Escape"){open=false;draw();}});
draw();

/* ---- apply ---- */
if(theme!=="dark"){
 document.documentElement.classList.add("th-"+theme);
 const meta=document.querySelector(":root");document.documentElement.style.colorScheme="light";
 document.querySelectorAll("style").forEach(fixSheet);
 fixTree(document.body);
 new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)fixTree(n);}).observe(document.documentElement,{childList:true,subtree:true});
}
document.documentElement.classList.remove("th-pre");

/* ---- 🤍 the flashbang ---- */
if(theme==="superlight"){
 const canvas=document.getElementById("activeWheelCanvas");
 function ring(){
  try{if(localStorage.getItem("srWheelSound")==="off")return;}catch(e){}
  const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const a=new A(),t=a.currentTime;
  const o=a.createOscillator(),g=a.createGain();o.type="sine";o.frequency.value=4200;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.06,t+.05);g.gain.setValueAtTime(.06,t+1.4);g.gain.exponentialRampToValueAtTime(.0001,t+5);
  o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+5.1);
  /* the bang itself */
  const n=a.createBufferSource(),buf=a.createBuffer(1,a.sampleRate*.4,a.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);
  const ng=a.createGain();ng.gain.value=.2;n.buffer=buf;n.connect(ng);ng.connect(a.destination);n.start(t);
 }
 function flashbang(){
  /* CS-style: pure white, hold it, then a blown-out blurry screen that slowly comes back. */
  const f=document.createElement("div");f.className="th-flash";document.documentElement.appendChild(f);
  const h=document.documentElement;h.classList.remove("th-recover");h.classList.add("th-blind");
  if(window.srAch)setTimeout(()=>window.srAch.unlock("flash"),5000);
  ring();requestAnimationFrame(()=>requestAnimationFrame(()=>f.classList.add("go")));
  setTimeout(()=>{h.classList.add("th-recover");h.classList.remove("th-blind");},1600);
  setTimeout(()=>{f.remove();h.classList.remove("th-recover");},5600);
 }
 if(canvas)canvas.addEventListener("transitionend",e=>{if(e.propertyName==="transform"&&typeof busy!=="undefined"&&busy)flashbang();});
 window.srFlashbang=flashbang;
}
})();
