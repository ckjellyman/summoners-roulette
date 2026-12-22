(function(){
/* 📈 All-time stats: every game Riot confirmed (wheel games and, via the Riot sync, any other game), kept forever (not wiped by New Session).
   Games are copied from a room's session (session/games/<n>, saved after each game) into one shared
   store, rooms/ST0S/g/<matchId> (ST0S can't be a real room: room codes never use 0). Each page also
   back-fills the games still saved in rooms it has been in before (srRooms), so older nights count too.
   g/<matchId> = {end,seconds,win,room,p:{<player>:{c,k,d,a,r,cs,dmg,v,kind,pick,lane,rules}}} */
const DB="https://summoner-s-roulette-default-rtdb.firebaseio.com",STORE=DB+"/rooms/"+(window.SR_STATS_ROOM||"ST0S")+"/g";
const API=window.squadAPI,G=window.srGamble;
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const KINDS={fun:"🎨 Fun Builds",low:"🥴 Low Mastery",top:"⭐ My Mains",jackpot:"🎰 Jackpot",rule:"📜 Rules Wheel",choice:"🎁 Friend's Choice",skip:"⏭ Skipped the wheel",unknown:"❔ Wheel not recorded",none:"🎮 No wheel (normal game)"};
/* A game saved with no wheel pick (played on the site without spinning) counts as a normal game. */
const kindOf=p=>KINDS[p.kind]?p.kind:p.kind?p.kind:"none";
const ROLES={TOP:"🛡️ Top",JUNGLE:"🌲 Jungle",MIDDLE:"✨ Mid",MID:"✨ Mid",BOTTOM:"🏹 ADC",ADC:"🏹 ADC",UTILITY:"💚 Support",SUPPORT:"💚 Support"};
/* ARAM, Mayhem and Arena have no lanes: those games stay out of the role table. */
const roleName=r=>r?ROLES[String(r).toUpperCase()]||"❔ Unknown":null;

/* ---------- Saving ---------- */
const SYNC_KEY="srStatsSynced";
let synced={};try{synced=JSON.parse(localStorage.getItem(SYNC_KEY)||"{}")||{};}catch(e){}
const safeKey=id=>String(id).replace(/[.#$\[\]\/]/g,"_");
function compact(g,room){
 const p={},picks=g.picks||{};
 for(const id in (g.squad||{})){
  if(typeof playerNames!=="undefined"&&!playerNames[id])continue;
  const s=g.squad[id]||{},pk=picks[id]||{};
  p[id]={c:s.champion||"",k:s.k==null?null:s.k,d:s.d==null?null:s.d,a:s.a==null?null:s.a,r:s.role||"",cs:s.cs==null?null:s.cs,dmg:s.dmg==null?null:s.dmg,v:s.vision==null?null:s.vision,
   kind:pk.kind||"",pick:pk.pick||"",lane:pk.role||"",rules:pk.rules||0};
 }
 return {end:g.end||0,seconds:g.seconds||null,win:!!g.win,room:room||"",q:g.queue==null?null:g.queue,mode:g.mode||null,p};
}
async function save(games,room){
 let ok=true;
 for(const g of Object.values(games||{})){
  if(!g||!g.matchId||!g.squad)continue;
  const k=safeKey(g.matchId);if(synced[k])continue;
  const rec=compact(g,room);if(!Object.keys(rec.p).length)continue;
  try{const r=await fetch(STORE+"/"+k+".json",{method:"PATCH",body:JSON.stringify(rec)});if(!r.ok){ok=false;continue;}}catch(e){ok=false;continue;}
  synced[k]=1;cache=null;
 }
 try{localStorage.setItem(SYNC_KEY,JSON.stringify(synced));}catch(e){}
 return ok;
}
function saveCurrent(){if(G&&G.session)save((G.session()||{}).games,API&&API.room()||"solo");}
async function backfill(){
 let rooms={};try{rooms=JSON.parse(localStorage.getItem("srRooms")||"{}")||{};}catch(e){}
 for(const code of Object.keys(rooms)){
  if(!/^[A-Z0-9]{4}$/.test(code))continue;
  try{const r=await fetch(DB+"/rooms/"+code+"/session/games.json");if(!r.ok)continue;const games=await r.json();if(games)await save(games,code);}catch(e){}
 }
}
/* 🔄 Every game, not just wheel games: while a room is open, one page (the leader's, or the first
   person online) checks each online friend's recent Riot games every 10 minutes and saves any new
   one (ranked, normals, ARAM, Mayhem, Arena) as a normal game. Wheel games keep their wheel picks:
   a game that's already saved is left alone, and a wheel save later fills in the picks. */
const SYNC_MS=10*60000;
const isSyncer=()=>{if(!API||!API.room())return false;const on=API.online(),l=API.state().leader;return l&&on.includes(l)?l===currentPlayer:on.slice().sort()[0]===currentPlayer;};
const normId=s=>String(s||"").toLowerCase().replace(/\s+/g,"");
let syncing=false,lastSync=0;
async function syncRiot(force){
 if(syncing||!isSyncer()||(!force&&Date.now()-lastSync<SYNC_MS))return;
 const L=window.srLive;if(!L||!L.riotIds||!L.proxy)return;
 syncing=true;lastSync=Date.now();
 try{
  const have=await (await fetch(STORE+".json?shallow=true")).json()||{};
  const ids=L.riotIds,want=API.online().filter(id=>ids[id]);
  for(const id of want){
   let d;try{const r=await fetch(L.proxy+"/games?riotId="+encodeURIComponent(ids[id])+"&count=10");d=await r.json();if(!r.ok||d.error)continue;}catch(e){continue;}
   for(const g of d.games||[]){
    const k=safeKey(g.matchId);if(!g.matchId||have[k])continue;
    const p={};let win=null;
    for(const pid in ids){const x=(g.players||[]).find(y=>normId(y.riotId)===normId(ids[pid]));if(!x)continue;
     p[pid]={c:x.champion||"",k:x.k,d:x.d,a:x.a,r:x.role||"",cs:x.cs,dmg:x.dmg,v:x.vision,kind:"none",pick:"",lane:"",rules:0,w:arenaWin(g,x),place:x.place||null};
     if(pid===id)win=p[pid].w;}
    if(!Object.keys(p).length)continue;
    const rec={end:g.end||0,seconds:g.seconds||null,win:!!win,room:"auto",q:g.queue==null?null:g.queue,mode:g.mode||null,p};
    try{const r=await fetch(STORE+"/"+k+".json",{method:"PATCH",body:JSON.stringify(rec)});if(r.ok){have[k]=true;cache=null;}}catch(e){}
   }
  }
 }catch(e){}
 syncing=false;
}
/* Arena has 8 placements and no win: top 4 counts as a win. */
const arenaWin=(g,x)=>(g.mode==="CHERRY"||[1700,1710].includes(g.queue))&&x.place?x.place<=4:!!x.win;
setInterval(()=>syncRiot(false),60000);
setTimeout(()=>{saveCurrent();backfill();},4000);setTimeout(()=>syncRiot(false),20000);setInterval(saveCurrent,30000);
if(API)API.onChange(()=>{clearTimeout(saveCurrent._t);saveCurrent._t=setTimeout(saveCurrent,2500);});

/* ---------- Reading ---------- */
let cache=null,cacheAt=0;
async function load(){
 if(cache&&Date.now()-cacheAt<60000)return cache;
 const r=await fetch(STORE+".json");const d=r.ok?await r.json():null;
 cache=Object.entries(d||{}).map(([k,g])=>Object.assign({id:k},g)).filter(g=>g&&g.p).sort((a,b)=>(b.end||0)-(a.end||0));cacheAt=Date.now();return cache;
}
function tally(rows){
 const t={n:0,w:0,k:0,d:0,a:0,kn:0,cs:0,csn:0,dmg:0,dmgn:0};
 for(const [g,p] of rows){t.n++;if(winOf(g,p))t.w++;if(p.k!=null){t.k+=p.k;t.d+=p.d||0;t.a+=p.a||0;t.kn++;}if(p.cs!=null){t.cs+=p.cs;t.csn++;}if(p.dmg!=null){t.dmg+=p.dmg;t.dmgn++;}}
 return t;
}
const winOf=(g,p)=>p&&p.w!=null?!!p.w:!!g.win;
/* 🎮 Game modes, from Riot's queue numbers (gameMode as a fallback for new ones). */
const MODES=[["ranked","🏆 Ranked"],["normal","⚔️ Normals"],["aram","❄️ ARAM"],["mayhem","🌀 ARAM Mayhem"],["arena","🏟️ Arena"],["other","🎲 Other"],["unk","❔ Mode not saved"]];
function modeOf(g){
 const q=g.q,m=String(g.mode||"").toUpperCase();
 if(q==null&&!m)return "unk";
 if([420,440].includes(q))return "ranked";
 if([400,430,480,490].includes(q))return "normal";
 if(q===450)return "aram";
 if(q===2400||m==="KIWI")return "mayhem";
 if([1700,1710].includes(q)||m==="CHERRY")return "arena";
 if(m==="ARAM")return "mayhem";
 if(m==="CLASSIC")return "normal";
 return "other";
}
let mode="all";
const pct=t=>t.n?Math.round(100*t.w/t.n)+"%":"–";
const avg=(x,n)=>n?(x/n).toFixed(1):"–";
const kda=t=>t.kn?avg(t.k,t.kn)+" / "+avg(t.d,t.kn)+" / "+avg(t.a,t.kn):"–";
const ratio=t=>t.kn?((t.k+t.a)/Math.max(1,t.d)).toFixed(2):"–";
function groupBy(rows,f){const m={};for(const r of rows){const k=f(r);if(!k)continue;(m[k]=m[k]||[]).push(r);}return Object.entries(m).map(([k,v])=>[k,tally(v)]).sort((a,b)=>b[1].n-a[1].n||b[1].w-a[1].w);}
function table(title,groups,max){
 if(!groups.length)return "";
 return '<h3 class="st-h">'+title+'</h3><table class="st-t"><tr><th></th><th>Games</th><th>W–L</th><th>Win</th><th>KDA</th></tr>'+
  groups.slice(0,max||20).map(([k,t])=>'<tr><td>'+esc(k)+'</td><td>'+t.n+'</td><td>'+t.w+'–'+(t.n-t.w)+'</td><td class="'+(t.n&&t.w/t.n>=.5?'st-good':'st-bad')+'">'+pct(t)+'</td><td>'+ratio(t)+'</td></tr>').join("")+'</table>';
}

/* ---------- The window ---------- */
const css=document.createElement("style");css.textContent=`
.st-tabs{display:flex;gap:6px;justify-content:center;margin:0 0 8px}
.st-tabs button{padding:6px 12px;border-radius:99px;border:1px solid #45566d;background:#101c2c;color:#c9c2b0;font:800 .8rem system-ui;cursor:pointer}
.st-tabs button.on{border-color:#c8aa6e;background:#2a2212;color:#f1d99a}
.st-card{max-width:600px;width:min(96vw,600px);text-align:left}
.st-who{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0 10px}
.st-who button{padding:6px 11px;border-radius:99px;border:1px solid #45566d;background:#101c2c;color:#c9c2b0;font:800 .8rem system-ui;cursor:pointer}
.st-who button.on{border-color:#c8aa6e;background:#2a2212;color:#f1d99a}
.st-body{max-height:62vh;overflow:auto;padding-right:2px}
.st-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.st-tile{padding:8px;border-radius:10px;background:#0d1828;border:1px solid #22344b;text-align:center}
.st-tile b{display:block;font:800 1.15rem Georgia,serif;color:#f1d99a}
.st-tile small{color:#9fb0c4;font:700 .7rem system-ui;text-transform:uppercase;letter-spacing:.04em}
.st-h{margin:14px 0 4px;font:800 .95rem system-ui;color:#f0e6d2}
.st-t{width:100%;border-collapse:collapse;font:600 .82rem system-ui;color:#d9d2c0}
.st-t th{text-align:right;color:#9fb0c4;font-size:.7rem;font-weight:800;padding:3px 4px}
.st-t td{text-align:right;padding:4px;border-top:1px solid #1b2a3d}
.st-t td:first-child,.st-t th:first-child{text-align:left}
.st-good{color:#4fd18b}.st-bad{color:#ff8a8a}
.st-note{font:600 .8rem system-ui;color:#9fb0c4}
.st-modes{margin-top:-4px}.st-modes button{font-size:.74rem;padding:5px 9px}.st-modes small{color:#9fb0c4;font-weight:700}
`;document.head.appendChild(css);
let ov=null,who=null;
function player(games,id){return games.filter(g=>g.p[id]).map(g=>[g,g.p[id]]);}
function bodyFor(games,id){
 if(id==="*"){
  const ids=Object.keys(playerNames).filter(x=>games.some(g=>g.p[x]));
  if(!ids.length)return '<p class="st-note">No games saved yet.</p>';
  return table("🏆 Everyone",ids.map(x=>[nameOf(x),tally(player(games,x))]).sort((a,b)=>(b[1].w/b[1].n)-(a[1].w/a[1].n)))+
   table("🎡 Wheels (everyone)",groupBy(games.flatMap(g=>Object.values(g.p).map(p=>[g,p])),([g,p])=>KINDS[kindOf(p)]||kindOf(p)))+
   '<p class="st-note">'+games.length+' game'+(games.length===1?'':'s')+' saved.</p>';
 }
 const rows=player(games,id);
 if(!rows.length)return '<p class="st-note">No saved games for '+esc(nameOf(id))+(mode!=="all"?' in this mode':'')+' yet. Games are saved once Riot has them, a few minutes after they end.</p>';
 const t=tally(rows);
 let h='<div class="st-tiles"><div class="st-tile"><b>'+t.n+'</b><small>Games</small></div><div class="st-tile"><b>'+t.w+'–'+(t.n-t.w)+'</b><small>W–L</small></div><div class="st-tile"><b>'+pct(t)+'</b><small>Win rate</small></div>'+
  '<div class="st-tile"><b>'+kda(t)+'</b><small>Avg K / D / A</small></div><div class="st-tile"><b>'+ratio(t)+'</b><small>KDA</small></div><div class="st-tile"><b>'+avg(t.cs,t.csn)+'</b><small>Avg CS</small></div></div>';
 h+=table("🎡 By wheel",groupBy(rows,([g,p])=>KINDS[kindOf(p)]||kindOf(p)));
 h+=table("🧭 By role",groupBy(rows,([g,p])=>roleName(p.r)));
 h+=table("🧙 Champions",groupBy(rows,([g,p])=>p.c||null),10);
 h+=table("🎨 Fun builds",groupBy(rows.filter(([g,p])=>p.kind==="fun"),([g,p])=>p.pick||null),10);
 h+='<h3 class="st-h">🕓 Recent games</h3><table class="st-t"><tr><th>Date</th><th>Champion</th><th>Wheel</th><th>K/D/A</th><th></th></tr>'+
  rows.slice(0,12).map(([g,p])=>'<tr><td>'+(g.end?new Date(g.end).toLocaleDateString([], {month:"short",day:"numeric"}):"")+'</td><td>'+esc(p.c)+'</td><td>'+(mode==="all"&&modeOf(g)!=="unk"?((MODES.find(x=>x[0]===modeOf(g))||["",""])[1].split(" ")[0])+' ':'')+esc(p.pick&&p.kind!=="skip"?p.pick:(KINDS[kindOf(p)]||"–"))+(Object.keys(g.p).length<2?' <small>(solo)</small>':'')+'</td><td>'+(p.k==null?"–":p.k+"/"+p.d+"/"+p.a)+'</td><td class="'+(winOf(g,p)?'st-good':'st-bad')+'">'+(modeOf(g)==="arena"&&p.place?'#'+p.place:winOf(g,p)?'W':'L')+'</td></tr>').join("")+'</table>';
 return h;
}
async function open(){
 if(ov)ov.remove();
 who=who||(typeof currentPlayer!=="undefined"?currentPlayer:"*");
 ov=document.createElement("div");ov.className="mg-overlay";
 ov.innerHTML='<div class="mg-card st-card">'+(window.srStatTabs?window.srStatTabs("a"):"")+'<div class="mg-kicker">Every game, forever</div><h2>📈 All-time stats</h2>'+
  '<div class="st-who">'+Object.keys(playerNames).map(id=>'<button type="button" data-who="'+id+'">'+esc(nameOf(id))+'</button>').join("")+'<button type="button" data-who="*">👥 Everyone</button></div>'+
  '<div class="st-who st-modes"></div><div class="st-body"><p class="st-note">Loading…</p></div><div class="mg-row"><button class="btn secondary" type="button" data-x>Close</button></div></div>';
 document.body.appendChild(ov);
 ov.addEventListener("click",e=>{
  if(e.target===ov||e.target.closest("[data-x]")){ov.remove();ov=null;return;}
  const tb=e.target.closest("[data-tab]");if(tb&&tb.dataset.tab==="s"&&window.srOpenSessionStats){ov.remove();ov=null;window.srOpenSessionStats();return;}
  const b=e.target.closest("[data-who]");if(b){who=b.dataset.who;draw();}
  const md=e.target.closest("[data-mode]");if(md){mode=md.dataset.mode;draw();}
 });
 await saveCurrent();
 draw();
}
async function draw(){
 if(!ov)return;
 ov.querySelectorAll("[data-who]").forEach(b=>b.classList.toggle("on",b.dataset.who===who));
 let games;try{games=await load();}catch(e){ov.querySelector(".st-body").innerHTML='<p class="st-note">Couldn\'t load stats. Check your connection.</p>';return;}
 if(!ov)return;
 /* Mode chips: only the modes that have games (for this player). */
 const mine=who==="*"?games:games.filter(g=>g.p[who]),have=new Set(mine.map(modeOf));
 if(mode!=="all"&&!have.has(mode))mode="all";
 const chips=[["all","🎮 All modes"]].concat(MODES.filter(([k])=>have.has(k))).map(([k,t])=>'<button type="button" data-mode="'+k+'" class="'+(mode===k?'on':'')+'">'+t+' <small>'+(k==="all"?mine.length:mine.filter(g=>modeOf(g)===k).length)+'</small></button>').join("");
 ov.querySelector(".st-modes").innerHTML=have.size>1?chips:"";
 ov.querySelector(".st-body").innerHTML=bodyFor(mode==="all"?games:games.filter(g=>modeOf(g)===mode),who);
}
window.srStats={open,load,save};
})();
