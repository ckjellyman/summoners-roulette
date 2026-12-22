(function(){
/* 🎮 Getting games together.
   - One lobby at a time: joining a game's lobby takes you out of every other lobby that hasn't started.
   - You leave a lobby when you close its window, or when you've been offline for a while.
   - The 👥 status row says which game you're waiting in or playing (window open or not).
   - 📣 Alerts at the bottom of the screen when a friend opens or joins a lobby, with a one-tap Join.
   Lobbies are rooms/<CODE>/hub/<g>/p/<id> in every lobby game; this file only reads those and removes your own
   entry (or an offline player's), so the games themselves don't change. */
const API=window.squadAPI;if(!API)return;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const hub=()=>(API.room()&&API.state().hub)||{};
const online=()=>API.room()?API.online():[];
const parse=v=>{try{return typeof v==="string"?JSON.parse(v):null;}catch(e){return null;}};
/* game → [module, fewest players] */
const GAMES={imp:["hubParty",3],tv:["hubParty",1],ld:["hubMore",2],cn:["hubMore",4],uno:["hubMore",2],ab:["hubMore",1],
 mf:["hubSocial",4],fd:["hubSocial",2],sp:["hubSocial",2],gt:["hubDraw",3],df:["hubDraw",3],sf:["hubWords",3],bp:["hubWords",2],jo:["hubWords",3]};
const OWN={imp:"🎭 Imposter",tv:"🧠 Trivia"};
const label=g=>OWN[g]||(window.HUB_MORE_LABELS||{})[g]||g;
const name=g=>label(g).replace(/^\S+\s/,"");
const icon=g=>label(g).split(" ")[0];
/* A game is going when its state says so and nobody has won yet. */
function running(g){
 const o=hub()[g]||{},s=parse(o.s);
 const ph=s?s.phase:o.phase;
 if(s)return !s.w&&ph!=="done"&&ph!=="lobby";
 return !!ph&&ph!=="lobby"&&ph!=="done";
}
function playersOf(g){
 const o=hub()[g]||{},s=parse(o.s)||{};
 return s.ps||s.order||(s.teams?Object.keys(s.teams):null)||Object.keys(o.p||{});
}
const lobbyOf=g=>Object.keys((hub()[g]||{}).p||{});
/* What a player is in: {g, running, n, min} (a game going first, then a lobby). */
function inWhat(id){
 let best=null;
 for(const g in GAMES){
  if(running(g)&&playersOf(g).includes(id))return {g,running:true,n:playersOf(g).length,min:GAMES[g][1],label:label(g)};
  if(!best&&!running(g)&&lobbyOf(g).includes(id)){const n=lobbyOf(g).filter(x=>online().includes(x)).length;best={g,running:false,n,min:GAMES[g][1],label:label(g)};}
 }
 return best;
}
window.srLobbyOf=inWhat;
const openWin=()=>(window.hubDrawView&&window.hubDrawView())||(window.hubWordsView&&window.hubWordsView())||(window.hubSocialView&&window.hubSocialView())||(window.hubMoreView&&window.hubMoreView())||(window.hubPartyView&&window.hubPartyView())||null;
function openGame(g){const m=window[GAMES[g][0]];if(m&&m.open)m.open({g});}
function join(g){
 if(!GAMES[g]||!API.room())return;
 openGame(g);
 if(g==="cn")return; /* Codenames: you pick a team in the window */
 if(!running(g)&&!lobbyOf(g).includes(me()))API.write("hub/"+g+"/p/"+me(),g==="ab"||g==="tv"?true:API.TS);
}
window.srLobbyJoin=join;

/* ---- One lobby at a time, leave on close, clear out offline players ---- */
let mine=null,lastWin=null;const offSince={};
function leave(g){
 const u={["hub/"+g+"/p/"+me()]:null};
 if(g==="cn"){const sm=(hub().cn||{}).sm||{};for(const x of ["red","blue"])if(sm[x]===me())u["hub/cn/sm/"+x]=null;}
 API.update(u);
}
function tidy(){
 if(!API.room())return;
 const now=Object.keys(GAMES).filter(g=>!running(g)&&lobbyOf(g).includes(me()));
 if(!mine&&now.length>1){/* already in several (from before this update): keep the newest */
  const v=g=>{const x=((hub()[g]||{}).p||{})[me()];return typeof x==="number"?x:0;};
  const keep=now.slice().sort((a,b)=>v(b)-v(a))[0];now.filter(g=>g!==keep).forEach(leave);mine=[keep];return;}
 if(mine){
  const fresh=now.filter(g=>!mine.includes(g));
  if(fresh.length){const keep=fresh[fresh.length-1],gone=now.filter(g=>g!==keep);
   gone.forEach(leave);if(gone.length)API.toast("Left the "+gone.map(name).join(", ")+" lobby so you're only in "+name(keep));}
 }
 mine=now.filter(g=>lobbyOf(g).includes(me()));
 /* Closed a lobby window: you're out of that lobby. */
 const w=openWin(),wg=w?String(w).split(":")[0]:null;
 if(lastWin&&GAMES[lastWin]&&!wg&&!running(lastWin)&&lobbyOf(lastWin).includes(me())){leave(lastWin);API.toast("Left the "+name(lastWin)+" lobby");}
 lastWin=wg;
 /* Players offline for 90 seconds drop out of lobbies (one page does this). */
 const on=online(),t=Date.now(),boss=on.slice().sort()[0]===me();
 for(const g in GAMES){if(running(g))continue;
  for(const id of lobbyOf(g)){
   if(on.includes(id)){delete offSince[g+id];continue;}
   offSince[g+id]=offSince[g+id]||t;
   if(boss&&t-offSince[g+id]>90000){API.remove("hub/"+g+"/p/"+id);delete offSince[g+id];}
  }}
}

/* ---- 📣 Alerts at the bottom ---- */
const st=document.createElement("style");st.textContent=`
.sr-alerts{position:fixed;left:8px;right:8px;bottom:calc(78px + env(safe-area-inset-bottom));z-index:1070;display:flex;flex-direction:column;gap:6px;pointer-events:none;max-width:520px;margin:0 auto}
.sr-alert{pointer-events:auto;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:#17233a;border:1px solid #c8aa6e;box-shadow:0 8px 24px #000a;color:#f0e6d2;font:600 .88rem system-ui;animation:srAl .25s ease-out}
.sr-alert .ic{font-size:1.5rem}.sr-alert .tx{flex:1;line-height:1.25}.sr-alert .tx b{color:#f1d99a}.sr-alert .tx small{display:block;color:#9fb0c4;font-weight:600}
.sr-alert button{flex:none}.sr-alert .x{background:none;border:0;color:#9fb0c4;font-size:1.1rem;padding:4px;cursor:pointer}
@keyframes srAl{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}
.sr-lobbies{margin-top:14px}.sr-lobbies h3{margin:0 0 6px;font:800 .95rem system-ui;color:#f1d99a}
.sr-lrow{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid #ffffff14}
.sr-lrow span{font-weight:700}.sr-lrow small{display:block;color:#9fb0c4;font-weight:600}`;
document.head.appendChild(st);
const stack=document.createElement("div");stack.className="sr-alerts";document.body.appendChild(stack);
const lastAlert={};
function alertMe(g,text,sub,btn){
 const t=Date.now();if(lastAlert[g]&&t-lastAlert[g]<40000)return;lastAlert[g]=t;
 [...stack.querySelectorAll('[data-ag="'+g+'"]')].forEach(x=>x.remove());
 while(stack.children.length>=2)stack.firstChild.remove();
 const a=document.createElement("div");a.className="sr-alert";a.dataset.ag=g;
 a.innerHTML='<span class="ic">'+icon(g)+'</span><span class="tx">'+text+(sub?'<small>'+sub+'</small>':'')+'</span>'+(btn?'<button type="button" class="btn small" data-lj="'+g+'">'+btn+'</button>':'')+'<button type="button" class="x" aria-label="Dismiss">✕</button>';
 stack.appendChild(a);try{if(navigator.vibrate)navigator.vibrate(40);}catch(e){}
 setTimeout(()=>a.remove(),14000);
}
stack.addEventListener("click",e=>{const a=e.target.closest(".sr-alert");if(!a)return;if(e.target.closest("[data-lj]"))join(e.target.closest("[data-lj]").dataset.lj);a.remove();});
let snap=null;
function watch(){
 if(!API.room()){snap=null;return;}
 const on=online(),cur={};
 for(const g in GAMES)cur[g]={l:running(g)?[]:lobbyOf(g).filter(id=>on.includes(id)),r:running(g)};
 if(snap){
  const w=openWin(),wg=w?String(w).split(":")[0]:null;
  for(const g in GAMES){
   const was=snap[g]||{l:[]},now=cur[g],add=now.l.filter(id=>!was.l.includes(id)&&id!==me());
   if(!add.length||wg===g)continue;
   const who=add.map(nameOf).join(" & "),n=now.l.length,min=GAMES[g][1],inIt=now.l.includes(me());
   const need=Math.max(0,min-n),sub=n+' in'+(need?' · needs '+need+' more':' · ready to start');
   if(inIt)alertMe(g,'<b>'+esc(who)+'</b> joined your '+esc(name(g))+' lobby',sub,'Open');
   else if(!was.l.length)alertMe(g,'<b>'+esc(who)+'</b> wants to play '+esc(name(g)),sub,'Join');
   else alertMe(g,'<b>'+esc(who)+'</b> joined '+esc(name(g)),sub,'Join');
  }
 }
 snap=cur;
}
/* The room sheet (tap any name in the status row) lists the open lobbies with Join buttons. */
function lobbiesHtml(){
 const on=online(),rows=[];
 for(const g in GAMES){
  if(running(g)){const ps=playersOf(g).filter(id=>on.includes(id));if(ps.length)rows.push('<div class="sr-lrow"><span>'+label(g)+'<small>Playing: '+ps.map(id=>esc(nameOf(id))).join(", ")+'</small></span><button type="button" class="btn secondary small" data-lj="'+g+'">👀 Watch</button></div>');continue;}
  const l=lobbyOf(g).filter(id=>on.includes(id));if(!l.length)continue;const need=Math.max(0,GAMES[g][1]-l.length);
  rows.push('<div class="sr-lrow"><span>'+label(g)+'<small>'+l.map(id=>esc(nameOf(id))).join(", ")+(need?' · needs '+need+' more':' · ready')+'</small></span>'+(l.includes(me())?'<button type="button" class="btn secondary small" data-lj="'+g+'">Open</button>':'<button type="button" class="btn small" data-lj="'+g+'">Join</button>')+'</div>');
 }
 return '<div class="sr-lobbies"><h3>🎮 Games going</h3>'+(rows.length?rows.join(""):'<small style="color:#9fb0c4">No lobbies open. Start one from the Games tab and everyone gets a heads-up.</small>')+'</div>';
}
window.srLobbiesHtml=lobbiesHtml;
document.addEventListener("click",e=>{const b=e.target.closest(".sr-sheetov [data-lj]");if(!b)return;const ov=b.closest(".sr-sheetov");if(ov)ov.remove();join(b.dataset.lj);});
setInterval(()=>{try{tidy();watch();}catch(e){console.warn(e);}},1500);
})();
