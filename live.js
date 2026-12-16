(function(){
/* 📺 Live game: a Porofessor-style look at the game you're in, through our Cloudflare worker
   (riot-proxy), which holds the Riot API key so it never touches this site.
   - The 📺 Live game button checks you, then everyone else in the room, for a game in progress.
   - Once you lock in, your page quietly checks every minute until your game shows up. The first
     person to find it shares it with the room, so everyone gets a "game found" ping and the card.
   The card shows both teams: champion, summoner spells, keystone, solo queue rank and win rate,
   and mastery on that champion. Squad members are highlighted with the challenge they locked in. */
const PROXY="https://riot-proxy.ckjelly777.workers.dev";
const RIOT={adam:"sllab amgil#wasd",cody:"jelly#sad",matt:"iamaname2#na1",jack:"mlg me#na1",lane:"lanrico#na1",cory:"Big PP#9588"};
const POLL_MS=60000,POLL_MAX=30; // keep looking for up to half an hour after locking in
const API=window.squadAPI,G=window.srGamble;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const low=s=>String(s||"").toLowerCase();
const QUEUES={400:"Normal Draft",420:"Ranked Solo/Duo",430:"Normal Blind",440:"Ranked Flex",450:"ARAM",490:"Quickplay",700:"Clash",830:"Co-op vs AI",840:"Co-op vs AI",850:"Co-op vs AI",900:"URF",1700:"Arena",1900:"URF"};
const TIERS={IRON:"#7d6d64",BRONZE:"#a5694b",SILVER:"#9aa8b4",GOLD:"#e0b54f",PLATINUM:"#4fb3a5",EMERALD:"#2fbf71",DIAMOND:"#6d8df0",MASTER:"#b468e0",GRANDMASTER:"#e0504f",CHALLENGER:"#f4d27a"};

const css=`
#liveOpen{margin-left:6px;position:relative}
#liveOpen.found{border-color:#e0504f;color:#fff;box-shadow:0 0 12px #e0504f88}
#liveOpen.found::after{content:"LIVE";position:absolute;top:-8px;right:-8px;padding:1px 5px;border-radius:6px;background:#e0504f;color:#fff;font:800 .6rem system-ui;letter-spacing:.05em;animation:livePulse 1.4s infinite}
@keyframes livePulse{50%{opacity:.45}}
.mg-card.lv-card{width:min(100%,860px);text-align:left}
.lv-head{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 14px}
.lv-head h2{margin:0}
.lv-clock{font:700 1rem system-ui;color:#0ac8b9}
.lv-teams{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0}
@media(max-width:700px){.lv-teams{grid-template-columns:1fr}}
.lv-team h3{margin:0 0 6px;font:800 .8rem system-ui;letter-spacing:.08em;text-transform:uppercase}
.lv-team.blue h3{color:#5ba3ff}.lv-team.red h3{color:#ff6b6b}
.lv-row{display:grid;grid-template-columns:44px 1fr auto;gap:8px;align-items:center;padding:6px;margin-bottom:5px;border-radius:9px;background:#0b1421;border:1px solid #233246}
.lv-team.blue .lv-row{border-left:3px solid #3c7fd6}.lv-team.red .lv-row{border-left:3px solid #d64545}
.lv-row.sq{background:#211b0e;border-color:#8e7547;box-shadow:0 0 10px #c8aa6e33}
.lv-row.me{border-color:#e4c77f}
.lv-champ{position:relative;width:44px;height:44px}
.lv-champ>img{width:44px;height:44px;border-radius:8px;display:block;background:#17243a}
.lv-champ>img.lv-ks{position:absolute;right:-4px;bottom:-4px;width:20px;height:20px;border-radius:50%;background:#000;border:1px solid #45566d}
.lv-who{min-width:0}
.lv-name{font:700 .9rem system-ui;color:#f0e6d2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lv-name small{color:#a09b8c;font-weight:500}
.lv-sub{font:500 .75rem system-ui;color:#a09b8c;margin-top:2px}
.lv-sub .sp{width:16px;height:16px;border-radius:3px;vertical-align:-3px;margin-right:2px}
.lv-chal{font:600 .72rem system-ui;color:#e4c77f;margin-top:3px}
.lv-rank{text-align:right;font:700 .78rem system-ui;white-space:nowrap}
.lv-rank small{display:block;font-weight:500;color:#a09b8c}
.lv-wr.hot{color:#2fbf71}.lv-wr.cold{color:#e0504f}
.lv-avg{font:600 .75rem system-ui;color:#a09b8c;margin:-2px 0 6px}
.lv-empty{padding:14px;text-align:center;color:#a09b8c}
.lv-foot{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.lv-foot a.btn{text-decoration:none}
.lv-note{font:500 .75rem system-ui;color:#8a8576;text-align:center;margin-top:8px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* ---------- Riot data through the worker ---------- */
async function getLive(riotId){
 const r=await fetch(PROXY+"/live?riotId="+encodeURIComponent(riotId));
 const d=await r.json().catch(()=>({}));
 if(!r.ok||d.error)throw new Error(d.error||("Server said "+r.status));
 return d;
}
/* Who should we look for? You first, then whoever else is in the room. */
function candidates(){
 const ids=[me()];
 if(API.room())API.online().forEach(id=>{if(!ids.includes(id))ids.push(id);});
 return ids.filter(id=>RIOT[id]);
}
async function findGame(){
 let lastErr=null;
 for(const id of candidates()){
  try{const d=await getLive(RIOT[id]);if(d.inGame)return {id,data:d};}
  catch(e){lastErr=e;}
 }
 if(lastErr)throw lastErr;
 return null;
}

/* ---------- Icons from Data Dragon ---------- */
let spells=null;
function loadSpells(){
 if(spells)return Promise.resolve(spells);
 return fetch(ddragonRoot+riotAssets.version+"/data/en_US/summoner.json").then(r=>r.json()).then(j=>{
  spells={};Object.values(j.data||{}).forEach(s=>{spells[s.key]={name:s.name,url:ddragonRoot+riotAssets.version+"/img/spell/"+s.image.full};});
  return spells;
 }).catch(()=>(spells={}));
}
function champ(id){
 const c=Object.values(riotAssets.champions||{}).find(x=>String(x.key)===String(id));
 return c?{name:c.name,url:ddragonRoot+riotAssets.version+"/img/champion/"+c.image.full}:{name:"Champion "+id,url:""};
}
function keystone(id){
 for(const tree of riotAssets.runes||[])for(const slot of tree.slots||[])for(const r of slot.runes||[])
  if(String(r.id)===String(id))return {name:r.name,url:"https://ddragon.leagueoflegends.com/cdn/img/"+r.icon};
 return null;
}

/* ---------- The card ---------- */
const squadOf=riotId=>Object.keys(RIOT).find(id=>low(RIOT[id])===low(riotId));
function challengeOf(id){
 const c=API.room()&&(API.state().current||{})[id];
 return c&&c.locked&&c.lock&&c.lockedRound===API.roundN()?c.lock.pick:"";
}
function rankText(r){
 if(!r)return '<div class="lv-rank" style="color:#8a8576">Unranked<small>solo queue</small></div>';
 const apex=["MASTER","GRANDMASTER","CHALLENGER"].includes(r.tier);
 const games=r.wins+r.losses,wr=games?Math.round(100*r.wins/games):0;
 const name=r.tier.charAt(0)+r.tier.slice(1).toLowerCase()+(apex?"":" "+r.div);
 return '<div class="lv-rank"><span style="color:'+(TIERS[r.tier]||"#f0e6d2")+'">'+esc(name)+'</span> '+r.lp+' LP'+
  '<small><span class="lv-wr '+(games>=10&&wr>=55?"hot":games>=10&&wr<=45?"cold":"")+'">'+wr+'%</span> · '+r.wins+'W '+r.losses+'L</small></div>';
}
const fmtPts=p=>p>=1e6?(p/1e6).toFixed(1)+"M":p>=1000?Math.round(p/1000)+"k":String(p);
function row(p){
 const c=champ(p.championId),k=keystone(p.keystone),sq=squadOf(p.riotId);
 const [name,tag]=String(p.riotId||"Hidden").split("#");
 const sp=(p.spells||[]).map(s=>spells&&spells[s]?'<img class="sp" src="'+spells[s].url+'" alt="'+esc(spells[s].name)+'" title="'+esc(spells[s].name)+'">':"").join("");
 const m=p.mastery?'M'+p.mastery.level+' · '+fmtPts(p.mastery.points)+' pts':'First time? 0 pts';
 const chal=sq&&challengeOf(sq);
 return '<div class="lv-row'+(sq?" sq":"")+(sq===me()?" me":"")+'">'+
  '<div class="lv-champ">'+(c.url?'<img src="'+c.url+'" alt="'+esc(c.name)+'">':'<img alt="">')+(k?'<img class="lv-ks" src="'+k.url+'" alt="'+esc(k.name)+'" title="'+esc(k.name)+'">':'')+'</div>'+
  '<div class="lv-who"><div class="lv-name">'+(sq?"⭐ "+esc(playerNames[sq]||sq)+' <small>'+esc(name)+'</small>':esc(name)+(tag?' <small>#'+esc(tag)+'</small>':''))+'</div>'+
  '<div class="lv-sub">'+sp+' '+esc(c.name)+' · '+m+'</div>'+
  (chal?'<div class="lv-chal">🔒 '+esc(chal)+'</div>':'')+'</div>'+
  rankText(p.rank)+'</div>';
}
const TIER_ORDER=["IRON","BRONZE","SILVER","GOLD","PLATINUM","EMERALD","DIAMOND","MASTER","GRANDMASTER","CHALLENGER"];
function avgRank(ps){
 const vals=ps.filter(p=>p.rank).map(p=>{const t=TIER_ORDER.indexOf(p.rank.tier);return t*4+(t>=7?0:["IV","III","II","I"].indexOf(p.rank.div));});
 if(!vals.length)return "";
 const v=Math.round(vals.reduce((a,b)=>a+b,0)/vals.length),t=Math.min(TIER_ORDER.length-1,Math.floor(v/4));
 const tier=TIER_ORDER[t];
 return 'Average: '+tier.charAt(0)+tier.slice(1).toLowerCase()+(t>=7?"":" "+["IV","III","II","I"][v%4]);
}
function team(ps,cls,label){
 return '<div class="lv-team '+cls+'"><h3>'+label+'</h3>'+(ps.length?'<div class="lv-avg">'+avgRank(ps)+'</div>'+ps.map(row).join(""):'<div class="lv-empty">No players</div>')+'</div>';
}
function porofessor(riotId){
 const [n,t]=String(riotId).split("#");
 return "https://porofessor.gg/live/na/"+encodeURIComponent(n)+"-"+encodeURIComponent(t||"NA1");
}

let ov=null,box=null,clockTimer=null,shown=null;
function modal(html,wide){
 if(!ov){ov=document.createElement("div");ov.className="mg-overlay";box=document.createElement("div");box.className="mg-card";ov.appendChild(box);document.body.appendChild(ov);
  ov.addEventListener("click",e=>{if(e.target===ov)close();});}
 box.classList.toggle("lv-card",!!wide);box.innerHTML=html;return box;
}
function close(){clearInterval(clockTimer);if(ov){ov.remove();ov=null;}}
function clock(start){
 const el=box&&box.querySelector(".lv-clock");if(!el)return;
 if(!start){el.textContent="⏳ Loading screen";return;}
 const s=Math.max(0,Math.floor((Date.now()-start)/1000));
 el.textContent="⏱ "+Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
}
async function showGame(found){
 await loadSpells();
 const g=found.data,ps=g.players||[];
 const mine=ps.find(p=>squadOf(p.riotId)===found.id);
 const myTeam=mine?mine.team:100;
 const ally=ps.filter(p=>p.team===myTeam),enemy=ps.filter(p=>p.team!==myTeam);
 const sq=ps.filter(p=>squadOf(p.riotId)).map(p=>playerNames[squadOf(p.riotId)]);
 shown=g.gameId;setGame(found);
 const c=modal('<div class="lv-head"><div><div class="mg-kicker">📺 Live game · '+esc(QUEUES[g.queue]||"Custom game")+'</div>'+
  '<h2>'+esc(sq.join(", ")||playerNames[found.id])+(sq.length>1?' are':' is')+' in game</h2></div><div class="lv-clock"></div></div>'+
  '<div class="lv-teams">'+team(ally,myTeam===100?"blue":"red",found.id===me()?"Your team":esc(playerNames[found.id]||found.id)+"'s team")+team(enemy,myTeam===100?"red":"blue","Enemy team")+'</div>'+
  '<div class="lv-foot"><button class="btn" id="lvRefresh" type="button">↻ Refresh</button>'+
  '<a class="btn secondary" href="'+porofessor(RIOT[found.id])+'" target="_blank" rel="noopener">Open on Porofessor</a>'+
  '<button class="btn secondary" id="lvX" type="button">Close</button></div>'+
  '<div class="lv-note">Ranks are solo queue. Data refreshes at most once a minute.</div>',true);
 c.querySelector("#lvX").onclick=close;
 c.querySelector("#lvRefresh").onclick=()=>openLive();
 clearInterval(clockTimer);clock(g.start);clockTimer=setInterval(()=>clock(g.start),1000);
}
/* Open the live game: check everyone, then show the card or "nobody's in game". */
async function openLive(){
 modal('<div class="mg-kicker">📺 Live game</div><h2>Looking for your game…</h2><p class="mg-sub">Checking '+esc(candidates().map(id=>playerNames[id]).join(", "))+'.</p>');
 let found;
 try{found=await findGame();}
 catch(e){
  modal('<div class="mg-kicker">📺 Live game</div><h2>Couldn\'t reach Riot</h2><p class="mg-sub">'+esc(e.message||"Network error")+'. If this keeps happening, the API key in Cloudflare may need replacing.</p>'+
   '<div class="mg-row"><button class="btn" id="lvAgain" type="button">Try again</button><button class="btn secondary" id="lvX" type="button">Close</button></div>');
  box.querySelector("#lvAgain").onclick=openLive;box.querySelector("#lvX").onclick=close;return;
 }
 if(!ov)return; // closed while loading
 if(found){share(found);setFound(true);showGame(found);return;}
 modal('<div class="mg-kicker">📺 Live game</div><h2>Nobody\'s in a game yet</h2>'+
  '<p class="mg-sub">The game shows up once everyone is on the loading screen. Champion select doesn\'t count yet.</p>'+
  '<div class="mg-row"><button class="btn" id="lvAgain" type="button">↻ Check again</button><button class="btn secondary" id="lvX" type="button">Close</button></div>');
 box.querySelector("#lvAgain").onclick=openLive;box.querySelector("#lvX").onclick=close;
}

/* ---------- Sharing with the room and checking automatically ---------- */
const btn=document.createElement("button");btn.type="button";btn.id="liveOpen";btn.className="btn secondary small";btn.textContent="📺 Live game";btn.onclick=openLive;
const anchor=document.getElementById("fbOpen")||document.getElementById("goldStatus");
if(anchor)anchor.insertAdjacentElement("afterend",btn);
function setFound(on){btn.classList.toggle("found",!!on);}

/* The room remembers whose game was found this round, so everyone else can open it too
   (the worker caches each lookup for a minute, so that costs Riot nothing extra). */
function roomLive(){
 const l=API.room()&&API.state().live;
 return l&&l.round===API.roundN()?l:null;
}
function share(found){
 if(!API.room())return;
 const l=roomLive();
 if(l&&l.gameId===found.data.gameId)return;
 API.write("live",{by:found.id,gameId:found.data.gameId,round:API.roundN(),ts:API.TS});
}
const announced=new Set();
function announce(gameId,id,auto){
 if(announced.has(gameId))return;announced.add(gameId);
 setFound(true);
 API.toast("📺 "+esc(playerNames[id]||id)+"'s game is live! Tap 📺 Live game to scout it.",6000);
 if(auto){const busyOv=!!document.querySelector(".mg-overlay");
  getLive(RIOT[id]).then(d=>{if(!d.inGame)return;setGame({id,data:d});if(!busyOv&&!ov)showGame({id,data:d});}).catch(()=>{});}
}
API.onChange(()=>{
 const l=roomLive();
 if(l){announce(l.gameId,l.by,true);}
 else if(!polling.found)setFound(false);
});

/* Once you lock in, check for your game every minute until it starts. */
const polling={round:null,tries:0,found:false,timer:null};
function lockedNow(){return G&&G.lockedFor&&G.lockedFor(me());}
async function poll(){
 const r=API.room()?API.roundN():"solo";
 if(polling.round!==r){polling.round=r;polling.tries=0;polling.found=false;setFound(!!roomLive());}
 if(!lockedNow()){polling.found=false;polling.tries=0;if(!roomLive())setFound(false);return;}
 if(polling.found||roomLive()||document.hidden||polling.tries>=POLL_MAX)return;
 polling.tries++;
 try{
  const d=await getLive(RIOT[me()]);
  if(d.inGame)setGame({id:me(),data:d});
  if(d.inGame&&!polling.found){polling.found=true;share({id:me(),data:d});announce(d.gameId,me(),true);}
 }catch(e){}
}
polling.timer=setInterval(poll,POLL_MS);
setTimeout(poll,5000);
document.getElementById("playerSelect").addEventListener("change",()=>{polling.round=null;});

/* ---------- Rule timers: a small ding when a timed rule comes due ----------
   Uses the game clock from Riot (game start time), so it can be a few seconds off. */
const TIMERS=[
 [/^No Tier 2 boots for 20 minutes/i,{at:1200,msg:"👟 20:00. You can buy Tier 2 boots now!"}],
 [/^Ping On My Way/i,{every:300,msg:"🏃 Ping On My Way on a lane you're not near!"}],
 [/^Ping the jungler every 2 minutes/i,{every:120,msg:"❗ Ping your jungler!"}],
 [/^Compliment the enemy jungler/i,{every:300,msg:"💬 Compliment the enemy jungler!"}],
 [/^Type in all chat every couple minutes/i,{every:120,msg:"💬 Type something in all chat!"}]
];
let game=null,startCheck=0;const fired=new Set();
function setGame(f){
 const d=f.data;if(!d||!d.gameId)return;
 if(!game||game.gameId!==d.gameId||(!game.start&&d.start))game={gameId:d.gameId,start:d.start||0,id:f.id,round:API.room()?API.roundN():"solo"};
}
function myTimers(){
 if(!API.room()||!window.srResults)return [];
 const rules=window.srResults.rulesOf((API.state().current||{})[me()],API.roundN());
 return TIMERS.filter(([re])=>rules.some(r=>re.test(r))).map(([,t])=>t);
}
function ding(msg){
 if(window.wheelChime)window.wheelChime();
 API.toast("🔔 "+msg,7000);
}
setInterval(()=>{
 if(!game)return;
 if(game.round!==(API.room()?API.roundN():"solo")){game=null;return;}
 const timers=myTimers();if(!timers.length)return;
 /* On the loading screen Riot has no start time yet: check again every minute. */
 if(!game.start){
  if(Date.now()-startCheck>60000){startCheck=Date.now();getLive(RIOT[game.id]).then(d=>{if(d.inGame&&d.gameId===game.gameId&&d.start)game.start=d.start;}).catch(()=>{});}
  return;
 }
 const t=(Date.now()-game.start)/1000;if(t>3600)return;
 timers.forEach(tm=>{
  const n=tm.at?(t>=tm.at?1:0):Math.floor(t/tm.every);
  if(n<1)return;
  const key=game.gameId+":"+tm.msg+":"+n;
  if(fired.has(key))return;fired.add(key);
  /* Don't ding for something that came due more than 20 seconds ago (page opened mid-game). */
  const due=tm.at?tm.at:n*tm.every;
  if(t-due<20)ding(tm.msg);
 });
},1000);

window.srLive={open:openLive,riotIds:RIOT,proxy:PROXY,poll};
})();
