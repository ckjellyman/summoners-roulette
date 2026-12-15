(function(){
/* 1v1 duels between friends in a squad room. Before you lock in, every online friend's card
   (who hasn't locked in either) gets a ⚔️ Duel button, once per friend per game. Pick a game and a stake, they accept, you both play live.

   rooms/<CODE>/duels/<id> {from,to,game,stake:{type,amt},status,seed,ts,
     moves/<key>{by,v}   turn-based games (Tic Tac Toe, RPS, Last Minion)
     res/<player>{s,t}   race games: both play the same seeded challenge, lower s wins, then faster t
     winner, applied/<player>}
   Each player pays or collects their own side of the stake. */
const API=window.squadAPI,G=window.srGamble;
const me=()=>currentPlayer;
const nameOf=id=>playerNames[id]||id;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const OFFER_MS=90000;
const css=`
.sq-duel{padding:3px 9px;border-radius:99px;border:1px solid #c0414a;background:#3a1216;color:#ffd0d0;font-weight:800;font-size:.78rem;cursor:pointer}
.sq-duel:disabled{opacity:.5;cursor:default}
.du-games{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0}
.du-games button,.du-stakes button{padding:8px;border-radius:9px;border:1px solid #45566d;background:#101c2c;color:#f0e6d2;font-weight:800;cursor:pointer}
.du-games button.on,.du-stakes button.on{border-color:#4fd18b;background:#1f4d33}
.du-games button:disabled,.du-stakes button:disabled{opacity:.45;cursor:default}
.du-stakes{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin:8px 0}
.du-vs{display:flex;justify-content:space-around;align-items:center;font:800 1rem system-ui;margin:4px 0 10px}
.du-vs b{color:#0ac8b9}
.du-pile{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;max-width:330px;margin:8px auto}
.du-pile svg{width:34px;height:34px}
.du-word{display:grid;grid-template-columns:repeat(5,44px);gap:5px;justify-content:center;margin:8px 0}
.du-word div{width:44px;height:44px;display:grid;place-items:center;font:900 1.3rem system-ui;border:2px solid #45566d;border-radius:6px;text-transform:uppercase}
.du-word .g{background:#2f7d43;border-color:#4fd18b}.du-word .y{background:#a8841f;border-color:#e4c77f}.du-word .x{background:#2a3346}
.du-mem{display:grid;grid-template-columns:repeat(4,64px);gap:6px;justify-content:center;margin:8px 0}
.du-mem button{width:64px;height:64px;padding:0;border:2px solid #45566d;border-radius:8px;background:repeating-linear-gradient(45deg,#1b3557,#1b3557 6px,#24497a 6px,#24497a 12px);cursor:pointer;overflow:hidden}
.du-mem button img{width:100%;height:100%;display:block}.du-mem button.done{border-color:#4fd18b}
.du-splash{width:100%;max-width:320px;height:180px;margin:6px auto;border:2px solid #c8aa6e;border-radius:10px;background-repeat:no-repeat;background-color:#05080f}
.du-react{width:100%;max-width:320px;height:150px;margin:6px auto;border-radius:12px;display:grid;place-items:center;font:900 1.6rem system-ui;cursor:pointer;user-select:none;background:#3a1216;border:2px solid #c0414a;color:#ffd0d0}
.du-react.go{background:linear-gradient(180deg,#ffcf6b,#c9821e);border-color:#ffd25a;color:#2a1606}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

const GAMES={
 ttt:{name:"❌⭕ Tic Tac Toe",sync:true},
 rps:{name:"✊ Rock Paper Scissors",sync:true},
 nim:{name:"🪓 Last Minion",sync:true},
 highcard:{name:"🂠 High Card",sync:true},
 react:{name:"⚡ Smite Reaction"},
 wordle:{name:"🔤 Champion Wordle"},
 memory:{name:"🧠 Memory Match"},
 splash:{name:"🖼️ Splash Guess"},
 lightning:{name:"🌩️ Lightning Round"}
};
const GAME_HELP={ttt:"Take turns. Three in a row wins. Draws replay with the other player starting.",rps:"First to 2. Picks are hidden until you both choose.",
 nim:"Take 1 to 3 minions each turn. Whoever takes the last minion wins.",highcard:"One card each. Higher card wins. Pure luck.",
 react:"3 tries: click the moment it says SMITE. Clicking early costs a second. Lowest total time wins.",
 wordle:"Guess the 5-letter champion. Fewest guesses wins; ties go to the faster player.",
 memory:"Flip pairs of champions. Fewest flips wins; ties go to the faster player.",
 splash:"Name the champion from a zoomed-in splash art, 5 rounds. Most right wins; ties go to the faster player.",
 lightning:"3 random microgames, win 2 of 3. If you both win (or both lose), the faster player takes it."};

const duels=()=>(API.state().duels)||{};
const active=d=>d&&(d.status==="offer"||d.status==="live")&&!d.winner;
function myDuel(){for(const [k,d] of Object.entries(duels()))if(active(d)&&(d.from===me()||d.to===me())&&!(d.status==="offer"&&API.now()-d.ts>OFFER_MS))return [k,d];return null;}
const opp=d=>d.from===me()?d.to:d.from;

/* The ⚔️ button on each friend's card. */
/* Duels happen before locking in (while rerolls still matter), and each pair of friends
   gets one duel per game. A declined or cancelled challenge doesn't count. */
const usedPair=id=>Object.values(duels()).some(d=>d.round===API.roundN()&&d.status!=="declined"&&d.status!=="cancelled"&&
 ((d.from===me()&&d.to===id)||(d.from===id&&d.to===me())));
window.duelButton=id=>{
 if(!API.room()||id===me()||!API.online().includes(id)||G.lockedFor(me())||G.lockedFor(id))return "";
 if(usedPair(id))return '<button class="sq-duel" disabled type="button" title="One duel per friend each game">⚔️ Dueled</button>';
 return '<button class="sq-duel" data-duel="'+id+'" '+(myDuel()?'disabled':'')+' type="button">⚔️ Duel</button>';
};
document.addEventListener("click",e=>{const b=e.target.closest("[data-duel]");if(b&&!b.disabled)challenge(b.dataset.duel);});

let ov=null,box=null,openId=null,view=null,lastSig="";
function modal(html){
 if(!ov){ov=document.createElement("div");ov.className="mg-overlay";box=document.createElement("div");box.className="mg-card";ov.appendChild(box);document.body.appendChild(ov);}
 box.innerHTML=html;return box;
}
function close(){if(ov){ov.remove();ov=null;}openId=null;view=null;}

function challenge(to){
 const cap=Math.min(G.goldOf(me()),G.goldOf(to),G.BET_CAP);
 let game="random",stake=null;
 const c=modal('<div class="mg-kicker">Duel</div><h2>⚔️ Challenge '+esc(nameOf(to))+'</h2><p class="mg-sub">Pick a game</p>'+
  '<div class="du-games"><button data-g="random" class="on" type="button">🎲 Random</button>'+Object.entries(GAMES).map(([k,g])=>'<button data-g="'+k+'" type="button">'+g.name+'</button>').join("")+'</div>'+
  '<p class="mg-sub">Stake</p><div class="du-stakes">'+[25,50,100,200].map(a=>'<button data-s="gold:'+a+'" '+(a>cap?'disabled':'')+' type="button">'+a+' 💰</button>').join("")+
  '<button data-s="reroll:1" type="button">🎟 1 reroll</button><button data-s="rule:1" type="button">📜 Loser takes a rule</button></div>'+
  '<div class="mg-row"><button class="btn" id="duSend" type="button">Send challenge</button><button class="btn secondary" id="duX" type="button">Cancel</button></div>');
 c.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>{game=b.dataset.g;c.querySelectorAll("[data-g]").forEach(x=>x.classList.toggle("on",x===b));});
 c.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{const [type,amt]=b.dataset.s.split(":");stake={type,amt:+amt};c.querySelectorAll("[data-s]").forEach(x=>x.classList.toggle("on",x===b));});
 c.querySelector("#duX").onclick=close;
 c.querySelector("#duSend").onclick=()=>{
  if(!stake){API.toast("Pick a stake");return;}
  if(game==="random"){const ks=Object.keys(GAMES);game=ks[Math.floor(Math.random()*ks.length)];}
  if(usedPair(to)||G.lockedFor(me())||G.lockedFor(to)){API.toast("You can't duel "+esc(nameOf(to))+" right now");close();return;}
  /* Tidy up duels from earlier games. */
  for(const [k,d] of Object.entries(duels()))if(!active(d)&&d.round!==API.roundN())API.remove("duels/"+k);
  const id=API.key();
  API.write("duels/"+id,{from:me(),to,game,stake,status:"offer",round:API.roundN(),seed:Math.random().toString(36).slice(2),ts:API.TS});
  openId=id;view="wait";render();
 };
}
const stakeText=s=>s.type==="gold"?s.amt+" gold":s.type==="reroll"?"1 reroll":"loser takes a rule";
let declined={};
function render(){
 const d=openId&&duels()[openId];
 if(openId&&!d){close();return;}
 if(!d)return;
 if(d.status==="declined"||d.status==="cancelled"){if(d.from===me()&&!declined[openId]){declined[openId]=true;API.toast(esc(nameOf(d.to))+(d.status==="declined"?" declined your duel":" duel cancelled"));}close();return;}
 if(d.status==="offer"){
  if(API.now()-d.ts>OFFER_MS){if(d.from===me())API.write("duels/"+openId+"/status","cancelled");close();return;}
  if(d.from===me()){
   if(view!=="wait"||!box.querySelector("#duCancel")){view="wait";
    const c=modal('<div class="mg-kicker">Duel</div><h2>⚔️ Waiting for '+esc(nameOf(d.to))+'…</h2><p class="mg-sub">'+GAMES[d.game].name+' · '+stakeText(d.stake)+'</p><button class="btn secondary" id="duCancel" type="button">Cancel</button>');
    c.querySelector("#duCancel").onclick=()=>{API.write("duels/"+openId+"/status","cancelled");close();};}
  }else if(view!=="offer"){view="offer";
   if(window.wheelChime)window.wheelChime();
   const c=modal('<div class="mg-kicker">Duel</div><h2>⚔️ '+esc(nameOf(d.from))+' challenges you!</h2><p><b>'+GAMES[d.game].name+'</b></p><p class="mg-sub">'+GAME_HELP[d.game]+'</p>'+
    '<div class="mg-stakes"><span>Stake: '+stakeText(d.stake)+'</span></div><div class="mg-row"><button class="btn" id="duYes" type="button">Accept</button><button class="btn secondary" id="duNo" type="button">Decline</button></div>');
   const id=openId;
   c.querySelector("#duYes").onclick=()=>{API.update({["duels/"+id+"/status"]:"live",["duels/"+id+"/started"]:API.TS});};
   c.querySelector("#duNo").onclick=()=>{API.write("duels/"+id+"/status","declined");close();};
  }
  return;
 }
 if(d.winner){finishView(openId,d);return;}
 if(d.status==="live"){
  const sig=JSON.stringify([d.moves||null,d.winner||null]);
  if(view!=="play"){view="play";lastSig=sig;PLAY[d.game](openId,d);}
  else if(GAMES[d.game].sync){if(sig!==lastSig){lastSig=sig;PLAY[d.game](openId,d,true);}}
  else checkRace(openId,d);
 }
}
function watch(){
 if(!API.room()){if(openId)close();return;}
 if(!openId){const m=myDuel();if(m&&(m[1].to===me()||m[1].status==="live")){openId=m[0];view=null;}}
 render();
}
API.onChange(watch);setInterval(watch,1000);

function header(d,extra){
 return '<div class="mg-kicker">Duel · '+stakeText(d.stake)+'</div><h2>'+GAMES[d.game].name+'</h2><div class="du-vs"><span>'+esc(nameOf(d.from))+'</span><b>VS</b><span>'+esc(nameOf(d.to))+'</span></div>'+(extra||"");
}
const forfeitBtn='<div class="mg-row" style="margin-top:10px"><button class="btn secondary small" id="duFf" type="button">🏳️ Forfeit</button></div>';
function bindForfeit(id,d){const b=box.querySelector("#duFf");if(b)b.onclick=()=>{if(confirm("Forfeit this duel?"))setWinner(id,opp(d),"forfeit");};}
/* Deferred so the game finishes drawing before the result screen replaces it. */
function setWinner(id,w,how){setTimeout(()=>{const d=duels()[id];if(d&&!d.winner)API.update({["duels/"+id+"/winner"]:w,["duels/"+id+"/how"]:how||"",["duels/"+id+"/status"]:"done"});},0);}

/* Pay or collect my side of the stake, once. */
let applied={};
function finishView(id,d){
 const won=d.winner===me(),o=opp(d);
 if(!applied[id]&&!(d.applied||{})[me()]){
  applied[id]=true;
  API.write("duels/"+id+"/applied/"+me(),true);
  if(d.stake.type==="gold")G.addGold(won?d.stake.amt:-d.stake.amt,(won?"Beat ":"Lost to ")+nameOf(o)+" in a duel");
  else if(d.stake.type==="reroll"){const s=sessions[me()];if(won)s.rerollsLeft++;else s.rerollsLeft=Math.max(0,s.rerollsLeft-1);if(typeof refreshSessionStatus==="function")refreshSessionStatus();}
  else if(!won){const have=(((API.state().current||{})[me()]||{}).steps||[]).map(x=>x.result);
   const all=typeof rulesForPlayer==="function"?rulesForPlayer():[],fresh=all.filter(r=>!have.includes(r)),rs=fresh.length?fresh:all;const rule=rs[Math.floor(Math.random()*rs.length)];d._rule=rule;
   if(window.squadStep)window.squadStep("Duel loss",rule);if(window.squadPost)window.squadPost("lost a duel and has to: "+rule,"⚔️ Duel");}
  if(won&&window.squadPost)window.squadPost("beat "+nameOf(o)+" at "+GAMES[d.game].name+(d.stake.type==="gold"?" (+"+d.stake.amt+" gold)":d.stake.type==="reroll"?" (+1 reroll)":""),"⚔️ Duel");
 }
 if(view==="done")return;view="done";
 const prize=d.stake.type==="gold"?(won?"+":"−")+d.stake.amt+" gold":d.stake.type==="reroll"?(won?"+1 reroll":"−1 reroll"):(won?"They take a rule":"You take a rule"+(d._rule?": "+d._rule:""));
 const c=modal('<div class="mg-result"><div class="mg-kicker">Duel over · '+GAMES[d.game].name+'</div><h3 class="'+(won?'win':'lose')+'">'+(won?'🏆 You beat '+esc(nameOf(o))+'!':'💀 '+esc(nameOf(o))+' wins!')+'</h3>'+
  (d.how==="forfeit"?'<p class="mg-sub">'+(won?esc(nameOf(o))+' forfeited.':'You forfeited.')+'</p>':'')+(d.detail?'<p class="mg-sub">'+esc(d.detail)+'</p>':'')+'<p><b>'+esc(prize)+'</b></p><button class="btn" type="button">Continue</button></div>');
 c.querySelector("button").onclick=close;
 if(won&&window.wheelChime)window.wheelChime();
}

/* Moves in order (keys are server-time based). */
const moveList=d=>Object.entries(d.moves||{}).sort((a,b)=>a[0]<b[0]?-1:1).map(x=>x[1]);
const sendMove=(id,v)=>{const k=API.now().toString(36).padStart(9,"0")+Math.random().toString(36).slice(2,5);API.write("duels/"+id+"/moves/"+k,{by:me(),v});};

/* Race games: save my result; when both are in, the lower score (then faster time) wins. */
function sendResult(id,s,t){API.write("duels/"+id+"/res/"+me(),{s,t:Math.round(t)});}
function checkRace(id,d){
 const r=d.res||{},a=r[d.from],b=r[d.to];
 if(r[me()]&&!(a&&b)){const w=box.querySelector("#duWait");if(w)w.textContent="⏳ Done! Waiting for "+nameOf(opp(d))+"…";}
 if(a&&b&&!d.winner){
  const w=a.s!==b.s?(a.s<b.s?d.from:d.to):a.t!==b.t?(a.t<b.t?d.from:d.to):(window.srRng(d.seed)()<0.5?d.from:d.to);
  const fmt=x=>d.game==="splash"?(-x.s)+"/5 right":d.game==="lightning"?(x.s<0?"won":"lost"):d.game==="react"?x.s+" ms":x.s+(d.game==="wordle"?" guesses":" flips");
  API.update({["duels/"+id+"/winner"]:w,["duels/"+id+"/status"]:"done",["duels/"+id+"/detail"]:nameOf(d.from)+": "+fmt(a)+" · "+nameOf(d.to)+": "+fmt(b)+(a.s===b.s?" · tie, "+nameOf(w)+" was faster":"")});
 }
}

const CHAMPS=["Ahri","Akali","Annie","Ashe","Blitzcrank","Brand","Caitlyn","Darius","Diana","Draven","Ekko","Ezreal","Fiora","Fizz","Galio","Garen","Graves","Irelia","Janna","Jax","Jayce","Jhin","Jinx","Karma","Karthus","Katarina","Kayle","Kennen","Leona","Lulu","Lux","Malphite","Morgana","Nami","Nasus","Nautilus","Olaf","Orianna","Poppy","Pyke","Rakan","Rammus","Riven","Senna","Sett","Shaco","Sion","Sivir","Sona","Soraka","Swain","Sylas","Talon","Taric","Teemo","Thresh","Tristana","Twitch","Urgot","Varus","Vayne","Veigar","Viego","Xayah","Yasuo","Yone","Yuumi","Zed","Ziggs","Zyra"];
const WORDS=CHAMPS.filter(c=>c.length===5).map(c=>c.toUpperCase());
const ver=()=>(typeof riotAssets!=="undefined"&&riotAssets.version)||"16.24.1";
const shuffle=(arr,R)=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const minionSvg='<svg viewBox="0 0 40 40"><circle cx="20" cy="22" r="13" fill="#b3202a"/><path d="M9 16 L20 3 L31 16Z" fill="#7a1018"/><circle cx="15" cy="21" r="2.4" fill="#ffe08a"/><circle cx="25" cy="21" r="2.4" fill="#ffe08a"/></svg>';

const PLAY={
 /* ---- Turn-based ---- */
 ttt(id,d,update){
  const L=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  let b=Array(9).fill(""),g=0,start=d.from,turn=start,draws=0,win=null;
  const mark=p=>p===d.from?"X":"O";
  for(const m of moveList(d)){
   if(win||m.by!==turn||b[m.v]!=="")continue;
   b[m.v]=mark(m.by);
   const line=L.find(([x,y,z])=>b[x]&&b[x]===b[y]&&b[x]===b[z]);
   if(line){win=m.by;break;}
   if(b.every(Boolean)){draws++;g++;b=Array(9).fill("");start=start===d.from?d.to:d.from;turn=start;continue;}
   turn=turn===d.from?d.to:d.from;
  }
  if(!win&&draws>=3)win=window.srRng(d.seed)()<0.5?d.from:d.to;
  if(win){if(!d.winner)setWinner(id,win,draws>=3&&!b.some(Boolean)?"coin":"");}
  modal(header(d,'<p class="mg-sub">'+GAME_HELP.ttt+(draws?' Draws: '+draws+'/3 (3 draws = coin flip)':'')+'</p><div class="mg-ttt">'+b.map((v,i)=>'<button data-i="'+i+'" class="'+(v?v.toLowerCase():'')+'">'+v+'</button>').join("")+'</div>'+
   '<div class="mg-status">'+(win?"":turn===me()?"Your move ("+mark(me())+")":"⏳ "+esc(nameOf(turn))+"'s move")+'</div>'+forfeitBtn));
  box.querySelectorAll("[data-i]").forEach(c=>c.onclick=()=>{if(turn===me()&&!win&&!b[+c.dataset.i])sendMove(id,+c.dataset.i);});
  bindForfeit(id,d);
 },
 rps(id,d,update){
  const icons={rock:"🪨",paper:"📄",scissors:"✂️"},beats={rock:"scissors",paper:"rock",scissors:"paper"};
  const ms=moveList(d),A=ms.filter(m=>m.by===d.from).map(m=>m.v),B=ms.filter(m=>m.by===d.to).map(m=>m.v);
  let sa=0,sb=0;const log=[];
  for(let i=0;i<Math.min(A.length,B.length);i++){if(A[i]===B[i])log.push(icons[A[i]]+" vs "+icons[B[i]]+" tie");else if(beats[A[i]]===B[i]){sa++;log.push(icons[A[i]]+" beats "+icons[B[i]]);}else{sb++;log.push(icons[B[i]]+" beats "+icons[A[i]]);}if(sa===2||sb===2)break;}
  const win=sa===2?d.from:sb===2?d.to:null;
  if(win&&!d.winner)setWinner(id,win);
  const mine=me()===d.from?A:B,theirs=me()===d.from?B:A,waiting=mine.length>theirs.length;
  modal(header(d,'<div class="mg-score">'+esc(nameOf(d.from))+' '+sa+' · '+sb+' '+esc(nameOf(d.to))+'</div><p class="mg-sub">'+esc(log.slice(-1)[0]||GAME_HELP.rps)+'</p>'+
   '<div class="mg-row">'+Object.keys(icons).map(k=>'<button class="mg-big" data-p="'+k+'" '+(waiting||win?'disabled':'')+'>'+icons[k]+'</button>').join("")+'</div>'+
   '<div class="mg-status">'+(waiting?"⏳ Waiting for "+esc(nameOf(opp(d)))+"…":"Pick one!")+'</div>'+forfeitBtn));
  box.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{if(!waiting&&!win)sendMove(id,b.dataset.p);});
  bindForfeit(id,d);
 },
 nim(id,d,update){
  const R=window.srRng(d.seed);let pile=13+Math.floor(R()*7),turn=d.from,win=null;
  for(const m of moveList(d)){if(win||m.by!==turn||m.v<1||m.v>3||m.v>pile)continue;pile-=m.v;if(pile===0){win=m.by;break;}turn=turn===d.from?d.to:d.from;}
  if(win&&!d.winner)setWinner(id,win);
  modal(header(d,'<p class="mg-sub">'+GAME_HELP.nim+'</p><div class="du-pile">'+minionSvg.repeat(pile)+'</div><div class="mg-score">'+pile+' minion'+(pile===1?'':'s')+' left</div>'+
   '<div class="mg-row">'+[1,2,3].map(n=>'<button class="btn" data-n="'+n+'" '+(turn!==me()||win||n>pile?'disabled':'')+' type="button">Take '+n+'</button>').join("")+'</div>'+
   '<div class="mg-status">'+(win?"":turn===me()?"Your turn":"⏳ "+esc(nameOf(turn))+"'s turn")+'</div>'+forfeitBtn));
  box.querySelectorAll("[data-n]").forEach(b=>b.onclick=()=>{if(turn===me()&&!win)sendMove(id,+b.dataset.n);});
  bindForfeit(id,d);
 },
 highcard(id,d,update){
  if(update)return;
  const R=window.srRng(d.seed),RANKS=["2","3","4","5","6","7","8","9","10","J","Q","K","A"],S=["♠","♥","♦","♣"];
  let a,b;do{a=Math.floor(R()*13);b=Math.floor(R()*13);}while(a===b);
  const sa=S[Math.floor(R()*4)],sb=S[Math.floor(R()*4)];
  const cd=(r,s)=>'<div class="gb-card'+(s==="♥"||s==="♦"?' red':'')+'">'+RANKS[r]+s+'</div>';
  modal(header(d,'<div class="du-vs"><div>'+esc(nameOf(d.from))+'<div class="gb-cards" id="duA"><div class="gb-card back"></div></div></div><div>'+esc(nameOf(d.to))+'<div class="gb-cards" id="duB"><div class="gb-card back"></div></div></div></div><div class="mg-status">Flipping…</div>'));
  setTimeout(()=>{if(!box)return;const A=box.querySelector("#duA");if(A)A.innerHTML=cd(a,sa);},900);
  setTimeout(()=>{if(!box)return;const B=box.querySelector("#duB");if(B)B.innerHTML=cd(b,sb);},1800);
  setTimeout(()=>{if(!duels()[id].winner)API.update({["duels/"+id+"/winner"]:a>b?d.from:d.to,["duels/"+id+"/status"]:"done",["duels/"+id+"/detail"]:nameOf(d.from)+" drew "+RANKS[a]+", "+nameOf(d.to)+" drew "+RANKS[b]});},2800);
 },
 /* ---- Races: same seeded challenge for both players ---- */
 react(id,d){
  const R=window.srRng(d.seed),delays=[0,1,2].map(()=>1200+R()*2800);let i=0,total=0,state="idle",t0=0,timer=null;const log=[];
  modal(header(d,'<p class="mg-sub">'+GAME_HELP.react+'</p><div class="du-react" id="duR">Click to start</div><div class="mg-status" id="duWait">&nbsp;</div>'));
  const el=box.querySelector("#duR"),stat=box.querySelector("#duWait");
  const go=()=>{state="wait";el.className="du-react";el.textContent="Wait for it… ("+(i+1)+"/3)";timer=setTimeout(()=>{state="go";el.className="du-react go";el.textContent="SMITE!";t0=performance.now();},delays[i]);};
  el.onclick=()=>{
   if(state==="idle"){go();return;}
   if(state==="wait"){clearTimeout(timer);total+=1000;log.push("early!");}
   else if(state==="go"){const ms=Math.round(performance.now()-t0);total+=ms;log.push(ms+" ms");}
   else return;
   i++;stat.textContent=log.join(" · ");
   if(i<3){state="pause";el.className="du-react";el.textContent="Next one…";setTimeout(go,900);}
   else{state="done";el.textContent="Total: "+total+" ms";sendResult(id,total,total);}
  };
 },
 wordle(id,d){
  const R=window.srRng(d.seed),word=WORDS[Math.floor(R()*WORDS.length)],rows=[],t0=performance.now();let done=false;
  modal(header(d,'<p class="mg-sub">'+GAME_HELP.wordle+'</p><div id="duRows"></div><div class="mg-row"><input id="duIn" maxlength="5" autocomplete="off" style="width:130px;text-transform:uppercase;text-align:center;font:800 1.2rem system-ui;padding:8px;border-radius:8px;border:1px solid #8e7547;background:#0b1421;color:#f0e6d2"><button class="btn" id="duGo" type="button">Guess</button></div><div class="mg-status" id="duWait">&nbsp;</div>'));
  const inp=box.querySelector("#duIn");inp.focus();
  const score=g=>{const res=Array(5).fill("x"),left=word.split("");for(let i=0;i<5;i++)if(g[i]===word[i]){res[i]="g";left[i]=null;}for(let i=0;i<5;i++)if(res[i]!=="g"){const j=left.indexOf(g[i]);if(j>=0){res[i]="y";left[j]=null;}}return res;};
  const draw=()=>{box.querySelector("#duRows").innerHTML=rows.map(g=>{const r=score(g);return '<div class="du-word">'+g.split("").map((c,i)=>'<div class="'+r[i]+'">'+c+'</div>').join("")+'</div>';}).join("");};
  const guess=()=>{if(done)return;const g=inp.value.toUpperCase().replace(/[^A-Z]/g,"");if(g.length!==5){box.querySelector("#duWait").textContent="5 letters!";return;}
   rows.push(g);inp.value="";draw();
   if(g===word||rows.length===6){done=true;inp.disabled=true;box.querySelector("#duWait").textContent=g===word?"Got it in "+rows.length+"!":"It was "+word;sendResult(id,g===word?rows.length:7,performance.now()-t0);}
   else box.querySelector("#duWait").textContent=(6-rows.length)+" guesses left";};
  box.querySelector("#duGo").onclick=guess;inp.onkeydown=e=>{if(e.key==="Enter")guess();};
 },
 memory(id,d){
  const R=window.srRng(d.seed),picks=shuffle(CHAMPS,R).slice(0,6),cards=shuffle(picks.concat(picks),R),t0=performance.now();
  let open=[],flips=0,found=0,lock=false;
  modal(header(d,'<p class="mg-sub">'+GAME_HELP.memory+'</p><div class="du-mem">'+cards.map((c,i)=>'<button data-m="'+i+'" type="button"></button>').join("")+'</div><div class="mg-status" id="duWait">Flips: 0</div>'));
  const btns=[...box.querySelectorAll("[data-m]")],img=c=>'<img src="https://ddragon.leagueoflegends.com/cdn/'+ver()+'/img/champion/'+c+'.png" alt="'+c+'">';
  btns.forEach(b=>b.onclick=()=>{
   const i=+b.dataset.m;if(lock||open.includes(i)||b.classList.contains("done"))return;
   b.innerHTML=img(cards[i]);open.push(i);
   if(open.length===2){flips++;box.querySelector("#duWait").textContent="Flips: "+flips;const [x,y]=open;
    if(cards[x]===cards[y]){btns[x].classList.add("done");btns[y].classList.add("done");open=[];found++;
     if(found===6){box.querySelector("#duWait").textContent="All pairs in "+flips+" flips!";sendResult(id,flips,performance.now()-t0);}}
    else{lock=true;setTimeout(()=>{btns[x].innerHTML="";btns[y].innerHTML="";open=[];lock=false;},700);}}
  });
 },
 splash(id,d){
  const R=window.srRng(d.seed),rounds=[];
  for(let i=0;i<5;i++){const opts=shuffle(CHAMPS,R).slice(0,4);rounds.push({ans:opts[0],opts:shuffle(opts,R),x:15+R()*70,y:15+R()*70});}
  let i=0,right=0;const t0=performance.now();
  const show=()=>{
   const r=rounds[i];
   modal(header(d,'<p class="mg-sub">Round '+(i+1)+'/5 · '+right+' right</p><div class="du-splash" style="background-image:url(https://ddragon.leagueoflegends.com/cdn/img/champion/splash/'+r.ans+'_0.jpg);background-size:420%;background-position:'+r.x+'% '+r.y+'%"></div>'+
    '<div class="mg-choices">'+r.opts.map(o=>'<button data-o="'+o+'" type="button">'+o+'</button>').join("")+'</div><div class="mg-status" id="duWait">&nbsp;</div>'));
   box.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{
    if(box.querySelector(".right,.wrong"))return;
    const ok=b.dataset.o===r.ans;if(ok)right++;b.classList.add(ok?"right":"wrong");
    if(!ok)box.querySelector('[data-o="'+r.ans+'"]').classList.add("right");
    const sp=box.querySelector(".du-splash");sp.style.backgroundSize="cover";sp.style.backgroundPosition="center";
    setTimeout(()=>{i++;if(i<5)show();else{modal(header(d,'<div class="mg-score">'+right+'/5 right</div><div class="mg-status" id="duWait">&nbsp;</div>'));sendResult(id,-right,performance.now()-t0);checkRace(id,duels()[id]);}},900);
   });
  };
  show();
 },
 lightning(id,d){
  modal(header(d,'<p class="mg-sub">'+GAME_HELP.lightning+'</p><div class="mg-status" id="duWait">Get ready…</div>'));
  const t0=performance.now();
  setTimeout(()=>window.openMinigame(won=>{sendResult(id,won?-1:0,performance.now()-t0);checkRace(id,duels()[id]);},"gauntlet",{win:"Win: you're on the board",lose:"Lose: you score 0"}),1200);
 }
};
})();
