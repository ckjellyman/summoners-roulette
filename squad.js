(function(){
/* Squad room: play together from separate phones. One person creates a room, the others join
   with its 4-letter code (or an invite link). Everyone in the room sees each other's spins live,
   and "Pass it on" rules land on the friend's screen.

   Uses the Firebase Realtime Database REST API directly (fetch to write, EventSource to listen),
   so there is no SDK to load. Data lives under rooms/<CODE>:
     players/<id>  {name, seen}           seen = server time of the last heartbeat
     feed/<push>   {by, name, wheel, text, ts}
     inbox/<id>/<push> {from, rule, ts}    rules passed to that player
   A room nobody has used for 12 hours is wiped when someone next joins it (fresh start). */
const DB="https://summoner-s-roulette-default-rtdb.firebaseio.com";
const ONLINE_MS=60000,BEAT_MS=20000,FEED_KEEP=40,STALE_MS=24*3600*1000;
const TS={".sv":"timestamp"};

const css=`
.sq-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;justify-content:center;margin:10px auto 0;max-width:900px}
.sq-bar input{width:84px;text-transform:uppercase;text-align:center;font:800 1rem system-ui;letter-spacing:.15em;padding:8px;border-radius:8px;border:1px solid #8e7547;background:#0b1421;color:#f0e6d2}
.sq-room{font-weight:800;color:#f1d99a}
.sq-me{color:#d9d2c0}.sq-me b{color:#0ac8b9}
.sq-bar select{padding:8px;border-radius:8px;border:1px solid #8e7547;background:#0b1421;color:#f0e6d2;font-weight:700}
.sq-bar select.need{border-color:#e4c77f;box-shadow:0 0 0 2px #e4c77f55}
.sq-bar button:disabled{opacity:.45;cursor:default}
.sq-who{display:flex;gap:6px;flex-wrap:wrap}
.sq-who span{padding:3px 9px;border-radius:99px;border:1px solid #45566d;font-size:.8rem;color:#a09b8c}
.sq-who span.on{border-color:#4fd18b;color:#d8ffe8}
.sq-who span.on:before{content:"● ";color:#4fd18b}
.sq-board{max-width:900px;margin:10px auto 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px}
.sq-card{padding:10px 12px;border:1px solid #45566d;border-radius:10px;background:#0b1421dd;text-align:left;min-height:74px}
.sq-card.on{border-color:#2f8f5c}
.sq-card.me{box-shadow:0 0 0 1px #c8aa6e inset}
.sq-card h4{margin:0 0 6px;font:800 .95rem system-ui;color:#f0e6d2;display:flex;justify-content:space-between;gap:6px}
.sq-card h4 small{font-weight:600;color:#6f7d8f}
.sq-card ol{margin:0;padding-left:18px;font-size:.84rem;color:#d9d2c0}
.sq-card li{margin:2px 0}.sq-card li b{color:#0ac8b9;font-weight:700}
.sq-card .none{color:#6f7d8f;font-size:.84rem}
.sq-card.locked{border-color:#c8aa6e;background:linear-gradient(160deg,#2a2212dd,#0b1421dd)}
.sq-lock{display:inline-block;margin:6px 0 0;padding:2px 8px;border-radius:99px;background:#3b3020;border:1px solid #8e7547;color:#f1d99a;font-size:.75rem;font-weight:800}
.sq-extra{margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:.8rem;color:#d9d2c0}
.sq-who span.lead:after{content:" 👑"}
.sq-hist{display:block;margin:6px auto 0;background:none;border:0;color:#a09b8c;font-size:.8rem;cursor:pointer;text-decoration:underline}
.sq-feed{max-width:900px;margin:8px auto 0;padding:8px 12px;border:1px solid #45566d;border-radius:10px;background:#0b1421cc;max-height:170px;overflow:auto;font-size:.88rem;text-align:left}
.sq-feed div{padding:3px 0;border-bottom:1px solid #1b2a3d}
.sq-feed div:last-child{border:0}
.sq-feed b{color:#0ac8b9}
.sq-feed small{color:#6f7d8f;margin-left:6px}
.sq-toasts{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:1200;display:flex;flex-direction:column;gap:6px;align-items:center;width:max-content;max-width:92vw;pointer-events:none}
.sq-toast{position:relative;padding:10px 16px;border-radius:10px;background:#17243a;border:1px solid #c8aa6e;color:#f0e6d2;font-weight:700;box-shadow:0 10px 30px #000a;animation:surprisePop .3s ease-out;max-width:92vw;pointer-events:auto}
.sq-join{max-width:520px;width:100%;margin:12px auto 0;padding:12px 14px;border:1px solid #45566d;border-radius:14px;background:#0b1421cc;display:flex;flex-direction:column;gap:10px;text-align:left}
.sq-join h4{margin:0;font:800 .95rem system-ui;color:#f1d99a}
.sq-step{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.sq-step .n{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#c8aa6e;color:#0b1421;font:900 .8rem system-ui;flex:0 0 auto}
.sq-step .t{font-weight:700;color:#d9d2c0;min-width:120px}
.sq-step.dim{opacity:.5}
.sq-or{font-size:.8rem;color:#8f8a7c}
.sq-solo{font-size:.8rem;color:#8f8a7c;margin:0}
.sq-away{grid-column:1/-1;font-size:.8rem;color:#6f7d8f;text-align:left;padding:0 4px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

let room=null,state={},es=null,beat=null,seenInbox=new Set(),feedShown=new Set(),firstLoad=true;
const me=()=>currentPlayer;
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const url=p=>DB+"/rooms/"+room+(p?"/"+p:"")+".json";
const put=(p,v)=>fetch(url(p),{method:"PUT",body:JSON.stringify(v)}).catch(()=>{});
const post=(p,v)=>fetch(url(p),{method:"POST",body:JSON.stringify(v)}).catch(()=>{});
const del=p=>fetch(url(p),{method:"DELETE"}).catch(()=>{});

/* UI: a bar under the session controls, and the live feed under it. */
const host=document.querySelector(".session-controls");
const bar=document.createElement("div");bar.className="sq-bar";
const board=document.createElement("div");board.className="sq-board hidden";
const histBtn=document.createElement("button");histBtn.type="button";histBtn.className="sq-hist hidden";histBtn.textContent="Show room history";
const feed=document.createElement("div");feed.className="sq-feed hidden";let showHist=false;
histBtn.onclick=()=>{showHist=!showHist;histBtn.textContent=showHist?"Hide room history":"Show room history";drawFeed();};
host.insertAdjacentElement("afterend",bar);bar.insertAdjacentElement("afterend",board);board.insertAdjacentElement("afterend",histBtn);histBtn.insertAdjacentElement("afterend",feed);
/* Toasts stack at the bottom instead of piling on top of each other; at most 3 show at once. */
function toastHost(){let h=document.querySelector(".sq-toasts");if(!h){h=document.createElement("div");h.className="sq-toasts";h.setAttribute("aria-live","polite");document.body.appendChild(h);}return h;}
function toast(msg,ms=3500){const h=toastHost(),t=document.createElement("div");t.className="sq-toast";t.innerHTML=msg;h.appendChild(t);
 while(h.children.length>3)h.firstChild.remove();setTimeout(()=>t.remove(),ms);return t;}
window.srToastHost=toastHost;

function online(){
 const now=Date.now()+skew,ps=(state.players)||{};
 return Object.keys(ps).filter(id=>ps[id]&&now-(ps[id].seen||0)<ONLINE_MS);
}
let skew=0;
/* Who you are: picked once in the join bar (never defaulted to Adam), remembered on this device. */
const pickerBox=document.getElementById("playerSelect").closest(".player-picker");
const savedWho=()=>{try{const v=localStorage.getItem("srMe");return v&&playerNames[v]?v:"";}catch(e){return"";}};
function becomeWho(id){
 try{localStorage.setItem("srMe",id);}catch(e){}
 const sel=document.getElementById("playerSelect");if(sel.value!==id){sel.value=id;sel.dispatchEvent(new Event("change"));}
}
window.srBecomeWho=id=>{becomeWho(id);drawBar();};
let pendingCode="";
function drawBar(){
 /* One name picker: the join panel's. The old "Who is playing?" box stays hidden. */
 pickerBox.classList.add("hidden");
 if(!room){
  bar._h="";const who=savedWho();
  bar.innerHTML='<div class="sq-join"><h4>👥 Playing with friends?'+(pendingCode?' Join room '+pendingCode:'')+'</h4>'+
   '<div class="sq-step"><span class="n">1</span><span class="t">Who are you?</span><select id="sqWho" aria-label="Who are you?"><option value="">Pick your name</option>'+Object.keys(playerNames).map(id=>'<option value="'+id+'"'+(id===who?' selected':'')+'>'+nameOf(id)+'</option>').join("")+'</select></div>'+
   '<div class="sq-step" id="sqStep2"><span class="n">2</span><span class="t">Got a code from a friend?</span><input id="sqCode" maxlength="4" placeholder="CODE" aria-label="Room code" value="'+pendingCode+'"><button class="btn" id="sqJoin" type="button">Join room</button></div>'+
   '<div class="sq-step" id="sqStep3"><span class="n">3</span><span class="t">No code? First one here?</span><button class="btn secondary" id="sqCreate" type="button">Create a room</button><span class="sq-or">then send the code to the group</span></div>'+
   '<p class="sq-solo">Playing alone? Just pick your name and spin the wheel below.</p></div>';
  const whoSel=bar.querySelector("#sqWho"),btns=[bar.querySelector("#sqCreate"),bar.querySelector("#sqJoin")];
  const sync=()=>{btns.forEach(b=>b.disabled=!whoSel.value);whoSel.classList.toggle("need",!whoSel.value);["#sqStep2","#sqStep3"].forEach(s=>bar.querySelector(s).classList.toggle("dim",!whoSel.value));};sync();
  /* Picking your name here also sets who's playing for solo spins (one name picker, not two). */
  whoSel.onchange=()=>{sync();if(whoSel.value)becomeWho(whoSel.value);};
  const enter=code=>{if(!whoSel.value){toast("Pick your name first");whoSel.focus();return;}becomeWho(whoSel.value);pendingCode="";join(code);};
  btns[0].onclick=()=>enter(newCode());
  const go=()=>{const c=bar.querySelector("#sqCode").value.trim().toUpperCase();if(/^[A-Z0-9]{4}$/.test(c))enter(c);else{toast("Type the 4-letter room code your friend sent");bar.querySelector("#sqCode").focus();}};
  btns[1].onclick=go;bar.querySelector("#sqCode").onkeydown=e=>{if(e.key==="Enter")go();};
  feed.classList.add("hidden");return;
 }
 const on=new Set(online());
 const hb='<span class="sq-room">👥 Room '+room+'</span><span class="sq-me">You: <b>'+esc(nameOf(me()))+'</b></span><span class="sq-who">'+Object.keys(playerNames).map(id=>'<span class="'+(on.has(id)?'on':'')+(state.leader===id?' lead':'')+'">'+nameOf(id)+'</span>').join("")+'</span>'+
  '<button class="btn secondary" id="sqInvite" type="button">Copy invite link</button><button class="btn secondary" id="sqLeave" type="button">Leave</button>';
 if(bar._h===hb)return;bar._h=hb;bar.innerHTML=hb;
 bar.querySelector("#sqLeave").onclick=leave;
 bar.querySelector("#sqInvite").onclick=()=>{
  const u=location.origin+location.pathname+"?room="+room;
  (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast("Invite link copied. Send it to your squad"),()=>prompt("Send this link to your squad:",u));
 };
}
/* The board: one card per player with what they've rolled for their current game
   (it starts over each time they spin the Main Wheel). */
function drawBoard(){
 board.classList.toggle("hidden",!room);histBtn.classList.toggle("hidden",!room);
 if(!room)return;
 const on=new Set(online()),cur=state.current||{};
 /* Only people who are here get a card (you always do); the rest are one line, so the wheel isn't buried. */
 const ids=Object.keys(playerNames),shown=ids.filter(id=>on.has(id)||id===me()),away=ids.filter(id=>!shown.includes(id));
 const h=shown.map(id=>{
  const c=cur[id],steps=(c&&c.steps)||[],lk=isLocked(c);
  return '<div class="sq-card'+(on.has(id)?' on':'')+(id===me()?' me':'')+(lk?' locked':'')+(window.srCosFrame?window.srCosFrame(id):'')+'"><h4><span>'+(on.has(id)?'🟢 ':'⚪ ')+(window.srCosName?window.srCosName(id,esc(nameOf(id))):esc(nameOf(id)))+(id===me()?' (you)':'')+'</span>'+(c&&c.ts?'<small>'+ago(c.ts)+'</small>':'')+'</h4>'+(window.srCosTitle?window.srCosTitle(id):'')+
   (steps.length?'<ol>'+steps.map(x=>'<li>'+(x.wheel?'<b>'+esc(x.wheel)+':</b> ':'')+esc(x.result)+'</li>').join("")+'</ol>':'<div class="none">No spins yet</div>')+(lk?'<span class="sq-lock">🔒 Locked in</span>':'')+
   (window.squadCardExtra?'<div class="sq-extra">'+window.squadCardExtra(id)+'</div>':'')+'</div>';
 }).join("")+(away.length?'<div class="sq-away">⚪ Not here: '+away.map(id=>esc(nameOf(id))).join(", ")+'</div>':'');
 /* Only touch the page when something changed (less flicker). */
 if(board._h!==h){board._h=h;board.innerHTML=h;}
}
/* A card counts as locked in only for the room's current game (round). */
/* The game the wheel is on. Once a game is over (results settling or paying out) the wheel has
   already moved on to the next one, so nobody waits on results to spin. */
function roundN(){const r=state.round||{};return (r.n||1)+(r.phase==="settle"||r.phase==="done"?1:0);}
function isLocked(c){return !!(c&&c.locked&&c.lockedRound===roundN());}
function addStep(id,wheel,result,fresh,carry){
 if(!room)return;
 const old=(state.current||{})[id]||{};
 /* Forced rules and lost-bet rules (carry) stay on the card through a fresh Main Wheel spin this game. */
 const stale=old.round&&old.round!==roundN();
 let prev=stale?[]:fresh?(old.steps||[]).filter(x=>x.carry):(old.steps||[]);
 /* A reroll replaces that wheel's old result (and anything rolled after it) instead of adding a line. */
 const again=prev.findIndex(x=>x.wheel===wheel);if(again>=0)prev=prev.slice(0,again);
 const steps=prev.concat([carry?{wheel,result,carry:true}:{wheel,result}]).slice(-8);
 /* Rules passed to you after you lock in still land on your card, and keep it locked. */
 const keep=!fresh&&old.locked?{locked:old.locked,lockedRound:old.lockedRound,lock:old.lock||null}:{};
 /* round: which game these spins belong to, so the shop can tell who has spun this game. */
 apply("current/"+id,Object.assign({steps,ts:Date.now()+skew,round:roundN()},keep),false);drawBoard();
 put("current/"+id,Object.assign({steps,ts:TS,round:roundN()},keep));
}
function drawFeed(){
 drawBoard();
 if(!room){feed.classList.add("hidden");return;}
 const items=Object.entries(state.feed||{}).sort((a,b)=>(a[1].ts||0)-(b[1].ts||0)).slice(-FEED_KEEP);
 feed.classList.toggle("hidden",!items.length||!showHist);
 feed.innerHTML=items.slice().reverse().map(([,f])=>'<div><b>'+esc(f.name)+'</b> '+(f.wheel?'· '+esc(f.wheel)+': ':'')+esc(f.text)+'<small>'+ago(f.ts)+'</small></div>').join("");
 /* New spins from friends pop up as a toast (not on first load, not your own). */
 for(const [k,f] of items){if(feedShown.has(k))continue;feedShown.add(k);if(!firstLoad&&f.by!==me())toast("🎡 <b>"+esc(f.name)+"</b> "+(f.wheel?esc(f.wheel)+": ":"")+esc(f.text));}
}
function ago(ts){if(!ts)return"";const s=Math.max(0,Math.round((Date.now()+skew-ts)/1000));return s<60?"just now":s<3600?Math.round(s/60)+"m ago":Math.round(s/3600)+"h ago";}
function checkInbox(){
 const box=(state.inbox||{})[me()]||{};
 for(const [k,v] of Object.entries(box)){
  if(seenInbox.has(k))continue;seenInbox.add(k);
  showPassed(v,k);
 }
}
function showPassed(v,k){
 /* No popup: the rule goes straight onto your card and a toast tells you who sent it. */
 del("inbox/"+me()+"/"+k);addStep(me(),"Passed from "+v.from,v.rule,false);
 toast("🎯 <b>"+esc(v.from)+"</b> passed you a rule: <b>"+esc(v.rule)+"</b>",7000);
}

/* Apply Firebase stream events (put/patch at a path) to our local copy of the room. */
function apply(path,data,patch){
 /* A patch sets each child it names; names can be deep paths ("current/cody/locked"). */
 if(patch){for(const k in (data||{}))apply(path.replace(/\/$/,"")+"/"+k,data[k],false);return;}
 const parts=path.split("/").filter(Boolean);
 if(!parts.length){state=patch?Object.assign(state,data||{}):(data||{});return;}
 let o=state;for(let i=0;i<parts.length-1;i++){o=o[parts[i]]=o[parts[i]]&&typeof o[parts[i]]==="object"?o[parts[i]]:{};}
 const last=parts[parts.length-1];
 if(data===null)delete o[last];else o[last]=data;
}
function listen(){
 if(es)es.close();
 es=new EventSource(url());
 const on=patch=>e=>{try{const m=JSON.parse(e.data);apply(m.path,m.data,patch);}catch(err){}
  drawBar();drawFeed();checkInbox();firstLoad=false;notify();};
 es.addEventListener("put",on(false));es.addEventListener("patch",on(true));
}
const listeners=[];
function notify(){listeners.forEach(f=>{try{f();}catch(e){console.error(e);}});}
function heartbeat(){if(!room)return;try{localStorage.setItem("srRoomAt",Date.now());}catch(e){}remember(room);put("at",TS);put("players/"+me(),{name:nameOf(me()),seen:TS,cos:window.srCosEq?window.srCosEq():null});}
/* Room cleanup. Firebase won't list every room, so each phone remembers the rooms it has been in
   and deletes any of them nobody has touched for STALE_MS (a day). Rooms only live a day anyway. */
function remembered(){try{return JSON.parse(localStorage.getItem("srRooms")||"{}")||{};}catch(e){return {};}}
function remember(code){try{const m=remembered();m[code]=Date.now();localStorage.setItem("srRooms",JSON.stringify(m));}catch(e){}}
function lastUsedOf(r){const t=[r.at,...Object.values(r.players||{}).map(x=>x&&x.seen),...Object.values(r.current||{}).map(x=>x&&x.ts),...Object.values(r.feed||{}).map(x=>x&&x.ts)].filter(Number);return t.length?Math.max(...t):0;}
async function sweepRooms(){
 const m=remembered();try{const cur=localStorage.getItem("srRoom");if(cur&&!m[cur])m[cur]=+localStorage.getItem("srRoomAt")||1;}catch(e){}
 for(const code of Object.keys(m)){
  if(code===room||Date.now()-m[code]<STALE_MS)continue;
  try{const r=await (await fetch(DB+"/rooms/"+code+".json")).json();
   /* Keep its games in 📈 All-time stats before the room goes. If saving fails, keep the room for next time. */
   if(r&&Date.now()+skew-lastUsedOf(r)>STALE_MS){
    const games=r.session&&r.session.games;
    if(games&&!(window.srStats&&await window.srStats.save(games,code)))continue;
    await fetch(DB+"/rooms/"+code+".json",{method:"DELETE"});}
   if(!r||Date.now()+skew-lastUsedOf(r)>STALE_MS)delete m[code];}catch(e){}
 }
 try{localStorage.setItem("srRooms",JSON.stringify(m));}catch(e){}
}
function newCode(){const A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let c="";for(let i=0;i<4;i++)c+=A[Math.floor(Math.random()*A.length)];return c;}
async function join(code){
 room=code;state={};seenInbox=new Set();feedShown=new Set();firstLoad=true;
 try{localStorage.setItem("srRoom",code);localStorage.setItem("srRoomAt",Date.now());}catch(e){}
 const q=new URLSearchParams(location.search);q.set("room",code);history.replaceState(null,"","?"+q.toString());
 /* Clock skew vs the server, so "online" and "x minutes ago" are right on every phone. */
 try{const r=await fetch(DB+"/.info/serverTimeOffset.json");skew=Number(await r.json())||0;}catch(e){}
 /* Fresh start: if nobody has used this room for STALE_MS, clear the old cards, history and
    passed rules, so the same code can be reused every game night. */
 try{
  const old=await (await fetch(url())).json();
  if(old){
   if(Date.now()+skew-lastUsedOf(old)>STALE_MS)await fetch(url(),{method:"DELETE"});
  }
 }catch(e){}
 /* Whoever opens a room first is its leader (👑): they settle bets after each game. */
 try{const l=await (await fetch(url("leader"))).json();if(!l)await put("leader",me());}catch(e){}
 heartbeat();clearInterval(beat);beat=setInterval(heartbeat,BEAT_MS);
 listen();drawBar();toast("Joined room <b>"+code+"</b>");
}
function leave(){
 if(room)del("players/"+me());
 if(es)es.close();es=null;clearInterval(beat);room=null;state={};
 try{localStorage.removeItem("srRoom");}catch(e){}
 const q=new URLSearchParams(location.search);q.delete("room");history.replaceState(null,"",q.toString()?"?"+q:location.pathname);
 drawBar();drawFeed();notify();
}
setInterval(()=>{if(room){drawBar();drawFeed();}},30000);

/* Shared room access for gamble.js and duels.js. write() updates the local copy right away
   (server timestamps become our best guess of server time) and then saves to Firebase. */
const local=v=>JSON.parse(JSON.stringify(v===undefined?null:v,(k,x)=>x&&x[".sv"]?Date.now()+skew:x));
window.squadAPI={
 room:()=>room,state:()=>state,me,online,now:()=>Date.now()+skew,TS,roundN,isLocked,nameOf,toast,
 write(p,v){if(!room)return Promise.resolve();apply(p,local(v),false);drawBar();drawFeed();notify();return put(p,v);},
 update(obj){if(!room)return Promise.resolve();for(const k in obj)apply(k,local(obj[k]),false);drawBar();drawFeed();notify();
  return fetch(url(),{method:"PATCH",body:JSON.stringify(obj)}).catch(()=>{});},
 remove(p){if(!room)return Promise.resolve();apply(p,null,false);drawBar();drawFeed();notify();return del(p);},
 key:()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7),
 onChange(f){listeners.push(f);},redraw(){drawBar();drawFeed();}
};
/* Public hooks for the wheel and minigames. */
window.squadInRoom=()=>!!room;
window.squadStep=(wheel,result,carry)=>addStep(me(),wheel,result,false,!!carry);
window.squadPost=(text,wheel)=>{
 if(!room)return;
 post("feed",{by:me(),name:nameOf(me()),wheel:wheel||"",text:String(text),ts:TS});
 /* Keep the feed short. */
 const keys=Object.entries(state.feed||{}).sort((a,b)=>(a[1].ts||0)-(b[1].ts||0)).map(x=>x[0]);
 keys.slice(0,Math.max(0,keys.length-FEED_KEEP+1)).forEach(k=>del("feed/"+k));
};
window.squadPass=(toName,rule)=>{
 if(!room)return;
 const to=Object.keys(playerNames).find(id=>playerNames[id]===toName);if(!to)return;
 post("inbox/"+to,{from:nameOf(me()),rule,ts:TS});
 window.squadPost("passed “"+rule+"” to "+toName,"Rules Wheel");
 addStep(me(),"Passed to "+toName,rule,false);
};
window.squadOnline=()=>room?online().filter(id=>id!==me()):[];

/* Post every wheel result to the room. handleResult runs after each spin lands; the wheel's
   title is read before it runs because some results open the next wheel. */
const prevHandle=window.handleResult;
window.handleResult=function(label){
 const t=document.getElementById("flowTitle"),wheel=t?t.textContent:"";
 const r=prevHandle.apply(this,arguments);
 if(room&&wheel){window.squadPost(label,wheel);addStep(me(),wheel,label,wheel==="Main Wheel");}
 return r;
};

/* Player from the link (?player=cody), so each friend's link opens as them. */
const q=new URLSearchParams(location.search),pl=(q.get("player")||"").toLowerCase();
if(pl&&typeof playerNames!=="undefined"&&playerNames[pl])becomeWho(pl);
/* Changing player while in a room: drop the old name, show up as the new one. */
let lastMe=me();
document.getElementById("playerSelect").addEventListener("change",()=>{if(room){del("players/"+lastMe);heartbeat();seenInbox=new Set();checkInbox();}lastMe=me();});
/* Best effort: show as offline right away when the page closes. */
addEventListener("pagehide",()=>{if(room)fetch(url("players/"+me()),{method:"DELETE",keepalive:true}).catch(()=>{});});

/* A room you were in more than 8 hours ago is treated as last night's: don't drop back into it.
   A fresh invite link (a different code in ?room=) still joins. */
const STALE=8*3600e3,stale=code=>{try{const at=localStorage.getItem("srRoomAt");return !!at&&localStorage.getItem("srRoom")===code&&Date.now()-at>STALE;}catch(e){return false;}};
let startRoom=(q.get("room")||"").toUpperCase()||(()=>{try{return localStorage.getItem("srRoom")||"";}catch(e){return"";}})();
if(startRoom&&stale(startRoom)){startRoom="";try{localStorage.removeItem("srRoom");}catch(e){}q.delete("room");history.replaceState(null,"",location.pathname+(q.toString()?"?"+q:""));}
/* Rejoin automatically only if we know who you are; otherwise ask first. */
if(/^[A-Z0-9]{4}$/.test(startRoom)){
 const w=savedWho();
 if(w){becomeWho(w);join(startRoom);}else{pendingCode=startRoom;drawBar();setTimeout(()=>{const s=bar.querySelector("#sqWho");if(s)s.focus();},300);}
}else drawBar();
setTimeout(sweepRooms,4000);

/* 👋 First visit on this phone: ask who you are, so nobody plays as Adam by accident
   (his rerolls, gold and achievements). Asked once; a ?player= link counts as an answer. */
if(!savedWho()){
 const o=document.createElement("div");o.className="mg-overlay sq-first";o.style.zIndex="1300";
 o.innerHTML='<div class="mg-card"><div class="mg-kicker">Summoner\'s Roulette</div><h2>👋 Who are you?</h2><p class="mg-sub">So your rerolls, gold and achievements are yours. You only pick this once on this phone.</p>'+
  '<div class="sq-firstgrid">'+Object.keys(playerNames).map(id=>'<button class="btn" type="button" data-me="'+id+'">'+esc(nameOf(id))+'</button>').join("")+'</div></div>';
 const st2=document.createElement("style");st2.textContent=".sq-firstgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.sq-firstgrid .btn{margin:0;padding:14px;font-size:1rem}";document.head.appendChild(st2);
 o.addEventListener("click",e=>{const b=e.target.closest("[data-me]");if(!b)return;becomeWho(b.dataset.me);o.remove();drawBar();toast("👋 Hi "+esc(nameOf(b.dataset.me))+"! Change it any time from the ⚙️ menu.");});
 document.body.appendChild(o);
}
})();
