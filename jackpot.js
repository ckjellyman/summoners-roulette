(function(){
/* 💎 Jackpot effects.
   - When the Main Wheel lands on "Jackpot wheel": a gold flash, a big JACKPOT banner, a rain of coins and gems, and a fanfare.
   - While the Jackpot Wheel is up, the wheel gets a gold rim, spinning light rays and sparkles.
   - When the Jackpot Wheel lands: a reveal with the champion's splash art. The rarer the pick, the bigger it is:
     the main pick is a 💎 Jackpot, the second is ✨ Rare, the 1% one is 🌈 LEGENDARY. */
const css=`
.built-wheel-area{position:relative}
.built-wheel-area.jp-mode::before{content:"";position:absolute;inset:-9%;z-index:0;border-radius:50%;pointer-events:none;
 background:repeating-conic-gradient(from 0deg,#ffd76a55 0deg 8deg,transparent 8deg 22deg);
 -webkit-mask:radial-gradient(circle,transparent 46%,#000 50%,transparent 72%);mask:radial-gradient(circle,transparent 46%,#000 50%,transparent 72%);
 animation:jpRays 9s linear infinite}
.built-wheel-area.jp-mode #activeWheelCanvas{position:relative;z-index:1;filter:drop-shadow(0 0 22px #ffd76acc) drop-shadow(0 0 4px #fff3)!important;box-shadow:0 0 0 6px #e4b63f,0 0 0 9px #7a5a14,0 0 40px #ffcf4d88;animation:jpPulse 1.6s ease-in-out infinite}
.built-wheel-area.jp-mode .built-wheel-pointer{border-top-color:#ffd76a!important;filter:drop-shadow(0 0 8px #ffd76a)}
.jp-sparkle{position:absolute;z-index:3;pointer-events:none;font-size:1.3rem;animation:jpTwinkle 1.4s ease-in-out infinite}
@keyframes jpRays{to{transform:rotate(360deg)}}
@keyframes jpPulse{50%{box-shadow:0 0 0 6px #ffe08a,0 0 0 9px #7a5a14,0 0 70px #ffcf4dcc}}
@keyframes jpTwinkle{0%,100%{opacity:0;transform:scale(.4) rotate(0)}50%{opacity:1;transform:scale(1.15) rotate(25deg)}}
.jp-flash{position:fixed;inset:0;z-index:1200;pointer-events:none;background:radial-gradient(circle,#fff6d0,#ffcf4d88 40%,transparent 75%);animation:jpFlash 1s ease-out forwards}
@keyframes jpFlash{from{opacity:1}to{opacity:0}}
.jp-banner{position:fixed;left:50%;top:38%;z-index:1202;pointer-events:none;transform:translate(-50%,-50%);text-align:center;white-space:nowrap;
 font:900 clamp(3rem,13vw,7rem) Georgia,serif;letter-spacing:.04em;
 background:linear-gradient(180deg,#fff7d6,#ffd76a 45%,#b8862b 55%,#ffe9a3);-webkit-background-clip:text;background-clip:text;color:transparent;
 filter:drop-shadow(0 4px 0 #5a3f0c) drop-shadow(0 0 30px #ffcf4d);animation:jpBanner 2.6s cubic-bezier(.2,.9,.3,1.2) forwards}
.jp-banner small{display:block;font:800 clamp(.9rem,3vw,1.3rem) system-ui;letter-spacing:.3em;color:#ffe9a3;-webkit-text-fill-color:#ffe9a3}
@keyframes jpBanner{0%{transform:translate(-50%,-50%) scale(.2) rotate(-8deg);opacity:0}18%{transform:translate(-50%,-50%) scale(1.15) rotate(2deg);opacity:1}
 30%{transform:translate(-50%,-50%) scale(1) rotate(0)}80%{opacity:1}100%{transform:translate(-50%,-60%) scale(1.05);opacity:0}}
.jp-shake{animation:jpShake .5s}
@keyframes jpShake{20%{transform:translate(-6px,3px)}40%{transform:translate(5px,-4px)}60%{transform:translate(-4px,2px)}80%{transform:translate(3px,-1px)}}
#jpLayer{position:fixed;inset:0;z-index:1201;pointer-events:none}
.jp-reveal{position:fixed;inset:0;z-index:1150;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.82);cursor:pointer;animation:jpFade .3s}
@keyframes jpFade{from{opacity:0}}
.jp-card{position:relative;width:min(100%,560px);border-radius:16px;overflow:hidden;border:3px solid #e4b63f;box-shadow:0 0 60px #ffcf4d88;animation:jpCard .7s cubic-bezier(.2,.9,.3,1.3)}
.jp-card.legend{border-color:transparent;background:linear-gradient(#000,#000) padding-box,linear-gradient(90deg,#ff5a5a,#ffb347,#fff35c,#5dff8f,#5cc8ff,#c58bff,#ff5a5a) border-box;background-size:300% 100%;animation:jpCard .7s cubic-bezier(.2,.9,.3,1.3),rainbowBorder 2s linear infinite}
@keyframes jpCard{from{transform:scale(.3) rotate(-6deg);opacity:0}}
.jp-card img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;object-position:center 20%;background:#111}
.jp-card .jp-shine{position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,#fff6 50%,transparent 65%);background-size:250% 100%;animation:jpShine 2.2s ease-in-out infinite}
@keyframes jpShine{from{background-position:150% 0}to{background-position:-100% 0}}
.jp-cap{position:absolute;left:0;right:0;bottom:0;padding:16px 14px 12px;text-align:center;background:linear-gradient(0deg,#000d,#0000)}
.jp-tier{font:900 .8rem system-ui;letter-spacing:.28em;text-transform:uppercase;color:#ffd76a}
.jp-card.legend .jp-tier{background:linear-gradient(90deg,#ff5a5a,#fff35c,#5cc8ff,#c58bff);-webkit-background-clip:text;background-clip:text;color:transparent}
.jp-name{font:900 clamp(2rem,7vw,3rem) Georgia,serif;color:#fff;text-shadow:0 3px 12px #000}
.jp-tap{font:600 .75rem system-ui;color:#cdbe91;margin-top:4px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* ---------- Coin and gem rain ---------- */
function rain(n,colors){
 const c=document.createElement("canvas");c.id="jpLayer";document.body.appendChild(c);
 const x=c.getContext("2d"),W=c.width=innerWidth,H=c.height=innerHeight;
 const gems=["💎","🪙","💰","✨"];
 const ps=[];for(let i=0;i<n;i++)ps.push({x:Math.random()*W,y:-20-Math.random()*H*.8,vy:3+Math.random()*5,vx:(Math.random()-.5)*2,r:8+Math.random()*9,
  spin:Math.random()*6.28,vs:.1+Math.random()*.2,e:Math.random()<.25?gems[i%gems.length]:null,c:colors[i%colors.length]});
 const t0=performance.now();
 (function f(now){
  x.clearRect(0,0,W,H);
  for(const p of ps){p.vy+=.12;p.y+=p.vy;p.x+=p.vx;p.spin+=p.vs;
   if(p.e){x.font=(p.r*2.2)+"px serif";x.fillText(p.e,p.x,p.y);continue;}
   const w=Math.abs(Math.cos(p.spin))*p.r;
   x.beginPath();x.ellipse(p.x,p.y,Math.max(1.5,w),p.r,0,0,6.28);x.fillStyle=p.c;x.fill();
   x.lineWidth=2;x.strokeStyle="#7a5a14";x.stroke();
   x.beginPath();x.ellipse(p.x-w*.3,p.y-p.r*.3,Math.max(.8,w*.25),p.r*.3,0,0,6.28);x.fillStyle="#fff8";x.fill();}
  if(now-t0<4200)requestAnimationFrame(f);else c.remove();
 })(t0);
}
const GOLD=["#ffd76a","#f5c242","#ffe9a3","#e4b63f"],RAINBOW=["#ff5a5a","#ffb347","#fff35c","#5dff8f","#5cc8ff","#c58bff","#ffd76a"];

/* ---------- Hitting the Jackpot slice on the Main Wheel ---------- */
function jackpotHit(){
 const f=document.createElement("div");f.className="jp-flash";document.body.appendChild(f);setTimeout(()=>f.remove(),1100);
 const b=document.createElement("div");b.className="jp-banner";b.innerHTML="JACKPOT!<small>💎 Spin the Jackpot Wheel 💎</small>";document.body.appendChild(b);setTimeout(()=>b.remove(),2700);
 const area=document.querySelector(".built-wheel-area");if(area){area.classList.remove("jp-shake");void area.offsetWidth;area.classList.add("jp-shake");}
 rain(110,GOLD);
 if(window.wheelFanfare)window.wheelFanfare();
}

/* ---------- The Jackpot Wheel looks the part while it's up ---------- */
const area=document.querySelector(".built-wheel-area"),title=document.getElementById("flowTitle");
let sparkles=[];
function mode(){
 const on=!!(area&&title&&title.textContent==="Jackpot Wheel");
 if(!area||on===area.classList.contains("jp-mode"))return;
 area.classList.toggle("jp-mode",on);
 sparkles.forEach(s=>s.remove());sparkles=[];
 if(on)for(let i=0;i<8;i++){const s=document.createElement("span");s.className="jp-sparkle";s.textContent=i%2?"✨":"⭐";
  const a=i/8*6.28;s.style.left=(50+Math.cos(a)*52)+"%";s.style.top=(50+Math.sin(a)*52)+"%";s.style.animationDelay=(i*.18)+"s";area.appendChild(s);sparkles.push(s);}
}
if(title)new MutationObserver(mode).observe(title,{childList:true,characterData:true,subtree:true});

/* ---------- Landing on the Jackpot Wheel ---------- */
function splash(name){
 const champs=(typeof riotAssets!=="undefined"&&riotAssets.champions)||{},n=s=>String(s).toLowerCase().replace(/[^a-z]/g,"");
 const c=Object.values(champs).find(x=>n(x.name)===n(name)||n(x.id)===n(name));
 return c?"https://ddragon.leagueoflegends.com/cdn/img/champion/splash/"+c.id+"_0.jpg":"";
}
function reveal(label){
 const list=(typeof jackpots!=="undefined"&&(jackpots[currentPlayer]||jackpots.adam))||[];
 const i=list.findIndex(([c])=>c===label),w=i>=0?list[i][1]:0;
 const tier=w&&w<=2?{cls:"legend",t:"Legendary jackpot",colors:RAINBOW,n:220}:w&&w<=15?{cls:"rare",t:"✨ Rare jackpot",colors:GOLD.concat(["#5cc8ff","#c58bff"]),n:160}:{cls:"",t:"💎 Jackpot",colors:GOLD,n:110};
 const o=document.createElement("div");o.className="jp-reveal";
 const img=splash(label);
 o.innerHTML='<div class="jp-card '+tier.cls+'">'+(img?'<img src="'+img+'" alt="">':'<img alt="">')+'<div class="jp-shine"></div>'+
  '<div class="jp-cap"><div class="jp-tier">'+tier.t+'</div><div class="jp-name">'+String(label).replace(/[<>&]/g,"")+'</div><div class="jp-tap">Tap to close</div></div></div>';
 document.body.appendChild(o);o.onclick=()=>o.remove();setTimeout(()=>{o.style.transition="opacity .4s";o.style.opacity="0";setTimeout(()=>o.remove(),400);},4500);
 rain(tier.n,tier.colors);
 if(window.wheelFanfare)window.wheelFanfare();
 if(tier.cls==="legend")setTimeout(()=>{if(window.wheelFanfare)window.wheelFanfare();rain(160,RAINBOW);},900);
}

const base=window.handleResult;
window.handleResult=function(label){
 const t=title?title.textContent:"";
 const out=base.apply(this,arguments);
 if(t==="Main Wheel"&&label==="Jackpot wheel")jackpotHit();
 else if(t==="Jackpot Wheel")setTimeout(()=>reveal(label),250);
 mode();
 return out;
};
window.srJackpot={hit:jackpotHit,reveal};
})();
