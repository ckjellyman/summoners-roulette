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
.mg-result h3{font:700 1.6rem Georgia,serif;margin:8px 0}
.mg-result .win{color:#4fd18b}.mg-result .lose{color:#ff7a7a}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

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
 card.querySelector("#mgContinue").onclick=()=>{overlay.remove();overlay=null;const cb=doneCb;doneCb=null;if(cb)cb(won);};
 /* Retry: spend one reroll and play the same game again (fresh puzzle/round), same stakes. */
 if(canRetry)card.querySelector("#mgRetry").onclick=()=>{
  sessions[currentPlayer].rerollsLeft--;
  if(typeof refreshSessionStatus==="function")refreshSessionStatus();
  clearTimers();currentGame();
 };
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

/* Smite the Baron: Baron's health drains as your team hits it. Smite when it's inside the
   gold zone. Too early and Smite won't kill it; too late and the enemy jungler steals it. */
function smite(){
 const max=9000,dmg=1200;let hp=max,over=false,started=false,rate=0;
 frame("Minigame","Smite the Baron","Smite deals "+dmg+" damage. Hit SMITE (or Space / D / F) when Baron is in the gold zone.",
  '<div class="mg-bar"><i id="mgHp" style="width:100%"></i><b style="left:'+(dmg/max*100)+'%"></b><span id="mgHpTxt">'+max+' / '+max+'</span></div><div class="mg-status" id="mgStatus">Get ready...</div><button class="mg-smite" id="mgSmite" type="button" disabled>SMITE</button>');
 const bar=card.querySelector("#mgHp"),txt=card.querySelector("#mgHpTxt"),status=card.querySelector("#mgStatus"),btn=card.querySelector("#mgSmite");
 function end(won,msg){if(over)return;over=true;btn.disabled=true;removeEventListener("keydown",key);later(()=>finish(won,msg),900);}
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
 later(()=>{started=true;btn.disabled=false;status.textContent="Wait for it...";rate=600;requestAnimationFrame(step);},900+Math.random()*900);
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
 const secs=12,icon=n=>{const a=typeof itemAsset==="function"&&itemAsset(n);return a?'<img src="'+a.url+'" alt="">':'';};
 frame("Minigame","Item Quiz","Which item builds into this? You have "+secs+" seconds.",
  '<div class="mg-timer"><i id="mgBar"></i></div><div class="mg-quiz-item">'+icon(q.item)+'<span>'+q.item+'</span></div><div class="mg-choices">'+q.options.map(o=>'<button data-m="'+o.replace(/"/g,"&quot;")+'">'+icon(o)+o+'</button>').join("")+'</div>');
 const bar=card.querySelector("#mgBar");bar.style.transition="width "+secs+"s linear";requestAnimationFrame(()=>requestAnimationFrame(()=>bar.style.width="0%"));
 let done=false;const right=()=>[...card.querySelectorAll("[data-m]")].find(b=>b.dataset.m===q.answer);
 later(()=>{if(done)return;done=true;right().classList.add("right");later(()=>finish(false,"Time's up! "+q.answer+" builds into "+q.item+"."),1200);},secs*1000);
 card.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{
  if(done)return;done=true;const ok=b.dataset.m===q.answer;
  b.classList.add(ok?"right":"wrong");if(!ok)right().classList.add("right");
  later(()=>finish(ok,ok?"Correct, "+q.answer+" builds into "+q.item+".":"Nope. "+q.answer+" builds into "+q.item+"."),1100);
 });
}

/* Skillshot Dodge: your champion follows your mouse or finger. Survive 8 seconds of skillshots. */
function dodge(){
 const secs=8,W=340,H=300;
 frame("Minigame","Skillshot Dodge","Move your mouse (or finger) in the box to dodge. Survive "+secs+" seconds!",
  '<div class="mg-status" id="mgStatus">Move into the box to start</div><canvas class="mg-dodge" id="mgDodge" width="'+W+'" height="'+H+'"></canvas>');
 const cv=card.querySelector("#mgDodge"),x=cv.getContext("2d"),status=card.querySelector("#mgStatus");
 const me={x:W/2,y:H/2,r:10};let shots=[],running=false,over=false,t0=0,last=0,nextShot=0;
 const move=e=>{const b=cv.getBoundingClientRect();me.x=Math.max(me.r,Math.min(W-me.r,(e.clientX-b.left)/b.width*W));me.y=Math.max(me.r,Math.min(H-me.r,(e.clientY-b.top)/b.height*H));
  if(!running&&!over){running=true;t0=performance.now();last=t0;nextShot=t0+600;requestAnimationFrame(step);}};
 cv.addEventListener("pointermove",move);cv.addEventListener("pointerdown",move);
 function spawn(){
  const side=Math.floor(Math.random()*4),pos=Math.random();
  const sx=side===0?-10:side===1?W+10:pos*W,sy=side===2?-10:side===3?H+10:pos*H;
  const tx=me.x+(Math.random()-.5)*40,ty=me.y+(Math.random()-.5)*40,d=Math.hypot(tx-sx,ty-sy)||1,sp=230+Math.random()*90;
  shots.push({x:sx,y:sy,vx:(tx-sx)/d*sp,vy:(ty-sy)/d*sp,r:8});
 }
 function step(now){
  if(over)return;
  const dt=(now-last)/1000;last=now;const el=(now-t0)/1000;
  if(now>=nextShot){spawn();if(el>4)spawn();nextShot=now+Math.max(260,620-el*45);}
  shots.forEach(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;});
  shots=shots.filter(s=>s.x>-40&&s.x<W+40&&s.y>-40&&s.y<H+40);
  x.clearRect(0,0,W,H);
  shots.forEach(s=>{x.save();x.translate(s.x,s.y);x.rotate(Math.atan2(s.vy,s.vx));
   const g=x.createLinearGradient(-30,0,s.r,0);g.addColorStop(0,"rgba(150,60,255,0)");g.addColorStop(1,"#c88bff");
   x.fillStyle=g;x.beginPath();x.ellipse(-10,0,22,s.r,0,0,Math.PI*2);x.fill();
   x.fillStyle="#f3e2ff";x.beginPath();x.arc(0,0,s.r*.7,0,Math.PI*2);x.fill();x.restore();});
  x.fillStyle="#0ac8b9";x.shadowColor="#0ac8b9";x.shadowBlur=12;x.beginPath();x.arc(me.x,me.y,me.r,0,Math.PI*2);x.fill();x.shadowBlur=0;
  const hit=shots.some(s=>Math.hypot(s.x-me.x,s.y-me.y)<s.r+me.r-2);
  if(hit){over=true;status.textContent="💥 Hit!";later(()=>finish(false,"Rooted after "+el.toFixed(1)+" seconds. Should've built Mercs."),800);return;}
  if(el>=secs){over=true;status.textContent="✨ Survived!";later(()=>finish(true,"You dodged everything for "+secs+" seconds. Faker who?"),700);return;}
  status.textContent="Survive: "+Math.ceil(secs-el)+"s";
  requestAnimationFrame(step);
 }
 x.fillStyle="#0ac8b9";x.beginPath();x.arc(me.x,me.y,me.r,0,Math.PI*2);x.fill();
}

const GAMES=[rps,ttt,chess,arcade,smite,quiz,dodge];
const GAME_NAMES=["rps","ttt","chess","arcade","smite","quiz","dodge"];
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
 card.innerHTML='<div class="mg-kicker">Pass it on</div><h2>Who takes your rule?</h2><div class="mg-rule">📜 '+rule+'</div><div class="mg-friends">'+names.map(n=>'<button class="btn" data-f="'+n+'">'+n+'</button>').join("")+'</div>';
 card.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{overlay.remove();overlay=null;cb(b.dataset.f);});
}

