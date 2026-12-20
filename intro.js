(function(){
/* First-time guide: 5 short cards, shown once per phone/browser (after Skip or Let's go it only comes back from ⚙️ → 📖 Tutorial).
   Each step highlights the part of the page it talks about. */
const KEY="srIntroSeen";
let seen=true;try{seen=!!localStorage.getItem(KEY);}catch(e){}
const STEPS=[
 {sel:".built-wheel-area",k:"Welcome to Summoner's Roulette",h:"🎡 Spin for your challenge",b:"<p>Every game, spin the Main Wheel. It picks your champ, a fun build, or a rule you have to play by.</p>"},
 {sel:".built-wheel-area",k:"Make it yours",h:"🎚 Odds, sound and looks",b:"<ul><li><b>Top-left of the wheel:</b> pick your odds. ⚖️ Balanced is normal, 🌪️ Chaos is mostly Fun and Rules, 🤝 Picks is mostly your own choice, 🎯 Mains spins your own top champs for your lane, 🛠️ Custom lets you set every slice</li><li><b>⚙️ in the top corner of the page:</b> 🏆 achievements, wheel sound and ☀️ light mode</li></ul>"},
 {sel:"#champHelperOpen",top:true,k:"Champ select",h:"🧭 Counters &amp; duos",b:"<p>The 🧭 button on the right is always there, even mid-spin. Type a champ to see:</p><ul><li>🛡️ the best picks against them</li><li>🤝 the best bot/support partner</li><li>⭐ which of those are your own mains</li></ul><p>Close it and you're right back where you were.</p>"},
 {sel:".sq-bar",k:"Play together",h:"👥 Join your squad's room",b:"<p><b>1</b> pick your name, <b>2</b> type the 4-letter code a friend sends you and tap <b>Join room</b>. No code yet? One person taps <b>Create a room</b> and shares it. Everyone sees each other's spins.</p>"},
 {sel:"#goldStatus",k:"Gold",h:"💰 Bet, shop, sabotage",b:"<ul><li>Bet gold on how the game goes</li><li>Spend it in the <b>🛒 Shop</b> (bottom-left corner): rerolls, sabotage, and cosmetics you keep</li><li>Play minigames in the hub while you wait</li></ul>"}
];
const css=`
.in-dim{position:fixed;inset:0;z-index:1150;background:rgba(3,6,12,.72)}
.ch-fab.in-hl{position:fixed!important}
.in-card.top{top:16px;bottom:auto}
.in-hl{position:relative;z-index:1151!important;border-radius:14px;box-shadow:0 0 0 4px #ffe08a,0 0 30px #ffd25a}
.in-card{position:fixed;left:50%;bottom:16px;z-index:1152;width:min(92vw,420px);transform:translateX(-50%);padding:18px 18px 14px;border:2px solid #c8aa6e;border-radius:16px;background:linear-gradient(155deg,#17243a,#09111e);box-shadow:0 0 35px rgba(10,200,185,.3),0 20px 60px #000b;color:#f0e6d2;animation:fbUp .3s ease-out}
.in-card .k{color:#0ac8b9;text-transform:uppercase;letter-spacing:.16em;font-size:.7rem;font-weight:900}
.in-card h2{font:700 1.35rem Georgia,serif;margin:6px 0 8px}
.in-card p,.in-card ul{color:#cfc6b2;font-size:.92rem;line-height:1.45;margin:0 0 8px}.in-card ul{padding-left:18px}
.in-dots{display:flex;gap:6px;justify-content:center;margin:10px 0}
.in-dots i{width:8px;height:8px;border-radius:50%;background:#45566d;transition:.2s}.in-dots i.on{background:#ffe08a;width:20px;border-radius:9px}
.in-row{display:flex;justify-content:space-between;align-items:center}
.in-skip{border:none;background:none;color:#a09b8c;font-weight:700;cursor:pointer;padding:6px 0}
@keyframes fbUp{from{opacity:0;transform:translate(-50%,30px)}to{opacity:1;transform:translateX(-50%)}}`;
let i=0,dim,card,hl=null;
function done(){try{localStorage.setItem(KEY,"1");}catch(e){}if(hl)hl.classList.remove("in-hl");hl=null;dim.remove();card.remove();dim=card=null;}
function show(){
 const s=STEPS[i];if(hl)hl.classList.remove("in-hl");
 hl=document.querySelector(s.sel);
 if(hl){hl.classList.add("in-hl");hl.scrollIntoView({behavior:"smooth",block:"center"});}
 card.classList.toggle("top",!!s.top);
 card.innerHTML='<div class="k">'+s.k+'</div><h2>'+s.h+'</h2>'+s.b+'<div class="in-dots">'+STEPS.map((_,j)=>'<i class="'+(j===i?'on':'')+'"></i>').join("")+'</div>'+
  '<div class="in-row">'+(i<STEPS.length-1?'<button class="in-skip" type="button">Skip</button>':'<span></span>')+'<button class="btn" type="button" id="inNext">'+(i<STEPS.length-1?'Next':"Let's go")+'</button></div>';
 const sk=card.querySelector(".in-skip");if(sk)sk.onclick=done;
 card.querySelector("#inNext").onclick=()=>{i++;if(i>=STEPS.length)done();else show();};
}
function start(){
 /* Wait until nothing else is open (e.g. a room's "who are you" prompt or a popup). */
 if(document.querySelector(".mg-overlay")){setTimeout(start,1500);return;}
 if(dim)return;i=0;
 if(!document.getElementById("inCss")){const st=document.createElement("style");st.id="inCss";st.textContent=css;document.head.appendChild(st);}
 dim=document.createElement("div");dim.className="in-dim";card=document.createElement("div");card.className="in-card";
 document.body.append(dim,card);show();
}
/* ⚙️ Settings → 📖 Tutorial replays it any time. */
window.srIntro={start};
if(!seen)setTimeout(start,1200);
})();
