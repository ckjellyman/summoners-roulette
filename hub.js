(function(){
/* 🎮 Pregame Hub: things to do while you wait for the queue.
   - "Looking to play": tap a game to show the room you're up for it (hub/wait/<id>).
   - Chess, Checkers, Connect 4 tables (hub/t/<key>): make a table, a friend joins, anyone else
     in the room can watch live. The state is a JSON string so Firebase keeps it exactly.
   - Blackjack and poker tables live in hub-cards.js. LoLSketch is a link.
   Everything is in the room, so it needs a room. */
const API=window.squadAPI,HG=window.HubGames;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const SKETCH="https://lolsketch.com/";
const BOARDS={
 chess:{icon:"♟️",name:"Chess",eng:HG.chess,colors:["w","b"],cn:["White","Black"]},
 checkers:{icon:"⛀",name:"Checkers",eng:HG.checkers,colors:["r","b"],cn:["Red","Black"]},
 c4:{icon:"🔴",name:"Connect 4",eng:HG.c4,colors:["r","y"],cn:["Red","Yellow"]}
};
/* "Looking to play" is only for group games. 2-player games just open a table. */
const WAIT={sketch:"🎨 LoLSketch",poker:"♠️ Poker",imp:"🎭 Imposter",tv:"🧠 Trivia",bj:"🃏 Blackjack"};
/* Leaderboard icons for every game that records wins. */
const SCORE_ICON={chess:"♟️",checkers:"⛀",c4:"🔴",imp:"🎭",gw:"🕵️",tv:"🧠"};
const OLD_MS=3*3600*1000;

const css=`
.hub{margin-top:18px}
.hub-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;cursor:pointer}
.hub-head h2{margin:0;font:700 1.35rem Georgia,serif;color:#f0e6d2}
.hub-head small{color:#a09b8c}
.hub-head .tog{font:800 .8rem system-ui;color:#0ac8b9}
.hub-body{margin-top:12px}
.hub-wait{padding:10px 12px;border:1px solid #233246;border-radius:12px;background:#0b1421;margin-bottom:12px}
.hub-wait b{color:#f1d99a}
.hub-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 4px}
.hub-chip{padding:6px 11px;border-radius:99px;border:1px solid #45566d;background:#101c2c;color:#f0e6d2;font:700 .82rem system-ui;cursor:pointer}
.hub-chip.on{border-color:#4fd18b;background:#173a28;box-shadow:0 0 10px #4fd18b44}
.hub-who{font:600 .82rem system-ui;color:#c9c2b0;margin-top:6px}
.hub-who span{display:inline-block;margin:2px 8px 2px 0}
.hub-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.hub-card{padding:12px;border:1px solid #233246;border-radius:12px;background:linear-gradient(160deg,#121f33,#0b1421)}
.hub-card h3{margin:0 0 4px;font:700 1.05rem Georgia,serif;color:#f0e6d2}
.hub-card p{margin:2px 0 8px;color:#a09b8c;font-size:.82rem}
.hub-row{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 0;border-top:1px solid #1b2a3d;font:600 .85rem system-ui;color:#e9f3ff}
.hub-row small{color:#a09b8c;font-weight:500}
.hub-card .btn{margin-top:6px}
.hub-note{color:#a09b8c;font-size:.88rem}
.mg-card.hub-mod{width:min(100%,540px)}
.hub-board{display:grid;margin:10px auto;border:3px solid #8e7547;border-radius:6px;overflow:hidden;width:max-content;user-select:none}
.hub-sq{width:min(11vw,48px);height:min(11vw,48px);display:grid;place-items:center;font-size:min(8vw,34px);line-height:1;cursor:pointer;position:relative;padding:0;border:0}
.hub-sq.l{background:#e8d6b0}.hub-sq.d{background:#a87b4f}
.hub-ck .hub-sq.l{background:#d9c7a0}.hub-ck .hub-sq.d{background:#3d5a3f}
.hub-sq.sel{box-shadow:inset 0 0 0 3px #0ac8b9}
.hub-sq.tgt::after{content:"";position:absolute;width:30%;height:30%;border-radius:50%;background:#0ac8b9aa}
.hub-sq.last{box-shadow:inset 0 0 0 3px #ffd56a88}
.hub-sq.chk{background:radial-gradient(circle,#ff5a5a,#b3202a)!important}
.pc-w{color:#fff;text-shadow:0 0 2px #000,0 0 2px #000,0 1px 3px #000}
.pc-b{color:#111;text-shadow:0 0 1px #fff8}
.hub-man{width:78%;height:78%;border-radius:50%;display:grid;place-items:center;font-size:.55em;box-shadow:inset 0 -3px 0 #0006,0 2px 4px #0008}
.hub-man.r{background:radial-gradient(circle at 35% 35%,#ff6b6b,#a5161f)}.hub-man.b{background:radial-gradient(circle at 35% 35%,#555,#111)}
.hub-c4{display:grid;grid-template-columns:repeat(7,min(11vw,46px));gap:5px;justify-content:center;margin:10px auto;padding:8px;background:#1b3a8a;border-radius:10px;width:max-content}
.hub-c4 button{width:min(11vw,46px);height:min(11vw,46px);border-radius:50%;border:0;background:#0b1421;cursor:pointer;padding:0}
.hub-c4 button.r{background:radial-gradient(circle at 35% 35%,#ff6b6b,#b3202a)}.hub-c4 button.y{background:radial-gradient(circle at 35% 35%,#ffe08a,#c9a01e)}
.hub-c4 button.last{box-shadow:0 0 0 3px #fff}
.hub-status{font:800 1rem system-ui;color:#f1d99a;margin:6px 0}
.hub-lbtabs{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}.hub-lbtabs .hub-chip{padding:3px 8px;font-size:.78rem}
.hub-lb b{color:#f1d99a}
.hub-watch{font:600 .78rem system-ui;color:#a09b8c}
.hub-roster{display:flex;flex-direction:column;gap:2px}
.hr-p{display:grid;grid-template-columns:92px 1fr;gap:8px;align-items:start;padding:7px 0;border-top:1px solid #1b2a3d}
.hr-p:first-of-type{border-top:0}
.hr-n{font:800 .9rem system-ui;color:#f1d99a;padding-top:5px;overflow-wrap:anywhere}.hr-n small{color:#a09b8c;font-weight:600}
.hr-a{display:flex;flex-direction:column;gap:4px}
.hr-row{display:flex;justify-content:space-between;align-items:center;gap:8px;font:600 .86rem system-ui;color:#e9f3ff}
.hr-row b{color:#f0e6d2}.hr-row small{color:#a09b8c;font-weight:500}
.hr-row .btn{margin:0;flex:0 0 auto;padding:5px 10px;font-size:.72rem}
.hr-idle{color:#a09b8c}
.hr-here{border-left:3px solid #4fd18b;padding:3px 6px;background:#173a2855;border-radius:6px}
.hr-dot{font-style:normal;color:#4fd18b;font-weight:800;font-size:.75rem;letter-spacing:.02em}
.hub-sec{margin:16px 2px 8px;font:800 .75rem system-ui;letter-spacing:.08em;text-transform:uppercase;color:#0ac8b9}
.hub-lb{margin-bottom:4px}
.hub-lb .hub-lbrows{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));column-gap:16px}
.hub-lb-top{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* ---------- Section on the page ---------- */
const sec=document.createElement("section");sec.className="panel hub";sec.id="pregameHub";
const flow=document.getElementById("wheelFlow");(flow||document.body).insertAdjacentElement(flow?"afterend":"beforeend",sec);
let open=true;try{open=localStorage.getItem("srHubOpen")!=="0";}catch(e){}

const hub=()=>(API.room()&&API.state().hub)||{};
const online=()=>API.room()?API.online():[];
const waitOf=()=>{const w=hub().wait||{},on=online(),out={};for(const id in w)if(on.includes(id)&&w[id]&&WAIT[w[id].g])out[id]=w[id].g;return out;};
const tables=()=>Object.entries(hub().t||{}).filter(([,t])=>t&&t.g&&BOARDS[t.g]&&API.now()-(t.ts||0)<OLD_MS);
const stateOf=t=>{try{return JSON.parse(t.s);}catch(e){return BOARDS[t.g].eng.init();}};

/* 👥 Who's doing what: one line per person online, worded the same way for every game,
   built from what the games actually store (seats, tables, lobbies), so it's never out of date. */
const nm=id=>'<b>'+esc(nameOf(id))+'</b>';
const awayName=id=>esc(nameOf(id))+(online().includes(id)?'':' <small>(away)</small>');
window.hubAwayName=awayName;
function activities(id){
 const H=hub(),out=[],on=online(),here=((H.here||{})[id]||{}).g||"",at=g=>here===g;
 const btn=(attrs,label,sec)=>'<button type="button" class="btn small'+(sec?' secondary':'')+'" '+attrs+'>'+label+'</button>';
 for(const [k,t] of tables()){
  const B=BOARDS[t.g],p=t.p||[];if(t.w)continue;
  if(p.includes(id)){const opp=p.find(x=>x!==id),s=stateOf(t),turn=p[B.colors.indexOf(s.t)];
 out.push({here:at("t:"+k),t:B.icon+' '+B.name+(opp?' vs '+nm(opp):''),s:!opp?'waiting for an opponent':turn===id?(id===me()?'your move':'their move'):'',b:p.includes(me())?btn('data-open="'+k+'"','Play'):!p[1]?btn('data-join="'+k+'"','Join'):btn('data-open="'+k+'"','👀 Watch',1)});}
  else if((t.watch||{})[id]&&at("t:"+k))out.push({here:true,t:'👀 Watching '+B.name+': '+nm(p[0])+' vs '+(p[1]?nm(p[1]):'—'),b:btn('data-open="'+k+'"','👀 Watch',1)});
 }
 for(const [k,g] of Object.entries(H.gw||{})){
  if(!g||!g.p||g.w||API.now()-(g.ts||0)>OLD_MS||!g.p.includes(id))continue;const opp=g.p.find(x=>x!==id);
  out.push({here:at("gw:"+k),t:'🕵️ Guess Who'+(opp?' vs '+nm(opp):''),s:!opp?'waiting for an opponent':g.turn===id?(id===me()?'your turn':'their turn'):'',b:g.p.includes(me())?btn('data-party="gwopen" data-k="'+k+'"','Play'):!g.p[1]?btn('data-gwjoin="'+k+'"','Join'):btn('data-party="gwopen" data-k="'+k+'"','👀 Watch',1)});
 }
 const im=H.imp||{};if((im.p||{})[id]&&(at("imp")||(im.phase&&im.phase!=="lobby"&&im.phase!=="done"))){const ph=im.phase||"lobby",n=Object.keys(im.p).length;
  out.push({here:at("imp"),t:'🎭 Imposter',s:ph==="lobby"?'in the lobby · '+n+'/3+ players':ph==="done"?'game over':'playing',b:btn('data-party="imp"',ph==="lobby"&&!(im.p||{})[me()]?'Join':'Open',ph!=="lobby")});}
 const tv=H.tv||{},tvLive=tv.phase&&tv.phase!=="lobby"&&tv.phase!=="done";if((tv.p||{})[id]&&(at("tv")||tvLive)){const live=tvLive;
  out.push({here:at("tv"),t:'🧠 Trivia',s:live?'question '+(tv.n||0)+' of 10':'in the lobby',b:btn('data-party="tv"',live?'👀 Watch':'Open',live)});}
 const bjs=((H.bj||{}).seats||{})[id];if(bjs&&at("bj")){const play=((H.bj||{}).meta||{}).phase==="play";
  out.push({here:true,t:'🃏 Blackjack',s:play?'hand in progress':'betting',b:btn('data-cards="bj"',(((H.bj||{}).seats||{})[me()])?'Open':'Sit down',!!(((H.bj||{}).seats||{})[me()]))});}
 const pks=((H.pk||{}).seats||{})[id];if(pks&&pks.chips!=null&&at("pk")){out.push({here:true,t:'♠️ Poker',s:pks.chips+' chips',b:btn('data-cards="pk"',(((H.pk||{}).seats||{})[me()])?'Open':'Sit down',!!(((H.pk||{}).seats||{})[me()]))});}
 /* Has a game window open but isn't in that game (looking at the lobby, watching): still say where they are. */
 if(here&&!out.some(x=>x.here)){
  const tk=here.startsWith("t:")?(H.t||{})[here.slice(2)]:null;
  const L={imp:'🎭 Imposter',tv:'🧠 Trivia',bj:'🃏 Blackjack',pk:'♠️ Poker'}[here]||(here.startsWith("gw:")?'🕵️ Guess Who':tk&&BOARDS[tk.g]?BOARDS[tk.g].icon+' '+BOARDS[tk.g].name:'');
  if(L)out.unshift({here:true,t:L,s:'looking',b:''});
 }
 /* "Looking to play" only shows when they aren't already in that game. */
 const w=waitOf()[id],IN={sketch:null,poker:'♠️',imp:'🎭',tv:'🧠',bj:'🃏'};
 if(w&&!out.some(a=>IN[w]&&a.t.startsWith(IN[w])))out.push({t:'🙋 Up for '+WAIT[w],s:'',b:w==="sketch"?'<a class="btn small" href="'+SKETCH+'" target="_blank" rel="noopener">Open ↗</a>':btn('data-'+(w==="poker"?'cards="pk"':w==="bj"?'cards="bj"':'party="'+w+'"'),'Join')});
 return out;
}
function rosterHtml(){
 const on=online().slice().sort((a,b)=>a===me()?-1:b===me()?1:nameOf(a).localeCompare(nameOf(b)));if(!on.length)return "";
 const G=window.srGamble;
 return '<div class="hub-wait hub-roster"><b>👥 Who\'s doing what</b>'+on.map(id=>{
  const acts=activities(id);
  let idle="";if(!acts.length){const l=G&&G.lockedFor&&G.lockedFor(id)?((G.lockOf&&G.lockOf(id))||{}):null;idle=l?'🔒 Locked in'+(l.pick?': '+esc(l.pick):''):'🎡 On the wheel · free to play';}
  return '<div class="hr-p"><div class="hr-n">'+(window.srCosName?window.srCosName(id,esc(nameOf(id))):esc(nameOf(id)))+(id===me()?' <small>(you)</small>':'')+'</div><div class="hr-a">'+
   (acts.length?acts.sort((x,y)=>(y.here?1:0)-(x.here?1:0)).map(a=>'<div class="hr-row'+(a.here?' hr-here':'')+'"><span>'+(a.here?'<em class="hr-dot">● '+(id===me()?'You\'re in':'In')+' now</em> ':'')+a.t+(a.s?' <small>· '+esc(a.s)+'</small>':'')+'</span>'+(id===me()&&!/Play|Open/.test(a.b)?'':a.b)+'</div>').join(""):'<div class="hr-row hr-idle"><span>'+idle+'</span></div>')+'</div></div>';}).join("")+'</div>';
}
function draw(){
 const room=!!API.room(),w=waitOf(),mine=w[me()];
 let h='<div class="hub-head" data-h="toggle"><div><h2>🎮 Pregame Hub</h2><small>Something to play while you wait for the queue</small></div><span class="tog">'+(open?"Hide ▲":"Show ▼")+'</span></div>';
 if(!open){if(sec._h!==h){sec._h=h;sec.innerHTML=h;}return;}
 h+='<div class="hub-body">';
 if(!room){
  h+='<p class="hub-note">Join a room (above) to play chess, checkers, Connect 4, blackjack and poker with your friends.</p>'+
   '<div class="hub-grid"><div class="hub-card"><h3>🎨 LoLSketch</h3><p>Draw and guess League champions.</p><a class="btn small" href="'+SKETCH+'" target="_blank" rel="noopener">Open LoLSketch ↗</a></div>'+
   '<div class="hub-card"><h3>🧗 Targon Climb</h3><p>A League browser game to play while you wait.</p><a class="btn small" href="https://targonclimb.com/" target="_blank" rel="noopener">Open Targon Climb ↗</a></div>'+
  '<div class="hub-card"><h3>🟩 LoLdle</h3><p>Guess the daily League champion.</p><a class="btn small" href="https://loldle.net/" target="_blank" rel="noopener">Open LoLdle ↗</a></div>'+'</div></div>';
  if(sec._h!==h){sec._h=h;sec.innerHTML=h;}return;
 }
 /* Who's up for what */
 const groups={};for(const id in w)(groups[w[id]]=groups[w[id]]||[]).push(nameOf(id));
 h+=rosterHtml();
 h+='<div class="hub-wait"><b>Looking to play</b> <small class="hub-note">Tap one so the room knows. Tap again to stop.</small><div class="hub-chips">'+
  Object.entries(WAIT).map(([k,v])=>'<button type="button" class="hub-chip'+(mine===k?' on':'')+'" data-wait="'+k+'">'+v+(groups[k]?' · '+groups[k].length:'')+'</button>').join("")+'</div>'+
  '</div>';
 /* Leaderboard full width under the room info, then the games grouped by kind. */
 h+=board();
 let bh='';
 const ts=tables();
 for(const g in BOARDS){
  const B=BOARDS[g],list=ts.filter(([,t])=>t.g===g);
  bh+='<div class="hub-card"><h3>'+B.icon+' '+B.name+'</h3>';
  if(!list.length)bh+='<p>No tables yet.</p>';
  list.forEach(([k,t])=>{
   const p=t.p||[],s=stateOf(t),turn=p[B.colors.indexOf(s.t)];
   const status=t.w?(t.w==="draw"?"Draw":"🏆 "+esc(nameOf(t.w))+" won"):p[1]?esc(nameOf(turn))+"'s move":"waiting for a player";
   const watchers=Object.keys(t.watch||{}).filter(id=>online().includes(id)).length;
   let btn;
   if(p.includes(me()))btn='<button class="btn small" data-open="'+k+'">Play</button>';
   else if(!p[1])btn='<button class="btn small" data-join="'+k+'">Join</button>';
   else btn='<button class="btn secondary small" data-open="'+k+'">👀 Watch</button>';
   bh+='<div class="hub-row"><span>'+awayName(p[0])+' vs '+(p[1]?awayName(p[1]):'—')+'<br><small>'+status+(watchers?' · 👀 '+watchers:'')+'</small></span>'+btn+'</div>';
  });
  bh+='<button class="btn secondary small" data-new="'+g+'">+ New table</button></div>';
 }
 h+='<div class="hub-sec">🎉 Party games</div><div class="hub-grid">'+(window.hubParty?window.hubParty.cardsHtml():'')+(window.srRumbleCard?window.srRumbleCard():'')+
  '<div class="hub-card"><h3>⚔️ Duel</h3><p>Challenge a friend with the ⚔️ button on their card in the room (before either of you locks in).</p></div></div>';
 h+='<div class="hub-sec">🃏 Card tables</div><div class="hub-grid">'+(window.hubCards?window.hubCards.cardsHtml():'')+'</div>';
 h+='<div class="hub-sec">♟️ Board games</div><div class="hub-grid">'+bh+'</div>';
 h+='<div class="hub-sec">🔗 Other sites</div><div class="hub-grid">'+
  '<div class="hub-card"><h3>🎨 LoLSketch</h3><p>Draw and guess League champions together. Make a room there and share the link.</p>'+
  '<a class="btn small" href="'+SKETCH+'" target="_blank" rel="noopener">Open LoLSketch ↗</a> <button class="btn secondary small" data-wait="sketch">'+(mine==="sketch"?"✅ I'm in":"I'm in")+'</button></div>'+
  '<div class="hub-card"><h3>🧗 Targon Climb</h3><p>A League browser game to play while you wait.</p><a class="btn small" href="https://targonclimb.com/" target="_blank" rel="noopener">Open Targon Climb ↗</a></div>'+
  '<div class="hub-card"><h3>🟩 LoLdle</h3><p>Guess the daily League champion.</p><a class="btn small" href="https://loldle.net/" target="_blank" rel="noopener">Open LoLdle ↗</a></div></div>';
 h+='</div>';
 if(sec._h!==h){sec._h=h;sec.innerHTML=h;}
}
sec.addEventListener("click",e=>{
 const t=e.target.closest("[data-h],[data-wait],[data-new],[data-join],[data-open],[data-cards],[data-lb]");if(!t)return;
 if(t.dataset.lb){lbTab=t.dataset.lb;sec._h="";draw();return;}
 if(t.dataset.h==="toggle"){open=!open;try{localStorage.setItem("srHubOpen",open?"1":"0");}catch(x){}sec._h="";draw();return;}
 if(t.dataset.wait)toggleWait(t.dataset.wait);
 if(t.dataset.new)newTable(t.dataset.new);
 if(t.dataset.join)joinTable(t.dataset.join);
 if(t.dataset.open)openTable(t.dataset.open);
 if(t.dataset.cards&&window.hubCards)window.hubCards.open(t.dataset.cards);
});
/* 🏆 Leaderboard: board game wins and hub coins. Nothing here is real gold. */
/* 🏆 Session leaderboard: points across every hub game (each game worth a different amount),
   or one game at a time. Wins and coins reset with ↻ New Session. */
const WEIGHT={chess:3,checkers:2,c4:1,imp:2,gw:2,tv:3};
const LB_TABS=[["all","🏆 All"],["chess","♟️"],["checkers","⛀"],["c4","🔴"],["imp","🎭"],["gw","🕵️"],["tv","🧠"],["coins","🪙"]];
let lbTab="all";
function board(){
 const sc=hub().score||{},coins=hub().coins||{},C=window.hubCards;
 const ids=[...new Set([...Object.keys(sc),...Object.keys(coins)])];
 const head='<div class="hub-card hub-lb"><div class="hub-lb-top"><h3>🏆 Session leaderboard</h3><small style="color:#6f7d8f">Hub games only · resets with ↻ New Session</small></div>';
 if(!ids.length)return head+'<p>Win a game or play cards to get on the board. Resets every new session. Just for fun, no real gold.</p></div>';
 /* Card tables: 1 point per 100 coins won (refills count against you). Losing coins never takes away game wins. */
 const net=id=>{const c=coins[id]||{};return (C?C.coinsOf(id):1000)-1000-500*(c.refills||0);};
 const cardPts=id=>Math.max(0,Math.trunc(net(id)/100));
 const pts=id=>Object.keys(WEIGHT).reduce((n,g)=>n+WEIGHT[g]*(((sc[id]||{})[g])||0),0)+cardPts(id);
 const val=id=>lbTab==="all"?pts(id):lbTab==="coins"?net(id):((sc[id]||{})[lbTab]||0);
 const list=ids.filter(id=>lbTab==="all"||lbTab==="coins"?true:((sc[id]||{})[lbTab]||0)>0).sort((a,b)=>val(b)-val(a));
 let h=head+'<div class="hub-lbtabs">'+LB_TABS.map(([k,t])=>'<button type="button" class="hub-chip'+(lbTab===k?' on':'')+'" data-lb="'+k+'">'+t+'</button>').join("")+'</div>';
 h+='<p>'+(lbTab==="all"?'Points: ♟️ win 3 · ⛀ 2 · 🔴 1 · 🎭 2 · 🕵️ 2 · 🧠 3 · 🪙 1 per 100 coins won (losses don\'t cost points).':lbTab==="coins"?'Coins won or lost at the card tables (refills count against you).':'Wins this session.')+'</p>';
 if(!list.length)h+='<p>No wins yet.</p>';
 h+='<div class="hub-lbrows">'+list.map((id,i)=>{
  const v=val(id),sub=lbTab==="all"?Object.keys(sc[id]||{}).filter(g=>sc[id][g]).map(g=>(SCORE_ICON[g]||g)+sc[id][g]).join(" ")+(net(id)?' 🪙'+(net(id)>0?'+':'')+net(id):''):lbTab==="coins"?'🪙 '+(C?C.coinsOf(id):0)+((coins[id]||{}).refills?' · '+coins[id].refills+' refill'+(coins[id].refills>1?'s':''):''):'';
  return '<div class="hub-row"><span>'+(i===0&&v>0?'👑 ':'')+esc(nameOf(id))+(sub?'<br><small>'+sub+'</small>':'')+'</span><b>'+(lbTab==="coins"&&v>0?'+':'')+v+(lbTab==="all"?' pts':lbTab==="coins"?'':' wins')+'</b></div>';
 }).join("")+'</div>';
 return h+'</div>';
}
function toggleWait(g){
 if(!API.room())return;
 if(waitOf()[me()]===g){API.remove("hub/wait/"+me());return;}
 API.write("hub/wait/"+me(),{g,ts:API.TS});
 if(window.squadPost)window.squadPost("wants to play "+WAIT[g].replace(/^\S+ /,""),"🎮 Hub");
}
window.hubWaiting=g=>waitOf()[me()]===g;
window.hubStopWaiting=()=>{if(API.room()&&(hub().wait||{})[me()])API.remove("hub/wait/"+me());};

/* ---------- Board game tables ---------- */
function newTable(g){
 if(!API.room())return;
 /* One open table of each game per person: reuse yours if it's still waiting. */
 const mine=tables().find(([,t])=>t.g===g&&(t.p||[])[0]===me()&&!(t.p||[])[1]);
 const k=mine?mine[0]:API.key();
 if(!mine)API.write("hub/t/"+k,{g,p:[me()],s:JSON.stringify(BOARDS[g].eng.init()),ts:API.TS});
 if(!mine&&window.squadPost)window.squadPost("opened a "+BOARDS[g].name+" table. Come play!","🎮 Hub");
 openTable(k);
}
function joinTable(k){
 const t=(hub().t||{})[k];if(!t||(t.p||[])[1]||(t.p||[])[0]===me())return openTable(k);
 API.update({["hub/t/"+k+"/p/1"]:me(),["hub/t/"+k+"/ts"]:API.TS});
 [t.p[0],me()].forEach(id=>{if((hub().wait||{})[id])API.remove("hub/wait/"+id);});
 if(window.squadPost)window.squadPost("sat down to play "+BOARDS[t.g].name+" with "+nameOf(t.p[0]),"🎮 Hub");
 openTable(k);
}

let ov=null,box=null,view=null,sel=-1,lastKey="";
function close(){
 if(view&&API.room())API.remove("hub/t/"+view+"/watch/"+me());
 if(ov){ov.remove();ov=null;}view=null;sel=-1;lastKey="";
}
/* 📍 Which game window each player has open right now: rooms/<CODE>/hub/here/<id> = {g, ts}.
   Worked out from the open windows every 2 seconds, so it's right however a window gets closed. */
const tableView=()=>ov&&view?"t:"+view:null;
let hereSent;
function syncHere(){
 if(!API.room())return;
 const g=(window.hubPartyView&&window.hubPartyView())||(window.hubCardsView&&window.hubCardsView())||tableView()||null;
 const cur=((hub().here||{})[me()]||{}).g||null;
 if(g===cur&&hereSent!==undefined)return;
 hereSent=g;
 if(g)API.write("hub/here/"+me(),{g,ts:API.TS});else if(cur)API.remove("hub/here/"+me());
}
setInterval(syncHere,2000);
function openTable(k){
 if(!ov){ov=document.createElement("div");ov.className="mg-overlay";box=document.createElement("div");box.className="mg-card hub-mod";ov.appendChild(box);document.body.appendChild(ov);
  ov.addEventListener("click",e=>{if(e.target===ov)close();});}
 view=k;sel=-1;lastKey="";
 const t=(hub().t||{})[k];
 if(t&&!(t.p||[]).includes(me()))API.write("hub/t/"+k+"/watch/"+me(),true);
 drawTable();
}
function drawTable(){
 if(!view||!box)return;
 const t=(hub().t||{})[view];
 if(!t){box.innerHTML='<div class="mg-kicker">🎮 Hub</div><h2>That table closed</h2><button class="btn" data-x type="button">OK</button>';box.querySelector("[data-x]").onclick=close;return;}
 const B=BOARDS[t.g],E=B.eng,s=stateOf(t),p=t.p||[];
 const key=t.s+"|"+(t.w||"")+"|"+p.join()+"|"+sel+"|"+Object.keys(t.watch||{}).join();
 if(key===lastKey)return;lastKey=key;
 const myIdx=p.indexOf(me()),myColor=myIdx>=0?B.colors[myIdx]:null;
 const myTurn=!t.w&&p[1]&&myColor===s.t;
 const turnName=nameOf(p[B.colors.indexOf(s.t)]);
 let status;
 if(t.w)status=t.w==="draw"?"🤝 Draw":"🏆 "+esc(nameOf(t.w))+" wins!"+(t.why?' <small>('+esc(t.why)+')</small>':'');
 else if(!p[1])status="Waiting for someone to join…";
 else status=myTurn?"Your move"+(t.g==="chess"&&E.inCheck(s)?" · ♚ Check!":""):esc(turnName)+"'s move"+(t.g==="chess"&&E.inCheck(s)?" · Check!":"");
 const watchers=Object.keys(t.watch||{}).filter(id=>online().includes(id)).map(nameOf);
 let h='<div class="mg-kicker">'+B.icon+' '+B.name+' · '+esc(nameOf(p[0]))+' ('+B.cn[0]+') vs '+(p[1]?esc(nameOf(p[1]))+' ('+B.cn[1]+')':'—')+'</div>'+
  '<div class="hub-status">'+status+'</div>'+boardHtml(t.g,s,myIdx,myTurn,t)+
  '<div class="hub-watch">'+(myIdx<0?'👀 You\'re watching. ':'')+(watchers.length?'Watching: '+watchers.map(esc).join(", "):'')+'</div><div class="mg-row" style="justify-content:center;flex-wrap:wrap">';
 if(myIdx>=0&&!t.w&&p[1])h+='<button class="btn secondary small" data-resign type="button">🏳️ Resign</button>';
 if(myIdx>=0&&t.w)h+='<button class="btn small" data-rematch type="button">↻ Rematch</button>';
 if(myIdx>=0&&(t.w||!p[1]))h+='<button class="btn secondary small" data-close type="button">Close table</button>';
 h+='<button class="btn secondary small" data-x type="button">'+(myIdx>=0?'Back':'Stop watching')+'</button></div>';
 {const y=box.scrollTop;box.innerHTML=h;box.scrollTop=y;}
 box.querySelector("[data-x]").onclick=close;
 const q=s2=>box.querySelector(s2);
 if(q("[data-resign]"))q("[data-resign]").onclick=()=>{if(confirm("Resign this game?"))finish(t,p[1-myIdx],"resigned");};
 if(q("[data-rematch]"))q("[data-rematch]").onclick=()=>{API.update({["hub/t/"+view+"/p"]:[p[1],p[0]],["hub/t/"+view+"/s"]:JSON.stringify(E.init()),["hub/t/"+view+"/w"]:null,["hub/t/"+view+"/why"]:null,["hub/t/"+view+"/last"]:null,["hub/t/"+view+"/ts"]:API.TS});};
 if(q("[data-close]"))q("[data-close]").onclick=()=>{const k=view;close();API.remove("hub/t/"+k);if(waitOf()[me()]===t.g)API.remove("hub/wait/"+me());};
 box.querySelectorAll("[data-sq]").forEach(b=>b.onclick=()=>clickSquare(+b.dataset.sq));
 box.querySelectorAll("[data-col]").forEach(b=>b.onclick=()=>move({col:+b.dataset.col}));
}
function finish(t,winner,why){
 const u={["hub/t/"+view+"/w"]:winner,["hub/t/"+view+"/why"]:why||null,["hub/t/"+view+"/ts"]:API.TS};
 /* Leaderboard: wins per game, just for bragging. */
 if(winner!=="draw"&&BOARDS[t.g])u["hub/score/"+winner+"/"+t.g]=(((hub().score||{})[winner]||{})[t.g]||0)+1;
 API.update(u);
 if(window.squadPost)window.squadPost(winner==="draw"?"drew a game of "+BOARDS[t.g].name:(nameOf(winner)+" won "+BOARDS[t.g].name+(why?" ("+why+")":"")),"🎮 Hub");
}
function move(m){
 const t=(hub().t||{})[view];if(!t||t.w)return;
 const B=BOARDS[t.g],E=B.eng,s=stateOf(t),p=t.p||[],myIdx=p.indexOf(me());
 if(myIdx<0||!p[1]||B.colors[myIdx]!==s.t)return;
 const legal=E.moves(s).find(x=>m.col!=null?x.col===m.col:(x.f===m.f&&x.to===m.to));
 if(!legal)return;
 const ns=E.apply(s,legal),res=E.result(ns);
 const u={["hub/t/"+view+"/s"]:JSON.stringify(ns),["hub/t/"+view+"/last"]:m.col!=null?(ns.last!=null?ns.last:null):[legal.f,legal.to],["hub/t/"+view+"/ts"]:API.TS};
 sel=t.g==="checkers"&&ns.chain>=0?ns.chain:-1;
 API.update(u);
 if(window.wheelClick)window.wheelClick(.5);
 if(res){const winner=res==="draw"?"draw":p[B.colors.indexOf(res)];finish(t,winner,res==="draw"?null:(t.g==="chess"?"checkmate":null));}
}
function clickSquare(i){
 const t=(hub().t||{})[view];if(!t||t.w)return;
 const B=BOARDS[t.g],E=B.eng,s=stateOf(t),p=t.p||[],myIdx=p.indexOf(me());
 if(myIdx<0||!p[1]||B.colors[myIdx]!==s.t)return;
 const ms=E.moves(s);
 if(sel>=0&&ms.some(m=>m.f===sel&&m.to===i)){move({f:sel,to:i});return;}
 if(t.g==="checkers"&&s.chain>=0){sel=s.chain;lastKey="";drawTable();return;}
 sel=ms.some(m=>m.f===i)?i:-1;lastKey="";drawTable();
}
const GLYPH={K:"♚",Q:"♛",R:"♜",B:"♝",N:"♞",P:"♟"};
function boardHtml(g,s,myIdx,myTurn,t){
 if(g==="c4"){
  const last=t.last;
  return '<div class="hub-c4">'+s.b.map((v,i)=>'<button type="button" data-col="'+(i%7)+'" class="'+v+(i===last?' last':'')+'"'+(myTurn?'':' disabled')+'></button>').join("")+'</div>';
 }
 const flip=myIdx===1,E=BOARDS[g].eng,ms=myTurn?E.moves(s):[];
 const targets=sel>=0?ms.filter(m=>m.f===sel).map(m=>m.to):[];
 const movable=new Set(ms.map(m=>m.f));
 const last=Array.isArray(t.last)?t.last:[];
 const king=g==="chess"&&E.inCheck(s)?s.b.indexOf(s.t+"K"):-1;
 let h='<div class="hub-board'+(g==="checkers"?' hub-ck':'')+'" style="grid-template-columns:repeat(8,auto)">';
 for(let rr=0;rr<8;rr++)for(let cc=0;cc<8;cc++){
  const r=flip?7-rr:rr,c=flip?7-cc:cc,i=r*8+c,v=s.b[i],dark=(r+c)%2===1;
  let cls="hub-sq "+(dark?"d":"l");
  if(i===sel)cls+=" sel";if(targets.includes(i))cls+=" tgt";if(last.includes(i))cls+=" last";if(i===king)cls+=" chk";
  let inner="";
  if(g==="chess"&&v)inner='<span class="'+(v[0]==="w"?"pc-w":"pc-b")+'">'+GLYPH[v[1]]+'</span>';
  if(g==="checkers"&&v)inner='<span class="hub-man '+v.toLowerCase()+'">'+(v===v.toUpperCase()?"👑":"")+'</span>';
  h+='<button type="button" class="'+cls+'" data-sq="'+i+'"'+(myTurn&&(movable.has(i)||targets.includes(i)||sel>=0)?'':' style="cursor:default"')+'>'+inner+'</button>';
 }
 return h+'</div>';
}

/* Your-move ping when the table isn't open. */
const pinged={};
function pingTurns(){
 for(const [k,t] of tables()){
  if(t.w||!(t.p||[])[1])continue;
  const B=BOARDS[t.g],s=stateOf(t),turn=t.p[B.colors.indexOf(s.t)];
  if(turn!==me()||view===k)continue;
  const key=k+":"+t.s.length+":"+t.s.slice(-40);
  if(pinged[k]===key)continue;pinged[k]=key;
  API.toast("🎮 Your move in "+B.name+" vs "+esc(nameOf(t.p.find(x=>x!==me())))+'. <a href="#pregameHub" style="color:#0ac8b9">Open the hub</a>',5000);
 }
}
/* Tidy: finished tables older than 30 minutes and anything over 3 hours go away. */
function tidy(){
 if(!API.room())return;
 for(const [k,t] of Object.entries(hub().t||{})){
  const age=API.now()-((t&&t.ts)||0);
  if(!t||!t.g||age>OLD_MS||(t.w&&age>30*60000))API.remove("hub/t/"+k);
 }
}

API.onChange(()=>{draw();drawTable();pingTurns();});
setInterval(()=>{draw();},15000);
setTimeout(tidy,4000);
document.getElementById("playerSelect").addEventListener("change",()=>{sec._h="";draw();});
draw();
/* The party and card games load after this file: draw again once they're on the page. */
setTimeout(()=>{sec._h="";draw();},0);
addEventListener("load",()=>{sec._h="";draw();});
window.hubBoards={open:openTable,draw,close};
window.hubRedraw=()=>{sec._h="";draw();};
})();
