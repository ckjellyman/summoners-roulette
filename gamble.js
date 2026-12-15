(function(){
/* Gambling: Lock In, gold, the lobby's bets, end-of-game K/D/A payouts and the solo gamble.

   One game ("round") goes:
     pick   everyone spins and rerolls, then hits 🔒 Lock In (no more rerolls after that)
     bet    once everyone online is locked in: a free "Do we win?" bet and 2 random predictions
     play   the leader closes bets when the game starts
     settle the leader taps how each bet ended
     done   60 seconds to object (2 objections void a bet), payouts, everyone enters K/D/A
   then the leader starts the next game.

   In a squad room the round lives in rooms/<CODE>/round. Playing alone it lives in this
   browser (localStorage) and you're your own leader.
   Gold lives in gold/<player> so it follows each friend across rooms and nights. Each player
   only ever changes their own gold, so two phones never overwrite each other. */
const DB="https://summoner-s-roulette-default-rtdb.firebaseio.com";
const START_GOLD=500,BET_CAP=200,SOLO_CAP=150,OBJECT_MS=60000,FREE_BET=50,MAX_TOKENS=3;
const API=window.squadAPI;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>playerNames[id]||id;
const $=sel=>document.querySelector(sel);

const css=`
.gb-panel{margin:14px auto 0;max-width:720px;padding:14px 16px;border:1px solid #8e7547;border-radius:14px;background:linear-gradient(160deg,#1c1a12f0,#0b1421f5);text-align:left}
.gb-panel h3{margin:0 0 4px;font:700 1.15rem Georgia,serif;color:#f1d99a;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
.gb-panel h3 small{font:600 .8rem system-ui;color:#a09b8c}
.gb-panel p{margin:4px 0;color:#c9c2b0;font-size:.9rem}
.gb-bet{margin:10px 0 0;padding:10px 12px;border:1px solid #45566d;border-radius:10px;background:#0b1421}
.gb-bet .q{font-weight:800;color:#f0e6d2;margin-bottom:6px}
.gb-bet .q small{color:#a09b8c;font-weight:600}
.gb-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.gb-pick{padding:7px 14px;border-radius:9px;border:1px solid #45566d;background:#14233a;color:#e9f3ff;font-weight:800;cursor:pointer}
.gb-pick.on{background:#1f6b3a;border-color:#4fd18b}.gb-pick.no.on{background:#7a2026;border-color:#ff6b6b}
.gb-pick:disabled{opacity:.55;cursor:default}
.gb-panel input[type=number]{width:74px;padding:6px;border-radius:8px;border:1px solid #8e7547;background:#0b1421;color:#f0e6d2;font-weight:800}
.gb-tally{font-size:.8rem;color:#a09b8c}
.gb-res{font-weight:800}.gb-res.yes{color:#4fd18b}.gb-res.no{color:#ff7a7a}.gb-res.void{color:#a09b8c;text-decoration:line-through}
.gb-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.gb-kda{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px}
.gb-kda label{font-size:.85rem;color:#c9c2b0}
.gb-table{width:100%;border-collapse:collapse;margin-top:8px;font-size:.88rem}
.gb-table td,.gb-table th{padding:4px 6px;border-bottom:1px solid #1b2a3d;text-align:left}
.gb-table th{color:#a09b8c;font-weight:700}
.gb-lockbar{margin:10px auto 0;max-width:620px;padding:10px 14px;border-radius:12px;border:1px solid #c8aa6e;background:#2a2212;color:#f1d99a;font-weight:800;text-align:center}
.gb-gold{color:#ffd56a;font-weight:800}
.gb-coin{font-size:4rem;display:inline-block;margin:6px 0}
.gb-coin.flip{animation:gbFlip 1.2s ease-out}
@keyframes gbFlip{0%{transform:rotateY(0) scale(1)}50%{transform:rotateY(900deg) scale(1.4)}100%{transform:rotateY(1800deg) scale(1)}}
.gb-cards{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:6px 0}
.gb-card{width:46px;height:64px;border-radius:7px;background:#f4efe2;color:#111;display:grid;place-items:center;font:800 1.15rem system-ui;box-shadow:0 3px 8px #0008;animation:mgPop .2s ease-out}
.gb-card.red{color:#c0262d}.gb-card.back{background:repeating-linear-gradient(45deg,#1b3557,#1b3557 6px,#24497a 6px,#24497a 12px);color:transparent}
.gb-hand{margin:6px 0;font-weight:800;color:#c9c2b0}
.gb-strip{position:relative;height:64px;overflow:hidden;border:3px solid #c8aa6e;border-radius:10px;margin:10px 0;background:#05080f}
.gb-strip .s{position:absolute;top:0;left:0;display:flex;height:100%}
.gb-strip .s div{width:56px;flex:none;display:grid;place-items:center;font:900 1.1rem system-ui;color:#fff;border-right:1px solid #000}
.gb-strip i{position:absolute;left:50%;top:0;bottom:0;width:3px;margin-left:-1px;background:#ffe08a;box-shadow:0 0 10px #ffd25a}
.gb-plinko{display:block;width:100%;max-width:330px;margin:0 auto;border-radius:10px;background:#08111d}
.gb-crash{font:900 3rem Impact,system-ui;color:#4fd18b;text-shadow:0 0 18px #4fd18b88}.gb-crash.bust{color:#ff6b6b;text-shadow:0 0 18px #ff6b6b}.gb-crash.cash{color:#ffd56a}
.gb-mines{display:grid;grid-template-columns:repeat(4,58px);gap:6px;justify-content:center;margin:8px 0}
.gb-mines button{width:58px;height:58px;border-radius:9px;border:1px solid #45566d;background:linear-gradient(160deg,#24497a,#14233a);font-size:1.6rem;cursor:pointer}
.gb-mines button.safe{background:#1f4d33;border-color:#4fd18b}.gb-mines button.bomb{background:#3a1216}.gb-mines button.hit{background:#7a2026;border-color:#ff6b6b}
.gb-slots{display:flex;gap:8px;justify-content:center;margin:10px 0}
.gb-reel{width:84px;height:84px;border:3px solid #c8aa6e;border-radius:10px;overflow:hidden;background:#05080f}.gb-reel img{width:100%;height:100%;display:block}
.gb-reel.stop{box-shadow:0 0 14px #ffd25a}
.gb-scratch{display:grid;grid-template-columns:repeat(3,72px);gap:8px;justify-content:center;margin:8px 0}
.gb-scratch button{position:relative;width:72px;height:72px;padding:0;border:2px solid #c8aa6e;border-radius:10px;overflow:hidden;cursor:pointer;background:#05080f}
.gb-scratch button img{width:100%;height:100%;display:block}
.gb-scratch button:after{content:"?";position:absolute;inset:0;display:grid;place-items:center;font:900 1.8rem system-ui;color:#5a4a2a;background:repeating-linear-gradient(45deg,#c9b27a,#c9b27a 6px,#b39a60 6px,#b39a60 12px);transition:opacity .25s}
.gb-scratch button.open:after{opacity:0}
.gb-potbar{max-width:900px;margin:8px auto 0;padding:8px 12px;border:1px solid #8e7547;border-radius:10px;background:linear-gradient(90deg,#2a2212,#0b1421);display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;color:#f1d99a}
.gb-potcount{font-weight:800;color:#f0e6d2}
.gb-stakes{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:8px 0}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* ---------- Seeded random, so every phone in a room makes the same predictions ---------- */
function rng(seedStr){
 let h=2166136261;for(const ch of String(seedStr)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}
 return function(){h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
}
const pickOf=(R,arr)=>arr[Math.floor(R()*arr.length)];
window.srRng=rng;

/* ---------- Gold wallet ----------
   Gold belongs to the session, so nobody walks in rich from an old night:
   - in a room it lives in rooms/<CODE>/gold. A new room, or the room's 12-hour fresh start,
     puts everyone back at 500, and so does the leader's ↻ New Session.
   - playing solo it lives in this browser, and ↻ New Session resets it.
   Each player only changes their own gold. */
let soloGold={};try{soloGold=JSON.parse(localStorage.getItem("srGoldSolo")||"{}")||{};}catch(e){}
const saveSolo=()=>{try{localStorage.setItem("srGoldSolo",JSON.stringify(soloGold));}catch(e){}};
const goldMap=()=>API.room()?(API.state().gold||{}):soloGold;
const goldOf=id=>{const v=goldMap()[id];return typeof v==="number"?v:START_GOLD;};
let goldChain=Promise.resolve();
function addGold(delta,why,id){
 id=id||me();delta=Math.round(delta);
 if(!delta)return goldChain;
 if(why)API.toast('<span class="gb-gold">'+(delta>0?"+":"")+delta+' 💰</span> '+esc(why),3200);
 const room=API.room();
 if(!room){soloGold[id]=Math.max(0,goldOf(id)+delta);saveSolo();redraw();return goldChain;}
 const st=API.state();st.gold=st.gold||{};st.gold[id]=Math.max(0,goldOf(id)+delta);redraw();
 const u=DB+"/rooms/"+room+"/gold/"+id+".json";
 goldChain=goldChain.then(async()=>{
  const res=await fetch(u);if(!res.ok)return;
  const v=await res.json(),cur=typeof v==="number"?v:START_GOLD;
  await fetch(u,{method:"PUT",body:JSON.stringify(Math.max(0,cur+delta))});
 }).catch(()=>{});
 return goldChain;
}
/* ↻ New Session: solo resets your gold; in a room the leader can reset everyone's. */
document.getElementById("newSession").addEventListener("click",()=>{
 if(!API.room()){soloGold={};saveSolo();redraw();API.toast("New session · gold back to "+START_GOLD);return;}
 if(isHost()&&confirm("New session for the whole room? Everyone's gold goes back to "+START_GOLD+"."))
  {API.update({gold:null,fbGold:null});if(window.squadPost)window.squadPost("started a new session. Everyone's gold is back to "+START_GOLD+"!","👑 Leader");}
});
window.srGold={of:goldOf,add:addGold,cap:BET_CAP};

/* ---------- Where the round lives: the room, or this browser when playing alone ---------- */
let loc;try{loc=JSON.parse(localStorage.getItem("srGameLocal")||"null");}catch(e){}
if(!loc||typeof loc!=="object")loc={round:{n:1,phase:"pick"},current:{}};
const saveLoc=()=>{try{localStorage.setItem("srGameLocal",JSON.stringify(loc));}catch(e){}};
const inRoom=()=>!!API.room();
const S=()=>inRoom()?API.state():loc;
const now=()=>API.now();
function setPath(obj,path,val){
 const parts=path.split("/").filter(Boolean);let o=obj;
 for(let i=0;i<parts.length-1;i++){o=o[parts[i]]=o[parts[i]]&&typeof o[parts[i]]==="object"?o[parts[i]]:{};}
 const last=parts[parts.length-1];
 if(val===null||val===undefined)delete o[last];
 else o[last]=JSON.parse(JSON.stringify(val,(k,x)=>x&&x[".sv"]?Date.now():x));
}
/* Write several paths at once (a Firebase multi-path update). */
function U(obj){
 if(inRoom())return API.update(obj);
 for(const k in obj)setPath(loc,k,obj[k]);saveLoc();redraw();return Promise.resolve();
}
const TS={".sv":"timestamp"};
const round=()=>{const r=S().round;return r&&r.n?r:Object.assign({n:1,phase:"pick"},r||{});};
const onlineIds=()=>inRoom()?API.online():[me()];
const card=id=>(S().current||{})[id]||null;
const lockedFor=(id,r)=>{const c=card(id);return !!(c&&c.locked&&c.lockedRound===(r||round()).n);};
const lockedIds=()=>Object.keys(playerNames).filter(id=>lockedFor(id));
const leader=()=>inRoom()?(S().leader||""):me();
/* The host runs the round: the leader when online, otherwise the first player online. */
function isHost(){
 if(!inRoom())return true;
 const on=onlineIds(),l=leader();
 if(l&&on.includes(l))return me()===l;
 return on.slice().sort()[0]===me();
}

/* ---------- Lock In ---------- */
const actions=$(".flow-actions"),resultBox=$("#activeWheelResult");
const lockBtn=document.createElement("button");lockBtn.type="button";lockBtn.className="btn hidden";lockBtn.id="lockIn";lockBtn.textContent="🔒 Lock In";
actions.appendChild(lockBtn);
const lockBar=document.createElement("div");lockBar.className="gb-lockbar hidden";
actions.insertAdjacentElement("afterend",lockBar);
const panel=document.createElement("div");panel.className="gb-panel hidden";
lockBar.insertAdjacentElement("afterend",panel);
let pending=null;
const ROUTE=["Fun wheel","The low wheel","Jackpot wheel","Rules Wheel"];
const prevHandle=window.handleResult;
window.handleResult=function(label){
 const wheel=$("#flowTitle").textContent,kind=currentWheelKind,role=currentWheelRole;
 const r=prevHandle.apply(this,arguments);
 /* Results that open another wheel aren't final; everything else can be locked in. */
 if(!(wheel==="Main Wheel"&&ROUTE.includes(label))&&!lockedFor(me())){
  let weight=0;
  if(kind==="low"){const e=((playerLow[me()]||{})[role]||[]).find(x=>x[0]===label);weight=e?e[1]:0;}
  pending={kind:kind==="fun"?"fun":kind==="low"?"low":wheel==="Jackpot Wheel"?"jackpot":wheel==="Rules Wheel"?"rule":"choice",pick:label,role:role||"",weight,wheel};
  lockBtn.classList.remove("hidden");
 }
 return r;
};
function clearPending(){pending=null;lockBtn.classList.add("hidden");}
["#backToMain","#spinAgain","#useReroll","#newSession","#spinActiveWheel"].forEach(s=>{const b=$(s);if(b)b.addEventListener("click",clearPending);});
$("#activeWheelCanvas").addEventListener("click",()=>{if(busy)clearPending();});
$("#playerSelect").addEventListener("change",()=>{clearPending();wasLocked=null;redraw();});
const KIND_LABEL={fun:"Fun build",low:"Low Mastery",jackpot:"Jackpot",rule:"Rule",choice:"Friend's choice"};
lockBtn.onclick=()=>{
 if(!pending||busy)return;
 const r=round(),id=me(),lock=pending;
 if(!inRoom()&&!(loc.current[id]&&loc.current[id].steps))loc.current[id]={steps:[]};
 U({["current/"+id+"/locked"]:true,["current/"+id+"/lockedRound"]:r.n,["current/"+id+"/lock"]:lock});
 clearPending();
 setTokens(tokens()+1);
 if(window.squadPost)window.squadPost("🔒 locked in: "+lock.pick,KIND_LABEL[lock.kind]);
 if(window.wheelChime)window.wheelChime();
 tick();
};
/* While you're locked in the wheel can't be spun or rerolled. When the next game starts
   you're unlocked and sent back to the Main Wheel. */
let wasLocked=null;
function enforceLock(){
 const L=lockedFor(me());
 if(L){
  ["#spinActiveWheel","#useReroll","#backToMain","#spinAgain","#flowNext"].forEach(s=>{const b=$(s);if(b)b.classList.add("hidden");});
  const l=card(me()).lock||{};
  lockBar.innerHTML="🔒 Locked in"+(l.pick?": "+esc(l.pick)+' <small style="color:#a09b8c">('+esc(KIND_LABEL[l.kind]||"")+")</small>":"")+(inRoom()?"":"");
  lockBar.classList.remove("hidden");
  if(!busy&&resultBox.textContent.indexOf("🔒")<0)resultBox.textContent="🔒 Locked in. Good luck this game!";
 }else{
  lockBar.classList.add("hidden");
  if(wasLocked===true&&!busy){goMain();resultBox.textContent="New game! Spin your wheel.";}
 }
 wasLocked=L;
}

/* ---------- Solo gamble tokens: one per game, bank up to 3 ---------- */
const tokKey=()=>"srTokens_"+me();
function tokens(){try{const v=localStorage.getItem(tokKey());return v==null?1:Math.max(0,Math.min(MAX_TOKENS,Number(v)||0));}catch(e){return 1;}}
function setTokens(n){try{localStorage.setItem(tokKey(),String(Math.max(0,Math.min(MAX_TOKENS,n))));}catch(e){}redraw();}
const gambleBtn=document.createElement("button");gambleBtn.type="button";gambleBtn.className="btn secondary small hidden";gambleBtn.id="soloGamble";
actions.insertBefore(gambleBtn,actions.firstChild);
gambleBtn.onclick=()=>{if(!busy&&tokens()>0)openGamble();};

/* Gold next to the rerolls counter. */
const goldStatus=document.createElement("div");goldStatus.className="session-status";goldStatus.id="goldStatus";
$("#sessionStatus").insertAdjacentElement("afterend",goldStatus);

/* ---------- Predictions ---------- */
const TEAM_BETS=["We get 3+ dragons","We take first turret","We kill Baron","We get first blood","The game ends before 25 minutes","Our team gets 30+ kills","We don't lose an inhibitor","We take 3+ Void Grubs","We get the first dragon"];
const PROP_BETS=[(n,p)=>n+" gets 7+ kills on "+p,(n,p)=>n+" dies 8+ times on "+p,(n,p)=>n+" ends with more kills than deaths on "+p,(n,p)=>n+" gets a double kill on "+p,(n,p)=>n+" gets 10+ assists on "+p];
/* Player bets only for friends on a Fun build or Low Mastery pick, and never Jack.
   Lane only counts when he's actually in the room. */
function propTargets(){
 const on=onlineIds(),ids=["adam","cody","matt"].concat(on.includes("lane")?["lane"]:[]);
 return ids.filter(id=>{const c=card(id);return lockedFor(id)&&c.lock&&(c.lock.kind==="fun"||c.lock.kind==="low");});
}
function makePreds(n){
 const R=rng((API.room()||"solo"+Date.now())+":"+n),out=[];
 const targets=propTargets();
 if(targets.length&&R()<0.75){const id=pickOf(R,targets),c=card(id);out.push(pickOf(R,PROP_BETS)(nameOf(id),c.lock.pick));}
 const team=TEAM_BETS.slice();
 while(out.length<2){out.push(team.splice(Math.floor(R()*team.length),1)[0]);}
 return out;
}

/* ---------- The round ---------- */
let shownOpen={};
function openBets(){
 const r=round();
 /* Only these fields, so chips already in the lobby pot stay. */
 U({"round/n":r.n,"round/phase":"bet","round/preds":makePreds(r.n),"round/opened":TS});
 if(window.squadPost)window.squadPost("everyone's locked in. Bets are open!","🎲 Bets");
}
function tick(){
 const r=round();
 if(r.phase==="pick"&&isHost()){
  const on=onlineIds();
  if(on.length&&on.every(id=>lockedFor(id)))openBets();
 }
 if(r.phase==="bet"&&!shownOpen[(API.room()||"")+r.n]){
  shownOpen[(API.room()||"")+r.n]=true;
  if(inRoom()&&(!r.opened||now()-r.opened<120000))everyoneLocked();
 }
 if(r.phase==="done")payout();
 potTick();
}
function everyoneLocked(){
 const ids=lockedIds();
 const o=document.createElement("div");o.className="mg-overlay";
 o.innerHTML='<div class="mg-card"><div class="mg-kicker">Lobby</div><h2>🔒 Everyone\'s locked in!</h2>'+
  '<table class="gb-table">'+ids.map(id=>{const l=card(id).lock||{};return '<tr><td><b>'+esc(nameOf(id))+'</b></td><td>'+esc(l.pick||"")+'</td><td style="color:#a09b8c">'+esc(KIND_LABEL[l.kind]||"")+'</td></tr>';}).join("")+'</table>'+
  '<p class="mg-sub" style="margin-top:12px">Bets are open below the wheel: a free "Do we win?" bet and 2 predictions.</p><button class="btn" type="button">Let\'s bet</button></div>';
 document.body.appendChild(o);if(window.wheelChime)window.wheelChime();
 o.querySelector("button").onclick=()=>{o.remove();panel.scrollIntoView({behavior:"smooth",block:"center"});};
}
const myBets=()=>((round().bets||{})[me()])||{};
function escrow(b){return ["p0","p1"].reduce((s,k)=>s+((b[k]&&b[k].amt)||0),0);}
function placeBets(){
 const r=round();if(r.phase!=="bet")return;
 const old=myBets(),b={};
 const w=panel.querySelector('[data-free].on');if(w)b.win=w.dataset.free;
 for(const k of ["p0","p1"]){
  const side=panel.querySelector('[data-side^="'+k+':"].on'),amt=Math.max(0,Math.min(BET_CAP,Math.round(Number((panel.querySelector('#amt_'+k)||{}).value)||0)));
  if(side)b[k]={side:side.dataset.side.split(":")[1],amt};
 }
 const delta=escrow(b)-escrow(old);
 if(delta>goldOf(me())){API.toast("Not enough gold for that bet");return;}
 U({["round/bets/"+me()]:b});
 if(delta)addGold(-delta,delta>0?"Bet placed":"Bet lowered");
 else API.toast("Bets saved");
}
function settle(){
 const out={},r=round();
 for(const k of ["win","p0","p1"]){const on=panel.querySelector('[data-out^="'+k+':"].on');if(!on){API.toast("Tap how every bet ended first");return;}out[k]=on.dataset.out.split(":")[1]==="yes";}
 out.ts=TS;
 U({"round/outcome":out,"round/phase":"done"});
 if(window.squadPost)window.squadPost((out.win?"🏆 We won!":"💀 We lost.")+" Bets settled. 60 seconds to object.","🎲 Bets");
}
const lockedCount=()=>Math.max(1,lockedIds().length,Object.keys(round().bets||{}).length);
/* 2 objections void a bet (1 if only two of you are playing). */
function voided(k){
 if(!inRoom())return false;
 const n=Object.values(round().objections||{}).filter(o=>o&&o[k]).length;
 return n>=Math.max(1,Math.min(2,lockedCount()-1));
}
const windowOpen=()=>{const o=round().outcome;return inRoom()&&o&&now()<(o.ts||0)+OBJECT_MS;};
/* What a player gets back from the bets: free bet +50 if right, predictions split the losers'
   you bet against the house, so a right call doubles your wager no matter how others bet. Voided bets refund. */
function payoutFor(id){
 const r=round(),o=r.outcome,bets=r.bets||{},b=bets[id]||{};let total=0;const lines=[];
 if(!o)return{total,lines};
 if(b.win){if(voided("win"))lines.push("Free bet voided");else if((b.win==="yes")===o.win){total+=FREE_BET;lines.push("Free bet +"+FREE_BET);}else lines.push("Free bet missed");}
 ["p0","p1"].forEach((k,i)=>{
  const x=b[k];if(!x||!x.amt)return;
  if(voided(k)){total+=x.amt;lines.push("Bet "+(i+1)+" refunded");return;}
  const res=o[k]?"yes":"no";
  if(x.side===res){total+=x.amt*2;lines.push("Bet "+(i+1)+" +"+x.amt);}
  else lines.push("Bet "+(i+1)+" −"+x.amt);
 });
 return{total,lines};
}
let paidLocal={};
function payout(){
 const r=round(),o=r.outcome;if(!o||windowOpen())return;
 const key=(API.room()||"solo")+":"+r.n+":"+me()+":"+(o.ts||0);
 if(paidLocal[key]||(r.paid||{})[me()])return;
 paidLocal[key]=true;
 const {total,lines}=payoutFor(me());
 U({["round/paid/"+me()]:{total,ts:TS}});
 if(total)addGold(total,"Bets paid out: "+lines.join(" · "));
 else if(lines.length)API.toast("Bets: "+lines.join(" · "));
}
/* K/D/A gold: each kill 30, each assist 18, each death −15 (never below 0), so a 20/5/3 carry and a
   1/2/30 enchanter both land around 550. Plus 50 for playing, 100 for a win, 50 for finishing your
   challenge and 50 for suffering through your lowest-mastery champion. Capped at 750 a game. */
const KDA_MAX=750;
function kdaGold(k,d,a,won,rule,lock){
 const score=Math.max(0,30*k+18*a-15*d);
 const pity=lock&&lock.kind==="low"&&lock.weight>=1.5?50:0;
 return{score,pity,total:Math.min(KDA_MAX,50+score+(won?100:0)+(rule?50:0)+pity)};
}
function submitKda(){
 const r=round(),v=id=>Math.max(0,Math.min(99,Math.round(Number(panel.querySelector(id).value)||0)));
 const k=v("#kdaK"),d=v("#kdaD"),a=v("#kdaA"),rule=panel.querySelector("#kdaRule").checked;
 if((r.kda||{})[me()])return;
 const c=card(me()),g=kdaGold(k,d,a,!!(r.outcome&&r.outcome.win),rule,c&&c.lock);
 U({["round/kda/"+me()]:{k,d,a,rule,gold:g.total}});
 addGold(g.total,"K/D/A "+k+"/"+d+"/"+a);
 if(window.squadPost)window.squadPost("went "+k+"/"+d+"/"+a+" and earned "+g.total+" gold","🏁 K/D/A");
}
function nextGame(){
 const r=round();
 if(!inRoom()){loc.current={};}
 U({round:{n:r.n+1,phase:"pick"}});
 if(window.squadPost)window.squadPost("started game "+(r.n+1)+". Spin your wheels!","👑 Leader");
}

/* ---------- Lobby pot: a vote at the top of the room, any time ----------
   Tap "I'm in". Once everyone online (2+) is in, everyone automatically throws in 75 gold
   (or all they have, gold never goes negative) and the pot wheel picks one winner.
   rooms/<CODE>/potVote/<id> = true, rooms/<CODE>/potSpin = {id, amounts:{player:gold}, winner, ts} */
const POT_IN=75;
const potBar=document.createElement("div");potBar.className="gb-potbar hidden";
const sqBar=document.querySelector(".sq-bar");if(sqBar)sqBar.insertAdjacentElement("afterend",potBar);
function drawPotBar(){
 if(!inRoom()){potBar.classList.add("hidden");return;}
 const on=onlineIds(),votes=Object.keys(S().potVote||{}).filter(id=>on.includes(id)),mine=votes.includes(me());
 const h='🎰 <b>Lobby pot</b> <span class="gb-tally">Everyone online throws in '+POT_IN+' gold (or all they have) and one winner takes it all.</span> '+
  '<span class="gb-potcount">'+votes.length+'/'+on.length+' in'+(votes.length?': '+votes.map(nameOf).map(esc).join(", "):'')+'</span>'+
  '<button class="gb-pick'+(mine?' on':'')+'" data-pot="1" type="button">'+(mine?'✅ I\'m in (tap to cancel)':'I\'m in')+'</button>';
 potBar.classList.remove("hidden");
 if(potBar._h!==h){potBar._h=h;potBar.innerHTML=h;}
}
potBar.addEventListener("click",e=>{if(!e.target.closest("[data-pot]"))return;
 if((S().potVote||{})[me()])API.remove("potVote/"+me());else{API.write("potVote/"+me(),true);if(window.squadPost)window.squadPost("wants a lobby pot 🎰","🎰 Lobby pot");}});
let potSeen={};
function potTick(){
 if(!inRoom())return;
 const on=onlineIds(),votes=S().potVote||{},sp=S().potSpin;
 /* Host starts the spin once everyone online has voted. */
 if(isHost()&&on.length>=2&&on.every(id=>votes[id])&&!(sp&&now()-(sp.ts||0)<15000)){
  const amounts={};on.forEach(id=>amounts[id]=Math.min(POT_IN,goldOf(id)));
  const ids=on.filter(id=>amounts[id]>0).sort();
  if(ids.length>=2){
   const pid=API.key(),winner=ids[Math.floor(rng((API.room()||"")+":"+pid)()*ids.length)];
   const upd={potSpin:{id:pid,amounts,winner,ts:TS}};on.forEach(id=>upd["potVote/"+id]=null);
   U(upd);
   if(window.squadPost)window.squadPost("🎰 Lobby pot is spinning!","🎰 Lobby pot");
  }
 }
 /* Everyone pays their own share; the winner collects. Each spin is handled once per player. */
 if(sp&&sp.id&&!potSeen[sp.id]){
  potSeen[sp.id]=true;
  let done={};try{done=JSON.parse(localStorage.getItem("srPotDone")||"{}");}catch(e){}
  const amt=(sp.amounts||{})[me()];
  if(amt!=null&&!done[sp.id]){
   const total=Object.values(sp.amounts).reduce((a,b)=>a+b,0);
   const net=(sp.winner===me()?total:0)-amt;
   setTimeout(()=>{let d2={};try{d2=JSON.parse(localStorage.getItem("srPotDone")||"{}");}catch(e){}if(d2[sp.id])return;d2[sp.id]=1;try{localStorage.setItem("srPotDone",JSON.stringify(d2));}catch(e){}
    if(net)addGold(net,sp.winner===me()?"You won the lobby pot!":"Lobby pot");},3600);
   if(now()-(sp.ts||0)<60000)potWheel(Object.keys(sp.amounts).filter(id=>sp.amounts[id]>0).sort(),sp.winner,total);
  }
 }
}
function potWheel(ids,w,total){
 const strip=[];for(let i=0;i<28;i++)strip.push(nameOf(ids[i%ids.length]));strip.push(nameOf(w),nameOf(ids[0]));
 const o=document.createElement("div");o.className="mg-overlay";
 o.innerHTML='<div class="mg-card"><div class="mg-kicker">Lobby pot · '+total+' gold</div><h2>🎰 Who takes the pot?</h2>'+
  '<div class="mg-reel"><div class="mg-reel-strip">'+strip.map(x=>'<div>'+esc(x)+'</div>').join("")+'</div><i></i></div><div class="mg-status">&nbsp;</div><button class="btn hidden" type="button">Nice</button></div>';
 document.body.appendChild(o);
 const el=o.querySelector(".mg-reel-strip"),rowH=56,target=(strip.length-2)*rowH,dur=3400,t0=performance.now();let last=-1;
 (function f(t){
  const k=Math.min(1,(t-t0)/dur),y=target*(1-Math.pow(1-k,4));el.style.transform="translateY("+(-y)+"px)";
  const row=Math.floor(y/rowH);if(row!==last){last=row;if(window.wheelClick)window.wheelClick(1-k);}
  if(k<1)requestAnimationFrame(f);
  else{if(window.wheelChime)window.wheelChime();o.querySelector(".mg-reel").classList.add("hit");
   o.querySelector(".mg-status").innerHTML=(w===me()?"🏆 You win ":"🏆 "+esc(nameOf(w))+" wins ")+'<span class="gb-gold">'+total+' gold</span>!';
   const b=o.querySelector("button");b.classList.remove("hidden");b.onclick=()=>o.remove();}
 })(t0);
}
/* ---------- The panel under the wheel ---------- */
function betBlock(k,q,b,r){
 const open=r.phase==="bet",x=b[k]||{},all=Object.values(r.bets||{}).map(v=>v&&v[k]).filter(Boolean);
 const yes=all.filter(v=>v.side==="yes"),no=all.filter(v=>v.side==="no");
 const o=r.outcome,res=o?(voided(k)?'<span class="gb-res void">Voided</span>':'<span class="gb-res '+(o[k]?'yes':'no')+'">'+(o[k]?'YES':'NO')+'</span>'):"";
 return '<div class="gb-bet"><div class="q">🔮 '+esc(q)+' '+res+'</div><div class="gb-row">'+
  '<button class="gb-pick'+(x.side==="yes"?' on':'')+'" data-side="'+k+':yes" '+(open?'':'disabled')+'>Yes</button>'+
  '<button class="gb-pick no'+(x.side==="no"?' on':'')+'" data-side="'+k+':no" '+(open?'':'disabled')+'>No</button>'+
  '<label>Wager <input type="number" id="amt_'+k+'" min="0" max="'+BET_CAP+'" step="10" value="'+(x.amt||0)+'" '+(open?'':'disabled')+'> 💰</label>'+
  '<span class="gb-tally">'+yes.length+' yes · '+no.length+' no</span></div></div>';
}
function freeBlock(b,r){
 const open=r.phase==="bet",all=Object.values(r.bets||{}).map(v=>v&&v.win).filter(Boolean);
 const o=r.outcome,res=o?(voided("win")?'<span class="gb-res void">Voided</span>':'<span class="gb-res '+(o.win?'yes':'no')+'">'+(o.win?'WON':'LOST')+'</span>'):"";
 return '<div class="gb-bet"><div class="q">🆓 Do we win? <small>Free bet · right answer pays '+FREE_BET+' gold</small> '+res+'</div><div class="gb-row">'+
  '<button class="gb-pick'+(b.win==="yes"?' on':'')+'" data-free="yes" '+(open?'':'disabled')+'>We win</button>'+
  '<button class="gb-pick no'+(b.win==="no"?' on':'')+'" data-free="no" '+(open?'':'disabled')+'>We lose</button>'+
  '<span class="gb-tally">'+all.filter(v=>v==="yes").length+' win · '+all.filter(v=>v==="no").length+' lose</span></div></div>';
}
function outcomeBlock(r){
 const row=(k,q)=>'<div class="gb-bet"><div class="q">'+esc(q)+'</div><div class="gb-row"><button class="gb-pick" data-out="'+k+':yes">'+(k==="win"?"We won":"Yes")+'</button><button class="gb-pick no" data-out="'+k+':no">'+(k==="win"?"We lost":"No")+'</button></div></div>';
 return row("win","🏁 Did we win?")+row("p0","🔮 "+r.preds[0])+row("p1","🔮 "+r.preds[1])+'<div class="gb-actions"><button class="btn" data-act="settle" type="button">✅ Settle bets</button></div>';
}
function panelHtml(){
 const r=round(),host=isHost(),L=lockedFor(me()),b=myBets(),on=onlineIds();
 const lead=inRoom()?'<small>👑 Leader: '+esc(nameOf(leader())||"nobody")+(on.includes(leader())?'':' (offline)')+'</small>':'<small>Playing solo</small>';
 let h='<h3><span>🎲 Game '+r.n+'</span>'+lead+'</h3>';
 if(r.phase==="pick"){
  if(!L&&!lockedIds().length&&!inRoom())return "";
  const waiting=on.filter(id=>!lockedFor(id));
  h+='<p>'+(L?'🔒 You\'re locked in. ':'Spin and reroll, then hit <b>🔒 Lock In</b>. ')+(waiting.length?'Waiting for: <b>'+waiting.map(nameOf).map(esc).join(", ")+'</b>':'')+'</p>'+
   '<p class="gb-tally">Bets open when everyone online is locked in.</p>';
  if(host&&inRoom()&&lockedIds().length&&waiting.length)h+='<div class="gb-actions"><button class="btn secondary small" data-act="open" type="button">Open bets now</button></div>';
 }else if(r.phase==="bet"||r.phase==="play"){
  h+='<p>'+(r.phase==="bet"?'Bets are open. Max '+BET_CAP+' gold per prediction. You bet against the house: a right call doubles your wager.':'🎮 Game in progress. Bets are closed. GLHF!')+'</p>';
  h+=freeBlock(b,r)+betBlock("p0",r.preds[0],b,r)+betBlock("p1",r.preds[1],b,r);
  h+='<div class="gb-actions">'+(r.phase==="bet"?'<button class="btn" data-act="place" type="button">💰 Save my bets</button>':'')+
   (host&&r.phase==="bet"?'<button class="btn secondary" data-act="close" type="button">▶ Close bets · game starting</button>':'')+
   (host&&r.phase==="play"?'<button class="btn" data-act="over" type="button">🏁 Game over</button>':'')+'</div>';
  if(!host)h+='<p class="gb-tally">'+esc(nameOf(leader()))+' closes bets and settles them after the game.</p>';
 }else if(r.phase==="settle"){
  h+=host?'<p>How did it go? Tap the result of each bet.</p>'+outcomeBlock(r):'<p>⏳ Waiting for <b>'+esc(nameOf(leader()))+'</b> to settle the bets…</p>';
 }else if(r.phase==="done"){
  h+=freeBlock(b,r)+betBlock("p0",r.preds[0],b,r)+betBlock("p1",r.preds[1],b,r);
  if(windowOpen()){
   const ob=(round().objections||{})[me()]||{};
   h+='<p>Paying out in <b class="gb-count" data-until="'+((r.outcome.ts||0)+OBJECT_MS)+'"></b>. Wrong result? Object (2 objections void a bet):</p><div class="gb-actions">'+
    [["win","Do we win"],["p0","Bet 1"],["p1","Bet 2"]].map(([k,t])=>{
     /* Show who objected and how many it takes to void the bet. */
     const who=Object.keys(r.objections||{}).filter(id=>(r.objections[id]||{})[k]),need=Math.max(1,Math.min(2,lockedCount()-1));
     return '<button class="btn secondary small" data-obj="'+k+'" '+(ob[k]||host?'disabled':'')+' type="button">✋ '+t+(ob[k]?' (objected)':'')+'</button>'+
      '<span class="gb-tally">'+who.length+'/'+need+(who.length?': '+who.map(nameOf).map(esc).join(", "):'')+(who.length>=need?' · voided':'')+'</span>';}).join("")+'</div>';
  }else{
   const p=(r.paid||{})[me()];
   h+='<p>'+(p?'💰 Your bets paid <b class="gb-gold">'+p.total+'</b> gold.':'💰 Paying out…')+'</p>';
  }
  const kda=r.kda||{};
  if(!kda[me()])h+='<div class="gb-bet"><div class="q">🏁 Your K/D/A <small>Kills 30 · assists 18 · deaths −15 · +50 for playing · +100 for a win · +50 if you completed your challenge · max 750</small></div><div class="gb-kda">'+
   '<label>K <input type="number" id="kdaK" min="0" max="99" value=""></label><label>D <input type="number" id="kdaD" min="0" max="99" value=""></label><label>A <input type="number" id="kdaA" min="0" max="99" value=""></label>'+
   '<label><input type="checkbox" id="kdaRule"> I completed my challenge</label><button class="btn small" data-act="kda" type="button">Submit</button></div></div>';
  const rows=Object.keys(kda);
  if(rows.length)h+='<table class="gb-table"><tr><th>Player</th><th>K/D/A</th><th>Challenge</th><th>Gold</th></tr>'+rows.map(id=>{const x=kda[id];return '<tr><td>'+esc(nameOf(id))+'</td><td>'+x.k+'/'+x.d+'/'+x.a+'</td><td>'+(x.rule?'✅':'—')+'</td><td class="gb-gold">+'+x.gold+'</td></tr>';}).join("")+'</table>';
  h+='<div class="gb-actions"><button class="btn secondary" data-act="feedback" type="button">😃 How did that game feel?</button>'+(host?'<button class="btn" data-act="next" type="button">▶ Next game</button>':'')+'</div>';
 }
 if(inRoom()&&leader()&&!on.includes(leader())&&leader()!==me())h+='<div class="gb-actions"><button class="btn secondary small" data-act="lead" type="button">👑 Make me leader</button></div>';
 return h;
}
let lastHtml="";
function drawPanel(){
 const h=panelHtml();
 panel.classList.toggle("hidden",!h);
 if(h===lastHtml)return;
 /* Keep whatever you're typing when the panel redraws. */
 const keep={};panel.querySelectorAll("input").forEach(i=>{if(i.id)keep[i.id]=i.type==="checkbox"?i.checked:i.value;});
 const picks=[...panel.querySelectorAll(".gb-pick.on")].map(b=>b.dataset.side||b.dataset.free&&"free:"+b.dataset.free||b.dataset.out&&"out:"+b.dataset.out);
 const wasBet=lastHtml.indexOf('data-act="place"')>=0;
 lastHtml=h;panel.innerHTML=h;
 panel.querySelectorAll("input").forEach(i=>{if(i.id in keep&&!i.disabled){if(i.type==="checkbox")i.checked=keep[i.id];else if(i.id.startsWith("kda")||wasBet)i.value=keep[i.id];}});
 if(wasBet&&round().phase==="bet")picks.forEach(p=>{if(!p)return;let b;
  if(p.startsWith("free:")){panel.querySelectorAll("[data-free]").forEach(x=>x.classList.toggle("on",x.dataset.free===p.slice(5)));}
  else if(!p.startsWith("out:")){const k=p.split(":")[0];panel.querySelectorAll('[data-side^="'+k+':"]').forEach(x=>x.classList.toggle("on",x.dataset.side===p));}});
 if(round().phase==="settle")picks.forEach(p=>{if(p&&p.startsWith("out:")){const v=p.slice(4),k=v.split(":")[0];panel.querySelectorAll('[data-out^="'+k+':"]').forEach(x=>x.classList.toggle("on",x.dataset.out===v));}});
 countdown();
}
panel.addEventListener("click",e=>{
 const t=e.target.closest("button");if(!t||t.disabled)return;
 if(t.dataset.free)panel.querySelectorAll("[data-free]").forEach(x=>x.classList.toggle("on",x===t));
 if(t.dataset.side){const k=t.dataset.side.split(":")[0];panel.querySelectorAll('[data-side^="'+k+':"]').forEach(x=>x.classList.toggle("on",x===t));
  const amt=panel.querySelector("#amt_"+k);if(amt&&!Number(amt.value))amt.value=Math.min(50,goldOf(me()));}
 if(t.dataset.out){const k=t.dataset.out.split(":")[0];panel.querySelectorAll('[data-out^="'+k+':"]').forEach(x=>x.classList.toggle("on",x===t));}
 if(t.dataset.obj){U({["round/objections/"+me()+"/"+t.dataset.obj]:true});if(window.squadPost)window.squadPost("objected to a bet result","✋ Objection");}
 const a=t.dataset.act;
 if(a==="place")placeBets();
 if(a==="open")openBets();
 if(a==="close"){U({"round/phase":"play"});if(window.squadPost)window.squadPost("closed the bets. GLHF!","👑 Leader");}
 if(a==="over")U({"round/phase":"settle"});
 if(a==="settle")settle();
 if(a==="kda")submitKda();
 if(a==="next")nextGame();
 if(a==="feedback"&&window.openFeedback)window.openFeedback();
 if(a==="lead")U({leader:me()});
});
function countdown(){
 panel.querySelectorAll(".gb-count").forEach(el=>{const s=Math.max(0,Math.ceil((Number(el.dataset.until)-now())/1000));el.textContent=s+"s";});
}

/* ---------- Gold and duel button on each squad card ---------- */
window.squadCardExtra=id=>'<span class="gb-gold">💰 '+goldOf(id)+'</span>'+(window.duelButton?window.duelButton(id):'');

function redraw(board){
 goldStatus.innerHTML='<span class="gb-gold">💰 '+goldOf(me())+' gold</span>';
 const t=tokens();
 gambleBtn.textContent="🎲 Solo gamble ("+t+")";
 /* Only before you spin: on the Main Wheel with nothing rolled yet. */
 gambleBtn.classList.toggle("hidden",!(t>0&&currentStage==="main"&&!busy&&!pending&&!lockedFor(me())&&$("#flowTitle").textContent==="Main Wheel"&&!$("#spinActiveWheel").classList.contains("hidden")));
 enforceLock();drawPanel();drawPotBar();
 if(board!==false&&inRoom())API.redraw();
}
window.srGambleRedraw=redraw;
API.onChange(()=>{redraw(false);tick();});
setInterval(()=>{redraw(false);tick();countdown();},1000);
window.srGamble={lockedFor,goldOf,addGold,BET_CAP,redraw,addToken:()=>{setTokens(tokens()+1);return true;}};

/* ---------- Solo gamble ---------- */
const SOLO_GAMES=[["blackjack","🃏 Blackjack"],["plinko","🔻 Plinko"],["roulette","🎡 Roulette"],["highlow","🂠 High card / Low card"],["coin","🪙 Coin flip"],["crash","🚀 Crash"],["mines","🍄 Mines"],["slots","🎰 Slots"],["scratch","🎫 Scratch card"]];
let gOverlay=null,gCard=null;
function gModal(html){
 if(!gOverlay){gOverlay=document.createElement("div");gOverlay.className="mg-overlay";gCard=document.createElement("div");gCard.className="mg-card";gOverlay.appendChild(gCard);document.body.appendChild(gOverlay);}
 gCard.innerHTML=html;return gCard;
}
function gClose(){if(gOverlay){gOverlay.remove();gOverlay=null;}}
function openGamble(){
 const g=goldOf(me()),rr=(sessions[me()]||{}).rerollsLeft||0;
 const amts=[25,50,100,150].filter(a=>a<=SOLO_CAP);
 const c=gModal('<div class="mg-kicker">Solo gamble · '+tokens()+' token'+(tokens()===1?'':'s')+'</div><h2>🎲 Feeling lucky?</h2>'+
  '<p class="mg-sub">Pick your stake, then the gamble wheel picks the game. You have <b class="gb-gold">'+g+' gold</b> and <b>'+rr+' reroll'+(rr===1?'':'s')+'</b>.</p>'+
  '<div class="gb-stakes">'+amts.map(a=>'<button class="btn secondary" data-g="'+a+'" '+(a>g?'disabled':'')+' type="button">'+a+' 💰</button>').join("")+'</div>'+
  '<div class="gb-stakes"><button class="btn secondary" data-r="1" '+(rr>0?'':'disabled')+' type="button">🎟 Bet 1 reroll (win one more)</button></div>'+
  '<p class="mg-sub">One token per game, bank up to '+MAX_TOKENS+'. You earn a token each time you lock in.</p><button class="btn secondary small" data-x="1" type="button">Not now</button>');
 c.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>spinGambleWheel({gold:+b.dataset.g}));
 c.querySelector("[data-r]").onclick=()=>spinGambleWheel({reroll:1});
 c.querySelector("[data-x]").onclick=gClose;
}
function stakeText(s){return s.gold?s.gold+" gold":"1 reroll";}
/* The gamble wheel: a slot reel that lands on the game you'll play. */
function spinGambleWheel(stake){
 setTokens(tokens()-1);
 const pick=SOLO_GAMES[Math.floor(Math.random()*SOLO_GAMES.length)];
 const strip=[];for(let i=0;i<30;i++)strip.push(SOLO_GAMES[Math.floor(Math.random()*SOLO_GAMES.length)][1]);strip.push(pick[1],SOLO_GAMES[0][1]);
 const c=gModal('<div class="mg-kicker">Gamble wheel · stake '+stakeText(stake)+'</div><h2>Rolling your game…</h2>'+
  '<div class="mg-reel"><div class="mg-reel-strip">'+strip.map(r=>'<div>'+r+'</div>').join("")+'</div><i></i></div><div class="mg-status">&nbsp;</div>');
 const el=c.querySelector(".mg-reel-strip"),rowH=56,target=(strip.length-2)*rowH,dur=2600,t0=performance.now();let last=-1;
 (function f(t){
  const k=Math.min(1,(t-t0)/dur),y=target*(1-Math.pow(1-k,4));el.style.transform="translateY("+(-y)+"px)";
  const row=Math.floor(y/rowH);if(row!==last){last=row;if(window.wheelClick)window.wheelClick(1-k);}
  if(k<1)requestAnimationFrame(f);
  else{if(window.wheelChime)window.wheelChime();c.querySelector(".mg-reel").classList.add("hit");setTimeout(()=>GAMES[pick[0]](stake,m=>settleGamble(stake,m,pick[1])),900);}
 })(t0);
}
function settleGamble(stake,mult,game){
 let msg;
 if(stake.gold){
  const net=Math.round(stake.gold*mult)-stake.gold;
  if(net)addGold(net,game);
  msg=net>0?"🏆 You won <b class='gb-gold'>"+net+" gold</b>!":net<0?"💀 You lost <b>"+(-net)+" gold</b>.":"🤝 Push. You get your gold back.";
  if(window.squadPost)window.squadPost(net>0?"won "+net+" gold at "+game:net<0?"lost "+(-net)+" gold at "+game:"pushed at "+game,"🎲 Solo gamble");
 }else{
  const s=sessions[me()];
  if(mult>1){s.rerollsLeft++;msg="🏆 You won a reroll!";}else if(mult<1){s.rerollsLeft=Math.max(0,s.rerollsLeft-1);msg="💀 You lost a reroll.";}else msg="🤝 Push. You keep your reroll.";
  if(typeof refreshSessionStatus==="function")refreshSessionStatus();
  if(window.squadPost)window.squadPost((mult>1?"won a reroll at ":mult<1?"lost a reroll at ":"pushed at ")+game,"🎲 Solo gamble");
 }
 const c=gModal('<div class="mg-result"><div class="mg-kicker">'+esc(game)+'</div><h3 class="'+(mult>1?'win':mult<1?'lose':'')+'">'+(mult>1?'Winner!':mult<1?'Busted!':'Push')+'</h3><p>'+msg+'</p><p class="mg-sub">'+(mult!==1?'Payout ×'+mult:'')+'</p><button class="btn" type="button">Back to the wheel</button></div>');
 c.querySelector("button").onclick=gClose;redraw();
}
const SUITS=["♠","♥","♦","♣"],RANKS=["2","3","4","5","6","7","8","9","10","J","Q","K","A"];
function deck(){const d=[];for(const s of SUITS)for(let r=0;r<13;r++)d.push({r,s});for(let i=d.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]];}return d;}
const cardHtml=(c,back)=>'<div class="gb-card'+(back?' back':'')+(c&&(c.s==="♥"||c.s==="♦")?' red':'')+'">'+(back||!c?'':RANKS[c.r]+c.s)+'</div>';
const champImg=id=>'https://ddragon.leagueoflegends.com/cdn/'+((typeof riotAssets!=="undefined"&&riotAssets.version)||"16.24.1")+'/img/champion/'+id+'.png';
const GAMES={
 /* Crash: the multiplier climbs until it crashes at a random point. Cash out before it does. */
 crash(stake,done){
  const u=Math.random(),point=Math.max(1,Math.min(20,Math.floor(0.97/(1-u)*100)/100));
  const c=gModal('<div class="mg-kicker">Crash · stake '+stakeText(stake)+'</div><h2>🚀 Cash out before it crashes</h2><div class="gb-crash" id="gbM">×1.00</div><canvas class="gb-plinko" width="330" height="140"></canvas>'+
   '<p class="mg-sub">It can crash any moment, even right away.</p><div class="mg-row"><button class="btn" id="gbGo" type="button">🚀 Launch</button><button class="btn hidden" id="gbOut" type="button">💰 Cash out</button></div><div class="mg-status" id="gbSt">&nbsp;</div>');
  const M=c.querySelector("#gbM"),cv=c.querySelector("canvas"),x=cv.getContext("2d");let over=false,m=1,t0=0;const pts=[];
  const draw=()=>{x.clearRect(0,0,330,140);x.strokeStyle=over&&m>=point?"#ff6b6b":"#4fd18b";x.lineWidth=3;x.beginPath();pts.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.stroke();};
  c.querySelector("#gbGo").onclick=e=>{e.target.classList.add("hidden");const out=c.querySelector("#gbOut");out.classList.remove("hidden");t0=performance.now();
   (function f(t){if(over)return;const s=(t-t0)/1000;m=Math.floor(Math.exp(0.32*s)*100)/100;
    if(m>=point){m=point;over=true;M.textContent="💥 ×"+point.toFixed(2);M.classList.add("bust");out.disabled=true;draw();c.querySelector("#gbSt").textContent="Crashed!";setTimeout(()=>done(0),1100);return;}
    M.textContent="×"+m.toFixed(2);pts.push([Math.min(325,5+s*32),135-Math.min(130,Math.log(m)*60)]);draw();requestAnimationFrame(f);})(t0);
   out.onclick=()=>{if(over)return;over=true;out.disabled=true;M.classList.add("cash");c.querySelector("#gbSt").textContent="Cashed out at ×"+m.toFixed(2)+" (it would've crashed at ×"+point.toFixed(2)+")";setTimeout(()=>done(m),1300);};
  };
 },
 /* Mines: 16 tiles, 3 hide Teemo mushrooms. Every safe tile raises your payout; cash out any time. */
 mines(stake,done){
  const N=16,B=3,bombs=new Set();while(bombs.size<B)bombs.add(Math.floor(Math.random()*N));
  const mult=k=>{let v=0.97;for(let i=0;i<k;i++)v*=(N-i)/(N-B-i);return Math.min(20,Math.floor(v*100)/100);};
  let safe=0,over=false;
  const c=gModal('<div class="mg-kicker">Mines · stake '+stakeText(stake)+'</div><h2>🍄 Avoid the mushrooms</h2><p class="mg-sub">3 of these 16 tiles are Teemo mushrooms. Each safe tile pays more.</p>'+
   '<div class="gb-mines">'+Array.from({length:N},(_,i)=>'<button data-t="'+i+'" type="button"></button>').join("")+'</div>'+
   '<div class="mg-row"><button class="btn" id="gbOut" disabled type="button">💰 Cash out</button></div><div class="mg-status" id="gbSt">Next tile: ×'+mult(1)+'</div>');
  const out=c.querySelector("#gbOut"),stt=c.querySelector("#gbSt"),tiles=[...c.querySelectorAll("[data-t]")];
  const reveal=()=>tiles.forEach((t,i)=>{if(bombs.has(i)){t.textContent="🍄";t.classList.add("bomb");}});
  tiles.forEach(t=>t.onclick=()=>{
   if(over||t.classList.contains("safe"))return;const i=+t.dataset.t;
   if(bombs.has(i)){over=true;reveal();t.classList.add("hit");stt.textContent="Mushroom! Teemo got you.";out.disabled=true;setTimeout(()=>done(0),1300);return;}
   safe++;t.textContent="💎";t.classList.add("safe");out.disabled=false;out.textContent="💰 Cash out ×"+mult(safe);
   if(safe===N-B){over=true;stt.textContent="Cleared the board!";setTimeout(()=>done(mult(safe)),900);}else stt.textContent="Next tile: ×"+mult(safe+1);
  });
  out.onclick=()=>{if(over||!safe)return;over=true;reveal();stt.textContent="Cashed out at ×"+mult(safe);setTimeout(()=>done(mult(safe)),1100);};
 },
 /* Slots: 3 reels of champions. A pair pays ×1.8, three of a kind ×5, three Yuumis ×20. */
 slots(stake,done){
  const S=["Teemo","Yasuo","Jinx","Garen","Lux","Yuumi"];
  const c=gModal('<div class="mg-kicker">Slots · stake '+stakeText(stake)+'</div><h2>🎰 Pull the lever</h2><div class="gb-slots">'+[0,1,2].map(i=>'<div class="gb-reel" id="gbR'+i+'"><img src="'+champImg(S[i])+'" alt=""></div>').join("")+'</div>'+
   '<p class="mg-sub">Pair ×1.8 · Three of a kind ×5 · Three Yuumis ×20</p><div class="mg-row"><button class="btn" id="gbPull" type="button">🎰 Pull</button></div><div class="mg-status" id="gbSt">&nbsp;</div>');
  c.querySelector("#gbPull").onclick=e=>{
   e.target.disabled=true;const res=[0,1,2].map(()=>S[Math.floor(Math.random()*S.length)]);let stopped=0;
   [0,1,2].forEach(i=>{const img=c.querySelector("#gbR"+i+" img");const iv=setInterval(()=>{img.src=champImg(S[Math.floor(Math.random()*S.length)]);if(window.wheelClick)window.wheelClick(0.7);},90);
    setTimeout(()=>{clearInterval(iv);img.src=champImg(res[i]);img.parentElement.classList.add("stop");stopped++;
     if(stopped===3){const n=Math.max(...res.map(x=>res.filter(y=>y===x).length));
      const m=n===3?(res[0]==="Yuumi"?20:5):n===2?1.8:0;c.querySelector("#gbSt").textContent=n===3?"THREE "+res[0].toUpperCase()+"S!":n===2?"A pair!":"Nothing.";setTimeout(()=>done(m),1100);}},900+i*600);});
  };
 },
 /* Scratch card: scratch 6 tiles. Three or more of the same champion wins (four doubles it). */
 scratch(stake,done){
  const S=[["Yuumi",1,15],["Lux",2,6],["Jinx",3,4],["Yasuo",4,2.5],["Garen",5,2],["Teemo",6,0]],tot=S.reduce((a,x)=>a+x[1],0);
  const roll=()=>{let v=Math.random()*tot;for(const x of S){v-=x[1];if(v<0)return x[0];}return "Teemo";};
  const tiles=Array.from({length:6},roll);let open=0;
  const c=gModal('<div class="mg-kicker">Scratch card · stake '+stakeText(stake)+'</div><h2>🎫 Scratch all 6</h2><div class="gb-scratch">'+tiles.map((t,i)=>'<button data-s="'+i+'" type="button"><img src="'+champImg(t)+'" alt=""></button>').join("")+'</div>'+
   '<p class="mg-sub">3 of a kind: Yuumi ×15 · Lux ×6 · Jinx ×4 · Yasuo ×2.5 · Garen ×2 · Teemo ×0. Four of a kind doubles it.</p><div class="mg-row"><button class="btn secondary small" id="gbAll" type="button">Scratch all</button></div><div class="mg-status" id="gbSt">&nbsp;</div>');
  const finish=()=>{let best=0,name="";for(const [n,,m] of S){const k=tiles.filter(t=>t===n).length;if(k>=3&&m*(k>=4?2:1)>best){best=m*(k>=4?2:1);name=n;}}
   const tri=S.find(([n])=>tiles.filter(t=>t===n).length>=3);
   c.querySelector("#gbSt").textContent=best?"Three "+name+"s! ×"+best:tri&&tri[0]==="Teemo"?"Three Teemos. Of course.":"No match.";setTimeout(()=>done(best),1200);};
  const scratch=b=>{if(b.classList.contains("open"))return;b.classList.add("open");if(window.wheelClick)window.wheelClick(0.6);open++;if(open===6)finish();};
  c.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>scratch(b));
  c.querySelector("#gbAll").onclick=e=>{e.target.disabled=true;[...c.querySelectorAll("[data-s]")].forEach((b,i)=>setTimeout(()=>scratch(b),i*180));};
 },
 coin(stake,done){
  const c=gModal('<div class="mg-kicker">Coin flip · stake '+stakeText(stake)+'</div><h2>🪙 Call it</h2><div class="gb-coin" id="gbCoin">🪙</div><p class="mg-sub">Pays ×2.</p><div class="mg-row"><button class="btn" data-c="Heads" type="button">Heads</button><button class="btn" data-c="Tails" type="button">Tails</button></div><div class="mg-status" id="gbSt">&nbsp;</div>');
  c.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{
   c.querySelectorAll("[data-c]").forEach(x=>x.disabled=true);
   const res=Math.random()<0.5?"Heads":"Tails",coin=c.querySelector("#gbCoin");coin.classList.add("flip");
   setTimeout(()=>{coin.textContent=res==="Heads"?"👑":"🦅";c.querySelector("#gbSt").textContent=res+"!";setTimeout(()=>done(res===b.dataset.c?2:0),900);},1200);
  });
 },
 roulette(stake,done){
  /* 15 pockets: 7 red, 7 black, 1 green. Red/black pay ×2, green pays ×14. */
  const pockets=["G"];for(let i=0;i<7;i++)pockets.push("R","B");
  const col={R:"#b3202a",B:"#1a1a1a",G:"#1f8a3c"},name={R:"Red",B:"Black",G:"Green"};
  const c=gModal('<div class="mg-kicker">Roulette · stake '+stakeText(stake)+'</div><h2>🎡 Red, black or green?</h2><div class="gb-strip"><div class="s" id="gbS"></div><i></i></div>'+
   '<div class="mg-row"><button class="btn" data-c="R" style="background:#b3202a;color:#fff" type="button">Red ×2</button><button class="btn" data-c="B" style="background:#222;color:#fff" type="button">Black ×2</button><button class="btn" data-c="G" style="background:#1f8a3c;color:#fff" type="button">Green ×14</button></div><div class="mg-status" id="gbSt">&nbsp;</div>');
  const s=c.querySelector("#gbS"),cells=[];for(let i=0;i<60;i++)cells.push(pockets[i%15]);
  s.innerHTML=cells.map(p=>'<div style="background:'+col[p]+'">'+(p==="G"?"0":"")+'</div>').join("");
  c.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{
   c.querySelectorAll("[data-c]").forEach(x=>x.disabled=true);
   const land=30+Math.floor(Math.random()*15),res=cells[land],w=c.querySelector(".gb-strip").clientWidth;
   s.style.transition="transform 3.2s cubic-bezier(.1,.7,.1,1)";s.style.transform="translateX("+(w/2-(land*56+28))+"px)";
   setTimeout(()=>{c.querySelector("#gbSt").textContent=name[res]+"!";setTimeout(()=>done(res===b.dataset.c?(res==="G"?14:2):0),900);},3300);
  });
 },
 highlow(stake,done){
  const d=deck(),a=d[0],b=d[1];
  /* Chance the next card (of the 51 left) is strictly higher / lower. */
  const pHi=(12-a.r)*4/51,pLo=a.r*4/51;
  const mult=p=>p<=0?0:Math.min(10,Math.floor(0.95/p*10)/10);
  const c=gModal('<div class="mg-kicker">High card / Low card · stake '+stakeText(stake)+'</div><h2>Higher or lower?</h2><div class="gb-cards" id="gbC">'+cardHtml(a)+cardHtml(null,true)+'</div>'+
   '<p class="mg-sub">A tie loses. Riskier calls pay more.</p><div class="mg-row"><button class="btn" data-c="hi" '+(pHi?'':'disabled')+' type="button">⬆ Higher ×'+mult(pHi)+'</button><button class="btn" data-c="lo" '+(pLo?'':'disabled')+' type="button">⬇ Lower ×'+mult(pLo)+'</button></div><div class="mg-status" id="gbSt">&nbsp;</div>');
  c.querySelectorAll("[data-c]").forEach(btn=>btn.onclick=()=>{
   c.querySelectorAll("[data-c]").forEach(x=>x.disabled=true);
   c.querySelector("#gbC").innerHTML=cardHtml(a)+cardHtml(b);
   const hi=btn.dataset.c==="hi",won=hi?b.r>a.r:b.r<a.r;
   c.querySelector("#gbSt").textContent=b.r===a.r?"Tie!":won?"Called it!":"Nope!";
   setTimeout(()=>done(won?mult(hi?pHi:pLo):0),1100);
  });
 },
 blackjack(stake,done){
  const d=deck(),you=[d.pop(),d.pop()],dealer=[d.pop(),d.pop()];
  const val=h=>{let v=0,aces=0;for(const c of h){if(c.r===12){aces++;v+=11;}else v+=c.r>=9?10:c.r+2;}while(v>21&&aces){v-=10;aces--;}return v;};
  const c=gModal('<div class="mg-kicker">Blackjack · stake '+stakeText(stake)+'</div><h2>🃏 Beat the dealer</h2>'+
   '<div class="gb-hand">Dealer <span id="gbDv"></span></div><div class="gb-cards" id="gbD"></div><div class="gb-hand">You <span id="gbYv"></span></div><div class="gb-cards" id="gbY"></div>'+
   '<p class="mg-sub">Win ×2 · Blackjack ×2.5 · Dealer stands on 17.</p><div class="mg-row"><button class="btn" id="gbHit" type="button">Hit</button><button class="btn secondary" id="gbStand" type="button">Stand</button></div><div class="mg-status" id="gbSt">&nbsp;</div>');
  let over=false;
  const draw=hide=>{c.querySelector("#gbD").innerHTML=dealer.map((x,i)=>cardHtml(x,hide&&i===1)).join("");c.querySelector("#gbY").innerHTML=you.map(x=>cardHtml(x)).join("");
   c.querySelector("#gbYv").textContent="("+val(you)+")";c.querySelector("#gbDv").textContent=hide?"":"("+val(dealer)+")";};
  const end=(m,msg)=>{over=true;draw(false);c.querySelector("#gbHit").disabled=c.querySelector("#gbStand").disabled=true;c.querySelector("#gbSt").textContent=msg;setTimeout(()=>done(m),1300);};
  const dealerPlay=()=>{draw(false);const step=()=>{if(val(dealer)<17){dealer.push(d.pop());draw(false);setTimeout(step,600);}else{const y=val(you),dv=val(dealer);
    if(dv>21||y>dv)end(2,dv>21?"Dealer busts!":"You win!");else if(y===dv)end(1,"Push.");else end(0,"Dealer wins.");}};setTimeout(step,600);};
  draw(true);
  if(val(you)===21){setTimeout(()=>val(dealer)===21?end(1,"Both blackjack. Push."):end(2.5,"Blackjack!"),700);return;}
  c.querySelector("#gbHit").onclick=()=>{if(over)return;you.push(d.pop());draw(true);if(val(you)>21)end(0,"Bust!");else if(val(you)===21){over=true;c.querySelector("#gbHit").disabled=c.querySelector("#gbStand").disabled=true;dealerPlay();}};
  c.querySelector("#gbStand").onclick=()=>{if(over)return;over=true;c.querySelector("#gbHit").disabled=c.querySelector("#gbStand").disabled=true;dealerPlay();};
 },
 plinko(stake,done){
  const MULTS=[8,3,1.5,0.7,0.3,0.7,1.5,3,8],ROWS=8;
  const c=gModal('<div class="mg-kicker">Plinko · stake '+stakeText(stake)+'</div><h2>🔻 Drop the ball</h2><canvas class="gb-plinko" width="330" height="290"></canvas><div class="mg-row" style="margin-top:8px"><button class="btn" id="gbDrop" type="button">Drop!</button></div><div class="mg-status" id="gbSt">&nbsp;</div>');
  const cv=c.querySelector("canvas"),x=cv.getContext("2d"),W=330,gap=34,top=30;
  const px=(row,i)=>W/2+(i-row/2)*gap,py=row=>top+row*28;
  const slotX=i=>W/2+(i-ROWS/2)*gap;
  function board(ball){
   x.clearRect(0,0,W,290);
   for(let r=1;r<=ROWS;r++)for(let i=0;i<=r;i++){x.fillStyle="#c8aa6e";x.beginPath();x.arc(px(r,i),py(r)-14,3,0,7);x.fill();}
   MULTS.forEach((m,i)=>{x.fillStyle=m>=3?"#c0414a":m>=1.5?"#c9821e":m>=0.7?"#2f6b8f":"#33475f";x.fillRect(slotX(i)-15,262,30,22);x.fillStyle="#fff";x.font="bold 11px system-ui";x.textAlign="center";x.fillText("×"+m,slotX(i),277);});
   if(ball){x.fillStyle="#ffe08a";x.shadowColor="#ffd25a";x.shadowBlur=10;x.beginPath();x.arc(ball[0],ball[1],7,0,7);x.fill();x.shadowBlur=0;}
  }
  board();
  c.querySelector("#gbDrop").onclick=e=>{
   e.target.disabled=true;
   let pos=0;const path=[[W/2,8]];for(let r=1;r<=ROWS;r++){if(Math.random()<0.5)pos++;path.push([W/2+(pos-r/2)*gap,py(r)-26]);}
   path.push([slotX(pos),262]);
   let seg=0,t0=performance.now();
   (function f(t){
    const k=Math.min(1,(t-t0)/180),a=path[seg],b=path[seg+1];
    board([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k-Math.sin(k*Math.PI)*8]);
    if(k>=1){seg++;t0=t;if(window.wheelClick)window.wheelClick(0.5);}
    if(seg<path.length-1)requestAnimationFrame(f);
    else{c.querySelector("#gbSt").textContent="×"+MULTS[pos]+"!";setTimeout(()=>done(MULTS[pos]),900);}
   })(t0);
  };
 }
};

redraw();tick();
})();
