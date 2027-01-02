(function(){
/* 📱 App-style screens: a tab bar at the bottom (Home, Wheel, Bets, Games, Builds) shows one screen at a time.
   Home has your room, a "What to do now" card with one big button, and a grid of everything the site can do, and the site switches
   screens by itself at the big moments (lock in → Bets, game over → results, next game → Play).
   Screens are assigned by tagging page parts with data-screen; anything untagged inside the wheel panel
   belongs to Play. Other modules don't need to know about tabs. */
const API=window.squadAPI,G=window.srGamble;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const TABS=[
 {k:"home",ic:"🏠",n:"Home",h:"🏠 Summoner's Roulette",s:"Your room, what to do next, and your friends."},
 {k:"play",ic:"🎡",n:"Wheel",h:"🎡 Wheel",s:"Spin your challenge for this game, then lock it in."},
 {k:"bets",ic:"🎲",n:"Bets",h:"🎲 Bets & gold",s:"Bet on your game. Riot pays out after it ends."},
 {k:"games",ic:"🎮",n:"Games",h:"🎮 Games",s:"Play with friends while you queue."},
 {k:"builds",ic:"📚",n:"Builds",h:"📚 Builds",s:"Your build, every fun build, and counters."},
 {k:"lab",ic:"🧪",n:"Lab",h:"🧪 Build Lab",s:"Make your own build: suggest it for the wheel or play it."},
 {k:"tft",ic:"🐧",n:"TFT",h:"🐧 TFT",s:"Double Up stats, and the meta for anyone who likes tier lists."},
 {k:"rnkd",ic:"🏆",n:"Rnkd",h:"🏆 Ranked",s:"Everyone's ranks: Solo/Duo, Flex and TFT."},
 {k:"wow",ic:"⚔️",n:"WoW",h:"⚔️ WoW: Forever",s:"Your Forever characters, from Raider.IO."}
];
const css=document.createElement("style");css.textContent=`
body.sr-tabbed{padding-bottom:calc(84px + env(safe-area-inset-bottom))}
body.sr-tabbed .hero,body.sr-tabbed .sr-head{display:none!important}
body.sr-tabbed .wrap{padding-top:2px}
body.sr-tabbed .wrap>.panel:first-of-type{margin-top:4px}
/* Stats, recap, feedback and the live game are tiles on Home: no second copy on the Wheel. */
body.sr-tabbed #srMoreBtn,body.sr-tabbed .sr-more{display:none!important}
/* The Shop is the 💰 button in the top bar now. */
body.sr-tabbed .sr-betstop{display:none!important}
/* The top bar already says Games: no second heading (or Hide button) on the hub. */
body.sr-tabbed #pregameHub .hub-head{display:none!important}
body.sr-tabbed #pregameHub .hub-body{margin-top:0}
.sr-trow{display:flex;align-items:center;justify-content:space-between;gap:8px}
.sr-gold{flex:none;display:flex;flex-direction:column;align-items:center;padding:4px 10px;border:1px solid #c8aa6e;border-radius:10px;background:#2a2212;color:#f1d99a;font:800 .85rem system-ui;cursor:pointer}
.sr-gold span{font-size:.62rem;color:#e9d9a6}
.sr-title{display:flex;flex-direction:column;justify-content:center;min-height:40px;padding:0 4px}
.sr-title b{font:700 1.12rem Georgia,serif;color:#f0e6d2;line-height:1.2}
.sr-title small{color:#9fb0c4;font:600 .74rem system-ui;margin-top:1px}
${TABS.map(t=>`body.sr-tabbed[data-tab="${t.k}"] [data-screen]:not([data-screen~="${t.k}"]){display:none!important}`).join("\n")}
body.sr-tabbed #shopOpen,body.sr-tabbed #champHelperOpen{display:none!important}
body.sr-tabbed[data-tab="bets"] .gb-betbanner{display:none!important}
body.sr-tabbed .sq-toasts{bottom:calc(88px + var(--sr-al,0px))}
body.sr-tabbed .fb-bar{bottom:84px}
body.sr-tabbed .in-card{bottom:88px}
body.sr-tabbed .in-card.top{bottom:auto}
body.sr-tabbed .hero{margin-bottom:10px}
body.sr-tabbed .hero h1{font-size:clamp(1.7rem,7vw,3rem)}
body.sr-tabbed .hero p,body.sr-tabbed .hero .eyebrow{display:none}
.sr-tabbar{position:fixed;left:0;right:0;bottom:0;z-index:1060;display:grid;grid-template-columns:repeat(6,minmax(0,1fr)) 34px 34px 34px;gap:2px;padding:6px 6px calc(6px + env(safe-area-inset-bottom));background:linear-gradient(180deg,#0e1828,#070d17);border-top:1px solid #8e7547;box-shadow:0 -8px 24px #000a}
.sr-tabbar button{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 2px;border:0;border-radius:12px;background:none;color:#9fb0c4;font:800 .72rem system-ui;cursor:pointer}
.sr-tabbar button .i{font-size:1.35rem;line-height:1.1}
@media (max-width:360px){.sr-tabbar{grid-template-columns:repeat(6,minmax(0,1fr)) 28px 28px 28px;padding-left:3px;padding-right:3px}.sr-tabbar button{font-size:.62rem}.sr-tabbar button .i{font-size:1.15rem}}
.sr-tabbar button:is([data-tab="tft"],[data-tab="rnkd"],[data-tab="wow"]){font-size:.6rem;padding:6px 0;opacity:.75}.sr-tabbar button:is([data-tab="tft"],[data-tab="rnkd"],[data-tab="wow"]) .i{font-size:1rem}
.sr-tabbar button.on{background:#2a2212;color:#f1d99a;box-shadow:inset 0 0 0 1px #c8aa6e}
.sr-tabbar .nw{position:absolute;top:0;right:calc(50% - 26px);padding:0 4px;border-radius:6px;background:#2bb673;color:#04130b;font:900 .55rem/14px system-ui;letter-spacing:.04em}
.sr-tabbar .bd{position:absolute;top:2px;right:calc(50% - 22px);min-width:16px;height:16px;padding:0 4px;border-radius:99px;background:#e0504f;color:#fff;font:900 .65rem/16px system-ui;animation:livePulse 1.4s infinite}
.sr-head{margin:0 0 10px;padding:14px 16px;border:1px solid #8e7547;border-radius:14px;background:linear-gradient(160deg,#1c1a12f0,#0b1421f5)}
.sr-head h2{margin:0;font:700 1.45rem Georgia,serif;color:#f0e6d2}
.sr-head p{margin:4px 0 0;color:#c9c2b0;font-size:.9rem}
.sr-next{margin:0 0 14px;padding:14px 16px;border:2px solid #ffe08a;border-radius:14px;background:linear-gradient(160deg,#2c2412,#141a24);box-shadow:0 0 22px #ffd25a33;text-align:center}
.sr-next .k{color:#0ac8b9;text-transform:uppercase;letter-spacing:.16em;font:900 .68rem system-ui}
.sr-next .t{margin:6px 0 10px;font:700 1.12rem Georgia,serif;color:#f6ecd4}
.sr-next .row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.sr-next .row .btn{margin:0}
.sr-resline{margin-top:10px;padding-top:9px;border-top:1px solid #ffe08a33;font:600 .85rem system-ui;color:#e9f3ff}
.sr-resline .btn{margin:4px 0 0 6px;padding:5px 10px;font-size:.72rem}
.sr-s.ping i{box-shadow:0 0 0 2px #ffd56a,0 0 10px #ffd56a;animation:srPing 1.6s ease-in-out infinite}
@keyframes srPing{50%{box-shadow:0 0 0 2px #ffd56a,0 0 2px #ffd56a}}
.sr-next .row .btn.big{font-size:1.05rem;padding:13px 22px}
.sr-next .alt{display:block;margin:8px auto 0;border:0;background:none;color:#9fb0c4;font:700 .85rem system-ui;text-decoration:underline;cursor:pointer}
.sr-stepper{position:sticky;top:0;z-index:1045;margin:0 0 10px;padding:6px 60px 6px 8px;background:linear-gradient(180deg,#0e1828,#0b1421);border-bottom:1px solid #8e7547;box-shadow:0 6px 18px #0008}
.sr-steps{display:flex;align-items:center;gap:2px}
.sr-s{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;padding:3px 1px;border:0;border-radius:9px;background:none;color:#6f7f93;font:800 .62rem system-ui;cursor:pointer}
.sr-s i{font-style:normal;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;border:2px solid #34465e;background:#101c2c;font-size:.85rem}
.sr-s span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.sr-s.done{color:#4fd18b}.sr-s.done i{border-color:#4fd18b;background:#173a28;color:#4fd18b}
.sr-s.now{color:#ffe08a}.sr-s.now i{border-color:#ffe08a;background:#3a2f12;box-shadow:0 0 12px #ffd25a88;animation:srNow 1.6s ease-in-out infinite}
@keyframes srNow{50%{transform:scale(1.12)}}
.sr-line{flex:0 0 6px;height:2px;background:#34465e;margin-bottom:12px}
.sr-ch{flex:none;display:flex;flex-direction:column;align-items:center;margin-left:4px;padding:3px 6px;border:1px solid #c8aa6e;border-radius:10px;background:#2a2212;color:#f1d99a;font:800 .6rem system-ui;cursor:pointer}
.sr-ch{font-size:1.05rem}.sr-ch span{font-size:.58rem}
.sr-who{display:flex;flex-wrap:wrap;row-gap:4px;overflow-x:visible;scrollbar-width:none;gap:4px;align-items:center;margin-top:5px;font:700 .72rem system-ui;color:#9fb0c4}
.sr-who::-webkit-scrollbar{display:none}
.sr-who .sr-p{flex:none;font:700 .72rem system-ui;color:#c9d6e6;cursor:pointer;white-space:nowrap}
.sr-p.me{border-style:dashed}.sr-p.man{border-color:#7fb4ff;color:#cfe2ff;background:#16243c}
.sr-srow{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid #1b2a3d;text-align:left;font:600 .9rem system-ui;color:#e9f3ff}
.sr-srow b{color:#f1d99a}.sr-srow span{text-align:right}
.sr-sset{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
.sr-who b{color:#f1d99a;margin-right:2px;white-space:nowrap}
.sr-who .sr-p small{font:600 .68rem system-ui;color:#f1d99a;opacity:.9}
.sr-p{padding:2px 7px;border-radius:99px;border:1px solid #34465e;background:#101c2c}
.sr-p.mid{border-color:#c8aa6e;color:#f1d99a}
.sr-p.on{border-color:#4fd18b;background:#173a28;color:#bff3d6}
.sr-p.pop{animation:srPop 1.2s ease-out 2}
@keyframes srPop{0%{transform:scale(1);box-shadow:0 0 0 0 #4fd18b}40%{transform:scale(1.25);box-shadow:0 0 16px 4px #4fd18b}100%{transform:scale(1)}}
.sr-auto{color:#ffd56a;font:700 .8rem system-ui}
.sr-choose{margin:0 0 14px;padding:12px;border:2px solid #ffe08a;border-radius:14px;background:linear-gradient(160deg,#2c2412,#141a24)}
.sr-choose .k{color:#0ac8b9;text-transform:uppercase;letter-spacing:.14em;font:900 .68rem system-ui;text-align:center;margin-bottom:8px}
.sr-opts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.sr-opts button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px;border:1px solid #45566d;border-radius:12px;background:#0f1b2c;color:#f0e6d2;cursor:pointer;text-align:center}
.sr-opts button:first-child{border-color:#c8aa6e;background:#2a2212}
.sr-opts i{font-style:normal;font-size:1.5rem}.sr-opts b{font:800 .82rem system-ui}.sr-opts small{color:#9fb0c4;font-size:.68rem;line-height:1.2}
body.sr-tabbed .gb-betbanner{display:none!important}
.sr-homeh{margin:16px 0 8px;font:800 1rem system-ui;color:#f1d99a}
.sr-tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.sr-tile{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:12px;border:1px solid #2f4560;border-radius:12px;background:#0f1b2c;color:#f0e6d2;text-align:left;cursor:pointer;min-height:86px}
.sr-tile:hover{border-color:#c8aa6e}
.sr-tile .i{font-size:1.5rem}.sr-tile b{font-size:.95rem}.sr-tile small{color:#9fb0c4;font-size:.75rem;line-height:1.25}
.sr-builds .sr-bigbtn,.sr-betstop .sr-bigbtn{display:flex;width:100%;margin:0 0 8px;font-size:1.02rem;padding:14px 16px;justify-content:center}
.sr-builds small,.sr-betstop small{display:block;margin:-4px 0 10px;text-align:center;color:#9fb0c4;font-size:.8rem}
`;document.head.appendChild(css);

/* ---------- Which screen each part of the page belongs to ---------- */
const flow=document.getElementById("wheelFlow"),hub=document.getElementById("pregameHub"),wrap=document.querySelector(".wrap");
if(!flow||!wrap)return;
const RULES=[
 [".gb-potbar,.gb-panel,.sr-betstop","bets"],
 [".sq-bar,.sq-board,.sq-hist,.sq-feed,.sr-next:not(.sr-next2),.sr-home","home"]
];
function tag(){
 const set=(el,s)=>{if(el&&el.dataset.screen!==s)el.dataset.screen=s;};
 for(const c of flow.children){const r=RULES.find(([sel])=>c.matches(sel));set(c,r?r[1]:"play");}
 set(flow,"home play bets");
 set(document.querySelector(".hero"),"home");
 if(hub)set(hub,"games");
}

/* ---------- Screen heading, Bets top card, Builds screen ---------- */
const head=document.createElement("div");head.className="sr-head";head.dataset.screen="play bets games builds tft rnkd lab wow";wrap.insertBefore(head,wrap.firstChild);
const betsTop=document.createElement("div");betsTop.className="sr-betstop";
const builds=document.createElement("section");builds.className="panel sr-builds";builds.dataset.screen="builds";
if(hub)hub.insertAdjacentElement("afterend",builds);else wrap.appendChild(builds);
function drawBuilds(){
 const b=window.srMyBuild&&window.srMyBuild();
 const h=(b?'<button class="btn sr-bigbtn" type="button" data-go="mine">📖 Your build: '+esc(b.pick)+'</button>':'<small>Spin the Fun wheel (or pick one below) and your build guide shows up here.</small>')+
  '<button class="btn secondary sr-bigbtn" type="button" data-go="lib">🔎 Browse every fun build</button><small>Search by champion, item or rune.</small>'+
  '<button class="btn secondary sr-bigbtn" type="button" data-go="pick">🎨 Pick your own fun build (free)</button><small>Skip the spin and choose one for your lane.</small>'+
  '<button class="btn secondary sr-bigbtn" type="button" data-go="ch">🧭 Counters &amp; Duos</button><small>Champ select: best picks against a champ and the best bot lane partners.</small>';
 if(builds._h!==h){builds._h=h;builds.innerHTML=h;}
}
function drawBetsTop(){
 const g=G?G.goldOf(me()):0;
 const h='<button class="btn sr-bigbtn" type="button" data-go="shop">🛒 Shop · you have 💰 '+g+'</button><small>Rerolls, a free build pick, sabotage for your friends, and cosmetics.</small>';
 if(betsTop._h!==h){betsTop._h=h;betsTop.innerHTML=h;}
 const pot=flow.querySelector(".gb-potbar"),panel=flow.querySelector(".gb-panel"),first=pot||panel;
 if(first&&betsTop.nextElementSibling!==first)first.insertAdjacentElement("beforebegin",betsTop);
 else if(!first&&!betsTop.parentElement)flow.appendChild(betsTop);
}

/* ---------- Home: everything the site can do, one tap each ---------- */
const home=document.createElement("div");home.className="sr-home";
const TILES=[
 ["shop","🛒","Shop","Rerolls, sabotage, free build pick, cosmetics"],
 ["duel","⚔️","Duel a friend","Minigame duel or a head-to-head bet"],
 ["ch","🧭","Counters & Duos","Champ select help"],
 ["live","📺","Live game","Scout everyone in your game"],
 ["stats","📊","Stats","This session and all-time"],
 ["recap","🏆","Recap","Tonight's highlights"],
 ["ach","🏅","Achievements","Unlocks for doing wild stuff"],
 ["fb","💬","Feedback","Rate a game or tell us what to fix"],
 ["tut","📖","Tutorial","A quick tour of all this"],
 ["set","⚙️","Settings","Who you are, sound and look"]
];
function drawHome(){
 const h='<h3 class="sr-homeh">More</h3><div class="sr-tiles">'+TILES.map(([k,ic,t,s])=>'<button type="button" class="sr-tile" data-go="'+k+'"><span class="i">'+ic+'</span><b>'+t+'</b><small>'+s+'</small></button>').join("")+'</div>';
 if(home._h!==h){home._h=h;home.innerHTML=h;}
 const anchor=flow.querySelector(".sq-feed")||flow.querySelector(".sq-hist")||flow.querySelector(".sq-board")||flow.querySelector(".sq-bar");
 if(anchor&&anchor.nextElementSibling!==home)anchor.insertAdjacentElement("afterend",home);
 else if(!anchor&&!home.parentElement)flow.appendChild(home);
}

/* ---------- What to do now ---------- */
const next=document.createElement("div");next.className="sr-next";
let soloOk=false;try{soloOk=sessionStorage.getItem("srSoloOk")==="1";}catch(e){}
const vis=el=>!!(el&&!el.classList.contains("hidden")&&el.offsetParent!==null);
function step(){
 const room=API&&API.room(),r=G?G.round():{},over=isOver(r),ph=over?"pick":(r.phase||"pick");
 const locked=G&&G.lockedFor(me()),lock=G&&G.myLock(),fun=lock&&lock.kind==="fun";
 const lockBtn=document.getElementById("lockIn"),spinB=document.getElementById("spinActiveWheel");
 const buildBtn='<button class="btn secondary" type="button" data-go="mine">📖 My build</button>';
 if(!room&&!soloOk)return {k:"Start here",t:"Playing with friends? Join their room first, so you all see each other's spins and can bet.",b:'<button class="btn big" type="button" data-go="join">👥 Join my friends</button>',alt:'Just me this time',altGo:"solo"};
 if(typeof busy!=="undefined"&&busy)return {k:"Spinning",t:"🎡 Here it comes…",b:""};
 if(!locked&&lockBtn&&!lockBtn.classList.contains("hidden"))return {k:"Next step",t:"🔒 Happy with that? Lock it in so your friends see it."+(autoLeft()!=null?'<br><small class="sr-auto">Locks in by itself in '+autoLeft()+'s. Reroll before then to change it.</small>':''),b:'<button class="btn big" type="button" data-go="lock">🔒 Lock in</button>'+(currentWheelKind==="fun"?buildBtn:"")};
 if(!locked&&ph!=="play"){
  if(typeof currentStage!=="undefined"&&currentStage==="role")return {k:"Next step",t:"🧭 Pick the lane you're playing this game.",b:'<button class="btn big" type="button" data-go="wheel">🧭 Pick my lane</button>'};
  if(spinB&&!spinB.classList.contains("hidden")&&!spinB.disabled)return {k:"Next step",t:"🎡 Spin the wheel to get your challenge for this game.",b:'<button class="btn big" type="button" data-go="spin">'+esc(spinB.textContent.trim()||"🎡 Spin")+'</button>',alt:"⏭ Not using the wheel this game? Just play",altGo:"skip"};
  return {k:"Next step",t:"🎡 Your wheel is waiting.",b:'<button class="btn big" type="button" data-go="wheel">🎡 Go to the wheel</button>'};
 }
 if(ph==="bet"||ph==="pick"){
  const ch='<button class="btn big" type="button" data-go="ch">🧭 Counters &amp; Duos</button>';
  const others=room?API.online().filter(id=>id!==me()&&!API.isLocked((API.state().current||{})[id])):[];
  const wait=others.length?'<br><small class="sr-auto">Waiting on '+others.map(id=>esc(playerNames[id]||id)).join(", ")+' to lock in.</small>':'';
  if(over)return {k:"Next game",t:"🔒 You're locked in for the next game. Bets open once the last game's results are paid out."+wait,b:ch+(fun?buildBtn:"")};
  if(room&&!goldBet())return {k:"Champ select",t:"🔒 You're locked in. Queue up! In champ select, check counters. Your free \"we win\" bet is in; want to bet gold too?"+wait,b:ch+'<button class="btn secondary" type="button" data-go="bets">🎲 Bet gold</button>'+(fun?buildBtn:"")};
  return {k:"Champ select",t:"🔒 You're locked in. Queue up! Need a counter or a bot lane duo?"+wait,b:ch+(fun?buildBtn:"")+'<button class="btn secondary" type="button" data-go="games">🎮 Games</button>'};
 }
 if(ph==="play")return {k:"In game",t:"⚔️ You're in game. Good luck!",b:(fun?'<button class="btn big" type="button" data-go="mine">📖 My build</button>':"")+'<button class="btn secondary" type="button" data-go="live">📺 Live game</button>'};
 return null;
}
const next2=document.createElement("div");next2.className="sr-next sr-next2";
/* 🧭 Start of a game on the Wheel: three clear ways to play it. */
const choose=document.createElement("div");choose.className="sr-choose";
function drawChoose(){
 const s=step(),c=API&&API.room()?(API.state().current||{})[me()]:null;
 const fresh=!(c&&c.round===API.roundN()&&(c.steps||[]).length);
 const show=!!s&&/data-go="spin"/.test(s.b)&&fresh&&typeof currentStage!=="undefined"&&currentStage==="main";
 const h=show?'<div class="k">How are you playing this game?</div><div class="sr-opts">'+
  '<button type="button" data-go="spin"><i>🎡</i><b>Spin the wheel</b><small>Fun build, low mastery, a rule or the jackpot</small></button>'+
  '<button type="button" data-go="pick"><i>🎨</i><b>Pick a fun build</b><small>Choose one yourself, free</small></button>'+
  '<button type="button" data-go="skip"><i>⏭</i><b>Just play</b><small>No wheel. Still bet and play games</small></button></div>':"";
 if(choose._h!==h){choose._h=h;choose.innerHTML=h;choose.classList.toggle("hidden",!show);}
 const wh=flow.querySelector(".main-wheel-heading");
 if(wh&&choose.nextElementSibling!==wh&&wh.previousElementSibling!==choose)wh.insertAdjacentElement("beforebegin",choose);
}
/* 🏁 The last game's results: a separate line under the next step, never in the way of the wheel. */
const isOver=r=>!!r&&(r.phase==="settle"||r.phase==="done");
function resLine(){
 const r=G?G.round():{};if(!isOver(r))return "";
 const p=((r.paid||{})[me()]||null);
 return '<div class="sr-resline">🏁 <b>Game '+r.n+' results</b> '+(r.phase==="settle"?'are coming in…':p?'· your bets paid <b>'+p.total+'</b> gold':'are in')+' <button class="btn secondary small" type="button" data-go="bets">See results</button></div>';
}
const RL={top:"Top",jungle:"Jg",mid:"Mid",adc:"Bot",support:"Sup"};
function drawNext(){
 const s=step(),rl=resLine();
 const h=s?'<div class="k">'+s.k+'</div><div class="t">'+s.t+'</div><div class="row">'+s.b+'</div>'+rl+(s.alt?'<button class="alt" type="button" data-go="'+s.altGo+'">'+s.alt+'</button>':''):"";
 if(next._h!==h){next._h=h;next.innerHTML=h;next.classList.toggle("hidden",!s);}
 if(next.parentElement!==flow||flow.firstElementChild!==next)flow.insertBefore(next,flow.firstChild);
 /* The Wheel screen gets the same card only when there's something to do besides spinning
   (pick a lane, lock in), since the wheel and its Spin button are right there. */
 const onWheel=!!s&&/data-go="(wheel|lock)"/.test(s.b);
 const h2=onWheel?h.replace('data-go="wheel"','data-go="wheel2"'):"";
 if(next2._h!==h2){next2._h=h2;next2.innerHTML=h2;next2.classList.toggle("hidden",!onWheel);}
 const wh=flow.querySelector(".main-wheel-heading");
 if(wh&&wh.previousElementSibling!==next2)wh.insertAdjacentElement("beforebegin",next2);
}

/* ---------- 🪜 Stepper: where the game is, who's locked in, and 🧭 always one tap away ---------- */
const goldBet=()=>{const b=((((API&&API.state().round)||{}).bets)||{})[me()]||{};return !!((b.p0&&b.p0.amt)||(b.p1&&b.p1.amt));};
const STEPS=[["spin","🎡","Spin"],["lock","🔒","Lock in"],["champ","🧭","Champ"],["game","⚔️","In game"],["done","🏁","Results"]];
function stepIdx(){
 const r=G?G.round():{},ph=isOver(r)?"pick":(r.phase||"pick"),locked=G&&G.lockedFor(me()),lb=document.getElementById("lockIn");
 if(ph==="play")return 3;
 if(locked)return 2;
 if(lb&&!lb.classList.contains("hidden"))return 1;
 return 0;
}
/* ---------- 👥 Status: what everyone is doing, on every screen ----------
   Worked out by itself (in game, locked in, no wheel, spinning, playing chess…), or set by hand from your own
   chip: rooms/<CODE>/status/<id> = {s, ts}. A hand-set status lasts 45 minutes; being in a live game always wins. */
const MANUAL={game:["🎮","Up for a game"],queue:["🔍","In queue"],champ:["🧭","Champ select"],brb:["🍕","BRB"],need:["🙋","Need one more"],done:["💤","Done for tonight"]};
const MANUAL_MS=45*60000;
const HUBG={imp:"🎭 Imposter",tv:"🧠 Trivia",bj:"🃏 Blackjack",pk:"♠️ Poker"};
function hubGame(id){
 const H=(API.state().hub)||{},g=((H.here||{})[id]||{}).g||"";if(!g)return "";
 if(HUBG[g])return HUBG[g];if(g.startsWith("gw:"))return "🕵️ Guess Who";
 const ML=window.HUB_MORE_LABELS||{};if(ML[g.split(":")[0]])return ML[g.split(":")[0]];
 if(g.startsWith("t:")){const t=(H.t||{})[g.slice(2)];const N={chess:"♟️ Chess",checkers:"⛀ Checkers",c4:"🔴 Connect 4"};return t&&N[t.g]?N[t.g]:"";}
 return "";
}
function statusOf(id){
 const st=API.state(),c=(st.current||{})[id],L=API.isLocked(c),lock=L&&c.lock||null,r=G?G.round():{};
 const man=((st.status||{})[id])||null,manOk=man&&MANUAL[man.s]&&API.now()-(man.ts||0)<MANUAL_MS;
 const spun=c&&c.round===API.roundN()&&(c.steps||[]).length;
 if(r.phase==="play"&&L)return {ic:"⚔️",t:"In game"+(lock&&lock.kind!=="skip"?": "+lock.pick:""),cls:"on"};
 if(manOk)return {ic:MANUAL[man.s][0],t:MANUAL[man.s][1],cls:"man"};
 let hg=hubGame(id);const lb=window.srLobbyOf?window.srLobbyOf(id):null;
 if(lb&&(!hg||hg===lb.label)){
  const lt=lb.running?"playing "+lb.label:lb.label+" lobby ("+lb.n+"/"+lb.min+"+)";
  if(lock&&lock.kind==="skip")return {ic:"⏭",t:"No wheel this game · "+lt,cls:"on"};
  if(L)return {ic:"🔒",t:"Locked in"+(lock&&lock.pick?": "+lock.pick:"")+" · "+lt,cls:"on"};
  return lb.running?{ic:lb.label.split(" ")[0],t:"Playing "+lb.label.replace(/^\S+ /,""),cls:"mid"}:{ic:"🙋",t:"Waiting in the "+lb.label.replace(/^\S+ /,"")+" lobby ("+lb.n+"/"+lb.min+"+)",cls:"mid"};
 }
 if(lock&&lock.kind==="skip")return {ic:"⏭",t:"No wheel this game"+(hg?" · playing "+hg:""),cls:"on"};
 if(L)return {ic:"🔒",t:"Locked in"+(lock&&lock.pick?": "+lock.pick:"")+(hg?" · playing "+hg:""),cls:"on"};
 if(hg)return {ic:hg.split(" ")[0],t:"Playing "+hg.replace(/^\S+ /,""),cls:"mid"};
 if(spun)return {ic:"🎡",t:"Spinning",cls:"mid"};
 return {ic:"⏳",t:"Hasn't picked yet",cls:""};
}
function whoHtml(){
 if(!(API&&API.room()))return "";
 const cur=API.state().current||{},ids=API.online().slice().sort((a,b)=>a===me()?-1:b===me()?1:0);
 const n=ids.filter(id=>API.isLocked(cur[id])).length;
 return '<div class="sr-who"><b>🔒 '+n+'/'+ids.length+'</b>'+ids.map(id=>{
  const s=statusOf(id),L=API.isLocked(cur[id]);
  const fresh=L&&!lockSeen[id];if(L)lockSeen[id]=1;else delete lockSeen[id];
  /* Like champ select: once locked in, the chip shows their role and pick, and 🎲 if they bet gold. */
  const l=L&&cur[id].lock||{},r=G?G.round():{},bb=((r.bets||{})[id])||{};
  const pick=L&&!isOver(r)&&l.kind!=="skip"&&l.pick?' <small>'+esc((l.role&&RL[l.role]?RL[l.role]+' · ':'')+l.pick)+'</small>':'';
  const bet=!isOver(r)&&["p0","p1"].some(k=>bb[k]&&bb[k].amt>0)?' 🎲':'';
  return '<button type="button" data-who="'+id+'" class="sr-p '+s.cls+(fresh&&drawStepper.ready?' pop':'')+(id===me()?' me':'')+'">'+s.ic+' '+esc(playerNames[id]||id)+pick+bet+(id===me()?' ✎':'')+'</button>';}).join("")+'</div>';
}
window.srStatus=statusOf;
/* Tap any chip: everyone's status in full, and buttons to set yours. */
let sheet=null;
function closeSheet(){if(sheet){sheet.remove();sheet=null;}}
function openSheet(){
 closeSheet();if(!(API&&API.room()))return;
 const ids=API.online().slice().sort((a,b)=>a===me()?-1:b===me()?1:0),mine=((API.state().status||{})[me()])||null;
 const manOk=mine&&MANUAL[mine.s]&&API.now()-(mine.ts||0)<MANUAL_MS;
 sheet=document.createElement("div");sheet.className="mg-overlay sr-sheetov";
 sheet.innerHTML='<div class="mg-card sr-sheet"><div class="mg-kicker">👥 Your room</div><h2 style="margin:6px 0 10px">What everyone\'s doing</h2>'+
  ids.map(id=>{const s=statusOf(id);return '<div class="sr-srow"><b>'+esc(playerNames[id]||id)+(id===me()?' (you)':'')+'</b><span>'+s.ic+' '+esc(s.t)+'</span></div>';}).join("")+
  '<h3 style="margin:16px 0 6px;font:800 .95rem system-ui;color:#f1d99a">📣 Tell everyone what you\'re doing</h3><div class="sr-sset">'+
  Object.entries(MANUAL).map(([k,[ic,t]])=>'<button type="button" class="hub-chip'+(manOk&&mine.s===k?' on':'')+'" data-set="'+k+'">'+ic+' '+t+'</button>').join("")+
  (manOk?'<button type="button" class="hub-chip" data-set="">✖ Clear</button>':'')+'</div><small style="color:#9fb0c4;display:block;margin-top:6px">Shows next to your name for 45 minutes. "In game" shows by itself when Riot sees your game.</small>'+
  (window.srLobbiesHtml?window.srLobbiesHtml():'')+
  '<div class="mg-row" style="justify-content:center;margin-top:12px"><button class="btn secondary" type="button" data-x>Close</button></div></div>';
 document.body.appendChild(sheet);
 sheet.addEventListener("click",e=>{
  if(e.target===sheet||e.target.closest("[data-x]")){closeSheet();return;}
  const b=e.target.closest("[data-set]");if(!b)return;const k=b.dataset.set;
  if(k){API.write("status/"+me(),{s:k,ts:API.TS});if(window.squadPost)window.squadPost(MANUAL[k][0]+" "+MANUAL[k][1],"📣 Status");}
  else API.remove("status/"+me());
  closeSheet();
 });
}
const stepper=document.createElement("div");stepper.className="sr-stepper";
document.body.insertBefore(stepper,document.body.firstChild);
const lockSeen={};
function drawStepper(){
 const i=stepIdx(),room=API&&API.room();
 const who=whoHtml();
 if(tab!=="play"){const t=TABS.find(x=>x.k===tab)||TABS[0];const gold=G?G.goldOf(me()):0;
  /* 💰 Your gold, one tap from the Shop, on every screen but the Wheel (it's under the wheel there). */
  const th='<div class="sr-trow"><div class="sr-title"><b>'+t.h+'</b>'+(who?'':'<small>'+t.s+'</small>')+'</div><button type="button" class="sr-gold" data-go="shop">💰 '+gold+' <span>🛒 Shop</span></button></div>'+who;if(stepper._h!==th){stepper._h=th;stepper.innerHTML=th;}drawStepper.ready=true;return;}
 const h='<div class="sr-steps">'+STEPS.map(([k,ic,n],j)=>'<button type="button" class="sr-s '+(j<i?'done':j===i?'now':'')+(k==="done"&&isOver(G&&G.round())?' ping':'')+'" data-step="'+k+'"><i>'+(j<i?'✓':ic)+'</i><span>'+n+'</span></button>').join('<span class="sr-line '+'"></span>')+
  '<button type="button" class="sr-ch" data-go="ch" title="Counters &amp; Duos">🧭<span>Counters</span></button></div>'+who;
 if(stepper._h!==h){stepper._h=h;stepper.innerHTML=h;}
 drawStepper.ready=true;
}
stepper.addEventListener("click",e=>{if(e.target.closest("[data-who]")){openSheet();return;}const s=e.target.closest("[data-step]");if(!s)return;const k=s.dataset.step;
 if(k==="spin"||k==="lock")setTab("play");else if(k==="champ"){const c=document.getElementById("champHelperOpen");if(c)c.click();}
 else if(k==="game"){if(window.srLive)window.srLive.open();}else setTab("bets");});

/* ⏱ Auto lock-in: a result you haven't rerolled locks in by itself after 40 seconds (or right away once the game is live),
   so nobody forgets. Paused while a popup (like a rule minigame or a build guide) is open. 🔓 Change my pick still works after. */
const AUTO_MS=40000;let pendSince=0,pendKey="";
function autoLeft(){return pendSince?Math.max(0,Math.ceil((AUTO_MS-(Date.now()-pendSince))/1000)):null;}
function autoLock(){
 const lb=document.getElementById("lockIn"),r=G?G.round():{};
 const showing=lb&&!lb.classList.contains("hidden")&&!(G&&G.lockedFor(me()));
 if(!showing||(typeof busy!=="undefined"&&busy)){pendSince=0;pendKey="";return;}
 const key=(document.getElementById("activeWheelResult")||{}).textContent||"";
 if(key!==pendKey){pendKey=key;pendSince=Date.now();}
 /* Also paused while you're reading a build guide or looking at the Builds or Lab tab, so it never locks you in mid-read.
    After you close it you get at least 15 seconds before it locks. */
 const gp=document.getElementById("buildGuidePopup"),reading=(gp&&!gp.classList.contains("hidden"))||tab==="builds"||tab==="lab";
 if(document.querySelector(".mg-overlay")||reading){pendSince=Math.max(pendSince,Date.now()-AUTO_MS+(reading?15000:5000));return;}
 if(r.phase==="play"||Date.now()-pendSince>=AUTO_MS){pendSince=0;lb.click();if(API)API.toast("🔒 Locked in automatically. Changed your mind? Use 🔓 Change my pick.",5000);}
}
/* 🆓 The free "Do we win?" bet goes in as a yes for everyone who's locked in, so nobody misses it. Change it any time in Bets. */
const autoBet={};
function autoFreeBet(){
 if(!API||!API.room()||!G)return;const r=G.round();
 if(r.phase!=="bet"||!G.lockedFor(me())||autoBet[r.n])return;
 const b=((r.bets||{})[me()])||{};autoBet[r.n]=1;
 if(b.win)return;
 API.update({["round/bets/"+me()+"/win"]:"yes"});
 if(!window.srNotify)API.toast("🆓 Your free bet is in: we win ✅. Change it in 🎲 Bets.",4500);
}

/* ---------- Tab bar ---------- */
const bar=document.createElement("nav");bar.className="sr-tabbar";
bar.innerHTML=TABS.map(t=>'<button type="button" data-tab="'+t.k+'"><span class="i">'+t.ic+'</span>'+t.n+'</button>').join("");
/* "NEW" tag on the Build Lab until you open it once. */
let labSeen=false;try{labSeen=!!localStorage.getItem("srLabSeen");}catch(e){}
if(!labSeen){const lb=bar.querySelector('[data-tab="lab"]');if(lb){const n=document.createElement("span");n.className="nw";n.textContent="NEW";lb.appendChild(n);}}
document.body.appendChild(bar);document.body.classList.add("sr-tabbed");
let tab="home";try{tab=sessionStorage.getItem("srTab")||"home";}catch(e){}
if(!TABS.some(t=>t.k===tab))tab="home";
function setTab(k,keepScroll){
 tab=k;document.body.dataset.tab=k;if(k==="lab"){try{localStorage.setItem("srLabSeen","1");}catch(e){}const n=bar.querySelector('[data-tab="lab"] .nw');if(n)n.remove();}try{sessionStorage.setItem("srTab",k);}catch(e){}
 bar.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("on",b.dataset.tab===k));
 const t=TABS.find(x=>x.k===k);if(t.h)head.innerHTML='<h2>'+t.h+'</h2><p>'+t.s+'</p>';
 if(k==="games"){const tg=document.querySelector('#pregameHub [data-h="toggle"]');if(tg&&!document.querySelector("#pregameHub .hub-body"))tg.click();}
 draw();
 if(!keepScroll)window.scrollTo({top:0,behavior:"auto"});
}
window.srTab=setTab;
function badges(){
 const room=API&&API.room(),r=G?G.round():{},ph=r.phase;
 const set=(k,v)=>{const b=bar.querySelector('[data-tab="'+k+'"]');let d=b.querySelector(".bd");if(!v){if(d)d.remove();return;}if(!d){d=document.createElement("span");d.className="bd";b.appendChild(d);}if(d.textContent!==String(v))d.textContent=v;};
 set("bets",tab!=="bets"&&room&&((ph==="bet"&&G.lockedFor(me())&&!goldBet())||ph==="settle")?"!":"");
 set("home",tab!=="home"&&!room&&!soloOk?"!":"");
}
function draw(){autoLock();autoFreeBet();drawStepper();drawNext();drawChoose();drawHome();tag();drawBetsTop();drawBuilds();badges();}

/* ---------- Buttons ---------- */
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-go]");if(!b)return;
 const go=b.dataset.go;
 if(go==="bets"||go==="games"||go==="builds"||go==="play")setTab(go);
 else if(go==="join"){setTab("home");const s=flow.querySelector(".sq-bar");if(s)s.scrollIntoView({behavior:"smooth",block:"start"});const i=document.getElementById("sqCode");if(i)setTimeout(()=>i.focus(),400);}
 else if(go==="duel"){setTab("games");setTimeout(()=>{const d=[...document.querySelectorAll("#pregameHub .hub-card h3")].find(x=>/Duels/.test(x.textContent));if(d)d.scrollIntoView({behavior:"smooth",block:"center"});},300);}
 else if(go==="stats"){const s=document.getElementById("statsOpen");if(s)s.click();}
 else if(go==="recap"){const s=document.getElementById("recapOpen");if(s)s.click();}
 else if(go==="fb"){if(window.openFeedback)window.openFeedback();}
 else if(go==="ach"){if(window.srAch)window.srAch.open();}
 else if(go==="tut"){if(window.srIntro)window.srIntro.start();}
 else if(go==="set"){const t=document.querySelector(".th-btn");if(t){e.stopPropagation();t.click();}}
 else if(go==="wheel2"){const w=document.getElementById("flowNext");if(w)w.scrollIntoView({behavior:"smooth",block:"center"});}
 else if(go==="skip"||go==="unskip"){const b=document.getElementById(go==="skip"?"skipWheel":"unskipWheel");if(b)b.click();}
 else if(go==="solo"){soloOk=true;try{sessionStorage.setItem("srSoloOk","1");}catch(x){}draw();}
 else if(go==="lock"){setTab("play");const l=document.getElementById("lockIn");if(l)l.click();}
 else if(go==="spin"){setTab("play");const s=document.getElementById("spinActiveWheel");if(s){setTimeout(()=>{const w=document.querySelector(".built-wheel-area");if(w)w.scrollIntoView({behavior:"smooth",block:"center"});s.click();},80);}}
 else if(go==="wheel"){setTab("play");setTimeout(()=>{const w=currentStage==="role"?document.getElementById("flowNext"):document.querySelector(".built-wheel-area");if(w)w.scrollIntoView({behavior:"smooth",block:"center"});},100);}
 else if(go==="mine"){if(window.srOpenMyBuild)window.srOpenMyBuild();}
 else if(go==="lib"){if(window.srLibrary)window.srLibrary.open();}
 else if(go==="pick"){if(window.srPickBuild)window.srPickBuild();}
 else if(go==="ch"){const c=document.getElementById("champHelperOpen");if(c)c.click();}
 else if(go==="shop"){const s=document.getElementById("shopOpen");if(s)s.click();}
 else if(go==="live"){if(window.srLive)window.srLive.open();}
});
bar.addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(b)setTab(b.dataset.tab);});
{const bb=document.querySelector(".gb-betbanner");if(bb)bb.onclick=()=>setTab("bets");}

/* ---------- Switching screens by itself ---------- */
let prev=null;
function watch(){
 const room=API&&API.room()||"",r=G?G.round():{},locked=!!(G&&G.lockedFor(me()));
 const now={room,n:r.n||0,ph:r.phase||"",locked};
 if(prev){
  if(now.room&&now.room!==prev.room){setTab("home");}
  /* A new game (bets ready) only pulls you to the wheel if you haven't locked in for it yet. */
  else if(now.n>prev.n){if(!now.locked){setTab("play");if(API)API.toast("🎡 New game! Spin your wheel.");}}
  /* Bets opening and the game ending don't move you anymore: nudges.js tells you with a banner instead,
     so nobody gets pulled off their build or Counters & Duos. */
 }
 prev=now;
}
setTab(tab,true);
if(API)API.onChange(()=>{draw();watch();});
setInterval(()=>{draw();watch();},1000);
})();
