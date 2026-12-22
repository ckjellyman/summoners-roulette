(function(){
/* First-time guide: a short tour of every screen, shown once per phone/browser (after Skip or Let's go it only comes back from ⚙️ → 📖 Tutorial).
   Each step highlights the part of the page it talks about. */
const KEY="srIntroSeen";
let seen=true;try{seen=!!localStorage.getItem(KEY);}catch(e){}
const STEPS=[
 {tab:"home",sel:".sr-tabbar",k:"Welcome to Summoner's Roulette",h:"👋 A quick tour",b:"<p>Every League game, a wheel picks a challenge for you: a fun build, a low-mastery champ, a rule to play by. You bet gold on how it goes and mess with your friends.</p><p><b>The bar at the bottom</b> (lit up) switches screens: 🏠 Home, 🎡 Wheel, 🎲 Bets, 🎮 Games, 📚 Builds.</p>"},
 {tab:"home",sel:".sq-bar",k:"🏠 Home",h:"👥 Play with friends",b:"<p>Start here. One person taps <b>Create a room</b> and sends the 4-letter code. Everyone else types it and taps <b>Join room</b>.</p>"},
 {tab:"home",sel:".sr-who",fb:".sr-stepper",k:"🏠 Status",h:"👀 What everyone's doing",b:"<p>Once you're in a room, <b>this row at the top</b> shows every friend's status on every screen: ⏳ deciding, 🎡 spinning, 🔒 locked in, ⏭ no wheel, ⚔️ in game, ♟️ playing chess…</p><p>Tap any name to see it in full. Tap <b>your own (✎)</b> to tell everyone you're 🎮 up for a game, 🔍 in queue, 🍕 BRB, 🙋 need one more or 💤 done for tonight.</p>"},
 {tab:"home",sel:".sr-next",k:"🏠 Home",h:"👉 What to do now",b:"<p><b>This card</b> always tells you the next step, with one big button for it. Lost? Look here.</p><p>The site switches screens by itself at the big moments: lock in → Bets, game over → results.</p>"},
 {tab:"play",sel:".sr-steps",k:"🎡 Wheel",h:"🪜 Step by step",b:"<p><b>The steps at the top of the Wheel screen</b> show where you are in this game: Spin → Lock in → Champ select → In game → Results. The glowing one is now. Tap a step to jump to it.</p>"},
 {tab:"play",sel:".sr-choose",fb:".built-wheel-area",k:"🎡 Wheel",h:"🧭 Three ways to play",b:"<ul><li><b>🎡 Spin the wheel</b> for a fun build, low-mastery champ, rule or jackpot</li><li><b>🎨 Pick a fun build</b> yourself, free</li><li><b>⏭ Just play</b>: no wheel this game. You still bet, see the live game and play the minigames</li></ul>"},
 {tab:"play",sel:".built-wheel-area",k:"🎡 Wheel",h:"Spin for your challenge",b:"<ul><li>The Main Wheel sends you to the Fun Builds, Low Mastery, Rules or Jackpot wheel</li><li>Pick your lane, spin again, then <b>🔒 Lock in</b> (it locks itself after 40 seconds)</li><li>Don't like it? <b>↻ Reroll</b>. Champ banned? Free respin</li><li><b>🎚 Wheel odds</b> (above the wheel): Chaos, Balanced, Picks, Mains or your own Custom odds</li><li><b>🛒 Shop</b> (under your gold): rerolls and sabotage</li></ul>"},
 {tab:"play",sel:".sr-ch",k:"🎡 Champ select",h:"🧭 Counters & Duos",b:"<p><b>This button, always at the top of the Wheel</b>, opens counters for any champ and the best bot lane partners. Use it in champ select.</p>"},
 {tab:"bets",sel:'.sr-tabbar [data-tab="bets"],.gb-panel',k:"🎲 Bets",h:"💰 Betting on your game",b:"<ul><li>Bets open when the first person locks in and close when the game goes live</li><li>A free \"Do we win?\" bet is placed for you, plus two predictions up to 250 gold each</li><li>Riot settles everything after the game. You don't press anything</li></ul>"},
 {tab:"bets",sel:".sr-gold",k:"🛒 Shop",h:"🛒 Your gold and the Shop",b:"<p><b>Your gold, top-right of every screen</b> (under the wheel on the Wheel screen). Tap it for the Shop: rerolls, a free build pick, sabotage (force a rule, pick their lane, rig their wheel) and cosmetics.</p>"},
 {tab:"games",sel:'.sr-tabbar [data-tab="games"],#pregameHub .hub-roster,#pregameHub .hub-head',k:"🎮 Games",h:"While you wait for the queue",b:"<ul><li>Party games: 🎭 Imposter, 🧠 Trivia, ⚡ Reroll Rumble</li><li>⚔️ Duels and head-to-head bets</li><li>🎲 Solo gamble: bet gold or a reroll on a quick game of chance</li><li>Liar's Dice, Codenames with champions, Color Clash (Uno-style), Sea Battle, Rock Paper Scissors and Ability Rush</li><li>Big group games: 🐺 Mafia, ⚡ Flash Duel and 📏 Champion Spectrum</li><li>Drawing games: 📞 Telephone and 🎭 Draw &amp; Fake</li><li>Word games: 🕵️ Spyfall, 💣 Bomb Party and 🤝 Just One</li><li>Blackjack, poker, chess, checkers and Connect 4 with clocks, undo and drag-to-move</li></ul>"},
 {tab:"builds",sel:'.sr-tabbar [data-tab="builds"],.sr-builds',k:"📚 Builds",h:"Build guides",b:"<ul><li><b>📖 Your build</b>: items, runes and how to play it</li><li><b>🔎 Every fun build</b>, searchable</li><li><b>🎨 Pick your own</b> instead of spinning</li><li><b>🧭 Counters &amp; Duos</b></li></ul>"},
 {tab:"home",sel:".sr-tiles",k:"🏠 Home",h:"🧰 Everything else",b:"<p><b>These tiles at the bottom of Home</b>: Shop, Duels, Counters &amp; Duos, Live game, Stats (every game forever), Recap, Achievements, Feedback, this Tutorial and Settings.</p>"},
 {tab:"home",sel:".th-pick",k:"Last thing",h:"⚙️ Settings",b:"<p><b>Top-right corner</b>: switch who you are, the wheel sound, the look, your 🏆 achievements, and this tutorial again.</p>"}
];
const css=`
.in-dim{position:fixed;inset:0;z-index:1150;background:rgba(3,6,12,.72)}
.ch-fab.in-hl,.sr-tabbar.in-hl,.th-pick.in-hl{position:fixed!important}
.sr-stepper.in-hl{position:sticky!important}
.in-lift{z-index:1151!important}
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
let i=0,dim,card,hl=[],lift=[];
function unmark(){hl.forEach(e=>e.classList.remove("in-hl"));lift.forEach(e=>e.classList.remove("in-lift"));hl=[];lift=[];}
function done(){try{localStorage.setItem(KEY,"1");}catch(e){}unmark();dim.remove();card.remove();dim=card=null;}
const vis=e=>e&&e.getClientRects().length>0;
/* Fixed or sticky bars (top bar, tab bar, ⚙️) never scroll away. */
const pinned=e=>{for(let x=e;x&&x!==document.body;x=x.parentElement){const p=getComputedStyle(x).position;if(p==="fixed"||p==="sticky")return x;}return null;};
function show(){
 const s=STEPS[i];unmark();
 if(s.tab&&window.srTab)window.srTab(s.tab);
 let els=[...document.querySelectorAll(s.sel)].filter(vis);
 if(!els.length&&s.fb)els=[...document.querySelectorAll(s.fb)].filter(vis);
 els.forEach(e=>{e.classList.add("in-hl");hl.push(e);const p=pinned(e);if(p&&p!==e){p.classList.add("in-lift");lift.push(p);}});
 /* Scroll the first part that moves with the page to just under the top bar; put the card where it won't cover it. */
 const main=els.find(e=>!pinned(e)),head=document.querySelector(".sr-stepper"),hh=head?head.getBoundingClientRect().height:0;
 if(main){const r=main.getBoundingClientRect();window.scrollTo({top:Math.max(0,window.scrollY+r.top-hh-12),behavior:"smooth"});}
 const onlyBottom=els.length&&els.every(e=>{const p=pinned(e);return p&&p.getBoundingClientRect().top>innerHeight/2;});
 card.classList.toggle("top",!!onlyBottom);
 card.innerHTML='<div class="k">'+s.k+'</div><h2>'+s.h+'</h2>'+s.b+'<div class="in-dots">'+STEPS.map((_,j)=>'<i class="'+(j===i?'on':'')+'"></i>').join("")+'</div>'+
  '<div class="in-row">'+(i>0?'<button class="in-skip" type="button" id="inBack">← Back</button>':'<button class="in-skip" type="button" id="inSkip">Skip</button>')+(i>0&&i<STEPS.length-1?'<button class="in-skip" type="button" id="inSkip">Skip</button>':'')+'<button class="btn" type="button" id="inNext">'+(i<STEPS.length-1?'Next':"Let's go")+'</button></div>';
 const sk=card.querySelector("#inSkip");if(sk)sk.onclick=done;
 const bk=card.querySelector("#inBack");if(bk)bk.onclick=()=>{i--;show();};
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
