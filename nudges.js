/* 📣 Nudges: phone-style banners at the bottom that say what's happening in the game,
   without ever moving you to another screen.
     Start of a game → how much gold you have, with a Shop button (sabotage works before friends spin)
     Bets open       → Bet button; a last call 2 minutes later if you still haven't bet
     Game found      → bets are locked, Riot handles the rest
     Game over       → Riot is checking; then we won / we lost and what your bets paid
   Counters & Duos also shows a "you haven't bet" line while bets are open.
   ⚙️ Settings → 🔔 Reminders turns off the shop and bet reminders (results still show). */
(function(){
const API=window.squadAPI,G=window.srGamble;if(!API||!G)return;
const me=()=>API.me&&API.me(),esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const quiet=()=>{try{return localStorage.getItem("srNudges")==="off";}catch(e){return false;}};
const st=document.createElement("style");st.textContent=`
.ch-betline{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 10px;padding:8px 10px;border-radius:10px;background:#2a2110;border:1px solid #c8aa6e;color:#f1d99a;font-weight:700}
.nd-card h2{margin-top:4px}.nd-card ul{margin:8px 0 12px;padding-left:20px;line-height:1.45}.nd-card li{margin-bottom:4px}`;
document.head.appendChild(st);

function stack(){let s=document.querySelector(".sr-alerts");if(!s){s=document.createElement("div");s.className="sr-alerts";document.body.appendChild(s);}return s;}
/* One banner per key; a newer one with the same key replaces it. */
function notify(o){
 const s=stack();[...s.querySelectorAll('[data-nk="'+o.key+'"]')].forEach(x=>x.remove());
 while(s.children.length>=2)s.firstChild.remove();
 const a=document.createElement("div");a.className="sr-alert";a.dataset.nk=o.key;
 a.innerHTML='<span class="ic">'+o.ic+'</span><span class="tx">'+o.text+(o.sub?'<small>'+o.sub+'</small>':'')+'</span>'+
  (o.btn?'<button type="button" class="btn small" data-nb>'+o.btn+'</button>':'')+'<button type="button" class="x" aria-label="Dismiss">✕</button>';
 a.addEventListener("click",e=>{if(e.target.closest("[data-nb]")&&o.go)o.go();if(e.target.closest("[data-nb],.x"))a.remove();});
 s.appendChild(a);try{if(o.buzz&&navigator.vibrate)navigator.vibrate(40);}catch(e){}
 setTimeout(()=>a.remove(),o.ttl||15000);
}
window.srNotify=notify;
/* Quick pop-ups (toasts) stack above the banners instead of covering them. */
if(window.ResizeObserver){const ro=new ResizeObserver(()=>{const h=stack().offsetHeight;document.body.style.setProperty("--sr-al",(h?h+8:0)+"px");});ro.observe(stack());}
const drop=key=>{const s=document.querySelector(".sr-alerts");if(s)s.querySelectorAll('[data-nk="'+key+'"]').forEach(x=>x.remove());};

const goBets=()=>{if(window.srTab)window.srTab("bets");};
const goShop=()=>{const b=document.getElementById("shopOpen");if(b)b.click();};
const goldBet=()=>{const b=((G.round().bets||{})[me()])||{};return !!((b.p0&&b.p0.amt)||(b.p1&&b.p1.amt));};
const riding=()=>{const b=((G.round().bets||{})[me()])||{};return ((b.p0&&b.p0.amt)||0)+((b.p1&&b.p1.amt)||0);};

/* How gold works: shown once, from the first gold banner. */
function explain(){
 try{localStorage.setItem("srGoldExplained","1");}catch(e){}
 const o=document.createElement("div");o.className="mg-overlay";
 o.innerHTML='<div class="mg-card nd-card"><div class="mg-kicker">💰 Gold</div><h2>How gold works</h2><ul>'+
  '<li><b>Everyone starts with 500.</b></li>'+
  '<li><b>Earn it:</b> bets on your game (a right call doubles it, and the "do we win?" bet is free), finishing your wheel challenges, and your K/D/A.</li>'+
  '<li><b>Spend it in the 🛒 Shop:</b> sabotage friends (pick their lane, force a rule, rig their wheel) or buy yourself a reroll or a shield. Sabotage only works <b>before they spin</b>, so shop at the start of a game.</li>'+
  '<li><b>Bets open</b> once someone locks in and close when the game loads. Riot pays them out after the game, nobody has to settle anything.</li></ul>'+
  '<div class="mg-row"><button class="btn" data-shop type="button">🛒 Open the shop</button><button class="btn secondary" data-x type="button">Got it</button></div></div>';
 document.body.appendChild(o);
 o.addEventListener("click",e=>{if(e.target===o||e.target.closest("[data-x]"))o.remove();if(e.target.closest("[data-shop]")){o.remove();goShop();}});
}
const explained=()=>{try{return localStorage.getItem("srGoldExplained")==="1";}catch(e){return true;}};

function goldNudge(why){
 if(quiet()||G.round().phase!=="pick")return;
 const g=G.goldOf(me());
 if(!explained())notify({key:"gold",ic:"💰",text:'You have <b>'+g+' gold</b>',sub:'New to gold? Bet on the game or sabotage friends in the shop.',btn:"How it works",go:explain,ttl:20000});
 else if(g>=200)notify({key:"gold",ic:"🛒",text:why+' You have <b>'+g+' gold</b>',sub:'Sabotage only works before your friends spin.',btn:"Shop",go:goShop});
}

/* Counters & Duos: a "you haven't bet" line while bets are open. */
function chLine(){
 const card=document.querySelector(".ch-card");if(!card)return;
 const r=G.round(),want=!!API.room()&&r.phase==="bet"&&!goldBet()&&!quiet();
 let l=card.querySelector(".ch-betline");
 if(!want){if(l)l.remove();return;}
 if(!l){l=document.createElement("div");l.className="ch-betline";l.innerHTML='<span>🎲 Bets are open and you haven\'t bet</span><button type="button" class="btn small">Bet</button>';
  l.querySelector("button").onclick=()=>{const o=card.closest(".mg-overlay");if(o)o.remove();goBets();};
  const h=card.querySelector("h2");if(h)h.after(l);else card.prepend(l);}
}

let prev=null;const seen={};
function once(k){if(seen[k])return false;seen[k]=1;return true;}
function tick(){
 const room=API.room&&API.room()||"";chLine();
 if(!room||!me()){prev=null;return;}
 const r=G.round(),k=room+":"+(r.n||0),now={room,n:r.n||0,ph:r.phase||"pick"};
 if(!prev||prev.room!==room){prev=now;if(once("join:"+room))setTimeout(()=>goldNudge("Welcome!"),2500);return;}
 if(now.n>prev.n&&now.ph==="pick"&&once("new:"+k))goldNudge("New game!");
 if(now.ph!=="pick")drop("gold");
 if(now.ph==="bet"){
  if(prev.ph!=="bet"&&once("open:"+k)&&!goldBet()&&!quiet())
   notify({key:"bet",ic:"🎲",text:'<b>Bets are open</b>',sub:(G.lockedFor(me())?'Your free "do we win?" bet is in. ':'')+'Add gold bets before the game loads.',btn:"Bet",go:goBets,buzz:true,ttl:20000});
  const t=r.opened&&API.now?API.now()-r.opened:0;
  if(t>120000&&!goldBet()&&!quiet()&&once("last:"+k))
   notify({key:"bet",ic:"⏰",text:'<b>Last call to bet</b>',sub:'Bets lock when the game loads.',btn:"Bet",go:goBets,buzz:true,ttl:20000});
  if(goldBet())drop("bet");
 }
 if(now.ph==="play"&&prev.ph==="bet"&&once("play:"+k)){drop("bet");const m=riding();
  notify({key:"game",ic:"📺",text:'<b>Game found. Bets are locked.</b>',sub:(m?m+' gold riding on it. ':'')+'Riot pays out after the game, nothing to do. GLHF!'});}
 if(now.ph==="settle"&&prev.ph!=="settle"&&once("over:"+k))
  notify({key:"game",ic:"🏁",text:'<b>Game over.</b> Riot is checking the result',sub:'Bets settle and pay out by themselves.',ttl:20000});
 if(now.ph==="done"&&r.outcome&&once("done:"+k)){
  const won=r.outcome.win;
  notify({key:"game",ic:won?"🏆":"💀",text:'<b>'+(won?'We won!':'We lost.')+'</b> Bets settled'+(r.outcome.auto?' by Riot':''),sub:'Paying out in about a minute. Wrong result? You can object on the Bets tab.',btn:"See results",go:goBets,ttl:20000});}
 const paid=(r.paid||{})[me()];
 if(now.ph==="done"&&paid&&paid.total>0&&once("paid:"+k))notify({key:"paid",ic:"💰",text:'Your bets paid <b>'+paid.total+' gold</b>',sub:'You have '+G.goldOf(me())+' now.'});
 prev=now;
}
setInterval(tick,1500);if(API.onChange)API.onChange(()=>setTimeout(tick,50));
})();
