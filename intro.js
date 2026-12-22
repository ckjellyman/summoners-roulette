(function(){
/* First-time guide: a short tour of every screen, shown once per phone/browser (after Skip or Let's go it only comes back from ⚙️ → 📖 Tutorial).
   Each step highlights the part of the page it talks about. */
const KEY="srIntroSeen";
let seen=true;try{seen=!!localStorage.getItem(KEY);}catch(e){}
const STEPS=[
 {tab:"home",sel:".sr-tabbar",top:true,k:"Welcome to Summoner's Roulette",h:"👋 A quick tour",b:"<p>Every League game, a wheel picks a challenge for you: a fun build, a low-mastery champ, a rule to play by. You bet gold on how it goes and mess with your friends.</p><p><b>The bar at the bottom</b> switches screens: 🏠 Home, 🎡 Wheel, 🎲 Bets, 🎮 Games, 📚 Builds.</p>"},
 {tab:"home",sel:".sr-next",k:"🏠 Home",h:"👉 What to do now",b:"<p>This card always tells you the next step, with one big button for it. Not sure what to do? Look here.</p><p>The site also switches screens by itself: after you lock in it opens Bets, and when the game ends it shows the results.</p>"},
 {tab:"home",sel:".sq-bar",k:"🏠 Home",h:"👥 Play with friends",b:"<p>One person taps <b>Create a room</b> and sends the 4-letter code. Everyone else types it and taps <b>Join room</b>.</p><p>In a room you see each other's spins, bet on the same game, and can sabotage each other.</p>"},
 {tab:"home",sel:".sr-home",k:"🏠 Home",h:"🧰 Everything else",b:"<p>The tab bar has the big four: Wheel, Bets, Games and Builds. Everything else is a tile under <b>More</b> on Home: Shop, Duels, Counters &amp; Duos, Live game, Stats, Recap, Achievements, Feedback and Settings.</p>"},
 {tab:"play",sel:".built-wheel-area",k:"🎡 Wheel",h:"Spin for your challenge",b:"<ul><li>Spin the <b>Main Wheel</b>. It sends you to the Fun Builds, Low Mastery, Rules or Jackpot wheel</li><li>Pick your lane, spin again, then tap <b>🔒 Lock in</b></li><li>Don't like it? <b>↻ Reroll</b> (5 per night). Champ banned? Free respin</li><li><b>Top-left of the wheel:</b> change the odds (Balanced, Chaos, Picks, Mains, Custom)</li></ul>"},
 {tab:"bets",sel:".gb-panel,.sr-betstop",k:"🎲 Bets",h:"💰 Gold, bets and the Shop",b:"<ul><li>Bets open when the first person locks in and close when the game goes live</li><li>Free \"Do we win?\" bet, plus two predictions up to 250 gold each</li><li>Riot settles everything after the game. You don't press anything</li><li><b>🛒 Shop:</b> rerolls, a free build pick, sabotage (force a rule, pick their lane, rig their wheel) and cosmetics</li></ul>"},
 {tab:"games",sel:"#pregameHub",k:"🎮 Games",h:"While you wait for the queue",b:"<ul><li>Party games: 🎭 Imposter, ⚡ Reroll Rumble</li><li>⚔️ <b>Duels &amp; bets:</b> challenge a friend to a minigame, or bet them gold or a rule on kills, CS, damage…</li><li>Card tables (blackjack, poker) and board games (chess, checkers, Connect 4)</li><li>Win to climb the hub leaderboard</li></ul>"},
 {tab:"builds",sel:".sr-builds",k:"📚 Builds",h:"Build guides and champ select",b:"<ul><li><b>📖 Your build</b>: items, runes and how to play your fun build</li><li><b>🔎 Every fun build</b>, searchable</li><li><b>🎨 Pick your own</b> instead of spinning (free)</li><li><b>🧭 Counters &amp; Duos</b> for champ select</li></ul>"},
 {tab:"home",sel:".th-pick",top:true,k:"Last thing",h:"⚙️ Settings",b:"<p>Top-right corner: switch who you are, the wheel sound, the look, your 🏆 achievements, and this tutorial again.</p><p>📊 Stats keeps every game forever: wins, K/D/A, roles and which wheels you win on.</p>"}
];
const css=`
.in-dim{position:fixed;inset:0;z-index:1150;background:rgba(3,6,12,.72)}
.ch-fab.in-hl,.sr-tabbar.in-hl,.th-pick.in-hl{position:fixed!important}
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
 if(s.tab&&window.srTab)window.srTab(s.tab);
 hl=document.querySelector(s.sel);
 if(hl){hl.classList.add("in-hl");
  /* Bring it to the top of the screen so the card at the bottom doesn't cover it (fixed bars are always in view). */
  if(getComputedStyle(hl).position!=="fixed"){const r=hl.getBoundingClientRect();window.scrollTo({top:Math.max(0,window.scrollY+r.top-70),behavior:"smooth"});}}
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
