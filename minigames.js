(function(){
/* Minigames: a quick random game that pops up from the Main Wheel's "Minigame" slice.
   openMinigame(done) shows one random game and calls done(true) on a win, done(false) on a loss.
   Games: Rock Paper Scissors, Tic Tac Toe, Mate in One, Minion Smash, Smite the Baron, Item Quiz, Skillshot Dodge, Lightning Round,
   Flash Reaction, Safe Recall, Ping Memory, Champion Titles, Which Costs More. */
const css=`
.mg-overlay{position:fixed;inset:0;z-index:1100;display:grid;place-items:center;padding:16px;background:rgba(3,6,12,.9)}
.mg-card>*{animation:mgFade .2s ease-out}
@keyframes mgFade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.mg-overlay:has(> .hp-mod),.mg-overlay:has(> .hc-mod),.mg-overlay:has(> .hub-mod){align-items:start}
.hp-mod,.hc-mod,.hub-mod{margin-top:3vh;animation:none!important}
.mg-card{width:min(100%,460px);max-height:94vh;overflow:auto;scrollbar-gutter:stable;overscroll-behavior:contain;padding:22px 20px;text-align:center;background:linear-gradient(155deg,#17243a,#09111e);border:2px solid #c8aa6e;border-radius:14px;box-shadow:0 0 35px rgba(10,200,185,.3),0 20px 60px #000b;color:#f0e6d2;animation:surprisePop .25s cubic-bezier(.2,.9,.3,1.25);will-change:transform}
.mg-kicker{color:#0ac8b9;text-transform:uppercase;letter-spacing:.16em;font-size:.72rem;font-weight:900}
.mg-card h2{font:700 1.7rem Georgia,serif;margin:4px 0 6px;color:#f0e6d2}
.mg-sub{color:#a09b8c;font-size:.9rem;margin:0 0 14px}
.mg-status{min-height:1.5em;font-weight:800;color:#f1d99a;margin:10px 0}
.mg-row{display:flex;justify-content:center;gap:10px;flex-wrap:wrap}
.mg-big{font-size:2.2rem;padding:12px 16px;border-radius:12px;border:1px solid #8e7547;background:#101c2c;color:#fff;cursor:pointer;transition:.12s}
.mg-big:hover{transform:translateY(-2px);border-color:#c8aa6e;background:#1a2b42}
.mg-score{font:700 1.1rem Georgia,serif;margin-top:6px}
.mg-ttt{display:grid;grid-template-columns:repeat(3,78px);gap:6px;justify-content:center}
.mg-ttt button{width:78px;height:78px;font:800 2.2rem system-ui,sans-serif;border:1px solid #45566d;background:#0c1726;color:#f0e6d2;border-radius:8px;cursor:pointer}
.mg-ttt button.x{color:#0ac8b9}.mg-ttt button.o{color:#e4c77f}
.mg-board{display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);width:min(100%,320px);margin:0 auto;border:3px solid #8c7648;aspect-ratio:1}
.mg-board div{min-height:0;overflow:hidden;display:grid;place-items:center;font-size:clamp(1.3rem,6.5vw,2rem);line-height:1}
.mg-board .l{background:#e9d8b4}.mg-board .d{background:#a7815a}
.mg-board .w{color:#fff;text-shadow:0 0 2px #000,0 0 2px #000,0 0 3px #000}.mg-board .b{color:#111}
.mg-files{display:grid;grid-template-columns:repeat(8,1fr);width:min(100%,320px);margin:2px auto 0;font-size:.7rem;color:#a09b8c}
.mg-choices{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
.mg-choices button{padding:11px;font:800 1.05rem system-ui,sans-serif;border:1px solid #8e7547;background:#101c2c;color:#f0e6d2;border-radius:10px;cursor:pointer}
.mg-choices button.right{background:#1f6b3a;border-color:#4fd18b}.mg-choices button.wrong{background:#7a2026;border-color:#ff6b6b}
.mg-timer{height:6px;background:#0b1421;border-radius:9px;overflow:hidden;margin:6px 0 10px}
.mg-timer i{display:block;height:100%;background:linear-gradient(90deg,#0ac8b9,#e4c77f);width:100%}
.mg-arena{position:relative;height:300px;border:1px solid #45566d;border-radius:10px;background:radial-gradient(circle at 50% 40%,#16314a,#08111d);overflow:hidden;touch-action:manipulation}
.mg-target{position:absolute;width:54px;height:54px;margin:-27px 0 0 -27px;border:none;border-radius:50%;font-size:2rem;line-height:54px;background:radial-gradient(circle,#3d6fb6,#1b3557);box-shadow:0 0 14px #4aa3ff;cursor:pointer;animation:mgPop .15s ease-out}
.mg-minion{background:radial-gradient(circle,#2a3346,#0d1320);box-shadow:0 0 10px #000;padding:0;width:64px;height:64px;margin:-32px 0 0 -32px}
.mg-minion svg{width:100%;height:100%;display:block;pointer-events:none}
.mg-minion.splat{transform:scale(1.3);opacity:0;transition:.12s}
.mg-target.red{background:radial-gradient(circle,#c0414a,#5a1218);box-shadow:0 0 14px #ff5a5a}
@keyframes mgPop{from{transform:scale(.3)}to{transform:scale(1)}}
.mg-rule{margin:-4px auto 10px;padding:8px 12px;border-left:3px solid #c8aa6e;background:#0b1421;font-weight:700;text-align:left;max-width:380px}
.mg-announce h2{font-size:2.1rem!important;animation:wiggle .5s ease-in-out 3 alternate}
.mg-announce.pass h2{color:#5cc8ff!important}.mg-announce.double h2{color:#ff9a5c!important}
.mg-reel{position:relative;height:56px;overflow:hidden;margin:12px auto 4px;max-width:380px;border:3px solid #c8aa6e;border-radius:10px;background:linear-gradient(180deg,#05080f,#152238 50%,#05080f);box-shadow:inset 0 10px 14px #000,inset 0 -10px 14px #000}
.mg-reel-strip div{height:56px;display:grid;place-items:center;padding:0 12px;font-weight:800;line-height:1.15;color:#f0e6d2}
.mg-reel i{position:absolute;inset:0;pointer-events:none;border-top:2px solid rgba(255,224,138,.25);border-bottom:2px solid rgba(255,224,138,.25)}
.mg-reel.hit{box-shadow:0 0 22px #ffd25a,inset 0 10px 14px #000,inset 0 -10px 14px #000}
.mg-friends{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px}
.mg-stakes{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:-4px 0 12px;font-size:.8rem;font-weight:700}
.mg-stakes span{background:#0b1421;border:1px solid #45566d;border-radius:99px;padding:4px 10px}
.mg-bar{position:relative;height:34px;border:2px solid #8c7648;border-radius:6px;background:#1a0d22;overflow:hidden;margin:12px 0 6px}
.mg-bar i{position:absolute;inset:0 auto 0 0;background:linear-gradient(180deg,#c05ee0,#6d1f8f)}
.mg-bar i.low{background:linear-gradient(180deg,#ff5a5a,#9b1c1c)}
.mg-bar b{position:absolute;top:0;bottom:0;width:3px;background:#ffe08a;box-shadow:0 0 8px #ffd25a}
.mg-bar span{position:absolute;inset:0;display:grid;place-items:center;font-weight:900;color:#fff;text-shadow:0 1px 3px #000}
.mg-smite{font:900 1.4rem system-ui,sans-serif;padding:14px 34px;border-radius:12px;border:2px solid #ffd25a;background:linear-gradient(180deg,#ffcf6b,#c9821e);color:#2a1606;cursor:pointer;margin-top:8px}
.mg-smite:disabled{opacity:.5;cursor:default}
.mg-quiz-item{display:flex;flex-direction:column;align-items:center;gap:6px;margin:4px 0 6px;font-weight:800}
.mg-quiz-item img{width:72px;height:72px;border:2px solid #c9a25b}
.mg-choices button img{width:28px;height:28px;vertical-align:middle;margin-right:6px;border:1px solid #8c7648}
.mg-dodge{display:block;width:100%;max-width:340px;margin:0 auto;aspect-ratio:34/30;border:1px solid #45566d;border-radius:10px;background:radial-gradient(circle at 50% 40%,#1d2f2a,#08110d);touch-action:none;cursor:none}
.mg-micro{position:relative;min-height:250px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}
.mg-mtitle{font:900 2.4rem Impact,'Arial Narrow',sans-serif;letter-spacing:.06em;color:#ffe08a;text-shadow:0 3px 0 #7a4a10,0 0 18px #ffb84a;animation:mgPop .2s ease-out}
.mg-ready{font:900 3rem Impact,sans-serif;color:#0ac8b9;animation:mgPop .3s ease-out}
.mg-flash{position:absolute;inset:0;display:grid;place-items:center;font:900 3rem Impact,sans-serif;pointer-events:none;animation:mgPop .2s ease-out}
.mg-flash.ok{color:#4fd18b;text-shadow:0 0 20px #4fd18b}.mg-flash.bad{color:#ff6b6b;text-shadow:0 0 20px #ff6b6b}
.mg-lh{width:100%;max-width:300px}.mg-lh .mg-msvg{width:84px;height:84px;display:block;margin:0 auto}
.mg-seq{display:flex;gap:10px}.mg-seq span{width:52px;height:52px;display:grid;place-items:center;font:900 1.6rem system-ui;border:2px solid #8c7648;border-radius:10px;background:#0b1421}
.mg-seq span.ok{background:#1f6b3a;border-color:#4fd18b}.mg-seq span.bad{background:#7a2026;border-color:#ff6b6b}
.mg-keys{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;width:100%;max-width:340px}
.mg-keys button{padding:12px 0;font:900 1.2rem system-ui;border:1px solid #8e7547;border-radius:8px;background:#101c2c;color:#f0e6d2;cursor:pointer}
.mg-find{display:grid;grid-template-columns:repeat(3,64px);gap:8px}
.mg-find button{padding:0;border:2px solid #45566d;border-radius:6px;background:#0b1421;cursor:pointer;width:64px;height:64px}
.mg-find img{width:100%;height:100%;display:block}.mg-find .ok{border-color:#4fd18b}.mg-find .bad{border-color:#ff6b6b}
.mg-lanes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;max-width:330px;height:170px}
.mg-lanes button{position:relative;border:1px solid #45566d;border-radius:10px;background:#0c1726;font-size:2.4rem;cursor:pointer;overflow:hidden}
.mg-lanes button.warn{background:linear-gradient(180deg,#5a1a1a,#0c1726)}
.mg-me{position:absolute;bottom:10px;left:0;right:0}.mg-hook{position:absolute;top:-40px;left:0;right:0}
.mg-hook.fly{animation:mgHook .25s linear forwards}@keyframes mgHook{to{top:110px}}
.mg-want{font:800 1.25rem system-ui;color:#f0e6d2;margin-bottom:4px}
.mg-cm{position:absolute;width:44px;height:44px}.mg-cm svg{width:100%;height:100%;display:block}
.mg-tilt{position:relative;width:100%;max-width:340px;height:190px;border:1px solid #45566d;border-radius:10px;background:radial-gradient(circle at 50% 40%,#1c2a3a,#08111d);overflow:hidden;user-select:none}
.mg-ping{position:absolute;font-size:1.7rem;animation:mgPop .15s ease-out;filter:drop-shadow(0 0 6px #ffd25a)}
.mg-chat{position:absolute;left:6px;right:6px;bottom:6px;background:#000a;border:1px solid #45566d;border-radius:6px;padding:5px 6px;text-align:left;font-size:.75rem}
.mg-chatlog{color:#ff8a8a;display:block;margin-bottom:4px}
.mg-chatrow{display:flex;gap:6px;align-items:center}.mg-chatin{flex:1;background:#0b1421;border:1px solid #8e7547;border-radius:4px;padding:3px 6px;color:#fff;font-weight:700}
.mg-send{padding:4px 8px;border-radius:5px;border:1px solid #ff6b6b;background:#7a2026;color:#fff;font-weight:800;cursor:pointer;animation:wiggle .4s ease-in-out infinite alternate}
.mg-map{position:relative;width:100%;max-width:330px;height:180px;border:1px solid #45566d;border-radius:10px;background:linear-gradient(160deg,#1f3a24,#0d1c12)}
.mg-bush{position:absolute;transform:translate(-50%,-50%);width:58px;height:46px;border-radius:50%;border:2px solid #2d5a34;background:#2a6b32;font-size:1.6rem;cursor:pointer;padding:0}
.mg-bush .mg-eye{position:absolute;inset:0;display:none;place-items:center;font-size:1.3rem}
.mg-bush.peek .mg-eye{display:grid}.mg-bush.ok{border-color:#4fd18b;box-shadow:0 0 12px #4fd18b}.mg-bush.bad{border-color:#ff6b6b}
.mg-ward{position:absolute;top:-14px;right:-6px;font-size:1.1rem}
.mg-flashmap{position:relative;max-width:100%;border:1px solid #45566d;border-radius:10px;background:#0d1a14;overflow:hidden;cursor:crosshair}
.mg-range{position:absolute;border:2px dashed #ffe08a88;border-radius:50%;pointer-events:none}
.mg-wall{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(0deg,#5a4a38,#5a4a38 10px,#4a3c2c 10px,#4a3c2c 20px);pointer-events:none}
.mg-you{position:absolute;transform:translate(-50%,-50%);font-size:1.6rem;transition:left .12s,top .12s;pointer-events:none}
.mg-chaser{position:absolute;left:4px;top:70px;font-size:1.6rem;pointer-events:none;animation:wiggle .3s ease-in-out infinite alternate}
.mg-who{width:110px;height:110px;overflow:hidden;border:2px solid #c8aa6e;border-radius:10px}
.mg-who img{width:100%;height:100%;transform:scale(2.2);filter:blur(7px);transition:filter 3.5s linear,transform 3.5s linear;animation:mgSharpen 3.5s linear forwards}
@keyframes mgSharpen{to{filter:blur(0);transform:scale(1.2)}}
.mg-rps.shake{animation:wiggle .12s ease-in-out 3 alternate}
.mg-react{display:block;width:100%;height:170px;border-radius:14px;border:2px solid #45566d;background:#0c1726;color:#a09b8c;font:900 1.6rem system-ui,sans-serif;cursor:pointer;touch-action:manipulation;transition:background .08s}
.mg-react.go{background:radial-gradient(circle,#ffe08a,#c9821e);color:#2a1606;border-color:#ffd25a;box-shadow:0 0 30px #ffd25a}
.mg-react.ok{background:#1f6b3a;color:#fff;border-color:#4fd18b}.mg-react.bad{background:#7a2026;color:#fff;border-color:#ff6b6b}
.mg-recall{position:relative;padding-top:46px}
.mg-enemy{position:absolute;top:0;left:50%;font-size:2.2rem;transform:translate(-50%,10px) scale(.4);opacity:0;transition:.12s}
.mg-enemy.on{opacity:1;transform:translate(-50%,0) scale(1)}
.mg-recall .mg-bar i{background:linear-gradient(180deg,#5cc8ff,#1d5d9b);transition:none}
#mgHold{touch-action:none;user-select:none;-webkit-user-select:none}
.mg-pinggrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:300px;margin:0 auto}
.mg-pinggrid button{padding:12px 0;font-size:2rem;border:2px solid #45566d;border-radius:12px;background:#0c1726;color:#f0e6d2;cursor:pointer;transition:transform .08s,background .08s}
.mg-pinggrid button small{display:block;font:700 .7rem system-ui;color:#a09b8c}
.mg-pinggrid button.lit{background:#2a4a6e;border-color:#ffe08a;transform:scale(1.07);box-shadow:0 0 16px #ffd25a}
.mg-pinggrid button.bad{border-color:#ff6b6b;background:#7a2026}.mg-pinggrid button:disabled{cursor:default}
.mg-title{font:italic 700 1.35rem Georgia,serif;color:#ffe08a;margin:6px 0 2px}
.mg-choices button img{border-radius:4px}
.mg-tchoices button{font-size:.9rem;padding:10px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mg-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.mg-pair button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px 6px;border:2px solid #45566d;border-radius:12px;background:#0c1726;color:#f0e6d2;font:700 .85rem system-ui;cursor:pointer;animation:mgPop .15s ease-out}
.mg-pair img{width:60px;height:60px;border:2px solid #c9a25b}.mg-pair b{min-height:1.2em;color:#ffe08a}
.mg-pair .right{border-color:#4fd18b;background:#1f6b3a}.mg-pair .wrong{border-color:#ff6b6b;background:#7a2026}
.mg-result h3{font:700 1.6rem Georgia,serif;margin:8px 0}
.mg-result .win{color:#4fd18b}.mg-result .lose{color:#ff7a7a}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
/* Popups close when you tap the dark backdrop. A drag that starts inside the popup (highlighting text in a
   box) and ends on the backdrop also counts as a "click" on the backdrop, which closed the popup by mistake.
   Only let a backdrop click through when the press started on the backdrop too. Covers every popup. */
{let downOn=null;
 document.addEventListener("pointerdown",e=>{downOn=e.target;},true);
 document.addEventListener("click",e=>{
  const t=e.target;
  if(t&&t.classList&&(t.classList.contains("mg-overlay")||t.classList.contains("guide-overlay"))&&downOn&&downOn!==t){e.stopImmediatePropagation();e.preventDefault();}
  downOn=null;
 },true);}

let overlay,card,doneCb,timers=[],stakes={win:"",lose:""},currentGame=null;
function later(fn,ms){const t=setTimeout(fn,ms);timers.push(t);return t;}
function clearTimers(){timers.forEach(clearTimeout);timers=[];}
function frame(kicker,title,sub,body){
 card.innerHTML='<div class="mg-kicker">'+kicker+'</div><h2>'+title+'</h2><p class="mg-sub">'+sub+'</p>'+
  (stakes.rule?'<div class="mg-rule">📜 '+stakes.rule+'</div>':'')+(stakes.win?'<div class="mg-stakes"><span>🏆 '+stakes.win+'</span><span>💀 '+stakes.lose+'</span></div>':'')+body;
}
/* Rerolls left for the current player (from the main page's session), or 0 if unavailable. */
function rerollsLeft(){try{return sessions[currentPlayer].rerollsLeft;}catch(e){return 0;}}
function finish(won,msg){
 clearTimers();
 const what=won?stakes.win:stakes.lose;
 const left=rerollsLeft(),canRetry=!won&&stakes.allowRetry&&left>0;
 card.innerHTML='<div class="mg-result"><div class="mg-kicker">Minigame over</div><h3 class="'+(won?'win':'lose')+'">'+(won?'🏆 Victory!':'💀 Defeat!')+'</h3><p class="mg-sub">'+msg+'</p><p><b>'+what+'</b></p>'+
  '<div class="mg-row">'+(canRetry?'<button class="btn secondary" id="mgRetry" type="button">↻ Use a reroll to retry ('+left+' left)</button>':'')+'<button class="btn" id="mgContinue" type="button">'+(canRetry?'Accept':'Continue')+'</button></div></div>';
 const go=()=>{if(!overlay)return;overlay.remove();overlay=null;const cb=doneCb;doneCb=null;if(cb)cb(won);};
 card.querySelector("#mgContinue").onclick=go;
 /* No choice to make: carry on by itself after a moment (or tap anywhere). */
 if(!canRetry){later(go,2200);overlay.onclick=go;}
 /* Retry: spend one reroll and play the same game again (fresh puzzle/round), same stakes. */
 if(canRetry)card.querySelector("#mgRetry").onclick=()=>{
  sessions[currentPlayer].rerollsLeft--;
  if(typeof refreshSessionStatus==="function")refreshSessionStatus();
  clearTimers();currentGame();
 };
}

/* Rock Paper Scissors: one throw, ties go again. */
function rps(){
 const icons={rock:"🪨",paper:"📄",scissors:"✂️"},beats={rock:"scissors",paper:"rock",scissors:"paper"};
 frame("Minigame","Rock Paper Scissors","One throw. Ties go again.",
  '<div class="mg-row">'+Object.keys(icons).map(k=>'<button class="mg-big" data-p="'+k+'" title="'+k+'">'+icons[k]+'</button>').join("")+'</div><div class="mg-status mg-rps" id="mgStatus">Pick one!</div>');
 let locked=false;const st=card.querySelector("#mgStatus");
 card.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{
  if(locked)return;locked=true;
  const p=b.dataset.p,c=Object.keys(icons)[Math.floor(Math.random()*3)];
  st.textContent=icons[p]+" vs ✊";st.classList.add("shake");
  later(()=>{st.classList.remove("shake");st.textContent=icons[p]+" vs "+icons[c];
   if(p===c){st.textContent+=" · Tie! Again";locked=false;return;}
   const won=beats[p]===c;later(()=>finish(won,icons[p]+" vs "+icons[c]+(won?" · You take it!":" · Bot takes it.")),450);},380);
 });
}

/* Tic Tac Toe vs a bot that wins/blocks when it can but otherwise plays loosely. A draw counts as a loss. */
function ttt(){
 const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 const b=Array(9).fill("");let over=false;
 frame("Minigame","Tic Tac Toe","You're X and you go first. A draw counts as a loss.",
  '<div class="mg-ttt">'+b.map((_,i)=>'<button data-i="'+i+'"></button>').join("")+'</div><div class="mg-status" id="mgStatus">Your move.</div>');
 const cells=[...card.querySelectorAll("[data-i]")];
 const winner=()=>{for(const [a,c,d] of L)if(b[a]&&b[a]===b[c]&&b[a]===b[d])return b[a];return b.every(Boolean)?"draw":null;};
 const find=s=>{for(const l of L){const v=l.map(i=>b[i]);if(v.filter(x=>x===s).length===2&&v.includes(""))return l[v.indexOf("")];}return -1;};
 const draw=()=>cells.forEach((c,i)=>{c.textContent=b[i];c.className=b[i]?b[i].toLowerCase():"";});
 const check=()=>{const w=winner();if(!w)return false;over=true;draw();
  if(w==="X")later(()=>finish(true,"Three in a row. The bot is in shambles."),500);
  else if(w==="O")later(()=>finish(false,"The bot got three in a row."),500);
  else later(()=>finish(false,"Draw. Draws count as a loss."),500);
  return true;};
 cells.forEach(c=>c.onclick=()=>{
  const i=+c.dataset.i;if(over||b[i])return;
  b[i]="X";draw();if(check())return;
  card.querySelector("#mgStatus").textContent="Bot is thinking...";over=true;
  later(()=>{over=false;
   let m=find("O");if(m<0)m=find("X");
   if(m<0||Math.random()<0.35){const free=b.map((v,j)=>v?-1:j).filter(j=>j>=0);
    m=(b[4]===""&&Math.random()<0.5)?4:free[Math.floor(Math.random()*free.length)];}
   b[m]="O";draw();if(!check())card.querySelector("#mgStatus").textContent="Your move.";
  },260);
 });
}

/* Mate in One: pick the checkmating move from 4 options before the timer runs out.
   Every puzzle was checked with a chess engine: exactly one of the options is checkmate. */
const PUZZLES=[
 {fen:"6k1/5ppp/8/8/8/8/5PPP/R5K1",answer:"Ra8",options:["Ra8","Ra7","Kf1","h3"]},
 {fen:"r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR",answer:"Qxf7",options:["Qxf7","Qxe5+","Bxf7+","Nf3"]},
 {fen:"6rk/6pp/8/6N1/8/8/8/6K1",answer:"Nf7",options:["Nf7","Nxh7","Ne6","Kf2"]},
 {fen:"7k/Q7/6K1/8/8/8/8/8",answer:"Qh7",options:["Qh7","Qf7","Qa1+","Kh6"]},
 {fen:"k7/pp6/8/8/8/8/8/3R2K1",answer:"Rd8",options:["Rd8","Rd7","Rc1","Kf2"]}
];
const GLYPH={k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
function chess(){
 const pz=PUZZLES[Math.floor(Math.random()*PUZZLES.length)],secs=12;
 let cells="";
 pz.fen.split("/").forEach((row,r)=>{let c=0;for(const ch of row){if(/\d/.test(ch)){for(let k=0;k<+ch;k++){cells+='<div class="'+((r+c)%2?"d":"l")+'"></div>';c++;}}else{cells+='<div class="'+((r+c)%2?"d":"l")+'"><span class="'+(ch===ch.toUpperCase()?"w":"b")+'">'+GLYPH[ch.toLowerCase()]+'</span></div>';c++;}}});
 const opts=pz.options.slice().sort(()=>Math.random()-.5);
 frame("Minigame","Mate in One","White to move. Find checkmate in "+secs+" seconds.",
  '<div class="mg-timer"><i id="mgBar"></i></div><div class="mg-board">'+cells+'</div><div class="mg-files">'+"abcdefgh".split("").map(f=>'<span>'+f+'</span>').join("")+'</div><div class="mg-choices">'+opts.map(o=>'<button data-m="'+o+'">'+o+'</button>').join("")+'</div>');
 const bar=card.querySelector("#mgBar");bar.style.transition="width "+secs+"s linear";requestAnimationFrame(()=>requestAnimationFrame(()=>bar.style.width="0%"));
 let done=false;
 later(()=>{if(done)return;done=true;card.querySelector('[data-m="'+pz.answer+'"]').classList.add("right");later(()=>finish(false,"Time's up! The mate was "+pz.answer+"#."),700);},secs*1000);
 card.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{
  if(done)return;done=true;const ok=b.dataset.m===pz.answer;
  b.classList.add(ok?"right":"wrong");if(!ok)card.querySelector('[data-m="'+pz.answer+'"]').classList.add("right");
  later(()=>finish(ok,ok?pz.answer+"# is checkmate. Big brain.":"Not mate. The answer was "+pz.answer+"#."),700);
 });
}

/* Minion art: a little caster minion drawn in SVG (team colour as a parameter). */
/* Drawn inline (not as an image file) so it shows on every phone browser. */
function minionMarkup(team){
 const c=team==="red"?["#c63a3a","#7a1616","#ffb09a"]:["#3a7bd5","#173a78","#a8dcff"];
 return ('<svg class="mg-msvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true">'+
  '<ellipse cx="32" cy="58" rx="16" ry="4" fill="#0006"/>'+
  '<path d="M18 40c0-10 6-16 14-16s14 6 14 16v12H18z" fill="'+c[1]+'"/>'+
  '<path d="M20 50h24l-3 6H23z" fill="#4a3a2a"/>'+
  '<circle cx="32" cy="26" r="13" fill="#d9c7a7"/>'+
  '<path d="M17 25c0-10 7-16 15-16s15 6 15 16l-4-2c-2-6-6-9-11-9s-9 3-11 9z" fill="'+c[0]+'"/>'+
  '<path d="M32 4l5 10h-10z" fill="'+c[0]+'"/><circle cx="32" cy="4" r="2.5" fill="'+c[2]+'"/>'+
  '<rect x="21" y="24" width="22" height="7" rx="3" fill="#1b1b24"/>'+
  '<circle cx="27" cy="27.5" r="2.2" fill="'+c[2]+'"/><circle cx="37" cy="27.5" r="2.2" fill="'+c[2]+'"/>'+
  '<path d="M46 30l9-9" stroke="#8a6a3a" stroke-width="3" stroke-linecap="round"/><circle cx="56" cy="20" r="4" fill="'+c[2]+'"/>'+
  '</svg>');
}
/* Minion Smash: smash 10 red enemy minions in 9 seconds. Each one only stays up briefly; hitting your own blue minions costs a point. */
function arcade(){
 const goal=8,secs=7;let score=0,left=secs,over=false;
 frame("Minigame","Minion Smash","Smash "+goal+" red enemy minions in "+secs+" seconds. Don't hit your own blue minions!",
  '<div class="mg-status" id="mgStatus">Score 0/'+goal+' · '+secs+'s</div><div class="mg-arena" id="mgArena"></div>');
 const arena=card.querySelector("#mgArena"),status=card.querySelector("#mgStatus");
 const upd=()=>status.textContent="Score "+score+"/"+goal+" · "+left+"s";
 const art={red:minionMarkup("red"),blue:minionMarkup("blue")};
 function spawn(){
  if(over)return;
  const ally=Math.random()<0.25,t=document.createElement("button");
  t.className="mg-target mg-minion";t.type="button";t.innerHTML=art[ally?"blue":"red"];t.setAttribute("aria-label",ally?"Your minion":"Enemy minion");
  t.style.left=(10+Math.random()*80)+"%";t.style.top=(12+Math.random()*76)+"%";
  t.onpointerdown=e=>{e.preventDefault();if(over)return;t.classList.add("splat");setTimeout(()=>t.remove(),120);score=Math.max(0,score+(ally?-1:1));upd();
   if(score>=goal){over=true;later(()=>finish(true,"Smashed "+goal+" minions with "+left+"s to spare."),400);}};
  arena.appendChild(t);
  later(()=>t.remove(),ally?1100:850);
  later(spawn,330+Math.random()*220);
 }
 later(spawn,250);
 const tick=()=>{if(over)return;left--;upd();if(left<=0){over=true;arena.innerHTML="";later(()=>finish(false,"Only "+score+" of "+goal+" minions. Too slow!"),400);}else later(tick,1000);};
 later(tick,1000);
}

/* Smite the Baron: Baron's health drains as your team hits it. Smite when it's inside the
   gold zone. Too early and Smite won't kill it; too late and the enemy jungler steals it. */
function smite(){
 const max=9000,dmg=1200;let hp=max,over=false,started=false,rate=0;
 frame("Minigame","Smite the Baron","Smite deals "+dmg+" damage. Hit SMITE (or Space / D / F) when Baron is in the gold zone.",
  '<div class="mg-bar"><i id="mgHp" style="width:100%"></i><b style="left:'+(dmg/max*100)+'%"></b><span id="mgHpTxt">'+max+' / '+max+'</span></div><div class="mg-status" id="mgStatus">Get ready...</div><button class="mg-smite" id="mgSmite" type="button" disabled>SMITE</button>');
 const bar=card.querySelector("#mgHp"),txt=card.querySelector("#mgHpTxt"),status=card.querySelector("#mgStatus"),btn=card.querySelector("#mgSmite");
 function end(won,msg){if(over)return;over=true;btn.disabled=true;removeEventListener("keydown",key);later(()=>finish(won,msg),600);}
 function hit(){
  if(over||!started)return;
  if(hp<=dmg){const at=Math.round(hp);hp=0;draw();status.textContent="⚡ SMITE! Baron is yours!";end(true,"Clean Smite with Baron at "+at+" HP. Secured!");}
  else{hp-=dmg;draw();status.textContent="Smite didn't kill it...";end(false,"You Smited at "+Math.round(hp+dmg)+" HP. Too early! The enemy jungler stole Baron.");}
 }
 function key(e){if([" ","d","f","D","F"].includes(e.key)){e.preventDefault();hit();}}
 function draw(){const pct=Math.max(0,hp)/max*100;bar.style.width=pct+"%";bar.classList.toggle("low",hp<=dmg);txt.textContent=Math.max(0,Math.round(hp))+" / "+max;}
 btn.onclick=hit;addEventListener("keydown",key);
 let last=0;
 function step(now){
  if(over)return;
  const dt=last?(now-last)/1000:0;last=now;
  /* Damage speeds up as the fight goes on, with random bursts from abilities */
  rate=Math.min(rate+dt*900,2600);
  hp-=rate*dt*(0.7+Math.random()*0.6);
  if(Math.random()<dt*1.5)hp-=150+Math.random()*250;
  draw();
  if(hp<=0){status.textContent="💀 Baron stolen!";end(false,"You waited too long. The enemy jungler Smited it first.");return;}
  requestAnimationFrame(step);
 }
 later(()=>{started=true;btn.disabled=false;status.textContent="Wait for it...";rate=600;requestAnimationFrame(step);},600+Math.random()*700);
}

/* Item quiz: which component builds into this item? Questions come from Riot's live item data,
   so recipes are always current. Returns false if the item data isn't available. */
function quizData(){
 const items=Object.entries((typeof riotAssets!=="undefined"&&riotAssets.items)||{});
 const ok=([id,x])=>x.gold&&x.gold.purchasable&&x.maps&&x.maps["11"]&&x.inStore!==false&&!x.requiredChampion&&!x.requiredAlly&&Number(id)<10000;
 const byId=Object.fromEntries(items);
 const finals=items.filter(([id,x])=>ok([id,x])&&x.from&&x.from.length>=2&&(!x.into||!x.into.length));
 const parts=items.filter(([id,x])=>ok([id,x])&&x.into&&x.into.length&&!(x.tags||[]).includes("Consumable"));
 if(finals.length<5||parts.length<8)return null;
 const [fid,f]=finals[Math.floor(Math.random()*finals.length)];
 const fromNames=new Set(f.from.map(i=>byId[i]&&byId[i].name).filter(Boolean));
 /* Every item anywhere in the recipe tree, so a wrong answer can't secretly be a sub-component */
 const tree=new Set(),walk=ids=>(ids||[]).forEach(i=>{const x=byId[i];if(x&&!tree.has(x.name)){tree.add(x.name);walk(x.from);}});walk(f.from);
 const answer=[...fromNames][Math.floor(Math.random()*fromNames.size)];
 const pool=[...new Set(parts.map(([,x])=>x.name))].filter(n=>!tree.has(n)).sort(()=>Math.random()-.5);
 if(!answer||pool.length<3)return null;
 return {item:f.name,answer,options:[answer,...pool.slice(0,3)].sort(()=>Math.random()-.5)};
}
function quiz(){
 const q=quizData();
 if(!q)return chess();
 const secs=8,icon=n=>{const a=typeof itemAsset==="function"&&itemAsset(n);return a?'<img src="'+a.url+'" alt="">':'';};
 frame("Minigame","Item Quiz","Which item builds into this? You have "+secs+" seconds.",
  '<div class="mg-timer"><i id="mgBar"></i></div><div class="mg-quiz-item">'+icon(q.item)+'<span>'+q.item+'</span></div><div class="mg-choices">'+q.options.map(o=>'<button data-m="'+o.replace(/"/g,"&quot;")+'">'+icon(o)+o+'</button>').join("")+'</div>');
 const bar=card.querySelector("#mgBar");bar.style.transition="width "+secs+"s linear";requestAnimationFrame(()=>requestAnimationFrame(()=>bar.style.width="0%"));
 let done=false;const right=()=>[...card.querySelectorAll("[data-m]")].find(b=>b.dataset.m===q.answer);
 later(()=>{if(done)return;done=true;right().classList.add("right");later(()=>finish(false,"Time's up! "+q.answer+" builds into "+q.item+"."),700);},secs*1000);
 card.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{
  if(done)return;done=true;const ok=b.dataset.m===q.answer;
  b.classList.add(ok?"right":"wrong");if(!ok)right().classList.add("right");
  later(()=>finish(ok,ok?"Correct, "+q.answer+" builds into "+q.item+".":"Nope. "+q.answer+" builds into "+q.item+"."),700);
 });
}

/* Skillshot Dodge: survive 8 seconds of skillshots. Mouse: your champion follows the cursor.
   Touch: drag anywhere in the box and your champion moves with your finger (like a trackpad),
   so your finger never covers it. Arrow keys / WASD also work. Each skillshot flashes a warning
   line before it fires. */
function dodge(){
 const secs=6,W=340,H=300;
 frame("Minigame","Skillshot Dodge","Mouse, drag or WASD to dodge. Red lines show where a skillshot is about to fly. Survive "+secs+" seconds!",
  '<div class="mg-status" id="mgStatus">Move to start</div><canvas class="mg-dodge" id="mgDodge" width="'+W+'" height="'+H+'"></canvas>');
 const cv=card.querySelector("#mgDodge"),x=cv.getContext("2d"),status=card.querySelector("#mgStatus");
 const me={x:W/2,y:H/2,r:10};let shots=[],warns=[],running=false,over=false,t0=0,last=0,nextShot=0;
 const keys={},clamp=()=>{me.x=Math.max(me.r,Math.min(W-me.r,me.x));me.y=Math.max(me.r,Math.min(H-me.r,me.y));};
 const start=()=>{if(!running&&!over){running=true;t0=performance.now();last=t0;nextShot=t0+500;requestAnimationFrame(step);}};
 const scale=()=>{const b=cv.getBoundingClientRect();return [W/b.width,H/b.height,b];};
 let drag=null;
 cv.addEventListener("pointerdown",e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);
  if(e.pointerType==="mouse"){const [sx,sy,b]=scale();me.x=(e.clientX-b.left)*sx;me.y=(e.clientY-b.top)*sy;clamp();}
  else drag={x:e.clientX,y:e.clientY};start();});
 cv.addEventListener("pointermove",e=>{
  const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e],ev=evs[evs.length-1]||e,[sx,sy,b]=scale();
  if(e.pointerType==="mouse"){me.x=(ev.clientX-b.left)*sx;me.y=(ev.clientY-b.top)*sy;clamp();start();}
  else if(drag){me.x+=(ev.clientX-drag.x)*sx*1.3;me.y+=(ev.clientY-drag.y)*sy*1.3;drag={x:ev.clientX,y:ev.clientY};clamp();}});
 cv.addEventListener("pointerup",()=>drag=null);cv.addEventListener("pointercancel",()=>drag=null);
 const kd=e=>{const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright","w","a","s","d"].includes(k)){e.preventDefault();keys[k]=true;start();}};
 const ku=e=>{keys[e.key.toLowerCase()]=false;};
 addEventListener("keydown",kd);addEventListener("keyup",ku);
 const cleanup=()=>{removeEventListener("keydown",kd);removeEventListener("keyup",ku);};
 function aim(){
  const side=Math.floor(Math.random()*4),pos=.1+Math.random()*.8;
  const sx=side===0?-10:side===1?W+10:pos*W,sy=side===2?-10:side===3?H+10:pos*H;
  const tx=me.x+(Math.random()-.5)*50,ty=me.y+(Math.random()-.5)*50,d=Math.hypot(tx-sx,ty-sy)||1;
  warns.push({sx,sy,dx:(tx-sx)/d,dy:(ty-sy)/d,at:performance.now()+420});
 }
 function step(now){
  if(over)return;
  const dt=Math.min(.05,(now-last)/1000);last=now;const el=(now-t0)/1000;
  const kx=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),ky=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0);
  if(kx||ky){const l=Math.hypot(kx,ky);me.x+=kx/l*230*dt;me.y+=ky/l*230*dt;clamp();}
  if(now>=nextShot){aim();if(el>3.5)aim();nextShot=now+Math.max(380,650-el*45);}
  warns=warns.filter(w=>{if(now<w.at)return true;const sp=200+Math.min(80,el*10);shots.push({x:w.sx,y:w.sy,vx:w.dx*sp,vy:w.dy*sp,r:8});return false;});
  shots.forEach(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;});
  shots=shots.filter(s=>s.x>-40&&s.x<W+40&&s.y>-40&&s.y<H+40);
  x.clearRect(0,0,W,H);
  warns.forEach(w=>{const k=1-(w.at-now)/420;x.strokeStyle="rgba(255,80,80,"+(.15+.45*k)+")";x.lineWidth=14;x.beginPath();x.moveTo(w.sx,w.sy);x.lineTo(w.sx+w.dx*600,w.sy+w.dy*600);x.stroke();});
  shots.forEach(s=>{x.save();x.translate(s.x,s.y);x.rotate(Math.atan2(s.vy,s.vx));
   const g=x.createLinearGradient(-30,0,s.r,0);g.addColorStop(0,"rgba(150,60,255,0)");g.addColorStop(1,"#c88bff");
   x.fillStyle=g;x.beginPath();x.ellipse(-10,0,22,s.r,0,0,Math.PI*2);x.fill();
   x.fillStyle="#f3e2ff";x.beginPath();x.arc(0,0,s.r*.7,0,Math.PI*2);x.fill();x.restore();});
  x.fillStyle="#0ac8b9";x.shadowColor="#0ac8b9";x.shadowBlur=12;x.beginPath();x.arc(me.x,me.y,me.r,0,Math.PI*2);x.fill();x.shadowBlur=0;
  const hit=shots.some(s=>Math.hypot(s.x-me.x,s.y-me.y)<s.r+me.r-3);
  if(hit){over=true;cleanup();status.textContent="💥 Hit!";later(()=>finish(false,"Rooted after "+el.toFixed(1)+" seconds. Should've built Mercs."),600);return;}
  if(el>=secs){over=true;cleanup();status.textContent="✨ Survived!";later(()=>finish(true,"You dodged everything for "+secs+" seconds. Faker who?"),500);return;}
  status.textContent="Survive: "+Math.ceil(secs-el)+"s";
  requestAnimationFrame(step);
 }
 x.fillStyle="#0ac8b9";x.beginPath();x.arc(me.x,me.y,me.r,0,Math.PI*2);x.fill();
}

/* Lightning Round (WarioWare style): 3 random microgames back to back, about 4 seconds each.
   Win at least 2 of the 3. Each microgame gets an area element and calls end(true/false) once. */
const MICRO={
 /* Last hit: the minion's health drains; tap when it's under the gold line (your auto's damage). */
 lasthit(area,end,later){
  area.innerHTML='<div class="mg-mtitle">LAST HIT!</div><div class="mg-lh">'+minionMarkup("red")+'<div class="mg-bar"><i id="lhHp"></i><b style="left:22%"></b></div></div><button class="mg-smite" id="lhGo" type="button">Attack</button>';
  const hp=area.querySelector("#lhHp");let v=100,done=false;const speed=26+Math.random()*16,t0=performance.now();
  const f=now=>{if(done)return;v=100-(now-t0)/1000*speed;hp.style.width=Math.max(0,v)+"%";hp.classList.toggle("low",v<=22);
   if(v<=0){done=true;end(false,"The enemy took your last hit");return;}requestAnimationFrame(f);};requestAnimationFrame(f);
  area.querySelector("#lhGo").onclick=()=>{if(done)return;done=true;end(v<=22,v<=22?"Gold secured +21":"Too early, it survived");};
 },
 /* Spell check: press (or tap) the 3 keys shown, in order. */
 keys(area,end){
  const K=["Q","W","E","R","D","F"],seq=[0,1,2].map(()=>K[Math.floor(Math.random()*K.length)]);let i=0,done=false;
  area.innerHTML='<div class="mg-mtitle">COMBO!</div><div class="mg-seq">'+seq.map((k,j)=>'<span data-j="'+j+'">'+k+'</span>').join("")+'</div><div class="mg-keys">'+K.map(k=>'<button type="button" data-k="'+k+'">'+k+'</button>').join("")+'</div>';
  const press=k=>{if(done)return;if(k===seq[i]){area.querySelector('[data-j="'+i+'"]').classList.add("ok");i++;if(i===3){done=true;off();end(true,"Combo landed");}}
   else{done=true;off();area.querySelector('[data-j="'+i+'"]').classList.add("bad");end(false,"Wrong key, you flashed into a wall");}};
  const kd=e=>{const k=e.key.toUpperCase();if(K.includes(k)){e.preventDefault();press(k);}};
  const off=()=>removeEventListener("keydown",kd);addEventListener("keydown",kd);
  area.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>press(b.dataset.k));
  return off;
 },
 /* Find it: tap the named item among 9 icons. */
 find(area,end){
  const items=Object.values((typeof riotAssets!=="undefined"&&riotAssets.items)||{}).filter(x=>x.gold&&x.gold.purchasable&&x.maps&&x.maps["11"]&&x.image&&x.gold.total>=2000);
  const uniq=[...new Map(items.map(x=>[x.name,x])).values()].sort(()=>Math.random()-.5).slice(0,9);
  if(uniq.length<9)return MICRO.mash(area,end);
  const want=uniq[Math.floor(Math.random()*9)];let done=false;
  area.innerHTML='<div class="mg-mtitle">FIND IT!</div><div class="mg-want">'+want.name+'</div><div class="mg-find">'+uniq.map((x,j)=>'<button type="button" data-j="'+j+'"><img src="'+ddragonRoot+riotAssets.version+'/img/item/'+x.image.full+'" alt=""></button>').join("")+'</div>';
  area.querySelectorAll("[data-j]").forEach(b=>b.onclick=()=>{if(done)return;done=true;const ok=uniq[+b.dataset.j]===want;b.classList.add(ok?"ok":"bad");end(ok,ok?"Bought it":"That's not "+want.name);});
 },
 /* Hook dodge: a hook flies down one of 3 lanes; tap a lane to step into it before it lands. */
 hook(area,end,later){
  const lane=Math.floor(Math.random()*3);let me=1,done=false;
  area.innerHTML='<div class="mg-mtitle">DODGE!</div><div class="mg-lanes">'+[0,1,2].map(i=>'<button type="button" data-l="'+i+'"><span class="mg-hook" style="display:none">🪝</span><span class="mg-me" style="display:none">🧍</span></button>').join("")+'</div>';
  const ls=[...area.querySelectorAll("[data-l]")],draw=()=>ls.forEach((b,i)=>{b.querySelector(".mg-me").style.display=i===me?"":"none";});
  draw();ls.forEach(b=>b.onclick=()=>{if(!done){me=+b.dataset.l;draw();}});
  later(()=>{ls[lane].classList.add("warn");},500);
  later(()=>{if(done)return;done=true;const h=ls[lane].querySelector(".mg-hook");h.style.display="";h.classList.add("fly");end(me!==lane,me!==lane?"Hook dodged":"Hooked! Should've sidestepped");},2000);
 },
 /* Mash: tap 14 times to take down the tower plates. */
 mash(area,end){
  let n=0,done=false;const goal=14;
  area.innerHTML='<div class="mg-mtitle">MASH!</div><div class="mg-bar"><i id="mhHp" style="width:100%"></i><span id="mhTx">Tower plates</span></div><button class="mg-smite" id="mhGo" type="button">Hit the tower</button>';
  const hp=area.querySelector("#mhHp");
  const hit=()=>{if(done)return;n++;hp.style.width=Math.max(0,100-n/goal*100)+"%";if(n>=goal){done=true;off();end(true,"Plates taken");}};
  const kd=e=>{if(e.key===" "){e.preventDefault();hit();}};const off=()=>removeEventListener("keydown",kd);addEventListener("keydown",kd);
  area.querySelector("#mhGo").onpointerdown=e=>{e.preventDefault();hit();};
  return off;
 },
 /* Count: minions flash for a moment, then pick how many there were. */
 count(area,end,later){
  const n=4+Math.floor(Math.random()*6),decoys=1+Math.floor(Math.random()*4);let done=false;
  area.innerHTML='<div class="mg-mtitle">COUNT THE RED!</div><div class="mg-arena mg-count" style="height:160px;width:100%;max-width:330px"></div><div class="mg-choices" style="grid-template-columns:repeat(4,1fr)"></div>';
  const ar=area.querySelector(".mg-count"),ch=area.querySelector(".mg-choices");
  /* One minion per random cell of a 6x3 grid, so they never overlap. Blue ones are decoys. */
  const cells=[...Array(18).keys()].sort(()=>Math.random()-.5).slice(0,n+decoys);
  for(const [i,c] of cells.entries()){const m=document.createElement("span");m.innerHTML=minionMarkup(i<n?"red":"blue");m.className="mg-cm";m.style.left="calc("+((c%6)*16.6+1+Math.random()*3)+"%)";m.style.top=(Math.floor(c/6)*50+4+Math.random()*6)+"px";ar.appendChild(m);}
  later(()=>{ar.innerHTML='<div class="mg-sub" style="padding-top:60px">How many RED minions?</div>';
   const opts=[...new Set([n,n-1,n+1,n+2].filter(x=>x>0))].sort(()=>Math.random()-.5);
   ch.innerHTML=opts.map(o=>'<button type="button" data-o="'+o+'">'+o+'</button>').join("");
   ch.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{if(done)return;done=true;const ok=+b.dataset.o===n;b.classList.add(ok?"right":"wrong");end(ok,ok?"Wave counted":"There were "+n+" red");});},800);
 },
 /* Don't tilt: the enemy spams ? pings and "stfu idiot" is typed and ready to send.
    Touch nothing (no clicks, no keys) until time runs out. */
 tilt(area,end,later){
  let done=false;
  area.innerHTML='<div class="mg-mtitle">DON\'T TILT!</div><div class="mg-tilt"><div class="mg-pings"></div>'+
   '<div class="mg-chat"><span class="mg-chatlog">[All] Enemy Yasuo: ??? <br>[All] Enemy Yasuo: gg ez jg diff</span><div class="mg-chatrow"><span class="mg-chatin">stfu idiot|</span><button type="button" class="mg-send">Enter ↵ Send</button></div></div></div>';
  const pings=area.querySelector(".mg-pings");
  const lose=e=>{if(done)return;if(e&&e.type==="keydown")e.preventDefault();done=true;off();end(false,"You sent it. Muted and tilted");};
  const kd=e=>lose(e);
  const off=()=>{removeEventListener("keydown",kd,true);area.removeEventListener("pointerdown",lose);};
  addEventListener("keydown",kd,true);area.addEventListener("pointerdown",lose);
  const spam=()=>{if(done)return;const p=document.createElement("span");p.className="mg-ping";p.textContent="❓";p.style.left=(5+Math.random()*85)+"%";p.style.top=(5+Math.random()*60)+"%";pings.appendChild(p);if(window.wheelClick)window.wheelClick(0.9);if(pings.children.length>14)pings.firstChild.remove();later(spam,90+Math.random()*130);};
  spam();
  return ()=>{if(!done){done=true;}off();};
 },
 /* Ward the bush: an enemy peeks out of one bush for a moment. Ward that bush. */
 ward(area,end,later){
  const spots=[[12,30],[42,18],[72,34],[24,70],[60,72],[86,66]],hide=Math.floor(Math.random()*spots.length);let done=false,shown=false;
  area.innerHTML='<div class="mg-mtitle">WARD IT!</div><div class="mg-map">'+spots.map(([x,y],i)=>'<button type="button" class="mg-bush" data-b="'+i+'" style="left:'+x+'%;top:'+y+'%">🌿<span class="mg-eye">👁️</span></button>').join("")+'</div>';
  const bushes=[...area.querySelectorAll("[data-b]")];
  later(()=>{bushes[hide].classList.add("peek");later(()=>{bushes[hide].classList.remove("peek");shown=true;},450);},300+Math.random()*500);
  bushes.forEach(b=>b.onclick=()=>{if(done||!shown)return;done=true;const ok=+b.dataset.b===hide;b.classList.add(ok?"ok":"bad");b.insertAdjacentHTML("beforeend",'<span class="mg-ward">🔦</span>');
   if(!ok)bushes[hide].classList.add("peek");end(ok,ok?"Warded. No more facechecks":"Wrong bush. You got collapsed on");});
 },
 /* Flash over the wall: click inside your Flash range, on the far side of the wall. */
 flash(area,end){
  const W=320,H=170,cx=50,cy=85,range=150,wx=95+Math.floor(Math.random()*35),ww=26+Math.floor(Math.random()*30);let done=false;
  area.innerHTML='<div class="mg-mtitle">FLASH!</div><div class="mg-flashmap" style="width:'+W+'px;height:'+H+'px">'+
   '<div class="mg-range" style="left:'+(cx-range)+'px;top:'+(cy-range)+'px;width:'+range*2+'px;height:'+range*2+'px"></div>'+
   '<div class="mg-wall" style="left:'+wx+'px;width:'+ww+'px"></div><span class="mg-you" style="left:'+cx+'px;top:'+cy+'px">🧍</span><span class="mg-chaser">👹</span></div><div class="mg-sub">Click where to Flash. Get over the wall!</div>';
  const map=area.querySelector(".mg-flashmap");
  map.onpointerdown=e=>{if(done)return;done=true;const r=map.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
   const far=Math.hypot(x-cx,y-cy)>range,inWall=x>=wx-6&&x<=wx+ww+6,over=x>wx+ww+6;
   const you=area.querySelector(".mg-you"),d=Math.min(1,range/Math.max(1,Math.hypot(x-cx,y-cy)));
   you.style.left=(cx+(x-cx)*(far?d:1))+"px";you.style.top=(cy+(y-cy)*(far?d:1))+"px";
   const ok=over&&!far;end(ok,ok?"Flashed the wall. Clean escape":inWall?"Flashed into the wall 💀":far?"Out of Flash range":"Didn't make it over");};
 },
 /* Who's that champion: a blurred, zoomed-in icon that slowly sharpens. Pick the name. */
 who(area,end){
  const champs=Object.values((typeof riotAssets!=="undefined"&&riotAssets.champions)||{}).filter(c=>c.image&&c.name);
  if(champs.length<4)return MICRO.count(area,end,(fn,ms)=>setTimeout(fn,ms));
  const opts=champs.sort(()=>Math.random()-.5).slice(0,3),ans=opts[Math.floor(Math.random()*3)];let done=false;
  area.innerHTML='<div class="mg-mtitle">WHO\'S THAT?</div><div class="mg-who"><img src="'+ddragonRoot+riotAssets.version+'/img/champion/'+ans.image.full+'" alt=""></div>'+
   '<div class="mg-choices" style="grid-template-columns:1fr">'+opts.map(c=>'<button type="button" data-c="'+c.id+'">'+c.name+'</button>').join("")+'</div>';
  area.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{if(done)return;done=true;const ok=b.dataset.c===ans.id;b.classList.add(ok?"right":"wrong");
   area.querySelector(".mg-who img").style.filter="none";end(ok,ok?"It was "+ans.name:"That was "+ans.name);});
 }
};
const MICRO_TIME={lasthit:4.5,keys:3.5,find:4,hook:2.3,mash:4,count:3.2,tilt:3.5,ward:3.2,flash:3,who:3.5};
/* Microgames you win by running out the clock instead of losing. */
const MICRO_TIMEOUT_WIN={tilt:"Stayed calm. Report and move on"};
function gauntlet(forced){
 const order=Array.isArray(forced)?forced:Object.keys(MICRO).sort(()=>Math.random()-.5).slice(0,3);let round=0,wins=0;const log=[];
 frame(stakes.hard?"Reroll Rumble":"Minigame","Lightning Round"+(stakes.hard?" · Hard":""),stakes.hard?"3 faster microgames. Win all 3!":"3 microgames, back to back. Win 2 of 3!",'<div class="mg-status" id="mgStatus"></div><div class="mg-timer"><i id="mgBar"></i></div><div class="mg-micro" id="mgMicro"></div>');
 const status=card.querySelector("#mgStatus"),area=card.querySelector("#mgMicro"),bar=card.querySelector("#mgBar");
 /* Hard mode (Reroll Rumble): win all 3, and every microgame is 20% faster. */
 const need=stakes.hard?3:2,speed=stakes.hard?.8:1;
 function next(){
  if(round===3||wins>=need||round-wins>3-need){
   const won=wins>=need;later(()=>finish(won,log.join(" · ")),300);return;}
  const name=order[round],secs=MICRO_TIME[name]*speed;round++;
  status.textContent="Round "+round+"/3 · "+"✅".repeat(wins)+"❌".repeat(round-1-wins);
  area.innerHTML='<div class="mg-ready">READY?</div>';
  bar.style.transition="none";bar.style.width="100%";
  later(()=>{
   let done=false,cleanup=null;
   const end=(ok,msg)=>{if(done)return;done=true;if(cleanup)cleanup();if(ok){wins++;if(window.wheelChime)window.wheelChime();}
    log.push((ok?"✅ ":"❌ ")+msg);area.insertAdjacentHTML("beforeend",'<div class="mg-flash '+(ok?"ok":"bad")+'">'+(ok?"NICE!":"MISS!")+'</div>');later(next,650);};
   cleanup=MICRO[name](area,end,later)||null;
   requestAnimationFrame(()=>requestAnimationFrame(()=>{bar.style.transition="width "+secs+"s linear";bar.style.width="0%";}));
   later(()=>MICRO_TIMEOUT_WIN[name]?end(true,MICRO_TIMEOUT_WIN[name]):end(false,"Too slow"),secs*1000);
  },350);
 }
 next();
}

/* ---- Quick games (about 3 to 8 seconds each) ---- */
/* A timer bar that drains over secs. */
function drain(secs){const bar=card.querySelector("#mgBar");if(!bar)return;bar.style.transition="width "+secs+"s linear";requestAnimationFrame(()=>requestAnimationFrame(()=>bar.style.width="0%"));}

/* Flash Reaction: wait for the gold, then tap. Tapping early loses. */
function reflex(){
 frame("Minigame","Flash Reaction","Tap (or press Space / F) the moment it turns gold. Too early and you lose.",
  '<button class="mg-react" id="mgReact" type="button">Wait for it...</button>');
 const b=card.querySelector("#mgReact");let state="wait",t0=0,over=false;
 const end=(won,msg)=>{if(over)return;over=true;removeEventListener("keydown",kd);later(()=>finish(won,msg),550);};
 const tap=()=>{
  if(over)return;
  if(state==="wait"){b.className="mg-react bad";b.textContent="Too early!";end(false,"You flashed before the fight even started.");return;}
  const ms=Math.round(performance.now()-t0),ok=ms<=520;
  b.className="mg-react "+(ok?"ok":"bad");b.textContent=ms+" ms";
  end(ok,ok?"Flashed in "+ms+" ms. Clean.":ms+" ms. The Blitzcrank hook already landed.");
 };
 const kd=e=>{if([" ","f","F"].includes(e.key)){e.preventDefault();tap();}};
 addEventListener("keydown",kd);b.onpointerdown=e=>{e.preventDefault();tap();};
 later(()=>{if(over)return;state="go";t0=performance.now();b.className="mg-react go";b.textContent="⚡ FLASH!";
  later(()=>{if(!over){b.className="mg-react bad";b.textContent="Too slow";end(false,"Too slow. You got hooked.");}},900);},1000+Math.random()*1800);
}

/* Recall: hold the button to recall. Let go whenever an enemy shows up, or you get caught. */
function recall(){
 const need=2.6,secs=7;
 frame("Minigame","Safe Recall","Hold to recall ("+need+"s). Let go when an enemy shows up, then hold again.",
  '<div class="mg-timer"><i id="mgBar"></i></div><div class="mg-recall" id="mgRc"><span class="mg-enemy" id="mgEn">👹</span><div class="mg-bar"><i id="mgRcBar" style="width:0%"></i><span id="mgRcTx">Recall</span></div></div><button class="mg-smite" id="mgHold" type="button">Hold to recall (B)</button>');
 drain(secs);
 const btn=card.querySelector("#mgHold"),fill=card.querySelector("#mgRcBar"),en=card.querySelector("#mgEn"),tx=card.querySelector("#mgRcTx");
 let holding=false,prog=0,enemy=false,enemyAt=0,over=false,last=performance.now();
 const end=(won,msg)=>{if(over)return;over=true;cleanup();later(()=>finish(won,msg),550);};
 const down=e=>{if(e)e.preventDefault();if(!over)holding=true;},up=()=>{holding=false;};
 const kd=e=>{if(e.key==="b"||e.key==="B"||e.key===" "){e.preventDefault();down();}},ku=e=>{if(e.key==="b"||e.key==="B"||e.key===" ")up();};
 btn.addEventListener("pointerdown",down);addEventListener("pointerup",up);addEventListener("pointercancel",up);addEventListener("keydown",kd);addEventListener("keyup",ku);
 const cleanup=()=>{removeEventListener("pointerup",up);removeEventListener("pointercancel",up);removeEventListener("keydown",kd);removeEventListener("keyup",ku);};
 /* One or two enemy peeks, timed so you're usually mid-recall. */
 const peeks=[700+Math.random()*900];if(Math.random()<.6)peeks.push(peeks[0]+1500+Math.random()*900);
 peeks.forEach(t=>later(()=>{if(over)return;enemy=true;enemyAt=performance.now();en.classList.add("on");later(()=>{enemy=false;en.classList.remove("on");},850);},t));
 (function f(now){
  if(over)return;const dt=(now-last)/1000;last=now;
  if(holding){
   if(enemy&&now-enemyAt>320){fill.classList.add("low");tx.textContent="Caught!";end(false,"You kept channeling with an enemy in your face.");return;}
   prog+=dt;
  }else if(prog>0&&prog<need)prog=0;
  fill.style.width=Math.min(100,prog/need*100)+"%";tx.textContent=holding?"Recalling...":prog?"Recall":"Recall";
  if(prog>=need){tx.textContent="Home!";end(true,"Recalled safely. Time to shop.");return;}
  requestAnimationFrame(f);
 })(last);
 later(()=>end(false,"Took too long. The wave crashed into your tower."),secs*1000);
}

/* Ping Memory: watch a sequence of pings, then repeat it. */
function memory(){
 const P=[["❓","Missing"],["⚠️","Danger"],["👣","On my way"],["🛡️","Assist"]],seq=[0,1,2,3].map(()=>Math.floor(Math.random()*4));
 frame("Minigame","Ping Memory","Watch the 4 pings, then repeat them in order.",
  '<div class="mg-status" id="mgStatus">Watch...</div><div class="mg-pinggrid">'+P.map((p,i)=>'<button type="button" data-p="'+i+'" disabled>'+p[0]+'<small>'+p[1]+'</small></button>').join("")+'</div>');
 const bs=[...card.querySelectorAll("[data-p]")],st=card.querySelector("#mgStatus");let i=0,over=false;
 seq.forEach((p,k)=>{later(()=>{bs[p].classList.add("lit");if(window.wheelClick)window.wheelClick(.6);},300+k*520);later(()=>bs[p].classList.remove("lit"),300+k*520+340);});
 later(()=>{st.textContent="Your turn!";bs.forEach(b=>b.disabled=false);
  later(()=>{if(!over){over=true;finish(false,"Too slow. Your team pinged without you.");}},5000);},300+seq.length*520);
 bs.forEach(b=>b.onclick=()=>{
  if(over)return;const p=+b.dataset.p;b.classList.add("lit");setTimeout(()=>b.classList.remove("lit"),150);
  if(p!==seq[i]){over=true;b.classList.add("bad");later(()=>finish(false,"Wrong ping. It was "+seq.map(x=>P[x][0]).join(" ")),600);return;}
  i++;if(i===seq.length){over=true;st.textContent="✅ Perfect";later(()=>finish(true,"Pings memorised. Shotcaller."),450);}
 });
}

/* Champion Titles: who is "the Nine-Tailed Fox"? */
function title(){
 const champs=Object.values((typeof riotAssets!=="undefined"&&riotAssets.champions)||{}).filter(c=>c.title&&c.name);
 if(champs.length<4)return reflex();
 const opts=champs.slice().sort(()=>Math.random()-.5).slice(0,4),ans=opts[Math.floor(Math.random()*4)],secs=7;
 const t=ans.title.charAt(0).toUpperCase()+ans.title.slice(1);
 frame("Minigame","Champion Titles","Who is…",
  '<div class="mg-timer"><i id="mgBar"></i></div><div class="mg-title">“'+t+'”</div><div class="mg-choices mg-tchoices">'+opts.map(c=>'<button type="button" data-c="'+c.id+'">'+(c.image?'<img src="'+ddragonRoot+riotAssets.version+'/img/champion/'+c.image.full+'" alt="">':'')+c.name+'</button>').join("")+'</div>');
 drain(secs);let done=false;const right=()=>card.querySelector('[data-c="'+ans.id+'"]');
 later(()=>{if(done)return;done=true;right().classList.add("right");later(()=>finish(false,"Time's up! "+ans.name+" is "+ans.title+"."),700);},secs*1000);
 card.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{if(done)return;done=true;const ok=b.dataset.c===ans.id;b.classList.add(ok?"right":"wrong");if(!ok)right().classList.add("right");
  later(()=>finish(ok,ans.name+", "+ans.title+"."),600);});
}

/* Which Costs More: 3 quick item pairs. Get all 3 right. */
function pricey(){
 const items=Object.values((typeof riotAssets!=="undefined"&&riotAssets.items)||{}).filter(x=>x.gold&&x.gold.purchasable&&x.maps&&x.maps["11"]&&x.image&&x.gold.total>=700&&x.inStore!==false&&!x.requiredChampion);
 const uniq=[...new Map(items.map(x=>[x.name,x])).values()];
 if(uniq.length<10)return memory();
 const pairs=[];let guard=0;
 while(pairs.length<3&&guard++<200){const a=uniq[Math.floor(Math.random()*uniq.length)],b=uniq[Math.floor(Math.random()*uniq.length)];
  if(a!==b&&Math.abs(a.gold.total-b.gold.total)>=300&&!pairs.some(p=>p.includes(a)||p.includes(b)))pairs.push([a,b]);}
 if(pairs.length<3)return memory();
 const secs=9;let round=0,over=false;
 frame("Minigame","Which Costs More?","Tap the pricier item. 3 in a row, "+secs+" seconds.",
  '<div class="mg-timer"><i id="mgBar"></i></div><div class="mg-status" id="mgStatus"></div><div class="mg-pair" id="mgPair"></div>');
 drain(secs);
 const box=card.querySelector("#mgPair"),st=card.querySelector("#mgStatus");
 const show=()=>{const [a,b]=pairs[round];st.textContent="Round "+(round+1)+"/3";
  box.innerHTML=[a,b].map((x,j)=>'<button type="button" data-j="'+j+'"><img src="'+ddragonRoot+riotAssets.version+'/img/item/'+x.image.full+'" alt=""><span>'+x.name+'</span><b></b></button>').join("");
  box.querySelectorAll("[data-j]").forEach(btn=>btn.onclick=()=>{
   if(over)return;const pick=pairs[round][+btn.dataset.j],other=pairs[round][1-btn.dataset.j],ok=pick.gold.total>other.gold.total;
   box.querySelectorAll("[data-j]").forEach((el,j)=>el.querySelector("b").textContent=pairs[round][j].gold.total+"g");
   btn.classList.add(ok?"right":"wrong");
   if(!ok){over=true;later(()=>finish(false,other.name+" costs "+other.gold.total+"g, "+pick.name+" only "+pick.gold.total+"g."),800);return;}
   round++;if(round===3){over=true;later(()=>finish(true,"3 for 3. You know your shop."),500);}else{over=true;later(()=>{over=false;show();},450);}
  });};
 show();
 later(()=>{if(!over){over=true;finish(false,"Time's up. Still browsing the shop.");}},secs*1000);
}

const GAMES=[rps,ttt,chess,arcade,smite,quiz,dodge,gauntlet,reflex,recall,memory,title,pricey];
const GAME_NAMES=["rps","ttt","chess","arcade","smite","quiz","dodge","gauntlet","reflex","recall","memory","title","pricey"];
window._mgGauntlet=gauntlet;
window.openMinigame=function(done,which,stake){
 if(overlay)overlay.remove();
 clearTimers();doneCb=done;stakes=stake||{win:"",lose:""};
 if(typeof which==="string")which=GAME_NAMES.indexOf(which);
 overlay=document.createElement("div");overlay.className="mg-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");
 card=document.createElement("div");card.className="mg-card";overlay.appendChild(card);document.body.appendChild(overlay);
 currentGame=GAMES[which]||GAMES[Math.floor(Math.random()*GAMES.length)];
 currentGame();
};

/* Friend picker shown after winning a "pass it on" game. */
function pickFriend(names,rule,cb){
 if(overlay)overlay.remove();
 overlay=document.createElement("div");overlay.className="mg-overlay";
 card=document.createElement("div");card.className="mg-card";overlay.appendChild(card);document.body.appendChild(overlay);
 const on=(window.squadOnline?window.squadOnline():[]).map(id=>playerNames[id]);
 card.innerHTML='<div class="mg-kicker">Pass it on</div><h2>Who takes your rule?</h2><div class="mg-rule">📜 '+rule+'</div><div class="mg-friends">'+names.map(n=>'<button class="btn" data-f="'+n+'">'+(on.includes(n)?'🟢 ':'')+n+'</button>').join("")+'</div>'+
  (window.squadInRoom&&window.squadInRoom()?'<p class="mg-sub" style="margin-top:10px">🟢 = in your room. The rule pops up on their screen.</p>':'');
 card.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{overlay.remove();overlay=null;cb(b.dataset.f);});
}

/* Rules Wheel twist. After the wheel lands on a rule there's a RULE_GAME_CHANCE (75%) chance of a twist:
   - Pass it on (20% of twists, hard/short games): win = give the rule to a friend, lose = keep it.
   - Double trouble (80% of twists, other games): win = only this rule, lose = a slot reel adds a second rule. */
const RULE_GAME_CHANCE=0.75;
const PASS_GAMES=["smite","dodge","quiz","gauntlet","reflex","recall","pricey"],DOUBLE_GAMES=["rps","ttt","chess","arcade","gauntlet","memory","title","reflex","recall"];
function modal(html){
 if(overlay)overlay.remove();
 overlay=document.createElement("div");overlay.className="mg-overlay";
 card=document.createElement("div");card.className="mg-card";overlay.appendChild(card);document.body.appendChild(overlay);
 card.innerHTML=html;return card;
}
function closeModal(){if(overlay){overlay.remove();overlay=null;}}
function announce(pass,rule,go){
 modal('<div class="mg-announce '+(pass?'pass':'double')+'"><div class="mg-kicker">Twist!</div><h2>'+(pass?'🎯 Pass it on!':'⚠️ Double trouble!')+'</h2>'+
  '<div class="mg-rule">📜 '+rule+'</div><p class="mg-sub">'+(pass?'Win this challenge and you can give your rule to a friend.':'Lose this game and you get a second rule on top.')+'</p>'+
  '<button class="btn" id="mgGo" type="button">Let\'s go</button></div>');
 let went=false;const start=()=>{if(went)return;went=true;go();};
 card.querySelector("#mgGo").onclick=start;setTimeout(start,1800);
}
/* Slot reel: a front-facing reel under your first rule that scrolls to the second rule. */
function slotReel(first,options,cb){
 const pick=options[Math.floor(Math.random()*options.length)];
 const strip=[];for(let i=0;i<34;i++)strip.push(options[Math.floor(Math.random()*options.length)]);strip.push(pick,options[0]);
 modal('<div class="mg-kicker">Double trouble</div><h2>Second rule incoming...</h2><div class="mg-rule">📜 Rule 1: '+first+'</div>'+
  '<div class="mg-reel"><div class="mg-reel-strip">'+strip.map(r=>'<div>'+r+'</div>').join("")+'</div><i></i></div>'+
  '<div class="mg-status" id="mgStatus">&nbsp;</div><button class="btn hidden" id="mgDone" type="button">Got it</button>');
 const el=card.querySelector(".mg-reel-strip"),rowH=56,target=(strip.length-2)*rowH;
 const dur=3200,t0=performance.now();let lastRow=-1;
 (function f(now){
  const k=Math.min(1,(now-t0)/dur),ease=1-Math.pow(1-k,4),y=target*ease;
  el.style.transform="translateY("+(-y)+"px)";
  const row=Math.floor(y/rowH);if(row!==lastRow){lastRow=row;if(window.wheelClick)window.wheelClick(1-k);}
  if(k<1)requestAnimationFrame(f);
  else{if(window.wheelChime)window.wheelChime();card.querySelector(".mg-reel").classList.add("hit");
   card.querySelector("#mgStatus").textContent="📜 Rule 2: "+pick;const b=card.querySelector("#mgDone");b.classList.remove("hidden");let shut=false;const done=()=>{if(shut)return;shut=true;closeModal();cb(pick);};b.onclick=done;setTimeout(done,2200);}
 })(t0);
}
const baseHandleResult=window.handleResult;
window.handleResult=function(label){
 const title=document.getElementById("flowTitle"),result=document.getElementById("activeWheelResult");
 if(!title||title.textContent!=="Rules Wheel"||Math.random()>=RULE_GAME_CHANCE)return baseHandleResult.apply(this,arguments);
 const pass=Math.random()<0.2; // 80% Double trouble, 20% Pass it on
 /* The twist decides the rule, so no spinning the Rules Wheel again. */
 document.getElementById("spinActiveWheel").classList.add("hidden");
 /* Friends = the players you aren't */
 const friends=Object.keys(playerNames).filter(p=>p!==currentPlayer).map(p=>playerNames[p]);
 const pool=pass?PASS_GAMES:DOUBLE_GAMES,game=pool[Math.floor(Math.random()*pool.length)];
 const stake=pass?{rule:label,win:"Win: give this rule to a friend",lose:"Lose: you keep it"}
                 :{rule:label,win:"Win: only this rule",lose:"Lose: a second rule gets added"};
 stake.allowRetry=true;
 result.textContent="📜 Your rule: "+label;
 setTimeout(()=>announce(pass,label,()=>openMinigame(won=>{
  if(pass){
   if(won)pickFriend(friends,label,name=>{result.textContent="📜 "+label+" → passed to "+name+"! You're free this game.";if(window.squadPass)window.squadPass(name,label);});
   else result.textContent="📜 Your rule: "+label+" (you keep it)";
  }else if(won)result.textContent="📜 Your rule: "+label+" (only one!)";
  else{
   const others=(typeof rulesForPlayer==="function"?rulesForPlayer():[]).filter(r=>r!==label);
   slotReel(label,others,second=>{result.textContent="📜 Your rules: "+label+" + "+second;if(window.squadPost)window.squadPost("lost Double trouble, second rule: "+second,"Rules Wheel");if(window.squadStep)window.squadStep("Double trouble",second);});
  }
 },game,stake)),900);
};
})();