/* Rules Wheel twist. After the wheel lands on a rule there's a RULE_GAME_CHANCE chance of a twist:
   - Pass it on (hard/short games): win = give the rule to a friend, lose = keep it.
   - Double trouble (other games): win = only this rule, lose = a slot reel adds a second rule. */
const RULE_GAME_CHANCE=0.4;
const PASS_GAMES=["smite","dodge","quiz"],DOUBLE_GAMES=["rps","ttt","chess","arcade"];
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
 card.querySelector("#mgGo").onclick=go;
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
   card.querySelector("#mgStatus").textContent="📜 Rule 2: "+pick;const b=card.querySelector("#mgDone");b.classList.remove("hidden");b.onclick=()=>{closeModal();cb(pick);};}
 })(t0);
}
const baseHandleResult=window.handleResult;
window.handleResult=function(label){
 const title=document.getElementById("flowTitle"),result=document.getElementById("activeWheelResult");
 if(!title||title.textContent!=="Rules Wheel"||Math.random()>=RULE_GAME_CHANCE)return baseHandleResult.apply(this,arguments);
 const pass=Math.random()<0.5;
 /* Friends = the players you aren't */
 const friends=Object.keys(playerNames).filter(p=>p!==currentPlayer).map(p=>playerNames[p]);
 const pool=pass?PASS_GAMES:DOUBLE_GAMES,game=pool[Math.floor(Math.random()*pool.length)];
 const stake=pass?{rule:label,win:"Win: give this rule to a friend",lose:"Lose: you keep it"}
                 :{rule:label,win:"Win: only this rule",lose:"Lose: a second rule gets added"};
 stake.allowRetry=true;
 result.textContent="📜 Your rule: "+label;
 setTimeout(()=>announce(pass,label,()=>openMinigame(won=>{
  if(pass){
   if(won)pickFriend(friends,label,name=>{result.textContent="📜 "+label+" → passed to "+name+"! You're free this game.";});
   else result.textContent="📜 Your rule: "+label+" (you keep it)";
  }else if(won)result.textContent="📜 Your rule: "+label+" (only one!)";
  else{
   const others=(typeof rulesForPlayer==="function"?rulesForPlayer():[]).filter(r=>r!==label);
   slotReel(label,others,second=>{result.textContent="📜 Your rules: "+label+" + "+second;});
  }
 },game,stake)),1300);
};
})();
