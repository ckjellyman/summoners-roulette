(function(){
/* Minigames: a quick random game that pops up from the Main Wheel's "Minigame" slice.
   openMinigame(done) shows one random game and calls done(true) on a win, done(false) on a loss.
   Games: Rock Paper Scissors, Tic Tac Toe, Mate in One, Minion Smash. */
const css=`
.mg-overlay{position:fixed;inset:0;z-index:1100;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.8);backdrop-filter:blur(5px)}
.mg-card{width:min(100%,460px);max-height:94vh;overflow:auto;padding:22px 20px;text-align:center;background:linear-gradient(155deg,#17243a,#09111e);border:2px solid #c8aa6e;border-radius:14px;box-shadow:0 0 35px rgba(10,200,185,.3),0 20px 60px #000b;color:#f0e6d2;animation:surprisePop .35s cubic-bezier(.2,.9,.3,1.25)}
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
.mg-target.red{background:radial-gradient(circle,#c0414a,#5a1218);box-shadow:0 0 14px #ff5a5a}
@keyframes mgPop{from{transform:scale(.3)}to{transform:scale(1)}}
.mg-result h3{font:700 1.6rem Georgia,serif;margin:8px 0}
.mg-result .win{color:#4fd18b}.mg-result .lose{color:#ff7a7a}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

let overlay,card,doneCb,timers=[];
function later(fn,ms){const t=setTimeout(fn,ms);timers.push(t);return t;}
function clearTimers(){timers.forEach(clearTimeout);timers=[];}
function frame(kicker,title,sub,body){
 card.innerHTML='<div class="mg-kicker">'+kicker+'</div><h2>'+title+'</h2><p class="mg-sub">'+sub+'</p>'+body;
}
function finish(won,msg){
 clearTimers();
 const what=won?"You win: you pick your own champion this game.":"You lose: spin the Rules Wheel for an extra rule.";
 card.innerHTML='<div class="mg-result"><div class="mg-kicker">Minigame over</div><h3 class="'+(won?'win':'lose')+'">'+(won?'🏆 Victory!':'💀 Defeat!')+'</h3><p class="mg-sub">'+msg+'</p><p><b>'+what+'</b></p><button class="btn" id="mgContinue" type="button">Continue</button></div>';
 card.querySelector("#mgContinue").onclick=()=>{overlay.remove();overlay=null;const cb=doneCb;doneCb=null;if(cb)cb(won);};
}

/* Rock Paper Scissors: first to 2 wins */
function rps(){
 const icons={rock:"🪨",paper:"📄",scissors:"✂️"},beats={rock:"scissors",paper:"rock",scissors:"paper"};
 let me=0,cpu=0;
 frame("Minigame","Rock Paper Scissors","First to 2 wins. Ties don't count.",
  '<div class="mg-row">'+Object.keys(icons).map(k=>'<button class="mg-big" data-p="'+k+'" title="'+k+'">'+icons[k]+'</button>').join("")+'</div><div class="mg-status" id="mgStatus">Pick one!</div><div class="mg-score" id="mgScore">You 0 · 0 Bot</div>');
 let locked=false;
 card.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{
  if(locked)return;
  const p=b.dataset.p,c=Object.keys(icons)[Math.floor(Math.random()*3)];
  let txt=icons[p]+" vs "+icons[c]+" · ";
  if(p===c)txt+="Tie!";else if(beats[p]===c){me++;txt+="You take it!";}else{cpu++;txt+="Bot takes it!";}
  card.querySelector("#mgStatus").textContent=txt;card.querySelector("#mgScore").textContent="You "+me+" · "+cpu+" Bot";
  if(me===2||cpu===2){locked=true;later(()=>finish(me===2,"Final score: you "+me+", bot "+cpu+"."),900);}
 });
}

/* Tic Tac Toe vs a bot that wins/blocks when it can but otherwise plays loosely. A draw gets one rematch, then counts as a loss. */
function ttt(rematch){
 const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 const b=Array(9).fill("");let over=false;
 frame("Minigame","Tic Tac Toe","You're X and you go first. Beat the bot."+(rematch?" (Rematch: a draw now counts as a loss.)":""),
  '<div class="mg-ttt">'+b.map((_,i)=>'<button data-i="'+i+'"></button>').join("")+'</div><div class="mg-status" id="mgStatus">Your move.</div>');
 const cells=[...card.querySelectorAll("[data-i]")];
 const winner=()=>{for(const [a,c,d] of L)if(b[a]&&b[a]===b[c]&&b[a]===b[d])return b[a];return b.every(Boolean)?"draw":null;};
 const find=s=>{for(const l of L){const v=l.map(i=>b[i]);if(v.filter(x=>x===s).length===2&&v.includes(""))return l[v.indexOf("")];}return -1;};
 const draw=()=>cells.forEach((c,i)=>{c.textContent=b[i];c.className=b[i]?b[i].toLowerCase():"";});
 const check=()=>{const w=winner();if(!w)return false;over=true;draw();
  if(w==="X")later(()=>finish(true,"Three in a row. The bot is in shambles."),700);
  else if(w==="O")later(()=>finish(false,"The bot got three in a row."),700);
  else if(!rematch){card.querySelector("#mgStatus").textContent="Draw! One rematch...";later(()=>ttt(true),1100);}
  else later(()=>finish(false,"Another draw. Draws count as a loss in the rematch."),700);
  return true;};
 cells.forEach(c=>c.onclick=()=>{
  const i=+c.dataset.i;if(over||b[i])return;
  b[i]="X";draw();if(check())return;
  card.querySelector("#mgStatus").textContent="Bot is thinking...";over=true;
  later(()=>{over=false;
   let m=find("O");if(m<0)m=find("X");
   if(m<0||Math.random()<0.2){const free=b.map((v,j)=>v?-1:j).filter(j=>j>=0);
    m=(b[4]===""&&Math.random()<0.5)?4:free[Math.floor(Math.random()*free.length)];}
   b[m]="O";draw();if(!check())card.querySelector("#mgStatus").textContent="Your move.";
  },450);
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
 const pz=PUZZLES[Math.floor(Math.random()*PUZZLES.length)],secs=20;
 let cells="";
 pz.fen.split("/").forEach((row,r)=>{let c=0;for(const ch of row){if(/\d/.test(ch)){for(let k=0;k<+ch;k++){cells+='<div class="'+((r+c)%2?"d":"l")+'"></div>';c++;}}else{cells+='<div class="'+((r+c)%2?"d":"l")+'"><span class="'+(ch===ch.toUpperCase()?"w":"b")+'">'+GLYPH[ch.toLowerCase()]+'</span></div>';c++;}}});
 const opts=pz.options.slice().sort(()=>Math.random()-.5);
 frame("Minigame","Mate in One","White to move. Find checkmate in "+secs+" seconds.",
  '<div class="mg-timer"><i id="mgBar"></i></div><div class="mg-board">'+cells+'</div><div class="mg-files">'+"abcdefgh".split("").map(f=>'<span>'+f+'</span>').join("")+'</div><div class="mg-choices">'+opts.map(o=>'<button data-m="'+o+'">'+o+'</button>').join("")+'</div>');
 const bar=card.querySelector("#mgBar");bar.style.transition="width "+secs+"s linear";requestAnimationFrame(()=>requestAnimationFrame(()=>bar.style.width="0%"));
 let done=false;
 later(()=>{if(done)return;done=true;card.querySelector('[data-m="'+pz.answer+'"]').classList.add("right");later(()=>finish(false,"Time's up! The mate was "+pz.answer+"#."),1200);},secs*1000);
 card.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{
  if(done)return;done=true;const ok=b.dataset.m===pz.answer;
  b.classList.add(ok?"right":"wrong");if(!ok)card.querySelector('[data-m="'+pz.answer+'"]').classList.add("right");
  later(()=>finish(ok,ok?pz.answer+"# is checkmate. Big brain.":"Not mate. The answer was "+pz.answer+"#."),1100);
 });
}

/* Minion Smash: hit 10 blue minions in 9 seconds. Each one only stays up briefly; red ones cost you a point. */
function arcade(){
 const goal=10,secs=9;let score=0,left=secs,over=false;
 frame("Minigame","Minion Smash","Smash "+goal+" blue minions in "+secs+" seconds. Red ones take a point away!",
  '<div class="mg-status" id="mgStatus">Score 0/'+goal+' · '+secs+'s</div><div class="mg-arena" id="mgArena"></div>');
 const arena=card.querySelector("#mgArena"),status=card.querySelector("#mgStatus");
 const upd=()=>status.textContent="Score "+score+"/"+goal+" · "+left+"s";
 function spawn(){
  if(over)return;
  const red=Math.random()<0.22,t=document.createElement("button");
  t.className="mg-target"+(red?" red":"");t.textContent=red?"💣":"👾";t.type="button";
  t.style.left=(10+Math.random()*80)+"%";t.style.top=(12+Math.random()*76)+"%";
  t.onpointerdown=e=>{e.preventDefault();if(over)return;t.remove();score=Math.max(0,score+(red?-1:1));upd();
   if(score>=goal){over=true;later(()=>finish(true,"Smashed "+goal+" minions with "+left+"s to spare."),500);}};
  arena.appendChild(t);
  later(()=>t.remove(),red?1100:850);
  later(spawn,380+Math.random()*260);
 }
 later(spawn,400);
 const tick=()=>{if(over)return;left--;upd();if(left<=0){over=true;arena.innerHTML="";later(()=>finish(false,"Only "+score+" of "+goal+" minions. Too slow!"),400);}else later(tick,1000);};
 later(tick,1000);
}

const GAMES=[rps,ttt,chess,arcade];
window.openMinigame=function(done,which){
 if(overlay)overlay.remove();
 clearTimers();doneCb=done;
 overlay=document.createElement("div");overlay.className="mg-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");
 card=document.createElement("div");card.className="mg-card";overlay.appendChild(card);document.body.appendChild(overlay);
 (GAMES[which]||GAMES[Math.floor(Math.random()*GAMES.length)])();
};
})();
