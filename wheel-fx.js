(function(){
/* Wheel sound and celebration effects. Loaded after the main script in index.html.
   - Ticks follow the wheel's real rotation: one click each time a slice passes the pointer,
     so the sound speeds up and slows down exactly with the spin.
   - A short chime plays when the wheel lands.
   - The secret surprise popup gets rainbow confetti and a fanfare. */
let ac=null;
function audio(){
 const A=window.AudioContext||window.webkitAudioContext;
 if(!A)return null;
 if(!ac)ac=new A();
 if(ac.state==="suspended")ac.resume();
 return ac;
}
let noise=null;
function noiseBuffer(a){
 if(noise)return noise;
 noise=a.createBuffer(1,Math.floor(a.sampleRate*.03),a.sampleRate);
 const d=noise.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);
 return noise;
}
/* Prize-wheel flapper "clack": a short bright plastic snap plus a little body.
   Volume follows speed: a quiet rattle while the wheel is fast, clear clacks as it slows.
   Capped at ~25 clacks a second. */
let lastClick=0;
function click(speed){
 const a=audio();if(!a)return;
 const now=performance.now();
 if(now-lastClick<40)return;
 lastClick=now;
 const t=a.currentTime,fast=Math.min(Math.max(speed,0),1);
 const vol=0.035+0.115*Math.pow(1-fast,2);
 // Snap: filtered noise burst, very short
 const src=a.createBufferSource();src.buffer=noiseBuffer(a);
 const hp=a.createBiquadFilter();hp.type="highpass";hp.frequency.value=1800;
 const bp=a.createBiquadFilter();bp.type="peaking";bp.frequency.value=3200;bp.gain.value=6;
 const ng=a.createGain();ng.gain.setValueAtTime(vol,t);ng.gain.exponentialRampToValueAtTime(.0005,t+.012);
 src.connect(hp);hp.connect(bp);bp.connect(ng);ng.connect(a.destination);src.start(t);src.stop(t+.03);
 // Body: tiny pitched knock so it sounds like plastic on a peg, not static
 const o=a.createOscillator();o.type="triangle";
 o.frequency.setValueAtTime(1400+Math.random()*120,t);o.frequency.exponentialRampToValueAtTime(700,t+.025);
 const og=a.createGain();og.gain.setValueAtTime(vol*.5,t);og.gain.exponentialRampToValueAtTime(.0005,t+.03);
 o.connect(og);og.connect(a.destination);o.start(t);o.stop(t+.035);
}
function tone(freq,at,len,vol,type){
 const a=audio();if(!a)return;
 const o=a.createOscillator(),g=a.createGain();
 o.type=type||"triangle";o.frequency.setValueAtTime(freq,at);
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.01);g.gain.exponentialRampToValueAtTime(.0001,at+len);
 o.connect(g);g.connect(a.destination);o.start(at);o.stop(at+len+.05);
}
function chime(){
 const a=audio();if(!a)return;const t=a.currentTime+.02;
 [659,988].forEach((f,i)=>tone(f,t+i*.1,.55,.05,"sine"));
}
function fanfare(){
 const a=audio();if(!a)return;const t=a.currentTime+.05;
 [[523,0],[659,.12],[784,.24],[1047,.36],[784,.52],[1047,.64]].forEach(([f,d])=>{tone(f,t+d,.35,.09,"square");tone(f/2,t+d,.35,.05)});
}
window.wheelClick=click;window.wheelChime=()=>chime();window.wheelFanfare=()=>fanfare();
const canvas=document.getElementById("activeWheelCanvas");
function angleNow(){
 const m=getComputedStyle(canvas).transform;
 if(!m||m==="none")return 0;
 const v=m.match(/matrix\(([^)]+)\)/);if(!v)return 0;
 const [a,b]=v[1].split(",").map(Number);
 return Math.atan2(b,a)*180/Math.PI;
}
function segmentAt(rotation,bounds){
 const p=((-rotation)%360+360)%360;
 let i=0;while(i<bounds.length&&p>=bounds[i])i++;
 return i;
}
let spinId=0;
window.playWheelTicks=function(){
 const entries=(typeof currentEntries!=="undefined"?currentEntries:[])||[];
 const total=entries.reduce((s,e)=>s+e.weight,0);
 if(!total||entries.length<2)return;
 let acc=0;const bounds=entries.map(e=>(acc+=e.weight)/total*360);
 const id=++spinId;
 const PEG=15; /* a peg every 15 degrees (24 around the wheel), like a real prize wheel */
 let prev=angleNow(),turned=0,peg=0,last=performance.now(),started=performance.now(),moved=false;
 audio();
 (function frame(now){
  if(id!==spinId)return;
  const a=angleNow();
  const delta=((a-prev)%360+540)%360-180;
  const speed=Math.abs(delta)/Math.max(1,now-last)*16.7/40;
  prev=a;last=now;
  if(Math.abs(delta)>.01)moved=true;
  turned+=Math.abs(delta);
  const p=Math.floor(turned/PEG);
  if(p!==peg){peg=p;click(speed);}
  const done=moved&&Math.abs(delta)<.001&&now-started>800;
  if(done||now-started>6500){if(done)chime();return;}
  requestAnimationFrame(frame);
 })(performance.now());
};

/* Winning slice glow: when the wheel lands, an overlay copies the wheel and pulses a glow
   on the winning slice for a few seconds. The copy keeps the result visible even when the
   wheel underneath is redrawn (used results removed) or swapped for the next wheel. */
