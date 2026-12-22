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
const SCORE_ICON={chess:"♟️",checkers:"⛀",c4:"🔴",imp:"🎭",gw:"🕵️",tv:"🧠",ld:"🎲",cn:"🕵️‍♂️",uno:"🎴",bs:"⚓",rps:"✊",ab:"⚡",mf:"🐺",fd:"💨",sp:"📏",df:"🎭",sf:"🕵️",bp:"💣",jo:"🤝"};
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
.hub-sq{width:min(calc((100vw - 96px)/8),48px);height:min(calc((100vw - 96px)/8),48px);display:grid;place-items:center;font-size:min(calc((100vw - 96px)/11.5),34px);line-height:1;cursor:pointer;position:relative;padding:0;border:0}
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
.hub-c4{display:grid;grid-template-columns:repeat(7,min(calc((100vw - 150px)/7),46px));gap:5px;justify-content:center;margin:10px auto;padding:8px;background:#1b3a8a;border-radius:10px;width:max-content}
.hub-c4 button{width:min(calc((100vw - 150px)/7),46px);height:min(calc((100vw - 150px)/7),46px);border-radius:50%;border:0;background:#0b1421;cursor:pointer;padding:0}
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
.hub-nav{position:sticky;top:var(--sr-top,0px);z-index:5;display:flex;gap:6px;overflow-x:auto;padding:8px 2px;margin:6px 0 0;background:#0a1220;scrollbar-width:none}
.hub-nav::-webkit-scrollbar{display:none}
.hub-nav button{flex:none;padding:7px 12px;border-radius:99px;border:1px solid #45566d;background:#101c2c;color:#c9c2b0;font:800 .8rem system-ui;cursor:pointer;white-space:nowrap}
.hub-nav button.on{border-color:#c8aa6e;background:#2a2212;color:#f1d99a}
.hub-nav button[data-nav="live"]{border-color:#ff8a3d;color:#ffb27a}
.hub-cat[data-cat="live"] .hub-sec{color:#ff8a3d}
.hub-sec{margin:16px 2px 8px;font:800 .75rem system-ui;letter-spacing:.08em;text-transform:uppercase;color:#0ac8b9}
.hub-lb{margin-bottom:4px}
.hub-lb .hub-lbrows{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));column-gap:16px}
.hub-board{touch-action:none}
.hub-sq.over{box-shadow:inset 0 0 0 4px #4fd18b}
.hub-ghost{position:fixed;z-index:1300;pointer-events:none;display:grid;place-items:center;line-height:1;transform:scale(1.18);filter:drop-shadow(0 6px 8px #000a)}
.hub-ghost.hub-man{width:auto;height:auto}
.hub-seat{display:flex;justify-content:space-between;align-items:center;gap:8px;max-width:400px;margin:4px auto;padding:6px 10px;border-radius:9px;background:#0b1421;border:1px solid #233246;font:700 .9rem system-ui;color:#e9f3ff;text-align:left}
.hub-seat.on{border-color:#4fd18b;box-shadow:0 0 10px #4fd18b44}
.hub-seat small{color:#a09b8c;font-weight:600}
.hub-cap{font-size:.95rem;letter-spacing:-.1em}
.hub-clock{font:800 1.15rem ui-monospace,Menlo,monospace;padding:3px 9px;border-radius:7px;background:#1b2a3d;color:#c9c2b0;min-width:62px;text-align:center}
.hub-clock.run{background:#f0e6d2;color:#0b1421}
.hub-clock.run.low{background:#ff5a5a;color:#fff}
.hub-req{margin:8px auto;max-width:400px;padding:8px 10px;border-radius:10px;border:1px solid #45566d;background:#101c2c;font:600 .88rem system-ui;color:#e9f3ff}
.hub-req.ask{border-color:#f1d99a;box-shadow:0 0 12px #f1d99a44}
.hub-promo{font-size:1.6rem;padding:2px 10px!important}
.hub-opt{text-align:left;margin:12px 0}.hub-opt b{color:#f1d99a}.hub-opt small{color:#a09b8c}
.hub-tip{font:600 .75rem system-ui;color:#6f7d8f;margin-top:6px}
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
 if(window.hubMore)out.push(...window.hubMore.activities(id,at,btn,nm));
 if(window.hubSocial)out.push(...window.hubSocial.activities(id,at,btn));
 if(window.hubDraw)out.push(...window.hubDraw.activities(id,at,btn));
 if(window.hubWords)out.push(...window.hubWords.activities(id,at,btn));
 /* Has a game window open but isn't in that game (looking at the lobby, watching): still say where they are. */
 if(here&&!out.some(x=>x.here)){
  const tk=here.startsWith("t:")?(H.t||{})[here.slice(2)]:null;
  const ML=window.HUB_MORE_LABELS||{};
  const L={imp:'🎭 Imposter',tv:'🧠 Trivia',bj:'🃏 Blackjack',pk:'♠️ Poker'}[here]||ML[here]||ML[here.split(":")[0]]||(here.startsWith("gw:")?'🕵️ Guess Who':tk&&BOARDS[tk.g]?BOARDS[tk.g].icon+' '+BOARDS[tk.g].name:'');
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
  let idle="";if(!acts.length){const l=G&&G.lockedFor&&G.lockedFor(id)?((G.lockOf&&G.lockOf(id))||{}):null;idle=window.srStatus?(x=>x.ic+' '+esc(x.t))(window.srStatus(id)):l?'🔒 Locked in'+(l.pick?': '+esc(l.pick):''):'🎡 On the wheel · free to play';}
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
 /* "Looking to play" is gone: the 👥 status row at the top does that now (tap your name → 🎮 Up for a game). */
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
   const os=optSummary(g,t.o||{});
   bh+='<div class="hub-row"><span>'+awayName(p[0])+' vs '+(p[1]?awayName(p[1]):'—')+'<br><small>'+status+(os?' · '+esc(os):'')+(watchers?' · 👀 '+watchers:'')+'</small></span>'+btn+'</div>';
  });
  bh+='<button class="btn secondary small" data-new="'+g+'">+ New table</button></div>';
 }
 h+='<div class="hub-nav"></div><div class="hub-pool">';
 h+='<div class="hub-sec">🎉 Party games</div><div class="hub-grid">'+(window.hubParty?window.hubParty.cardsHtml():'')+(window.srRumbleCard?window.srRumbleCard():'')+
  (window.srH2H?window.srH2H.cardHtml():'')+'</div>';
 h+='<div class="hub-sec">🎲 Dice, cards &amp; quick games</div><div class="hub-grid">'+(window.hubMore?window.hubMore.cardsHtml():'')+'</div>';
 h+='<div class="hub-sec">🗡️ Big group games</div><div class="hub-grid">'+(window.hubSocial?window.hubSocial.cardsHtml():'')+'</div>';
 h+='<div class="hub-sec">🎨 Drawing games</div><div class="hub-grid">'+(window.hubDraw?window.hubDraw.cardsHtml():'')+'</div>';
 h+='<div class="hub-sec">🔤 Word &amp; bluff games</div><div class="hub-grid">'+(window.hubWords?window.hubWords.cardsHtml():'')+'</div>';
 const SG=window.srSoloGamble,tk=SG?SG.tokens():0;
 const solo='<div class="hub-card"><h3>🎲 Solo gamble</h3><p>Bet gold or a reroll on a quick game of chance. You earn a token each time you lock in (up to 3).</p>'+
  '<div class="hub-row"><span>🎟 '+tk+' token'+(tk===1?'':'s')+'</span><button class="btn small" type="button" data-solo'+(tk?'':' disabled')+'>'+(tk?'Gamble':'No tokens yet')+'</button></div></div>';
 h+='<div class="hub-sec">🃏 Cards &amp; gambling</div><div class="hub-grid">'+(window.hubCards?window.hubCards.cardsHtml():'')+solo+'</div>';
 h+='<div class="hub-sec">♟️ Board games</div><div class="hub-grid">'+bh+'</div>';
 h+='<div class="hub-sec">🔗 Other sites</div><div class="hub-grid">'+
  '<div class="hub-card"><h3>🎨 LoLSketch</h3><p>Draw and guess League champions together. Make a room there and share the link.</p>'+
  '<a class="btn small" href="'+SKETCH+'" target="_blank" rel="noopener">Open LoLSketch ↗</a> <button class="btn secondary small" data-wait="sketch">'+(mine==="sketch"?"✅ I'm in":"I'm in")+'</button></div>'+
  '<div class="hub-card"><h3>🧗 Targon Climb</h3><p>A League browser game to play while you wait.</p><a class="btn small" href="https://targonclimb.com/" target="_blank" rel="noopener">Open Targon Climb ↗</a></div>'+
  '<div class="hub-card"><h3>🟩 LoLdle</h3><p>Guess the daily League champion.</p><a class="btn small" href="https://loldle.net/" target="_blank" rel="noopener">Open LoLdle ↗</a></div></div>';
 h+='</div></div>';
 if(sec._h!==h){sec._h=h;sec.innerHTML=h;organize();}
}
/* 🧭 Easy browsing: games regrouped by how you play them, section tabs at the top, and
   anything with players in it pinned to 🔥 Playing now. Cards are matched by their title. */
const CATS=[["party","🎉 Party (3+)",["Imposter","Codenames","Mafia","Spyfall","Telephone","Draw & Fake","Just One","Champion Spectrum"]],
 ["quick","⚡ Quick, everyone",["Champion Trivia","Ability Rush","Flash Duel","Bomb Party","Reroll Rumble","Duels"]],
 ["duo","🆚 2 players & board",["Guess Who","Sea Battle","Rock Paper","Chess","Checkers","Connect 4"]],
 ["cards","🃏 Cards & dice",["Blackjack","Poker","Color Clash","Liar's Dice","Solo gamble"]],
 ["sites","🔗 Other sites",["LoLSketch","Targon","LoLdle"]]];
let navTab=(()=>{try{return localStorage.getItem("srHubTab")||"all";}catch(e){return "all";}})();
function busyCard(c){
 if(/Solo gamble|LoLSketch|Targon|LoLdle/.test((c.querySelector("h3")||{}).textContent||""))return false;
 return [...c.querySelectorAll(".hub-row")].some(r=>{const t=((r.querySelector("span")||{}).textContent||"").trim();return t&&!/^Nobody yet|Empty table|^🎟/.test(t);});
}
function organize(){
 const pool=sec.querySelector(".hub-pool"),nav=sec.querySelector(".hub-nav");if(!pool||!nav)return;
 const cards=[...pool.querySelectorAll(".hub-card")],grids={},out=document.createElement("div");
 const mk=(k,t)=>{const w=document.createElement("div");w.className="hub-cat";w.dataset.cat=k;w.innerHTML='<div class="hub-sec">'+t+'</div><div class="hub-grid"></div>';out.appendChild(w);grids[k]=w.querySelector(".hub-grid");};
 mk("live","🔥 Playing now");CATS.forEach(([k,t])=>mk(k,t));mk("more","➕ More");
 for(const c of cards){const t=(c.querySelector("h3")||{}).textContent||"";const cat=(CATS.find(([,,names])=>names.some(n=>t.includes(n)))||["more"])[0];
  if(busyCard(c))grids.live.appendChild(c);else grids[cat].appendChild(c);}
 pool.innerHTML="";pool.appendChild(out);
 const tabs=[["all","🎮 All"]].concat(grids.live.children.length?[["live","🔥 Playing now ("+grids.live.children.length+")"]]:[]).concat(CATS.map(([k,t])=>[k,t]));
 if(!tabs.some(([k])=>k===navTab))navTab="all";
 const bar=document.querySelector(".sr-stepper");nav.style.top=(bar?bar.offsetHeight:0)+"px";
 nav.innerHTML=tabs.map(([k,t])=>'<button type="button" data-nav="'+k+'" class="'+(k===navTab?'on':'')+'">'+t+'</button>').join("");
 out.querySelectorAll(".hub-cat").forEach(w=>{const empty=!w.querySelector(".hub-card");w.style.display=empty||(navTab!=="all"&&w.dataset.cat!==navTab)?"none":"";});
}
sec.addEventListener("click",e=>{
 const nv=e.target.closest("[data-nav]");if(nv){navTab=nv.dataset.nav;try{localStorage.setItem("srHubTab",navTab);}catch(x){}organize();const n=sec.querySelector(".hub-nav");if(n)n.scrollIntoView({block:"start",behavior:"smooth"});return;}
 const t=e.target.closest("[data-h],[data-wait],[data-new],[data-join],[data-open],[data-cards],[data-lb],[data-solo]");if(!t)return;
 if(t.hasAttribute("data-solo")){if(window.srSoloGamble)window.srSoloGamble.open();return;}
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
const WEIGHT={chess:3,checkers:2,c4:1,imp:2,gw:2,tv:3,ld:2,cn:2,uno:2,bs:2,rps:1,ab:3,mf:3,fd:1,sp:2,df:2,sf:2,bp:2,jo:1};
const LB_TABS=[["all","🏆 All"],["chess","♟️"],["checkers","⛀"],["c4","🔴"],["imp","🎭"],["gw","🕵️"],["tv","🧠"],["ld","🎲"],["cn","🕵️‍♂️"],["uno","🎴"],["bs","⚓"],["rps","✊"],["ab","⚡"],["mf","🐺"],["fd","💨"],["sp","📏"],["df","🎭"],["sf","🕵️"],["bp","💣"],["jo","🤝"],["coins","🪙"]];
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
 h+='<p>'+(lbTab==="all"?'Points: ♟️ win 3 · ⛀ 2 · 🔴 1 · 🎭 2 · 🕵️ 2 · 🧠 3 · 🎲 2 · 🕵️‍♂️ 2 · 🎴 2 · ⚓ 2 · ✊ 1 · ⚡ 3 · 🐺 3 · 💨 1 · 📏 2 · 🎭 2 · 🕵️ 2 · 💣 2 · 🤝 1 (team) · 🪙 1 per 100 coins won (losses don\'t cost points).':lbTab==="coins"?'Coins won or lost at the card tables (refills count against you).':'Wins this session.')+'</p>';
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

/* ---------- Board game tables ----------
   A table: {g, p:[id0,id1], s:state JSON, mv:move list JSON (for takebacks), o:options,
   clk:{b:base ms, i:increment ms, r:[ms left id0, id1], at:server time the running clock started},
   req:{k:"undo"|"draw", by}, w:winner, why, last, ts}. */
const TIMES=[["0","∞ No clock"],["1+0","⚡ 1 min"],["3+2","3 | 2"],["5+0","5 min"],["10+0","10 min"]];
const optsOf=t=>t.o||{};
const tcLabel=o=>!o.tc||o.tc==="0"?"":"⏱ "+o.tc.replace("+0"," min").replace("+"," | ");
function optSummary(g,o){
 const a=[];const tc=tcLabel(o);if(tc)a.push(tc);
 if(g==="checkers"&&o.fj===false)a.push("jumps optional");
 if(o.nu)a.push("no takebacks");
 return a.join(" · ");
}
let setupG=null,setupO=null;
function loadOpts(g){let o={};try{o=JSON.parse(localStorage.getItem("srHubOpt_"+g)||"{}")||{};}catch(e){}return Object.assign({tc:"0",fj:true,nu:false},o);}
function newTable(g){
 if(!API.room())return;
 /* One open table of each game per person: reuse yours if it's still waiting. */
 const mine=tables().find(([,t])=>t.g===g&&(t.p||[])[0]===me()&&!(t.p||[])[1]);
 if(mine)return openTable(mine[0]);
 setupG=g;setupO=loadOpts(g);showOverlay();view=null;drawSetup();
}
function drawSetup(){
 const B=BOARDS[setupG],o=setupO;
 const chip=(attr,on,label)=>'<button type="button" class="hub-chip'+(on?' on':'')+'" '+attr+'>'+label+'</button>';
 let h='<div class="mg-kicker">'+B.icon+' New '+B.name+' table</div><h2 style="margin:6px 0 4px">Game options</h2>'+
  '<div class="hub-opt"><b>⏱ Clock</b><div class="hub-chips">'+TIMES.map(([k,l])=>chip('data-tc="'+k+'"',o.tc===k,l)).join("")+'</div>'+
  '<small>'+(o.tc==="0"?'No time limit. Take as long as you like.':'Each player gets this much time for the whole game (3 | 2 means 3 minutes plus 2 seconds back after every move). Run out and you lose.')+'</small></div>';
 if(setupG==="checkers")h+='<div class="hub-opt"><b>⛀ Jumps</b><div class="hub-chips">'+chip('data-fj="1"',o.fj!==false,'Forced (normal rules)')+chip('data-fj="0"',o.fj===false,'Optional')+'</div>'+
  '<small>'+(o.fj===false?'You can make a normal move even when a jump is there, and stop a multi-jump early.':'If you can jump, you have to.')+'</small></div>';
 h+='<div class="hub-opt"><b>↩️ Takebacks</b><div class="hub-chips">'+chip('data-nu="0"',!o.nu,'Allowed (opponent says yes)')+chip('data-nu="1"',!!o.nu,'Off')+'</div></div>';
 h+='<div class="mg-row" style="justify-content:center;flex-wrap:wrap;margin-top:12px"><button class="btn" data-make type="button">Create table</button><button class="btn secondary" data-x type="button">Cancel</button></div>';
 box.innerHTML=h;
 box.querySelectorAll("[data-tc]").forEach(b=>b.onclick=()=>{o.tc=b.dataset.tc;drawSetup();});
 box.querySelectorAll("[data-fj]").forEach(b=>b.onclick=()=>{o.fj=b.dataset.fj==="1";drawSetup();});
 box.querySelectorAll("[data-nu]").forEach(b=>b.onclick=()=>{o.nu=b.dataset.nu==="1";drawSetup();});
 box.querySelector("[data-x]").onclick=close;
 box.querySelector("[data-make]").onclick=()=>{
  const g=setupG;try{localStorage.setItem("srHubOpt_"+g,JSON.stringify(o));}catch(e){}
  const k=API.key(),oo={tc:o.tc};if(g==="checkers"&&o.fj===false)oo.fj=false;if(o.nu)oo.nu=true;
  API.write("hub/t/"+k,Object.assign({g,p:[me()],s:JSON.stringify(BOARDS[g].eng.init(oo)),mv:"[]",o:oo,ts:API.TS},clockFor(oo)?{clk:clockFor(oo)}:{}));
  if(window.squadPost)window.squadPost("opened a "+BOARDS[g].name+" table"+(optSummary(g,oo)?" ("+optSummary(g,oo)+")":"")+". Come play!","🎮 Hub");
  setupG=null;openTable(k);
 };
}
function clockFor(o){
 if(!o.tc||o.tc==="0")return null;
 const [m,i]=o.tc.split("+").map(Number),b=m*60000;
 return {b,i:(i||0)*1000,r:[b,b],at:0};
}
function joinTable(k){
 const t=(hub().t||{})[k];if(!t||(t.p||[])[1]||(t.p||[])[0]===me())return openTable(k);
 API.update({["hub/t/"+k+"/p/1"]:me(),["hub/t/"+k+"/ts"]:API.TS});
 [t.p[0],me()].forEach(id=>{if((hub().wait||{})[id])API.remove("hub/wait/"+id);});
 if(window.squadPost)window.squadPost("sat down to play "+BOARDS[t.g].name+" with "+nameOf(t.p[0]),"🎮 Hub");
 openTable(k);
}

let ov=null,box=null,view=null,sel=-1,lastKey="",promo=null,drag=null;
function close(){
 if(view&&API.room())API.remove("hub/t/"+view+"/watch/"+me());
 if(ov){ov.remove();ov=null;}view=null;sel=-1;lastKey="";promo=null;drag=null;setupG=null;
}
/* 📍 Which game window each player has open right now: rooms/<CODE>/hub/here/<id> = {g, ts}.
   Worked out from the open windows every 2 seconds, so it's right however a window gets closed. */
const tableView=()=>ov&&view?"t:"+view:null;
let hereSent;
function syncHere(){
 if(!API.room())return;
 const g=(window.hubDrawView&&window.hubDrawView())||(window.hubWordsView&&window.hubWordsView())||(window.hubSocialView&&window.hubSocialView())||(window.hubMoreView&&window.hubMoreView())||(window.hubPartyView&&window.hubPartyView())||(window.hubCardsView&&window.hubCardsView())||tableView()||null;
 const cur=((hub().here||{})[me()]||{}).g||null;
 if(g===cur&&hereSent!==undefined)return;
 hereSent=g;
 if(g)API.write("hub/here/"+me(),{g,ts:API.TS});else if(cur)API.remove("hub/here/"+me());
}
setInterval(syncHere,2000);
function showOverlay(){
 if(ov)return;
 ov=document.createElement("div");ov.className="mg-overlay";box=document.createElement("div");box.className="mg-card hub-mod";ov.appendChild(box);document.body.appendChild(ov);
 ov.addEventListener("click",e=>{if(e.target===ov)close();});
}
function openTable(k){
 showOverlay();
 view=k;sel=-1;lastKey="";promo=null;
 const t=(hub().t||{})[k];
 if(t&&!(t.p||[]).includes(me()))API.write("hub/t/"+k+"/watch/"+me(),true);
 drawTable();
}
const moveList=t=>{try{const a=JSON.parse(t.mv||"null");return Array.isArray(a)?a:null;}catch(e){return null;}};
/* ⏱ Time left for seat i, counting the clock that's running now. */
function clockLeft(t,i){
 const c=t.clk;if(!c||!c.r)return null;
 let left=c.r[i];
 if(!t.w&&(t.p||[])[1]&&typeof c.at==="number"&&c.at>0){const B=BOARDS[t.g],s=stateOf(t);if(B.colors.indexOf(s.t)===i)left-=API.now()-c.at;}
 return left;
}
function fmtClock(ms){
 ms=Math.max(0,ms);if(ms<10000)return (ms/1000).toFixed(1);
 const s=Math.ceil(ms/1000);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
}
function seatHtml(t,i,B,s){
 const p=t.p||[],id=p[i],turn=!t.w&&p[1]&&B.colors.indexOf(s.t)===i,left=clockLeft(t,i);
 return '<div class="hub-seat'+(turn?' on':'')+'"><span>'+(B.g==="chess"?(i?'⚫':'⚪'):B.g==="checkers"?(i?'⚫':'🔴'):(i?'🟡':'🔴'))+' '+(id?esc(nameOf(id)):'<i>waiting…</i>')+(id===me()?' <small>(you)</small>':'')+capturedHtml(t.g,s,B.colors[1-i])+'</span>'+
  (left!=null?'<b class="hub-clock'+(turn?' run':'')+(left<20000?' low':'')+'" data-clk="'+i+'">'+fmtClock(left)+'</b>':'')+'</div>';
}
/* Pieces this color has lost, shown next to the other player. */
function capturedHtml(g,s,color){
 if(g==="c4")return "";
 if(g==="checkers"){const n=12-s.b.filter(v=>v&&v.toLowerCase()===color).length;return n?' <small class="hub-cap">×'+n+'</small>':'';}
 const full={P:8,N:2,B:2,R:2,Q:1},have={P:0,N:0,B:0,R:0,Q:0};
 s.b.forEach(v=>{if(v&&v[0]===color&&have[v[1]]!=null)have[v[1]]++;});
 let h="";for(const k of ["Q","R","B","N","P"])for(let n=have[k];n<full[k];n++)h+=GLYPH[k];
 return h?' <small class="hub-cap '+(color==="w"?"pc-w":"pc-b")+'">'+h+'</small>':'';
}
function drawTable(){
 if(!view||!box||drag)return;
 const t=(hub().t||{})[view];
 if(!t){box.innerHTML='<div class="mg-kicker">🎮 Hub</div><h2>That table closed</h2><button class="btn" data-x type="button">OK</button>';box.querySelector("[data-x]").onclick=close;return;}
 const B=Object.assign({g:t.g},BOARDS[t.g]),E=B.eng,s=stateOf(t),p=t.p||[],o=optsOf(t);
 const key=t.s+"|"+(t.w||"")+"|"+p.join()+"|"+sel+"|"+Object.keys(t.watch||{}).join()+"|"+JSON.stringify(t.req||null)+"|"+JSON.stringify(t.clk||null)+"|"+JSON.stringify(promo);
 if(key===lastKey)return;lastKey=key;
 const myIdx=p.indexOf(me()),myColor=myIdx>=0?B.colors[myIdx]:null;
 const myTurn=!t.w&&p[1]&&myColor===s.t;
 const turnName=nameOf(p[B.colors.indexOf(s.t)]);
 const chk=t.g==="chess"&&E.inCheck(s);
 let status;
 if(t.w)status=t.w==="draw"?"🤝 Draw"+(t.why?' <small>('+esc(t.why)+')</small>':''):"🏆 "+esc(nameOf(t.w))+" wins!"+(t.why?' <small>('+esc(t.why)+')</small>':'');
 else if(!p[1])status="Waiting for someone to join…";
 else if(t.g==="checkers"&&s.chain>=0)status=myTurn?"Keep jumping!"+(s.free?" (or end your turn)":""):esc(turnName)+" is jumping…";
 else status=myTurn?"Your move"+(chk?" · ♚ Check!":""):esc(turnName)+"'s move"+(chk?" · Check!":"");
 const watchers=Object.keys(t.watch||{}).filter(id=>online().includes(id)).map(nameOf);
 const top=myIdx===1?0:1,bot=1-top,sum=optSummary(t.g,o);
 let h='<div class="mg-kicker">'+B.icon+' '+B.name+(sum?' · '+esc(sum):'')+'</div>'+
  '<div class="hub-status">'+status+'</div>'+seatHtml(t,top,B,s)+boardHtml(t.g,s,myIdx,myTurn,t)+seatHtml(t,bot,B,s);
 /* Takeback or draw offer from the other player */
 const req=t.req,ml=moveList(t);
 if(req&&!t.w&&p.includes(req.by)){
  const what=req.k==="undo"?"take back their last move":"call it a draw";
  if(req.by===me())h+='<div class="hub-req">⏳ Asked '+esc(nameOf(p[1-myIdx]))+' to '+(req.k==="undo"?'let you take back your last move':'call it a draw')+'… <button class="btn secondary small" data-req="cancel" type="button">Cancel</button></div>';
  else if(myIdx>=0)h+='<div class="hub-req ask">'+(req.k==="undo"?'↩️ ':'🤝 ')+'<b>'+esc(nameOf(req.by))+'</b> wants to '+what+'.<div class="mg-row" style="justify-content:center"><button class="btn small" data-req="yes" type="button">✅ Yes</button><button class="btn secondary small" data-req="no" type="button">❌ No</button></div></div>';
  else h+='<div class="hub-req">'+esc(nameOf(req.by))+' asked to '+what+'…</div>';
 }
 if(promo)h+='<div class="hub-req ask">Promote to:<div class="mg-row" style="justify-content:center">'+["Q","R","B","N"].map(k=>'<button type="button" class="btn small hub-promo" data-promo="'+k+'"><span class="'+(myColor==="w"?"pc-w":"pc-b")+'">'+GLYPH[k]+'</span></button>').join("")+'<button class="btn secondary small" data-promo="" type="button">Cancel</button></div></div>';
 h+='<div class="hub-watch">'+(myIdx<0?'👀 You\'re watching. ':'')+(watchers.length?'Watching: '+watchers.map(esc).join(", "):'')+'</div><div class="mg-row" style="justify-content:center;flex-wrap:wrap">';
 const live=myIdx>=0&&!t.w&&p[1];
 if(live&&myTurn&&t.g==="checkers"&&s.chain>=0&&s.free)h+='<button class="btn small" data-end type="button">✋ End turn</button>';
 if(live&&!o.nu&&ml&&!req&&canUndo(t,myColor))h+='<button class="btn secondary small" data-undo type="button">↩️ Undo</button>';
 if(live&&!req&&ml&&ml.length>1)h+='<button class="btn secondary small" data-draw type="button">🤝 Offer draw</button>';
 if(live)h+='<button class="btn secondary small" data-resign type="button">🏳️ Resign</button>';
 if(myIdx>=0&&t.w)h+='<button class="btn small" data-rematch type="button">↻ Rematch</button>';
 if(myIdx>=0&&(t.w||!p[1]))h+='<button class="btn secondary small" data-close type="button">Close table</button>';
 h+='<button class="btn secondary small" data-x type="button">'+(myIdx>=0?'Back':'Stop watching')+'</button></div>';
 if(t.g!=="c4"&&myIdx>=0&&!t.w)h+='<div class="hub-tip">Tap a piece then a square, or drag it.</div>';
 {const y=box.scrollTop;box.innerHTML=h;box.scrollTop=y;}
 box.querySelector("[data-x]").onclick=close;
 const q=s2=>box.querySelector(s2),path="hub/t/"+view+"/";
 if(q("[data-resign]"))q("[data-resign]").onclick=()=>{if(confirm("Resign this game?"))finish(t,p[1-myIdx],"resigned");};
 if(q("[data-rematch]"))q("[data-rematch]").onclick=()=>{const c=clockFor(o);API.update({[path+"p"]:[p[1],p[0]],[path+"s"]:JSON.stringify(E.init(o)),[path+"mv"]:"[]",[path+"clk"]:c,[path+"req"]:null,[path+"w"]:null,[path+"why"]:null,[path+"last"]:null,[path+"ts"]:API.TS});};
 if(q("[data-close]"))q("[data-close]").onclick=()=>{const k=view;close();API.remove("hub/t/"+k);if(waitOf()[me()]===t.g)API.remove("hub/wait/"+me());};
 if(q("[data-undo]"))q("[data-undo]").onclick=()=>API.update({[path+"req"]:{k:"undo",by:me()},[path+"ts"]:API.TS});
 if(q("[data-draw]"))q("[data-draw]").onclick=()=>API.update({[path+"req"]:{k:"draw",by:me()},[path+"ts"]:API.TS});
 if(q("[data-end]"))q("[data-end]").onclick=()=>commit(t,s,E.endTurn(s),"e",null);
 box.querySelectorAll("[data-req]").forEach(b=>b.onclick=()=>answer(t,b.dataset.req));
 box.querySelectorAll("[data-promo]").forEach(b=>b.onclick=()=>{const m=promo;promo=null;if(b.dataset.promo)move(Object.assign({},m,{p:b.dataset.promo}));else{lastKey="";drawTable();}});
 box.querySelectorAll("[data-col]").forEach(b=>b.onclick=()=>move({col:+b.dataset.col}));
 const bd=q(".hub-board");if(bd)bindDrag(bd);
}
function canUndo(t,color){
 const ml=moveList(t);if(!ml||!ml.length)return false;
 const S=HG.games.replay(BOARDS[t.g].eng,optsOf(t),ml);
 return S.length===ml.length+1&&HG.games.undoTo(S,color)>=0;
}
function answer(t,a){
 const path="hub/t/"+view+"/",req=t.req;if(!req)return;
 if(a==="cancel"||a==="no"){API.update({[path+"req"]:null});if(a==="no")API.toast("Said no.",1500);return;}
 if(req.by===me())return;
 if(req.k==="draw"){API.update({[path+"req"]:null});finish(t,"draw","agreed");return;}
 const B=BOARDS[t.g],ml=moveList(t)||[],S=HG.games.replay(B.eng,optsOf(t),ml);
 const color=B.colors[(t.p||[]).indexOf(req.by)],j=HG.games.undoTo(S,color);
 if(j<0){API.update({[path+"req"]:null});return;}
 const u={[path+"req"]:null,[path+"s"]:JSON.stringify(S[j]),[path+"mv"]:JSON.stringify(ml.slice(0,j)),[path+"last"]:null,[path+"ts"]:API.TS};
 /* The clock keeps the time already used; whoever is to move now starts ticking. */
 if(t.clk&&t.clk.at)u[path+"clk/at"]=API.TS;
 sel=-1;API.update(u);
 if(window.squadPost)window.squadPost("let "+nameOf(req.by)+" take back a move in "+B.name,"🎮 Hub");
}
function finish(t,winner,why){
 const k=t._k||view,path="hub/t/"+k+"/";
 const u={[path+"w"]:winner,[path+"why"]:why||null,[path+"req"]:null,[path+"ts"]:API.TS};
 /* Freeze the clocks where they stopped. */
 if(t.clk&&t.clk.r){const r=[0,1].map(i=>Math.max(0,Math.round(clockLeft(t,i))));u[path+"clk/r"]=r;u[path+"clk/at"]=0;}
 /* Leaderboard: wins per game, just for bragging. */
 if(winner!=="draw"&&BOARDS[t.g])u["hub/score/"+winner+"/"+t.g]=(((hub().score||{})[winner]||{})[t.g]||0)+1;
 API.update(u);
 if(window.squadPost)window.squadPost(winner==="draw"?"drew a game of "+BOARDS[t.g].name+(why?" ("+why+")":""):(nameOf(winner)+" won "+BOARDS[t.g].name+(why?" ("+why+")":"")),"🎮 Hub");
}
/* Save a move: the new state, the move list, and the clocks. */
function commit(t,s,ns,rec,last){
 const B=BOARDS[t.g],E=B.eng,p=t.p||[],path="hub/t/"+view+"/",mi=B.colors.indexOf(s.t);
 const u={[path+"s"]:JSON.stringify(ns),[path+"last"]:last,[path+"req"]:null,[path+"ts"]:API.TS};
 const ml=moveList(t);if(ml)u[path+"mv"]=JSON.stringify(ml.concat([rec]));
 const c=t.clk;
 if(c&&c.r){
  const left=clockLeft(t,mi);
  if(left!=null&&left<=0){finish(t,p[1-mi],"out of time");return;}
  const ended=ns.t!==s.t,r=c.r.slice();
  if(typeof c.at==="number"&&c.at>0)r[mi]=Math.round(left+(ended?c.i||0:0));
  u[path+"clk/r"]=r;u[path+"clk/at"]=API.TS;
 }
 sel=t.g==="checkers"&&ns.chain>=0?ns.chain:-1;
 API.update(u);
 if(window.wheelClick)window.wheelClick(.5);
 const res=E.result(ns);
 if(res){const winner=res==="draw"?"draw":p[B.colors.indexOf(res)];finish(t,winner,res==="draw"?(t.g==="chess"?"stalemate":null):(t.g==="chess"?"checkmate":null));}
}
function move(m){
 const t=(hub().t||{})[view];if(!t||t.w)return;
 const B=BOARDS[t.g],E=B.eng,s=stateOf(t),p=t.p||[],myIdx=p.indexOf(me());
 if(myIdx<0||!p[1]||B.colors[myIdx]!==s.t)return;
 let legal=E.moves(s).find(x=>m.col!=null?x.col===m.col:(x.f===m.f&&x.to===m.to));
 if(!legal)return;
 /* Chess promotion: ask which piece. */
 if(t.g==="chess"&&legal.p&&!m.p){promo={f:m.f,to:m.to};lastKey="";drawTable();return;}
 if(m.p)legal=Object.assign({},legal,{p:m.p});
 const ns=E.apply(s,legal);
 commit(t,s,ns,m.col!=null?m.col:(legal.p&&legal.p!=="Q"?[legal.f,legal.to,legal.p]:[legal.f,legal.to]),m.col!=null?(ns.last!=null?ns.last:null):[legal.f,legal.to]);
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
/* ✋ Drag a piece: press on it, move, let go on a square. A press that doesn't move is a tap. */
function bindDrag(bd){
 bd.addEventListener("pointerdown",e=>{
  const sq=e.target.closest("[data-sq]");if(!sq||e.button>0)return;
  const t=(hub().t||{})[view];if(!t||t.w)return;
  const i=+sq.dataset.sq,s=stateOf(t),B=BOARDS[t.g],myIdx=(t.p||[]).indexOf(me());
  const mine=myIdx>=0&&(t.p||[])[1]&&B.colors[myIdx]===s.t&&B.eng.moves(s).some(m=>m.f===i);
  drag={i,x:e.clientX,y:e.clientY,on:false,mine,id:e.pointerId,sq,ghost:null};
  try{bd.setPointerCapture(e.pointerId);}catch(x){}
  e.preventDefault();
 });
 bd.addEventListener("pointermove",e=>{
  if(!drag||e.pointerId!==drag.id||!drag.mine)return;
  if(!drag.on){
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
   drag.on=true;
   const pc=drag.sq.firstElementChild;if(!pc){drag.mine=false;return;}
   /* Show where it can go */
   const t=(hub().t||{})[view],s=stateOf(t);sel=drag.i;
   bd.querySelectorAll(".sel,.tgt").forEach(x=>x.classList.remove("sel","tgt"));
   drag.sq.classList.add("sel");
   BOARDS[t.g].eng.moves(s).filter(m=>m.f===drag.i).forEach(m=>{const x=bd.querySelector('[data-sq="'+m.to+'"]');if(x)x.classList.add("tgt");});
   const r=drag.sq.getBoundingClientRect(),g=pc.cloneNode(true);
   g.classList.add("hub-ghost");g.style.width=r.width+"px";g.style.height=r.height+"px";g.style.fontSize=getComputedStyle(drag.sq).fontSize;
   document.body.appendChild(g);drag.ghost=g;drag.w=r.width;pc.style.opacity=".25";
  }
  drag.ghost.style.left=(e.clientX-drag.w/2)+"px";drag.ghost.style.top=(e.clientY-drag.w/2)+"px";
  const over=document.elementFromPoint(e.clientX,e.clientY),o=over&&over.closest&&over.closest("[data-sq]");
  bd.querySelectorAll(".over").forEach(x=>x.classList.remove("over"));if(o&&o.classList.contains("tgt"))o.classList.add("over");
 });
 const end=(e,cancel)=>{
  if(!drag||e.pointerId!==drag.id)return;
  const d=drag;drag=null;if(d.ghost)d.ghost.remove();
  if(cancel){lastKey="";drawTable();return;}
  if(d.on){
   const over=document.elementFromPoint(e.clientX,e.clientY),o=over&&over.closest&&over.closest("[data-sq]");
   const to=o?+o.dataset.sq:-1,t=(hub().t||{})[view],s=t&&stateOf(t);
   if(t&&to>=0&&BOARDS[t.g].eng.moves(s).some(m=>m.f===d.i&&m.to===to)){move({f:d.i,to});lastKey="";drawTable();return;}
   sel=d.i;lastKey="";drawTable();return;
  }
  lastKey="";clickSquare(d.i);
 };
 bd.addEventListener("pointerup",e=>end(e,false));
 bd.addEventListener("pointercancel",e=>end(e,true));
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

/* ⏱ Tick the clocks on screen, and end games where someone ran out of time.
   The winner's page calls it right away; the loser's page does after a short wait, in case
   the winner isn't looking. */
setInterval(()=>{
 if(box&&view&&!drag){const t=(hub().t||{})[view];if(t)box.querySelectorAll("[data-clk]").forEach(el=>{const l=clockLeft(t,+el.dataset.clk);if(l!=null){el.textContent=fmtClock(l);el.classList.toggle("low",l<20000);}});}
 if(!API.room())return;
 for(const [k,t] of tables()){
  const p=t.p||[];if(t.w||!p[1]||!t.clk||!p.includes(me()))continue;
  const B=BOARDS[t.g],i=B.colors.indexOf(stateOf(t).t),left=clockLeft(t,i);
  if(left==null||left>0)continue;
  const winner=p[1-i];
  if(winner===me()||left<-2500)finish(Object.assign({_k:k},t),winner,"out of time");
 }
},250);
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
