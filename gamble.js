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
const START_GOLD=500,BET_CAP=250,SOLO_CAP=150,OBJECT_MS=60000,FREE_BET=100,MAX_TOKENS=3;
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
.gb-leadbar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:4px 0 12px;padding:8px 10px;border-radius:10px;background:#2a2212;border:1px solid #8e7547}
.gb-leadtag{font:800 .72rem system-ui;letter-spacing:.12em;text-transform:uppercase;color:#f1d99a;margin-right:4px}
.gb-give select{padding:8px 10px;border-radius:9px;border:1px solid #3b5878;background:#1a2b42;color:#e9f3ff;font:700 .85rem system-ui}
.gb-kda{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px}
.gb-kda label{font-size:.85rem;color:#c9c2b0}
.gb-table{width:100%;border-collapse:collapse;margin-top:8px;font-size:.88rem}
.gb-table td,.gb-table th{padding:4px 6px;border-bottom:1px solid #1b2a3d;text-align:left}
.gb-table th{color:#a09b8c;font-weight:700}
.gb-lockbar{margin:10px auto 0;max-width:620px;padding:10px 14px;border-radius:12px;border:1px solid #c8aa6e;background:#2a2212;color:#f1d99a;font-weight:800;text-align:center}
/* Wheel buttons in the same places every time: Lock In big on top, then back / reroll / spin again,
   then the small extras (skip, banned, solo gamble) on their own line. */
.flow-actions::after{content:"";flex-basis:100%;height:0;order:5}
.flow-actions #lockIn{order:-2;width:340px;max-width:100%;margin:0 max(0px,calc((100% - 340px)/2));font-size:1.1rem;padding:14px 18px}
.flow-actions #wheelBuild{order:-1;width:340px;max-width:100%;margin:0 max(0px,calc((100% - 340px)/2));font-size:1rem;padding:12px 16px}
.flow-actions #backToMain,.flow-actions #unskipWheel{order:1}.flow-actions #useReroll{order:2}.flow-actions #spinAgain{order:3}
.flow-actions #skipWheel,.flow-actions #champBanned,.flow-actions #soloGamble{order:9;font-size:.72rem;padding:6px 10px;opacity:.85}
.gb-manual{margin:10px 0}.gb-manual summary{cursor:pointer;color:#9fb0c4;font-weight:700;padding:6px 0}
.gb-betbanner{position:fixed;top:0;left:0;right:54px;z-index:1045;padding:12px 14px;border:0;border-bottom-right-radius:14px;border-bottom:2px solid #f1d99a;background:linear-gradient(180deg,#e7c77d,#b8904a);color:#1a1206;font:800 1rem system-ui;cursor:pointer;box-shadow:0 6px 18px #000a;animation:chPulse 1.6s ease-in-out 3}
.gb-betbanner small{font-weight:700;opacity:.8}
.gb-lockbtns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px}.gb-lockbtns .btn{margin:0}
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
.gb-panel .btn:disabled{opacity:.45;cursor:not-allowed;filter:grayscale(.6);transform:none}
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
 if(!API.room()){soloGold={};saveSolo();delete loc.session;saveLoc();redraw();API.toast("New session · gold back to "+START_GOLD);return;}
 if(isHost()&&confirm("New session for the whole room? Everyone's gold goes back to "+START_GOLD+"."))
  {API.update({gold:null,fbGold:null,shop:null,session:null,"hub/score":null,"hub/coins":null});if(window.squadPost)window.squadPost("started a new session. Everyone's gold is back to "+START_GOLD+"!","👑 Leader");}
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
/* 🏁 Results are separate from the wheel. Once a game is over (settling or paying out), the wheel is
   already on the next game: wheelN() is the game you're spinning for, and the finished game's picks
   are kept in round/cards so its payouts and challenges don't depend on what you spin next. */
const settling=r=>["settle","done"].includes((r||round()).phase);
const wheelN=()=>{const r=round();return r.n+(settling(r)?1:0);};
const wph=()=>settling()?"pick":round().phase;
const gameCard=id=>{const r=round();return settling(r)&&r.cards?(r.cards[id]||null):card(id);};
const lockedFor=(id,r)=>{const c=card(id);return !!(c&&c.locked&&c.lockedRound===(r?r.n:wheelN()));};
const lockedIds=()=>Object.keys(playerNames).filter(id=>lockedFor(id));
/* Who played the game being settled. */
const gameIds=()=>{const r=round();return settling(r)&&r.cards?Object.keys(r.cards):lockedIds();};
/* Game over: save everyone's picks for the results, which frees the wheel for the next game. */
function endGame(){
 const r=round(),cards={};
 lockedIds().forEach(id=>{const c=card(id);cards[id]={lock:c.lock||null,steps:c.steps||[],round:c.round||r.n,locked:true,lockedRound:r.n};});
 return U({"round/phase":"settle","round/cards":cards});
}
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
  pending={kind:kind==="fun"?"fun":kind==="low"?"low":kind==="top"?"top":wheel==="Jackpot Wheel"?"jackpot":wheel==="Rules Wheel"?"rule":"choice",pick:label,role:role||"",weight,wheel};
  lockBtn.classList.remove("hidden");
 }
 return r;
};
function clearPending(){pending=null;lockBtn.classList.add("hidden");}
["#backToMain","#spinAgain","#useReroll","#newSession","#spinActiveWheel"].forEach(s=>{const b=$(s);if(b)b.addEventListener("click",clearPending);});
$("#activeWheelCanvas").addEventListener("click",()=>{if(busy)clearPending();});
$("#playerSelect").addEventListener("change",()=>{clearPending();wasLocked=null;redraw();});
const KIND_LABEL={fun:"Fun build",low:"Low Mastery",top:"My mains",jackpot:"Jackpot",rule:"Rule",choice:"Friend's choice",team:"Team wheel",skip:"Just bets"};
lockBtn.onclick=()=>{
 if(!pending||busy)return;
 const r=round(),id=me(),lock=pending;
 if(!inRoom()&&!(loc.current[id]&&loc.current[id].steps))loc.current[id]={steps:[]};
 const snap={text:resultBox.textContent,btns:UNDO_BTNS.map(s=>{const b=$(s);return b?!b.classList.contains("hidden"):false;})};
 U({["current/"+id+"/locked"]:true,["current/"+id+"/lockedRound"]:wheelN(),["current/"+id+"/lock"]:lock});
 clearPending();
 const t0=tokens();setTokens(t0+1);snap.tok=tokens()-t0;
 if(window.squadPost)window.squadPost("🔒 locked in: "+lock.pick,KIND_LABEL[lock.kind]);
 if(window.wheelChime)window.wheelChime();
 tick();
 lastSnap={pick:lock.pick,snap};
 undoToast(lock,snap);
};
/* Lock in on a pick made somewhere else (🧪 Build Lab's "Play it this game"). Same rules as 🔒 Lock In:
   only before the game starts and only if you aren't locked in yet. */
function lockAs(lock){
 if(busy||lockedFor(me())||!["pick","bet"].includes(wph()))return false;
 const id=me();
 if(!inRoom()&&!(loc.current[id]&&loc.current[id].steps))loc.current[id]={steps:[]};
 clearPending();
 U({["current/"+id+"/locked"]:true,["current/"+id+"/lockedRound"]:wheelN(),["current/"+id+"/lock"]:lock});
 if(window.squadPost)window.squadPost("🔒 locked in: "+lock.pick,KIND_LABEL[lock.kind]);
 if(window.wheelChime)window.wheelChime();
 tick();
 return true;
}
let lastSnap=null;
/* ↶ Undo a Lock In: a few seconds to take back a misclick, as long as nobody has bet yet. */
const UNDO_BTNS=["#spinActiveWheel","#useReroll","#backToMain","#spinAgain","#flowNext"];
let undoing=false,undoEl=null;
function undoToast(lock,snap){
 if(undoEl)undoEl.remove();
 const t=undoEl=document.createElement("div");t.className="sq-toast gb-undo";
 t.innerHTML='<span style="flex:1">🔒 Locked in: <b>'+esc(lock.pick)+'</b></span> <button class="btn secondary small" type="button">↶ Undo</button>';
 (window.srToastHost?window.srToastHost():document.body).appendChild(t);
 const kill=setTimeout(()=>{t.remove();if(undoEl===t)undoEl=null;},7000);
 t.querySelector("button").onclick=()=>{clearTimeout(kill);t.remove();undoEl=null;undoLock(lock,snap);};
}
function undoLock(lock,snap){
 const r=round(),id=me(),c=card(id);
 if(!c||!c.locked||!c.lock||c.lock.pick!==lock.pick)return;
 if(!["pick","bet"].includes(wph())){API.toast("Too late to undo: the game has started");return;}
 const u={["current/"+id+"/locked"]:false,["current/"+id+"/lockedRound"]:null,["current/"+id+"/lock"]:null};
 voidMyProps(u);
 undoing=true;U(u);undoing=false;
 if(snap.tok)setTokens(tokens()-snap.tok);
 UNDO_BTNS.forEach((s,i)=>{const b=$(s);if(b)b.classList.toggle("hidden",!snap.btns[i]);});
 resultBox.textContent=snap.text;
 pending=lock;lockBtn.classList.remove("hidden");
 wasLocked=false;redraw();
 if(window.squadPost)window.squadPost("took back their lock in ("+lock.pick+")","↶ Undo");
 if(window.srAch)window.srAch.unlock("undo");
}
/* 🔓 Change my pick: unlock and go back to the wheel with the same pick still up, so you can
   Lock In again, reroll, or go back. Bets stay open; a bet about your old pick gets refunded. */
lockBar.addEventListener("click",e=>{
 const b=e.target.closest("[data-lk]");if(!b)return;
 if(b.dataset.lk==="guide"){buildBtn.click();return;}
 changePick();
});
/* A prediction about a player who unlocks no longer fits, so it's called off and its wagers refunded. */
function voidMyProps(u){
 const r=round();if(r.phase!=="bet")return;
 (r.specs||[]).forEach((sp,i)=>{if(sp&&sp.id===me())u["round/voidp/p"+i]=true;});
}
function changePick(){
 const r=round(),id=me(),c=card(id);if(!c||!c.lock||!["pick","bet"].includes(wph()))return;
 const lock=c.lock,bets=r.bets||{},hasBets=Object.keys(bets).length>0;
 const u={["current/"+id+"/locked"]:false,["current/"+id+"/lockedRound"]:null,["current/"+id+"/lock"]:null};
 voidMyProps(u);
 undoing=true;U(u);undoing=false;
 const sn=lastSnap&&lastSnap.pick===lock.pick?lastSnap.snap:null;
 if(sn&&currentStage==="wheel"){
  UNDO_BTNS.forEach((s,i)=>{const b=$(s);if(b)b.classList.toggle("hidden",!sn.btns[i]);});
  resultBox.textContent="🔓 Unlocked. "+lock.pick+" is still up: Lock In again, reroll, or go back.";
  pending=lock;lockBtn.classList.remove("hidden");
 }else{goMain();resultBox.textContent="🔓 Unlocked. Spin again when you're ready.";}
 wasLocked=false;redraw();
 if(window.squadPost)window.squadPost("unlocked to change their pick ("+lock.pick+")","🔓 Change pick");
}
/* While you're locked in the wheel can't be spun or rerolled. When the next game starts
   you're unlocked and sent back to the Main Wheel. */
let wasLocked=null,wentBack=false;
function enforceLock(){
 const L=lockedFor(me());
 if(L){
  ["#spinActiveWheel","#useReroll","#backToMain","#spinAgain","#flowNext"].forEach(s=>{const b=$(s);if(b)b.classList.add("hidden");});
  const l=card(me()).lock||{},ph=wph();
  /* 🔓 Change my pick works any time before the game starts (bets get refunded); 📖 opens a Fun build's guide. */
  const canChange=["pick","bet"].includes(ph)&&!BACK_KINDS.includes(l.kind);
  const lh='<div class="gb-lockline">🔒 Locked in'+(l.pick?': '+esc(l.pick)+' <small style="color:#a09b8c">('+esc(KIND_LABEL[l.kind]||"")+")</small>":"")+'</div>'+
   ((l.kind==="fun"||canChange)?'<div class="gb-lockbtns">'+(l.kind==="fun"?'<button class="btn small" data-lk="guide" type="button">📖 Open my build guide</button>':'')+
   (canChange?'<button class="btn secondary small" data-lk="change" type="button">🔓 Change my pick</button>':'')+'</div>':'')+
   (ph==="play"?'<div class="gb-tally">Game in progress. Picks are final until the game is over.</div>':'');
  if(lockBar._h!==lh){lockBar._h=lh;lockBar.innerHTML=lh;}
  lockBar.classList.remove("hidden");
  if(!busy&&resultBox.textContent.indexOf("🔒")<0)resultBox.textContent="🔒 Locked in. Good luck this game!";
 }else{
  lockBar.classList.add("hidden");
  if(wasLocked===true&&!busy&&!undoing){goMain();resultBox.textContent=wentBack?"Back on the Main Wheel. Spin when you're ready.":settling()?"🏁 Last game's over. Spin for the next one whenever you're ready.":"New game! Spin your wheel.";}
  wentBack=false;
 }
 wasLocked=L;
}

/* ---------- ⏭ Skip the wheel: play the game, just do bets and the live game ----------
   Locks you in with no champion or rule, so you don't hold up bets.
   ↩ Back to the Main Wheel: anyone skipping or on a team wheel can go back to their own wheel, no reroll needed,
   until the game is over. */
const skipBtn=document.createElement("button");skipBtn.type="button";skipBtn.className="btn secondary small hidden";skipBtn.id="skipWheel";skipBtn.textContent="⏭ Skip the wheel · just bets";
actions.appendChild(skipBtn);
const unskipBtn=document.createElement("button");unskipBtn.type="button";unskipBtn.className="btn secondary small hidden";unskipBtn.id="unskipWheel";unskipBtn.textContent="↶ Back to Main Wheel";
actions.appendChild(unskipBtn);
skipBtn.onclick=()=>{
 if(busy||lockedFor(me()))return;
 if(!confirm("Skip the wheel this game? You still play and can bet and watch the live game, but no champion, rules or challenge gold."))return;
 clearPending();
 const r=round();
 if(!inRoom()&&!(loc.current[me()]&&loc.current[me()].steps))loc.current[me()]={steps:[]};
 U({["current/"+me()+"/locked"]:true,["current/"+me()+"/lockedRound"]:wheelN(),["current/"+me()+"/lock"]:{kind:"skip",pick:"Skipping the wheel",role:""}});
 if(window.squadPost)window.squadPost("is skipping the wheel this game (just bets)","⏭ Skip");
 tick();
};
unskipBtn.onclick=()=>{
 const c=card(me()),ph=wph();if(!c||!c.lock||!BACK_KINDS.includes(c.lock.kind)||!BACK_PHASES.includes(ph))return;
 const kind=c.lock.kind,u={["current/"+me()+"/locked"]:false,["current/"+me()+"/lock"]:null,["current/"+me()+"/steps"]:null};
 if(kind==="team")u["round/teamOut/"+me()]=true;
 wentBack=true;U(u);goMain();
 if(window.squadPost)window.squadPost(kind==="team"?"left the team wheel and is spinning their own wheel":"is back on the wheel","↩ Main Wheel");
};
const BACK_KINDS=["skip","team"],BACK_PHASES=["pick","bet"];
function drawSkip(){
 const L=lockedFor(me()),l=L?card(me()).lock||{}:{},ph=wph();
 skipBtn.classList.toggle("hidden",!(!L&&!busy&&["pick","bet"].includes(ph)));
 unskipBtn.classList.toggle("hidden",!(L&&BACK_KINDS.includes(l.kind)&&BACK_PHASES.includes(ph)));
}

/* ---------- Solo gamble tokens: one per game, bank up to 3 ---------- */
const tokKey=()=>"srTokens_"+me();
function tokens(){try{const v=localStorage.getItem(tokKey());return v==null?1:Math.max(0,Math.min(MAX_TOKENS,Number(v)||0));}catch(e){return 1;}}
function setTokens(n){try{localStorage.setItem(tokKey(),String(Math.max(0,Math.min(MAX_TOKENS,n))));}catch(e){}redraw();}
const gambleBtn=document.createElement("button");gambleBtn.type="button";gambleBtn.className="btn secondary small hidden";gambleBtn.id="soloGamble";
actions.insertBefore(gambleBtn,actions.firstChild);
gambleBtn.onclick=()=>{if(!busy&&tokens()>0)openGamble();};
window.srSoloGamble={tokens:()=>tokens(),open:()=>{if(tokens()>0)openGamble();}};

/* Gold next to the rerolls counter. */
const goldStatus=document.createElement("div");goldStatus.className="session-status";goldStatus.id="goldStatus";
$("#sessionStatus").insertAdjacentElement("afterend",goldStatus);

/* ---------- Predictions ----------
   Each prediction has a question and a spec that results.js can check against the finished match. */
const TEAM_BETS=[
 ["We get 3+ dragons",{t:"team",f:"dragons",min:3}],
 ["We take first turret",{t:"team",f:"firstTower",bool:true}],
 ["We kill Baron",{t:"team",f:"barons",min:1}],
 ["We get first blood",{t:"team",f:"firstBlood",bool:true}],
 ["The game ends before 25 minutes",{t:"short",sec:1500}],
 ["Our team gets 30+ kills",{t:"team",f:"kills",min:30}],
 ["We don't lose an inhibitor",{t:"team",f:"inhibsLost",max:0}],
 ["We take 3+ Void Grubs",{t:"team",f:"grubs",min:3}],
 ["We get the first dragon",{t:"team",f:"firstDragon",bool:true}],
 ["The enemy team surrenders",{t:"surrender"}]
];
/* Vision score a Silver/Gold player usually gets in a 30-minute game, by lane. */
const VISION={support:50,jungle:30,top:20,mid:20,adc:20};
/* Player bets: champion-specific ones only for friends on a Fun build or Low Mastery pick. */
const CHAMP_PROPS=[
 (n,p,id)=>[n+" gets 7+ kills on "+p,{t:"p",id,f:"k",min:7}],
 (n,p,id)=>[n+" dies 8+ times on "+p,{t:"p",id,f:"d",min:8}],
 (n,p,id)=>[n+" ends with more kills than deaths on "+p,{t:"p",id,f:"kd"}],
 (n,p,id)=>[n+" gets 10+ assists on "+p,{t:"p",id,f:"a",min:10}]
];
const ANY_PROPS=[
 (n,id,role)=>[n+" gets a double kill",{t:"p",id,f:"multi",min:2}],
 (n,id,role)=>{const v=VISION[role]||20;return [n+" gets "+v+"+ vision score",{t:"p",id,f:"vision",min:v}];}
];
/* Never Jack. Lane and Coreigh only count when they're actually in the room. */
function propPlayers(){
 const on=onlineIds(),ids=["adam","cody","matt"].concat(["lane","cory"].filter(id=>on.includes(id)));
 return ids.filter(id=>lockedFor(id)&&card(id).lock);
}
function makePreds(n){
 const R=rng((API.room()||"solo"+Date.now())+":"+n),out=[];
 const players=propPlayers();
 if(players.length&&R()<0.75){
  const id=pickOf(R,players),l=card(id).lock,champ=l.kind==="fun"||l.kind==="low"||l.kind==="top";
  const pool=ANY_PROPS.map(f=>()=>f(nameOf(id),id,l.role)).concat(champ?CHAMP_PROPS.map(f=>()=>f(nameOf(id),l.pick,id)):[]);
  out.push(pickOf(R,pool)());
 }
 const team=TEAM_BETS.slice();
 while(out.length<2){out.push(team.splice(Math.floor(R()*team.length),1)[0]);}
 return {preds:out.map(x=>x[0]),specs:out.map(x=>x[1])};
}

/* ---------- The round ---------- */
let shownOpen={};
/* 📺 live.js spots the game on Riot's spectator API and saves rooms/<CODE>/live for this game. */
const liveNow=()=>{const l=inRoom()?S().live:null;return l&&l.round===round().n?l:null;};
function openBets(){
 const r=round();
 /* Only these fields, so chips already in the lobby pot stay. */
 const p=makePreds(r.n);
 U({"round/n":r.n,"round/phase":"bet","round/preds":p.preds,"round/specs":p.specs,"round/opened":TS});
 if(window.squadPost)window.squadPost("Bets are open until the game goes live!","🎲 Bets");
}
/* Friends in the live match who never used the wheel: lock them in as ⏭ No wheel, so they show
   In game and count toward the lock-in total. Anyone who spun but hasn't locked is left alone. */
function autoSkip(){
 const l=liveNow();if(!l||!Array.isArray(l.sq))return;
 const u={};
 for(const id of l.sq){
  if(lockedFor(id))continue;
  const c=card(id);if(c&&c.round===API.roundN()&&(c.steps||[]).length)continue;
  u["current/"+id+"/locked"]=true;u["current/"+id+"/lockedRound"]=wheelN();
  u["current/"+id+"/lock"]={kind:"skip",pick:"Skipping the wheel",role:"",auto:true};
 }
 if(Object.keys(u).length){U(u);if(window.squadPost)window.squadPost("📺 marked "+l.sq.filter(id=>u["current/"+id+"/locked"]).map(nameOf).join(", ")+" as no wheel this game (they're in the live game)","🤖 Auto");}
}
function tick(){
 const r=round();
 if((r.phase==="bet"||r.phase==="play")&&isHost())autoSkip();
 if(r.phase==="pick"&&isHost()){
  /* Bets open as soon as anyone locks in, and stay open until the game goes live. */
  if(lockedIds().length)openBets();
 }
 if(r.phase==="bet"&&isHost()&&liveNow()){
  U({"round/phase":"play","round/closed":TS});
  if(window.squadPost)window.squadPost("📺 The game is live! Bets are locked in. GLHF!","🤖 Auto");
 }
 if(r.phase==="bet"&&!shownOpen[(API.room()||"")+r.n]){
  shownOpen[(API.room()||"")+r.n]=true;
  if(inRoom()&&(!r.opened||now()-r.opened<120000))betsOpened();
 }
 if(r.phase==="done"){payout();autoKda();autoCollect();}
 if(r.phase==="play"||r.phase==="bet")autoPoll();
 if(r.phase==="settle")autoSettle();
 if(r.phase==="done")sweepAndNext();
 drawBetBanner();
 dodgeTick();
 potTick();
}
/* 🎲 Bets-open banner: pinned to the top of the screen until you've saved a bet (or the game starts),
   so nobody forgets to bet. Tapping it jumps to the bets. */
const betBanner=document.createElement("button");betBanner.type="button";betBanner.className="gb-betbanner hidden";
document.body.appendChild(betBanner);
betBanner.onclick=()=>{panel.scrollIntoView({behavior:"smooth",block:"start"});};
function drawBetBanner(){
 const r=round(),show=r.phase==="bet"&&lockedFor(me())&&!Object.keys(myBets()).length;
 betBanner.classList.toggle("hidden",!show);
 if(show){const t='🎲 <b>Bets are open!</b> Tap to place yours <small>· they lock when the game goes live</small>';if(betBanner._h!==t){betBanner._h=t;betBanner.innerHTML=t;}}
}
function betsOpened(){
 /* nudges.js shows the banner when it's loaded; this is the fallback. */
 if(!window.srNotify)API.toast("🎲 <b>Bets are open!</b> Bet any time until the game goes live.",5000);if(window.wheelChime)window.wheelChime();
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
const lockedCount=()=>Math.max(1,gameIds().length,Object.keys(round().bets||{}).length);
/* 2 objections void a bet (1 if only two of you are playing). */
function voided(k){
 const r=round();
 if((r.voidp||{})[k])return true;
 if(r.outcome&&r.outcome[k]==="void")return true;
 if(!inRoom())return false;
 const n=Object.values(round().objections||{}).filter(o=>o&&o[k]).length;
 return n>=Math.max(1,Math.min(2,lockedCount()-1));
}
const windowOpen=()=>{const o=round().outcome;return inRoom()&&o&&now()<(o.ts||0)+OBJECT_MS;};
/* What a player gets back from the bets: free bet +100 if right, predictions split the losers'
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
   1/2/30 enchanter both land around 550. Plus 50 for playing, 100 for a win and 50 for suffering through your lowest-mastery champion. Capped at 750 a game. */
const KDA_MAX=750;
function kdaGold(k,d,a,won,lock){
 const score=Math.max(0,30*k+18*a-15*d);
 const pity=lock&&lock.kind==="low"&&lock.weight>=1.5?50:0;
 return{score,pity,total:Math.min(KDA_MAX,50+score+(won?100:0)+pity)};
}
function submitKda(fromRiot){
 const r=round(),v=id=>Math.max(0,Math.min(99,Math.round(Number(panel.querySelector(id).value)||0)));
 const k=fromRiot?fromRiot.k:v("#kdaK"),d=fromRiot?fromRiot.d:v("#kdaD"),a=fromRiot?fromRiot.a:v("#kdaA");
 if((r.kda||{})[me()])return;
 const c=gameCard(me()),g=kdaGold(k,d,a,!!(r.outcome&&r.outcome.win),c&&c.lock);
 U({["round/kda/"+me()]:{k,d,a,gold:g.total,riot:!!fromRiot}});
 addGold(g.total,"K/D/A "+k+"/"+d+"/"+a+(fromRiot?" (from Riot)":""));
 if(window.squadPost)window.squadPost("went "+k+"/"+d+"/"+a+" and earned "+g.total+" gold","🏁 K/D/A");
}
function nextGame(){
 const r=round();
 if(!inRoom()){for(const id in loc.current){const c=loc.current[id];if(!(c&&c.lockedRound===r.n+1))delete loc.current[id];}}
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
   const b=o.querySelector("button");b.classList.remove("hidden");b.onclick=()=>o.remove();o.onclick=()=>o.remove();setTimeout(()=>o.remove(),2800);}
 })(t0);
}
/* ---------- Results from Riot (results.js) ----------
   When the leader hits 🏁 Game over, their page fetches the finished game and pre-fills every bet.
   The leader checks it and taps Settle. The match is saved in the round so everyone's K/D/A and
   challenges fill in by themselves. */
const CHAL_GOLD=75;
/* Riot games already saved for an earlier game of this session: never counted as this one. */
const usedMatches=()=>{const n=round().n;return Object.values((S().session||{}).games||{}).filter(g=>g&&g.n!==n&&g.matchId).map(g=>g.matchId);};
let riotState={};
function compactMatch(m){
 const squad={};
 for(const id in (m.squad||{})){const p=m.squad[id];
  squad[id]={champion:p.champion||"",k:p.k,d:p.d,a:p.a,firstBlood:!!p.firstBlood,vision:p.vision==null?null:p.vision,multi:p.multi==null?(p.doubles>0?2:null):p.multi,
   pings:p.pings==null?null:p.pings,omw:p.omw==null?null:p.omw,spells:p.spells||null,buys:p.buys||null,
   role:p.role||"",cs:p.cs==null?null:p.cs,gold:p.gold==null?null:p.gold,dmg:p.dmg==null?null:p.dmg,wards:p.wards==null?null:p.wards,controlWards:p.controlWards==null?null:p.controlWards};}
 return {matchId:m.matchId,queue:m.queue==null?null:m.queue,mode:m.mode||null,end:m.end||0,seconds:m.seconds||(m.minutes?m.minutes*60:null),win:!!m.win,surrender:m.surrender==null?null:!!m.surrender,team:m.team||{},squad};
}
async function fetchResults(){
 const R=window.srResults,r=round();if(!R)return;
 const key=(API.room()||"solo")+":"+r.n;
 if(riotState.key===key&&riotState.status==="loading")return;
 riotState={key,status:"loading"};redraw(false);
 const ids=[me()].concat(lockedIds().filter(id=>id!==me()));
 try{
  const lv=liveNow(),m=await R.fetchMatch(ids,lv?lv.ts-2*60000:r.opened?r.opened-2*60000:Date.now()-3*3600000,usedMatches());
  const cm=compactMatch(m),specs=round().specs||[],auto={win:cm.win};
  ["p0","p1"].forEach((k,i)=>{const v=R.evalSpec(specs[i],cm);auto[k]=v==null?null:v;});
  /* Keep every game of the session for 📊 Session stats. */
  const picks={};for(const id in cm.squad){const c=gameCard(id);if(c&&c.lock)picks[id]={kind:c.lock.kind,pick:c.lock.pick,role:c.lock.role||"",rules:(c.steps||[]).filter(x=>/rule|bet|passed/i.test(x.wheel||"")).length};}
  U({"round/match":cm,"round/auto":auto,["session/games/"+r.n]:{n:r.n,matchId:cm.matchId,queue:cm.queue,mode:cm.mode,end:cm.end,seconds:cm.seconds,win:cm.win,team:cm.team,squad:cm.squad,picks}});
  riotState={key,status:"ok"};
 }catch(e){riotState={key,status:"err",msg:e.message||"Couldn't reach Riot"};}
 redraw(false);
}
/* 🤖 Hands-free cash-out. Once your live game has been found, the host checks Riot every 90 seconds
   (from 3 minutes into it). As soon as the game shows up it moves to settling, and if Riot answered every
   bet it settles itself. Without a live game it never ends the game by itself (that would drop everyone's
   lock-ins): use 🏁 Game over instead. */
let pollAt=0,polling=false;
async function autoPoll(){
 const r=round();if(!["bet","play"].includes(r.phase)||!isHost()||polling||!window.srResults)return;
 /* Seen live: start checking 3 minutes in (remakes). Otherwise wait 12 minutes after bets opened. */
 const lv=liveNow();if(!lv||!lv.ts)return;
 if(now()-lv.ts<3*60000||Date.now()-pollAt<90000)return;
 pollAt=Date.now();polling=true;
 try{
  const ids=[me()].concat(lockedIds().filter(id=>id!==me()));
  await window.srResults.fetchMatch(ids,lv.ts-2*60000,usedMatches());
  if(["bet","play"].includes(round().phase)){endGame();if(window.squadPost)window.squadPost("Riot has the game. Settling bets…","🤖 Auto");await fetchResults();}
 }catch(e){}
 polling=false;
}
let autoSettled={};
function autoSettle(){
 const r=round(),a=r.auto;if(r.phase!=="settle"||!isHost()||!a||!r.match)return;
 const key=(API.room()||"solo")+":"+r.n;if(autoSettled[key])return;
 if(a.win==null)return;
 autoSettled[key]=true;
 /* A short pause so the Riot result is saved before the settle lands. */
 setTimeout(()=>{if(round().phase!=="settle"||round().outcome)return;
 /* A bet Riot can't answer is called off and refunded ("void"), so nobody has to tap anything. */
 const v=x=>x==null?"void":!!x;
 U({"round/outcome":{win:!!a.win,p0:v(a.p0),p1:v(a.p1),ts:TS,auto:true},"round/phase":"done"});
 if(window.squadPost)window.squadPost((a.win?"🏆 We won!":"💀 We lost.")+" Bets settled from Riot. 60 seconds to object.","🤖 Auto");},1500);
}
/* Challenges pay themselves once Riot has checked them all, or once you've answered the rest. */
function autoCollect(){
 const r=round();if(r.phase!=="done"||windowOpen())return;
 const mine=(r.chal||{})[me()]||{};if(mine.paid!=null)return;
 const list=myChallenges();if(!list.length)return;
 const ans=mine.ans||{};
 if(list.every(c=>c.status!=="ask"||ans[c.key]!=null))collectChallenges();
}
/* 👑 The host's page pays anyone whose phone was asleep (bets, K/D/A, Riot-checked challenges),
   then starts the next game 90 seconds after the objection window closes. */
let swept={};
function sweepAndNext(){
 const r=round();if(r.phase!=="done"||!isHost()||!inRoom()||windowOpen()||!r.outcome)return;
 const key=API.room()+":"+r.n;
 if(!swept[key]&&now()>(r.outcome.ts||0)+OBJECT_MS+20000){
  swept[key]=true;
  const ids=new Set(gameIds().concat(Object.keys(r.bets||{})));
  ids.forEach(id=>{
   if(id===me())return;
   if(!(r.paid||{})[id]&&(r.bets||{})[id]){const {total,lines}=payoutFor(id);U({["round/paid/"+id]:{total,ts:TS,by:me()}});if(total)addGold(total,null,id);}
   const p=r.match&&(r.match.squad||{})[id];
   if(p&&!(r.kda||{})[id]){const g=kdaGold(p.k,p.d,p.a,!!r.outcome.win,(gameCard(id)||{}).lock);U({["round/kda/"+id]:{k:p.k,d:p.d,a:p.a,gold:g.total,riot:true}});addGold(g.total,null,id);}
   const c=(r.chal||{})[id]||{};
   if(c.paid==null&&window.srResults){
    const list=window.srResults.challenges(id,gameCard(id),r.n,r.match),ans=c.ans||{};
    if(list.length){const ok=list.filter(x=>x.status==="pass"||(x.status==="ask"&&ans[x.key])),gold=ok.reduce((n,x)=>n+(x.gold||CHAL_GOLD),0);
     U({["round/chal/"+id+"/paid"]:gold});if(gold)addGold(gold,null,id);}
   }
  });
 }
 if(now()>(r.outcome.ts||0)+OBJECT_MS+25000){
  const nk="next:"+key;if(swept[nk])return;swept[nk]=true;
  nextGame();
 }
}
function riotLine(r){
 const st=riotState.key===(API.room()||"solo")+":"+r.n?riotState:{};
 if(r.match)return '<p class="gb-tally">📡 Filled in from Riot ('+Math.round((r.match.seconds||0)/60)+' min game). Riot couldn\'t tell everything: tap the missing ones, then Settle.</p>';
 if(st.status==="loading")return '<p class="gb-tally">📡 Getting the game from Riot…</p>';
 if(st.status==="err")return '<p class="gb-tally">📡 '+esc(st.msg)+'. <button class="btn secondary small" data-act="riot" type="button">↻ Try again</button></p>';
 return '<p class="gb-tally"><button class="btn secondary small" data-act="riot" type="button">📡 Get results from Riot</button></p>';
}
/* K/D/A fills itself in once the match is saved. */
let kdaAuto={};
function autoKda(){
 const r=round();if(r.phase!=="done"||!r.match)return;
 const p=(r.match.squad||{})[me()],key=(API.room()||"solo")+":"+r.n;
 if(!p||kdaAuto[key]||(r.kda||{})[me()])return;
 kdaAuto[key]=true;submitKda({k:p.k,d:p.d,a:p.a});
}
/* Challenges: +75 gold for each one done. Riot checks what it can; you answer the rest. */
function myChallenges(){
 const r=round(),R=window.srResults;if(!R)return [];
 return R.challenges(me(),gameCard(me()),r.n,r.match);
}
function chalBlock(r){
 const list=myChallenges();if(!list.length)return "";
 const mine=(r.chal||{})[me()]||{},ans=mine.ans||{};
 if(mine.paid!=null)return '<div class="gb-bet"><div class="q">🎯 Your challenges <small>+'+CHAL_GOLD+' each</small></div><p>'+list.map(c=>((c.status==="pass"||ans[c.key])?"✅ ":"❌ ")+esc(c.label)).join("<br>")+'</p><p>Paid <b class="gb-gold">+'+mine.paid+'</b> gold.</p></div>';
 let h='<div class="gb-bet"><div class="q">🎯 Did you do your challenges? <small>+'+CHAL_GOLD+' gold each. 📡 = checked by Riot</small></div>';
 list.forEach(c=>{
  h+='<div class="gb-row" style="margin:4px 0"><span style="flex:1">'+esc(c.label)+(c.gold?' <small class="gb-gold">+'+c.gold+'</small>':'')+'</span>';
  if(c.status==="pass")h+='<span class="gb-res yes">📡 Done</span>';
  else if(c.status==="fail")h+='<span class="gb-res no">📡 Not done</span>';
  else h+='<button class="gb-pick'+(ans[c.key]===true?' on':'')+'" data-chal="'+c.key+':yes" type="button">Did it</button><button class="gb-pick no'+(ans[c.key]===false?' on':'')+'" data-chal="'+c.key+':no" type="button">Didn\'t</button>';
  h+='</div>';
 });
 const ready=list.every(c=>c.status!=="ask"||ans[c.key]!=null);
 h+='<p class="gb-tally">'+(ready?'💰 Paying out…':'Gold pays out by itself once every challenge is answered.'+(r.match?'':' Riot fills in what it can after the game.'))+'</p></div>';
 return h;
}
function collectChallenges(){
 const r=round(),list=myChallenges(),mine=(r.chal||{})[me()]||{},ans=mine.ans||{};
 if(mine.paid!=null)return;
 const ok=list.filter(c=>c.status==="pass"||(c.status==="ask"&&ans[c.key])),done=ok.length,gold=ok.reduce((n,c)=>n+(c.gold||CHAL_GOLD),0);
 U({["round/chal/"+me()+"/paid"]:gold});
 if(gold)addGold(gold,"Challenges: "+done+"/"+list.length+" done");else API.toast("No challenge gold this time");
 if(window.squadPost)window.squadPost("did "+done+"/"+list.length+" challenges (+"+gold+" gold)","🎯 Challenges");
}

/* ---------- 🚪 Lobby dodged ----------
   The leader taps it in champ select trouble. Bets are refunded and the game goes back to picking.
   Everyone locked into a Fun build or Low Mastery pick is asked if their lane changed: yes reopens
   the lane wheel for free, no locks them straight back in. */
const LANE_KINDS=["fun","low","top"];
function dodge(){
 const r=round(),bets=r.bets||{},refunds={};
 for(const id in bets){const amt=escrow(bets[id]||{});if(amt)refunds[id]=amt;}
 const u={"round/phase":"pick","round/bets":null,"round/preds":null,"round/specs":null,"round/opened":null,"round/objections":null,"round/voidp":null,"round/closed":null,live:null,"round/dodge":{ts:TS,refunds}};
 Object.keys(playerNames).forEach(id=>{const c=card(id);if(lockedFor(id)&&c.lock&&LANE_KINDS.includes(c.lock.kind)){u["current/"+id+"/locked"]=false;u["current/"+id+"/prevLock"]=c.lock;}});
 U(u);
 if(window.squadPost)window.squadPost("🚪 Lobby dodged! Bets refunded. If your lane changed, respin it.","👑 Leader");
}
let dodgeSeen={};
function dodgeTick(){
 const d=round().dodge;if(!d||!d.ts)return;
 const key=(API.room()||"solo")+":"+round().n+":"+d.ts;if(dodgeSeen[key])return;dodgeSeen[key]=true;
 let done={};try{done=JSON.parse(localStorage.getItem("srDodge")||"{}");}catch(e){}
 if(!done[key]){done[key]=1;try{localStorage.setItem("srDodge",JSON.stringify(done));}catch(e){}
  const amt=(d.refunds||{})[me()];if(amt)addGold(amt,"Bets refunded (lobby dodged)");}
 const c=card(me()),prev=c&&c.prevLock;
 if(!prev||lockedFor(me())||now()-d.ts>30*60000)return;
 const o=document.createElement("div");o.className="mg-overlay";
 o.innerHTML='<div class="mg-card"><div class="mg-kicker">Lobby dodged</div><h2>🚪 Did your lane change?</h2>'+
  '<p class="mg-sub">You were locked into <b>'+esc(prev.pick)+'</b>'+(prev.role?' ('+esc(roleNames[prev.role]||prev.role)+')':'')+'.</p>'+
  '<div class="mg-row"><button class="btn" data-d="yes" type="button">Yes, respin my lane (free)</button><button class="btn secondary" data-d="no" type="button">No, keep my pick</button></div></div>';
 document.body.appendChild(o);
 o.querySelector('[data-d="no"]').onclick=()=>{o.remove();U({["current/"+me()+"/locked"]:true,["current/"+me()+"/lockedRound"]:round().n,["current/"+me()+"/lock"]:prev,["current/"+me()+"/prevLock"]:null});API.toast("🔒 Locked back in: "+esc(prev.pick));};
 o.querySelector('[data-d="yes"]').onclick=()=>{o.remove();U({["current/"+me()+"/prevLock"]:null,["current/"+me()+"/lock"]:null});goMain();showRoleChoice(prev.kind);resultBox.textContent="Lobby dodged. Pick your new lane and spin again.";};
}

/* ---------- 🚫 Champ banned: a free respin of the same wheel, once a game ---------- */
const BAN_KINDS=["fun","low","top","jackpot"];
const banBtn=document.createElement("button");banBtn.type="button";banBtn.className="btn secondary hidden";banBtn.id="champBanned";banBtn.textContent="🚫 Champ banned · free respin";
actions.appendChild(banBtn);
function banTarget(){
 const r=round();
 if((r.banned||{})[me()]||!["pick","bet"].includes(wph()))return null;
 if(lockedFor(me())){const l=card(me()).lock;return l&&BAN_KINDS.includes(l.kind)?l:null;}
 return pending&&BAN_KINDS.includes(pending.kind)&&!busy?pending:null;
}
banBtn.onclick=()=>{
 const t=banTarget();if(!t)return;
 if(!confirm(t.pick+" got banned? You get one free respin of that wheel this game."))return;
 const u={["round/banned/"+me()]:true};
 if(lockedFor(me()))Object.assign(u,{["current/"+me()+"/locked"]:false,["current/"+me()+"/lock"]:null});
 clearPending();U(u);
 if(window.squadPost)window.squadPost(t.pick+" got banned. Respinning.","🚫 Banned");
 if(t.kind==="jackpot"){
  const jp=(jackpots[me()]||jackpots.adam).filter(([c])=>c!==t.pick);
  setWheel("Jackpot Wheel","Your jackpot pick got banned. Spin again.",jp,"💎 Spin Jackpot","");
 }else{
  goMain();showRoleChoice(t.kind);
  const b=document.querySelector('#flowRoles [data-role="'+t.role+'"]');if(b)b.click();
  resultBox.textContent=t.pick+" is banned. Spin again.";
 }
};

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
 const a=r.auto||{},on=(k,v)=>a[k]===v?' on':'';
 const row=(k,q)=>'<div class="gb-bet"><div class="q">'+esc(q)+(a[k]!=null?' <small>📡 Riot</small>':'')+'</div><div class="gb-row"><button class="gb-pick'+on(k,true)+'" data-out="'+k+':yes">'+(k==="win"?"We won":"Yes")+'</button><button class="gb-pick no'+on(k,false)+'" data-out="'+k+':no">'+(k==="win"?"We lost":"No")+'</button></div></div>';
 return row("win","🏁 Did we win?")+row("p0","🔮 "+r.preds[0])+row("p1","🔮 "+r.preds[1])+'<div class="gb-actions"><button class="btn" data-act="settle" type="button">✅ Settle bets</button></div>';
}
/* 👑 Leader bar: every leader control in one place, at the top of the game panel.
   The next step of the game is the gold button; the rest sit next to it. */
function leadBar(r,host,on){
 if(!host)return "";
 const b=[],wait=on.filter(id=>!lockedFor(id));
 if(r.phase==="pick"&&lockedIds().length&&inRoom()&&wait.length)b.push('<button class="btn small" data-act="open" type="button">🎲 Open bets now</button>');
 if(r.phase==="bet")b.push('<button class="btn secondary small" data-act="close" type="button">▶ Lock bets now</button>');
 if(["bet","play"].includes(r.phase))b.push('<button class="btn secondary small" data-act="over" type="button">🏁 Game over'+(r.phase==="play"?' (if Riot is slow)':'')+'</button>');
 if(r.phase==="done")b.push('<button class="btn small" data-act="next" type="button">▶ Next game now</button>');
 if(["pick","bet","play"].includes(r.phase)&&(lockedIds().length||r.phase!=="pick"))b.push('<button class="btn secondary small" data-act="dodge" type="button">🚪 Lobby dodged</button>');
 b.push('<button class="btn secondary small" data-act="newsession" type="button">↻ New Session</button>');
 const others=inRoom()?on.filter(id=>id!==me()):[];
 if(others.length)b.push('<span class="gb-give"><select id="gbGive"><option value="">👑 Give leader to…</option>'+others.map(id=>'<option value="'+id+'">'+esc(nameOf(id))+'</option>').join("")+'</select></span>');
 return '<div class="gb-leadbar"><span class="gb-leadtag">👑 '+(inRoom()?'Leader':'You')+'</span>'+b.join("")+'</div>';
}
function panelHtml(){
 const r=round(),host=isHost(),L=lockedFor(me()),b=myBets(),on=onlineIds();
 const lead=inRoom()?'<small>👑 Leader: '+esc(nameOf(leader())||"nobody")+(on.includes(leader())?'':' (offline)')+'</small>':'<small>Playing solo</small>';
 let h='<h3><span>'+(settling(r)?'🏁 Game '+r.n+' results':'🎲 Game '+r.n)+'</span>'+lead+'</h3>'+leadBar(r,host,on);
 if(r.phase==="pick"){
  if(!L&&!lockedIds().length&&!inRoom())return "";
  const waiting=on.filter(id=>!lockedFor(id));
  h+='<p>'+(L?'🔒 You\'re locked in. ':'Spin and reroll, then hit <b>🔒 Lock In</b>. ')+(waiting.length?'Waiting for: <b>'+waiting.map(nameOf).map(esc).join(", ")+'</b>':'')+'</p>'+
   '<p class="gb-tally">Bets open as soon as someone locks in, and lock by themselves when Riot sees the game start.</p>';
 }else if(r.phase==="bet"||r.phase==="play"){
  h+='<p>'+(r.phase==="bet"?'🎲 Bets are open until the game goes live. Max '+BET_CAP+' gold per prediction; a right call doubles your wager.':'📺 Game in progress. Bets are locked. Riot settles them automatically after the game. GLHF!')+'</p>';
  h+=freeBlock(b,r)+betBlock("p0",r.preds[0],b,r)+betBlock("p1",r.preds[1],b,r);
  if(r.phase==="bet")h+='<div class="gb-actions"><button class="btn" data-act="place" type="button">💰 Save my bets</button></div>';
  h+='<p class="gb-tally">🤖 Everything is automatic: bets lock when Riot sees the game start, and pay out when it ends.</p>';
 }else if(r.phase==="settle"){
  /* Riot settles bets by itself. The leader only steps in when Riot can't answer, so the by-hand panel stays folded until then. */
  const st=riotState.key===(API.room()||"solo")+":"+r.n?riotState:{},a=r.auto||{};
  if(r.match&&a.win!=null)h+='<p>✅ <b>Riot has the result.</b> Settling the bets now…</p>';
  else if(host&&(r.match||st.status==="err"))h+='<p>🤔 <b>Riot couldn\'t answer everything.</b> Tap what you know, then Settle.</p>'+riotLine(r)+outcomeBlock(r);
  else{
   h+='<p>⏳ <b>Riot is checking the game.</b> Bets settle and pay out by themselves, usually a few minutes after the game. Nobody needs to do anything.</p>';
   if(host)h+='<details class="gb-manual"><summary>Riot stuck? Settle by hand</summary>'+riotLine(r)+outcomeBlock(r)+'</details>';
  }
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
  if(!kda[me()])h+='<div class="gb-bet"><div class="q">🏁 Your K/D/A <small>Kills 30 · assists 18 · deaths −15 · +50 for playing · +100 for a win · max 750</small></div><div class="gb-kda">'+
   '<label>K <input type="number" id="kdaK" min="0" max="99" value=""></label><label>D <input type="number" id="kdaD" min="0" max="99" value=""></label><label>A <input type="number" id="kdaA" min="0" max="99" value=""></label>'+
   '<button class="btn small" data-act="kda" type="button">Submit</button></div></div>';
  const rows=Object.keys(kda);
  if(rows.length)h+='<table class="gb-table"><tr><th>Player</th><th>K/D/A</th><th>Gold</th><th>🎯</th></tr>'+rows.map(id=>{const x=kda[id];return '<tr><td>'+esc(nameOf(id))+'</td><td>'+x.k+'/'+x.d+'/'+x.a+(x.riot?' <small title="From Riot">📡</small>':'')+'</td><td class="gb-gold">+'+x.gold+'</td><td>'+(((r.chal||{})[id]||{}).paid!=null?'<span class="gb-gold">+'+r.chal[id].paid+'</span>':'…')+'</td></tr>';}).join("")+'</table>';
  h+=chalBlock(r);
  if(inRoom()&&r.outcome)h+='<p class="gb-tally">⏭ Bets for the next game open in <b class="gb-count" data-until="'+((r.outcome.ts||0)+OBJECT_MS+25000)+'"></b>. The wheel is already open: spin any time.</p>';
  h+='<div class="gb-actions"><button class="btn secondary" data-act="feedback" type="button">😃 Rate this game</button><button class="btn secondary" data-act="stats" type="button">📊 Session stats</button><button class="btn secondary" data-act="recap" type="button">🏆 Recap</button>'+'</div>';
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
panel.addEventListener("change",e=>{
 if(e.target.id!=="gbGive"||!e.target.value)return;
 const to=e.target.value;
 if(!confirm("Make "+nameOf(to)+" the leader? They'll run bets and games from now on.")){e.target.value="";return;}
 U({leader:to});
 if(window.squadPost)window.squadPost("made "+nameOf(to)+" the leader","👑 Leader");
});
panel.addEventListener("click",e=>{
 const t=e.target.closest("button");if(!t||t.disabled)return;
 if(t.dataset.free)panel.querySelectorAll("[data-free]").forEach(x=>x.classList.toggle("on",x===t));
 if(t.dataset.side){const k=t.dataset.side.split(":")[0];panel.querySelectorAll('[data-side^="'+k+':"]').forEach(x=>x.classList.toggle("on",x===t));
  const amt=panel.querySelector("#amt_"+k);if(amt&&!Number(amt.value))amt.value=Math.min(50,goldOf(me()));}
 if(t.dataset.out){const k=t.dataset.out.split(":")[0];panel.querySelectorAll('[data-out^="'+k+':"]').forEach(x=>x.classList.toggle("on",x===t));}
 if(t.dataset.chal){const [k,v]=t.dataset.chal.split(":");U({["round/chal/"+me()+"/ans/"+k]:v==="yes"});autoCollect();}
 if(t.dataset.obj){U({["round/objections/"+me()+"/"+t.dataset.obj]:true});if(window.squadPost)window.squadPost("objected to a bet result","✋ Objection");}
 const a=t.dataset.act;
 if(a==="place")placeBets();
 if(a==="open")openBets();
 if(a==="close"){U({"round/phase":"play","round/closed":TS});if(window.squadPost)window.squadPost("closed the bets. GLHF!","👑 Leader");}
 if(a==="over"){endGame();fetchResults();}
 if(a==="riot")fetchResults();
 if(a==="chal")collectChallenges();
 if(a==="dodge"&&confirm("Lobby dodged? Bets get refunded and anyone whose lane changed can respin."))dodge();
 if(a==="settle")settle();
 if(a==="kda")submitKda();
 if(a==="next")nextGame();
 if(a==="feedback"&&window.openRating)window.openRating();
 if(a==="stats")openStats();
 if(a==="recap")openRecap();
 if(a==="lead")U({leader:me()});
 if(a==="newsession")document.getElementById("newSession").click();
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
 /* The solo gamble lives on the Games screen now (window.srSoloGamble), not under the wheel. */
 gambleBtn.classList.add("hidden");
 banBtn.classList.toggle("hidden",!banTarget());
 enforceLock();drawSkip();drawPanel();drawPotBar();
 if(board!==false&&inRoom())API.redraw();
}
window.srGambleRedraw=redraw;
API.onChange(()=>{redraw(false);tick();});
setInterval(()=>{redraw(false);tick();countdown();},1000);
/* 📖 My build: reopen your fun build's guide any time (betting, in game, after).
   Uses your locked-in fun pick, or the last fun build you spun in the past 3 hours. */
const lastFunKey=id=>"srLastFun:"+id;
function myBuild(){
 const c=card(me());
 if(lockedFor(me())&&c&&c.lock&&c.lock.kind==="fun")return {role:c.lock.role,pick:c.lock.pick};
 try{const l=JSON.parse(localStorage.getItem(lastFunKey(me()))||"null");if(l&&Date.now()-l.ts<3*3600000)return l;}catch(e){}
 return null;
}
/* Top button: 📚 Builds opens the whole build library (library.js), with your current build pinned first. */
const openMine=()=>{const b=myBuild();const A={"AP MF":"AP Miss Fortune","AP Blitz":"AP Blitzcrank"};if(b&&typeof showBuildGuide==="function")showBuildGuide(b.role,A[b.pick]||b.pick);};
window.srMyBuild=myBuild;window.srOpenMyBuild=openMine;
const buildBtn=document.createElement("button");buildBtn.type="button";buildBtn.id="myBuildOpen";buildBtn.className="btn small";buildBtn.textContent="📚 Builds";
buildBtn.onclick=()=>{if(window.srLibrary)window.srLibrary.open();else openMine();};
{const gs=$("#goldStatus");if(gs)gs.insertAdjacentElement("afterend",buildBtn);}
/* The same button right under the wheel, next to Lock In, once the fun wheel has picked your build. */
const wheelBuild=document.createElement("button");wheelBuild.type="button";wheelBuild.id="wheelBuild";wheelBuild.className="btn hidden";wheelBuild.onclick=openMine;
{const fa=document.querySelector(".flow-actions");if(fa)fa.prepend(wheelBuild);}
function drawBuildBtn(){const b=myBuild();
 const c=card(me()),lockedFun=lockedFor(me())&&c&&c.lock&&c.lock.kind==="fun";
 const show=!!b&&!busy&&(lockedFun||(currentWheelKind==="fun"&&currentWheelRole===b.role));
 wheelBuild.classList.toggle("hidden",!show);
 if(show){const t="📖 Show my build guide";if(wheelBuild.textContent!==t)wheelBuild.textContent=t;}}
{const prev=window.handleResult;window.handleResult=function(label){
 if(currentWheelKind==="fun"&&currentWheelRole){try{localStorage.setItem(lastFunKey(me()),JSON.stringify({role:currentWheelRole,pick:label,ts:Date.now()}));}catch(e){}}
 const r=prev.apply(this,arguments);drawBuildBtn();return r;};}
API.onChange(drawBuildBtn);setInterval(drawBuildBtn,1000);$("#playerSelect").addEventListener("change",drawBuildBtn);drawBuildBtn();
/* 📊 Session stats: every game this session that was pulled from Riot, added up per player. */
const ROLE_N={TOP:"Top",JUNGLE:"Jungle",MIDDLE:"Mid",BOTTOM:"Bot",UTILITY:"Support"};
function sessionGames(){return Object.values((S().session||{}).games||{}).filter(g=>g&&g.squad).sort((a,b)=>a.n-b.n);}
/* 😃 Average of the end-of-game face ratings this session. */
function ratingLine(){
 const all=[];Object.values((S().session||{}).ratings||{}).forEach(g=>{if(g)Object.values(g).forEach(v=>{if(typeof v==="number")all.push(v);});});
 if(!all.length)return "";
 return '<p class="mg-sub">😃 How the games felt: <b>'+(all.reduce((a,b)=>a+b,0)/all.length).toFixed(1)+'/10</b> average ('+all.length+' rating'+(all.length>1?'s':'')+')</p>';
}
function statsHtml(){
 const games=sessionGames();
 let h='<div class="mg-kicker">📊 Session stats</div><h2>This session</h2>';
 if(!games.length)return h+ratingLine()+'<p class="mg-sub">No games yet. Games show up here once they\'re pulled from Riot at 🏁 Game over.</p><div class="mg-row"><button class="btn" data-sx type="button">Close</button></div>';
 const wins=games.filter(g=>g.win).length,P={};
 games.forEach(g=>{for(const id in g.squad){const p=g.squad[id],x=P[id]=P[id]||{g:0,w:0,k:0,d:0,a:0,cs:0,gold:0,dmg:0,vision:0,wards:0,cw:0,min:0,roles:{},champs:[]};
  x.g++;if(g.win)x.w++;x.k+=p.k||0;x.d+=p.d||0;x.a+=p.a||0;x.cs+=p.cs||0;x.gold+=p.gold||0;x.dmg+=p.dmg||0;x.vision+=p.vision||0;x.wards+=p.wards||0;x.cw+=p.controlWards||0;x.min+=(g.seconds||0)/60;
  const r=ROLE_N[p.role]||p.role;if(r)x.roles[r]=(x.roles[r]||0)+1;if(p.champion)x.champs.push(p.champion);}});
 const team=k=>games.reduce((n,g)=>n+(((g.team||{})[k])||0),0);
 h+=ratingLine();h+='<p class="mg-sub">'+games.length+' game'+(games.length>1?'s':'')+' · '+wins+'W '+(games.length-wins)+'L · 🐉 '+team("dragons")+' dragons · 🟣 '+team("barons")+' barons · 🪲 '+team("grubs")+' grubs</p>';
 const ids=Object.keys(P).sort((a,b)=>(P[b].k+P[b].a)/Math.max(1,P[b].d)-(P[a].k+P[a].a)/Math.max(1,P[a].d));
 const f=n=>n>=1000?(n/1000).toFixed(1)+"k":String(Math.round(n));
 h+='<div class="gb-scroll"><table class="gb-table ss-table"><tr><th>Player</th><th>G</th><th>K/D/A</th><th>KDA</th><th>CS/m</th><th>Gold</th><th>Dmg</th><th>Vision</th><th>Wards</th><th>Roles</th></tr>'+ids.map(id=>{const x=P[id];
  return '<tr><td>'+esc(nameOf(id))+'</td><td>'+x.g+' <small>('+x.w+'W)</small></td><td>'+x.k+'/'+x.d+'/'+x.a+'</td><td><b>'+((x.k+x.a)/Math.max(1,x.d)).toFixed(2)+'</b></td><td>'+(x.min?(x.cs/x.min).toFixed(1):'–')+'</td><td class="gb-gold">'+f(x.gold)+'</td><td>'+f(x.dmg)+'</td><td>'+x.vision+'</td><td>'+x.wards+(x.cw?' <small>('+x.cw+' control)</small>':'')+'</td><td><small>'+Object.entries(x.roles).map(([r,n])=>r+(n>1?' ×'+n:'')).join(", ")+'</small></td></tr>';}).join("")+'</table></div>';
 /* Session awards */
 const top=(fn,min)=>{let b=null,v=-1;ids.forEach(id=>{const t=fn(P[id]);if(t>v){v=t;b=id;}});return b&&v>(min||0)?[b,v]:null;};
 const aw=[["🗡️ Most kills",top(x=>x.k)],["👁️ Most vision",top(x=>x.vision)],["💰 Most gold",top(x=>x.gold)],["💥 Most damage",top(x=>x.dmg)],["💀 Most deaths",top(x=>x.d)]].filter(a=>a[1]);
 if(aw.length)h+='<p class="mg-sub">'+aw.map(([t,[id,v]])=>t+': <b>'+esc(nameOf(id))+'</b> ('+f(v)+')').join(" · ")+'</p>';
 h+='<details><summary>Game by game</summary>'+games.map(g=>'<p class="gb-tally"><b>Game '+g.n+'</b> '+(g.win?'🏆 Win':'💀 Loss')+' · '+Math.round((g.seconds||0)/60)+' min · '+Object.keys(g.squad).map(id=>{const p=g.squad[id],pk=(g.picks||{})[id];
  return esc(nameOf(id))+': '+esc(p.champion)+(pk&&pk.kind==="fun"?' <small>('+esc(pk.pick)+')</small>':'')+' '+p.k+'/'+p.d+'/'+p.a+(p.role?' <small>'+(ROLE_N[p.role]||p.role)+'</small>':'');}).join(" · ")+'</p>').join("")+'</details>';
 return h+'<div class="mg-row"><button class="btn" data-sx type="button">Close</button></div>';
}
/* 📊 Stats: this session, with a tab over to 📈 All-time (stats.js). No games yet this session? Straight to All-time. */
const STAT_TABS=on=>'<div class="st-tabs"><button type="button" data-tab="s" class="'+(on==="s"?"on":"")+'">📊 This session</button><button type="button" data-tab="a" class="'+(on==="a"?"on":"")+'">📈 All-time</button></div>';
window.srStatTabs=STAT_TABS;
function openStats(force){
 if(force!==true&&!sessionGames().length&&window.srStats){window.srStats.open();return;}
 const o=document.createElement("div");o.className="mg-overlay";o.innerHTML='<div class="mg-card ss-card">'+STAT_TABS("s")+statsHtml()+'</div>';
 document.body.appendChild(o);o.addEventListener("click",e=>{if(e.target===o||e.target.closest("[data-sx]"))o.remove();
  const t=e.target.closest("[data-tab]");if(t&&t.dataset.tab==="a"&&window.srStats){o.remove();window.srStats.open();}});
}
window.srOpenSessionStats=()=>openStats(true);
{const st=document.createElement("style");st.textContent=".mg-card.ss-card{width:min(100%,760px)}.gb-scroll{overflow-x:auto}.ss-table td,.ss-table th{white-space:nowrap;padding:4px 6px}.ss-card details{text-align:left;margin-top:8px;color:#c9c2b0}";document.head.appendChild(st);}
const statsBtn=document.createElement("button");statsBtn.type="button";statsBtn.id="statsOpen";statsBtn.className="btn secondary small";statsBtn.textContent="📊 Stats";statsBtn.onclick=openStats;
{const gs=$("#goldStatus");if(gs)gs.insertAdjacentElement("afterend",statsBtn);}
/* 🎲 Count rerolls used this session (for the recap). */
{const rb=$("#useReroll");let before=null;
 if(rb){rb.addEventListener("click",()=>{const x=sessions[me()];before=x?x.rerollsLeft:null;},true);
  rb.addEventListener("click",()=>{const x=sessions[me()];if(before!=null&&x&&x.rerollsLeft<before){const n=(((S().session||{}).rr||{})[me()])||0;U({["session/rr/"+me()]:n+1});}before=null;});}}
/* 🏆 Recap: the night's awards so far. Open it any time. */
const MULTI=["","","Double kill","Triple kill","Quadra kill","Pentakill"];
function recapHtml(){
 const games=sessionGames(),ses=S().session||{},rr=ses.rr||{};
 let h='<div class="mg-kicker">🏆 Recap</div><h2>Tonight so far</h2>';
 const rows=[];games.forEach(g=>{for(const id in g.squad)rows.push({id,g,p:g.squad[id],pk:(g.picks||{})[id]});});
 if(!rows.length&&!Object.keys(rr).length)return h+'<p class="mg-sub">Nothing yet. Awards show up after your first game is pulled from Riot at 🏁 Game over.</p><div class="mg-row"><button class="btn" data-sx type="button">Close</button></div>';
 const kda=p=>((p.k||0)+(p.a||0))/Math.max(1,p.d||0),f=n=>n>=1000?(n/1000).toFixed(1)+"k":String(Math.round(n));
 const champ=r=>r.p.champion?' <small>('+esc(r.p.champion)+', game '+r.g.n+')</small>':'';
 const best=(fn,low)=>{let b=null;rows.forEach(r=>{const v=fn(r);if(v==null||isNaN(v))return;if(!b||(low?v<b.v:v>b.v))b={r,v};});return b;};
 const tot=fn=>{const t={};rows.forEach(r=>{const v=fn(r);if(v)t[r.id]=(t[r.id]||0)+v;});let b=null;for(const id in t)if(!b||t[id]>b.v)b={id,v:t[id]};return b;};
 const A=[];
 const one=(ic,t,b,txt)=>{if(b&&b.v>0)A.push([ic,t,b.r.id,txt(b)+champ(b.r)]);};
 const sum=(ic,t,b,txt)=>{if(b&&b.v>0)A.push([ic,t,b.id,txt(b)]);};
 one("🗡️","Most kills in a game",best(r=>r.p.k),b=>b.v+" kills");
 one("🏅","Best game",best(r=>kda(r.p)),b=>b.r.p.k+"/"+b.r.p.d+"/"+b.r.p.a);
 one("⚔️","Biggest multikill",best(r=>r.p.multi>=2?r.p.multi:null),b=>MULTI[Math.min(5,b.v)]);
 one("💥","Most damage in a game",best(r=>r.p.dmg),b=>f(b.v)+" damage");
 one("❓","Most pings in a game",best(r=>r.p.pings),b=>b.v+" pings");
 one("🏃","Most \"on my way\" pings",best(r=>r.p.omw),b=>b.v+" in one game");
 one("💀","Most deaths in a game",best(r=>r.p.d),b=>b.v+" deaths");
 sum("👁️","Most wards placed",tot(r=>r.p.wards),b=>b.v+" wards");
 sum("🩸","Most first bloods",tot(r=>r.p.firstBlood?1:0),b=>b.v+" first blood"+(b.v>1?"s":""));
 sum("😇","Deathless games",tot(r=>r.p.d===0?1:0),b=>b.v+" game"+(b.v>1?"s":"")+" with 0 deaths");
 /* Builds: only spins with a named build or champ. */
 const built=r=>r.pk&&["fun","low","top","jackpot"].includes(r.pk.kind);
 const bw=best(r=>built(r)?kda(r.p):null,true),bb=best(r=>built(r)?kda(r.p):null);
 if(bw)A.push(["🤡","Worst build",bw.r.id,esc(bw.r.pk.pick)+": "+bw.r.p.k+"/"+bw.r.p.d+"/"+bw.r.p.a+' <small>(game '+bw.r.g.n+')</small>']);
 if(bb&&(!bw||bb.r!==bw.r))A.push(["🔥","Best build",bb.r.id,esc(bb.r.pk.pick)+": "+bb.r.p.k+"/"+bb.r.p.d+"/"+bb.r.p.a+' <small>(game '+bb.r.g.n+')</small>']);
 /* Gold in the wallet and rerolls used. */
 const ids=[...new Set(rows.map(r=>r.id).concat(Object.keys(rr),onlineIds()))].filter(id=>playerNames[id]);
 let rich=null;ids.forEach(id=>{const v=goldOf(id);if(!rich||v>rich.v)rich={id,v};});
 if(rich&&ids.length>1)A.push(["💰","Most gold",rich.id,rich.v+" gold"]);
 let rer=null;for(const id in rr)if(!rer||rr[id]>rer.v)rer={id,v:rr[id]};
 if(rer&&rer.v>0)A.push(["🎲","Most rerolls used",rer.id,rer.v+" reroll"+(rer.v>1?"s":"")]);
 if(games.length){const w=games.filter(g=>g.win).length,long=games.reduce((m,g)=>Math.max(m,g.seconds||0),0);
  h+='<p class="mg-sub">'+games.length+' game'+(games.length>1?'s':'')+' · '+w+'W '+(games.length-w)+'L'+(long?' · longest '+Math.round(long/60)+' min':'')+'</p>';}
 h+='<div class="rc-grid">'+A.map(([ic,t,id,txt])=>'<div class="rc-tile"><div class="rc-ic">'+ic+'</div><div class="rc-t">'+t+'</div><div class="rc-who">'+esc(nameOf(id))+'</div><div class="rc-v">'+txt+'</div></div>').join("")+'</div>';
 return h+'<div class="mg-row"><button class="btn" data-sx type="button">Close</button></div>';
}
function openRecap(){
 const o=document.createElement("div");o.className="mg-overlay";o.innerHTML='<div class="mg-card ss-card">'+recapHtml()+'</div>';
 document.body.appendChild(o);o.addEventListener("click",e=>{if(e.target===o||e.target.closest("[data-sx]"))o.remove();});
}
{const st=document.createElement("style");st.textContent=".rc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:10px 0;text-align:center}.rc-tile{background:#0f1c2c;border:1px solid #2f4258;border-radius:10px;padding:10px 8px}.rc-ic{font-size:1.5rem}.rc-t{color:#c8aa6e;font:800 .68rem system-ui;letter-spacing:.06em;text-transform:uppercase;margin:2px 0 4px}.rc-who{font-weight:800;font-size:1.05rem;color:#f0e6d2}.rc-v{color:#c9c2b0;font-size:.82rem}.rc-v small{color:#8f8a7c}.gb-undo{display:flex;align-items:center;gap:10px}.gb-undo .btn{margin:0}.gb-statrow{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}";document.head.appendChild(st);}
const recapBtn=document.createElement("button");recapBtn.type="button";recapBtn.id="recapOpen";recapBtn.className="btn secondary small";recapBtn.textContent="🏆 Recap";recapBtn.onclick=openRecap;
statsBtn.insertAdjacentElement("afterend",recapBtn);
window.srGamble={hasBet:()=>Object.keys(myBets()).length>0,lockOf:id=>(card(id)||{}).lock||null,myLock:()=>(card(me())||{}).lock||null,session:()=>S().session||{},saveRating:v=>U({["session/ratings/"+round().n+"/"+me()]:v}),lockedFor,goldOf,addGold,BET_CAP,redraw,clearPending,lockAs,canLock:()=>!busy&&!lockedFor(me())&&["pick","bet"].includes(wph()),round,fetchResults,addToken:()=>{setTokens(tokens()+1);return true;}};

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