const glowCss=`
.win-glow{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;pointer-events:none;z-index:1;transition:opacity .6s}
.win-glow.fade{opacity:0}
.win-glow-hl{animation:winPulse .55s ease-in-out infinite alternate}
@keyframes winPulse{from{opacity:.35}to{opacity:1}}`;
const gs=document.createElement("style");gs.textContent=glowCss;document.head.appendChild(gs);
let glowEls=[];
function clearGlow(){glowEls.forEach(e=>e.remove());glowEls=[];}
function showGlow(){
 const entries=(typeof currentEntries!=="undefined"?currentEntries:[])||[];
 const total=entries.reduce((s,e)=>s+e.weight,0);
 if(!total)return;
 let acc=0;const bounds=entries.map(e=>(acc+=e.weight)/total*360);
 const rot=angleNow(),i=segmentAt(rot,bounds);
 if(i>=entries.length)return;
 const start=(i?bounds[i-1]:0)*Math.PI/180-Math.PI/2,end=bounds[i]*Math.PI/180-Math.PI/2;
 clearGlow();
 const parent=canvas.parentNode,transform=getComputedStyle(canvas).transform;
 const mk=cls=>{const c=document.createElement("canvas");c.width=600;c.height=600;c.className="win-glow "+cls;c.style.transform=transform==="none"?"":transform;parent.appendChild(c);glowEls.push(c);return c;};
 // Frozen copy of the wheel as it landed
 const base=mk("");base.getContext("2d").drawImage(canvas,0,0);
 // Pulsing highlight on the winning slice
 const hl=mk("win-glow-hl"),x=hl.getContext("2d");
 x.beginPath();x.moveTo(300,300);x.arc(300,300,282,start,end);x.closePath();
 x.fillStyle="rgba(255,240,190,.32)";x.fill();
 x.lineWidth=7;x.strokeStyle="#ffe08a";x.shadowColor="#ffd25a";x.shadowBlur=28;x.stroke();x.stroke();
 setTimeout(()=>glowEls.forEach(e=>e.classList.add("fade")),2600);
 setTimeout(clearGlow,3300);
}
canvas.addEventListener("transitionend",e=>{if(e.propertyName==="transform"&&typeof busy!=="undefined"&&busy)showGlow();});
const _ticks=window.playWheelTicks;
window.playWheelTicks=function(){clearGlow();return _ticks.apply(this,arguments);};

/* Secret surprise celebration */
const css=`
.surprise-card{position:relative;border:3px solid transparent!important;background:linear-gradient(145deg,#1a1030,#0b0a1c) padding-box,linear-gradient(90deg,#e40303,#ff8c00,#ffed00,#008026,#24408e,#732982,#e40303) border-box!important;background-size:100% 100%,300% 100%!important;animation:surprisePop .45s cubic-bezier(.2,.9,.3,1.35),rainbowBorder 2.5s linear infinite!important}
@keyframes rainbowBorder{to{background-position:0 0,300% 0}}
.surprise-card h2{font-size:2.4rem!important;background:linear-gradient(90deg,#ff5a5a,#ffb347,#fff35c,#5dff8f,#5cc8ff,#c58bff,#ff5a5a);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;animation:rainbowText 2s linear infinite,wiggle .6s ease-in-out infinite alternate}
@keyframes rainbowText{to{background-position:300% 0}}
@keyframes wiggle{from{transform:rotate(-3deg) scale(1)}to{transform:rotate(3deg) scale(1.08)}}
.surprise-card .surprise-emoji{animation:bounceEmoji .5s ease-in-out infinite alternate}
@keyframes bounceEmoji{to{transform:translateY(-8px) scale(1.15)}}
#confettiLayer{position:fixed;inset:0;z-index:1001;pointer-events:none}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
const emoji=document.querySelector("#surprisePopup .surprise-emoji");
if(emoji)emoji.textContent="🏳️‍🌈🎉🌈";
function confetti(){
 const c=document.createElement("canvas");c.id="confettiLayer";document.body.appendChild(c);
 const x=c.getContext("2d"),W=c.width=innerWidth,H=c.height=innerHeight;
 const cols=["#e40303","#ff8c00","#ffed00","#008026","#24408e","#732982","#ffffff"];
 const ps=[];
 for(let i=0;i<220;i++){const left=i%2===0;ps.push({x:left?-10:W+10,y:H*(.55+Math.random()*.4),vx:(left?1:-1)*(4+Math.random()*9),vy:-(9+Math.random()*12),r:Math.random()*6.28,vr:(Math.random()-.5)*.4,w:6+Math.random()*7,h:9+Math.random()*9,c:cols[i%cols.length]});}
 const t0=performance.now();
 (function f(now){
  x.clearRect(0,0,W,H);
  for(const p of ps){p.vy+=.32;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;
   x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.w/2,-p.h/2,p.w,p.h*Math.abs(Math.cos(p.r*2)));x.restore();}
  if(now-t0<4200)requestAnimationFrame(f);else c.remove();
 })(t0);
}
const pop=document.getElementById("surprisePopup");
if(pop)new MutationObserver(()=>{
 if(!pop.classList.contains("hidden")&&!pop.dataset.party){pop.dataset.party="1";confetti();fanfare();}
 if(pop.classList.contains("hidden"))delete pop.dataset.party;
}).observe(pop,{attributes:true,attributeFilter:["class"]});
})();
