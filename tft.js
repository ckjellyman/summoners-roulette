(function(){
/* 🐧 TFT tab: Cody and Matt's Double Up (and any solo) games, plus TFT Academy's meta for the tier-list hater.
   Games are pulled from Riot only when someone taps 🔄 Refresh (worker /tft), then kept in the stats store at
   rooms/ST0S/tft/<matchId> so everyone sees them without pulling again. Riot gives damage to players per game,
   but not damage per unit. */
const DB="https://summoner-s-roulette-default-rtdb.firebaseio.com",STORE=DB+"/rooms/"+(window.SR_STATS_ROOM||"ST0S")+"/tft";
const DUO=["cody","matt"],DOUBLE_UP=1160;
const QN={1100:"Ranked",1090:"Normal",1130:"Hyper Roll",1160:"Double Up",1150:"Double Up",6000:"Ranked",6100:"Revival",1210:"Choncc's Treasure"};
const META="https://tftacademy.com/tierlist/comps";
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const low=s=>String(s||"").toLowerCase();
/* "TFT13_Augment_CyberneticBulk" → "Cybernetic Bulk", "TFT13_Jinx" → "Jinx" */
/* Riot's names look like "TFT13_Jinx", "DA_OceanSong19", "DA_18_Slayer": drop the prefixes and set numbers. */
const pretty=s=>String(s||"").replace(/^(TFT\d*|DA|Set\d+)_/i,"").replace(/^(Augment|Item)_/i,"").replace(/^\d+_/,"").replace(/\d+$/,"").replace(/_/g," ").replace(/([a-z])([A-Z][a-z])/g,"$1 $2").replace(/\s+/g," ").trim();
/* A champion's own one-unit trait isn't a real comp trait. */
const realTrait=t=>!/unique/i.test(t[0]);
const ord=n=>n+(n===1?"st":n===2?"nd":n===3?"rd":"th");
const pct=(a,b)=>b?Math.round(a/b*100)+"%":"–";
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;

const sec=document.createElement("section");sec.className="panel sr-tft";sec.dataset.screen="tft";
const wrap=document.querySelector(".wrap");if(!wrap)return;const foot=wrap.querySelector(".footer");if(foot)foot.insertAdjacentElement("beforebegin",sec);else wrap.appendChild(sec);
const body=document.createElement("div"),meta=document.createElement("div");meta.className="tf-meta";sec.append(meta,body);
/* The meta page is put in once, the first time the tab opens, so refreshing stats never reloads it. */
function drawMeta(){if(meta._on)return;meta._on=true;
 meta.innerHTML='<h3 style="margin-top:4px">📈 The meta (TFT Academy)</h3><p class="tf-note">For the tier list fans. If it doesn\'t show below, open it here:</p>'+
  '<a class="btn small" href="'+META+'" target="_blank" rel="noopener">Open TFT Academy ↗</a><iframe src="'+META+'" loading="lazy" title="TFT Academy tier list"></iframe>';}
const st=document.createElement("style");st.textContent=`
.sr-tft h3{margin:16px 0 8px;font:800 1rem system-ui;color:#f1d99a}
.tf-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.tf-top small{color:#9fb0c4}
.tf-sum{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}
.tf-sum div{padding:8px 4px;border-radius:10px;background:#0b1421;border:1px solid #22344b;text-align:center}
.tf-sum b{display:block;font:900 1.2rem system-ui;color:#f1d99a}.tf-sum small{color:#9fb0c4;font:700 .68rem system-ui}
.tf-me{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tf-card{padding:10px;border-radius:12px;background:#0d1828;border:1px solid #22344b;font:600 .82rem system-ui;color:#c9d6e6}
.tf-card b{color:#f1d99a}.tf-card p{margin:4px 0}
.tf-g{padding:9px 10px;border-radius:12px;background:#0d1828;border:1px solid #22344b;margin-bottom:6px;font:600 .8rem system-ui;color:#c9d6e6}
.tf-g.win{border-color:#c8aa6e;background:#221c0e}
.tf-g .h{display:flex;justify-content:space-between;gap:6px;margin-bottom:4px}.tf-g .h b{color:#f1d99a}.tf-g .h small{color:#9fb0c4}
.tf-p{margin-top:3px}.tf-p small{color:#9fb0c4}
.tf-meta iframe{width:100%;height:70vh;border:1px solid #22344b;border-radius:12px;background:#fff}
.tf-note{color:#9fb0c4;font:600 .8rem system-ui}`;
document.head.appendChild(st);

let games=null,busy=false,msg="",shown=12,open=false;
async function load(){
 try{const r=await fetch(STORE+".json");const d=r.ok?await r.json():null;games=Object.values(d||{}).sort((a,b)=>(b.end||0)-(a.end||0));}
 catch(e){games=games||[];msg="Couldn't load saved games.";}
 draw();
}
/* Keep only what the tab shows: Cody and Matt's rows, and whether they were partners. */
function compact(g,ids){
 const us={};
 for(const id of DUO){const p=g.players.find(x=>low(x.riotId)===low(ids[id]));if(p)us[id]={place:p.place,dmg:p.dmg,level:p.level,elim:p.elim,round:p.round,gold:p.gold,partner:p.partner,augments:p.augments,traits:p.traits,units:p.units};}
 const a=us[DUO[0]],b=us[DUO[1]],duo=!!(a&&b&&((a.partner&&a.partner===b.partner)||(!a.partner&&g.queue===DOUBLE_UP)));
 return {matchId:g.matchId,end:g.end,seconds:g.seconds,queue:g.queue,set:g.set,type:g.type,us,duo};
}
async function refresh(){
 const L=window.srLive;if(busy||!L||!L.proxy)return;
 busy=true;msg="Pulling your games from Riot…";draw();
 let added=0,worker=true,denied=false;const have=new Set((games||[]).map(g=>g.matchId));
 for(const id of DUO){
  const rid=L.riotIds[id];if(!rid)continue;
  let d;
  try{const r=await fetch(L.proxy+"/tft?riotId="+encodeURIComponent(rid)+"&count=20");d=await r.json();
   if(d&&/Unknown path/i.test(d.error||"")){worker=false;break;}if(d&&/40[13]/.test(d.error||"")){denied=true;break;}if(!r.ok||d.error)continue;}catch(e){continue;}
  for(const g of d.games||[]){
   if(!g||have.has(g.matchId))continue;
   const rec=compact(g,L.riotIds);if(!Object.keys(rec.us).length)continue;
   try{const r=await fetch(STORE+"/"+encodeURIComponent(g.matchId)+".json",{method:"PUT",body:JSON.stringify(rec)});if(r.ok){have.add(g.matchId);added++;}}catch(e){}
  }
 }
 busy=false;
 msg=denied?"Riot didn't allow the key to read TFT. Add a TFT key in Cloudflare (worker → Settings → Variables and Secrets → TFT_KEY), then tap Refresh.":!worker?"The Riot worker needs its TFT update. Redeploy it from a computer, then tap Refresh again.":added?"Added "+added+" new game"+(added===1?"":"s")+".":"No new games.";
 await load();
}

/* Riot ranks Double Up players 1-8; a team's place is its better player's, halved (1-2 → 1st … 7-8 → 4th). */
const teamPlace=g=>{const ps=Object.values(g.us).map(p=>p.place);return g.duo?Math.ceil(Math.min(...ps)/2):Math.min(...ps);};
function top(list,n){const c={};list.forEach(x=>{c[x]=(c[x]||0)+1;});return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,n);}
function carries(p){return (p.units||[]).slice().sort((a,b)=>(b[2]||[]).length-(a[2]||[]).length||b[1]-a[1]).slice(0,2).map(u=>pretty(u[0])+(u[1]>1?" "+"⭐".repeat(Math.min(3,u[1])):""));}
function bigTraits(p){return (p.traits||[]).filter(realTrait).sort((a,b)=>(b[2]||0)-(a[2]||0)||b[1]-a[1]).slice(0,2).map(t=>t[1]+" "+pretty(t[0]));}
/* own: show each person's own placement (solo games only: in Double Up the 1-8 split inside a team isn't real). */
function playerCard(id,list,own){
 const ps=list.map(g=>g.us[id]).filter(Boolean);if(!ps.length)return "";
 const dmg=ps.map(p=>p.dmg||0),aug=top(ps.flatMap(p=>p.augments||[]),3),tr=top(ps.flatMap(p=>(p.traits||[]).filter(t=>realTrait(t)&&(t[2]||0)>=2).map(t=>t[0])),3);
 /* Riot sends 0 damage and 0 knockouts for everyone now, so those only show if they ever come back. */
 const hasDmg=dmg.some(x=>x>0),ko=ps.reduce((s,p)=>s+(p.elim||0),0),pl=ps.map(p=>p.place||0);
 return '<div class="tf-card"><b>'+esc(nameOf(id))+'</b>'+
  (hasDmg?'<p>💥 <b>'+Math.round(avg(dmg))+'</b> damage to players a game · best <b>'+Math.max(...dmg)+'</b></p>':'')+
  (own?'<p>🎯 Placement '+avg(pl).toFixed(1)+' avg · best '+ord(Math.min(...pl))+'</p>':'')+
  '<p>⬆️ Level '+avg(ps.map(p=>p.level||0)).toFixed(1)+(ko?' · ☠️ '+ko+' knockouts':'')+'</p>'+
  (tr.length?'<p>🧩 '+tr.map(([t,n])=>esc(pretty(t))+' ×'+n).join(", ")+'</p>':'')+
  (aug.length?'<p>✨ '+aug.map(([t,n])=>esc(pretty(t))+(n>1?' ×'+n:'')).join(", ")+'</p>':'')+'</div>';
}
function gameRow(g){
 const tp=teamPlace(g),dt=g.end?new Date(g.end).toLocaleDateString(undefined,{month:"short",day:"numeric"}):"";
 return '<div class="tf-g'+(tp===1?' win':'')+'"><div class="h"><b>'+(tp===1?'🏆 ':'')+ord(tp)+(g.duo?' as a team':'')+'</b><small>'+esc(QN[g.queue]||"TFT")+' · '+dt+(g.seconds?' · '+Math.round(g.seconds/60)+'m':'')+'</small></div>'+
  Object.entries(g.us).map(([id,p])=>'<div class="tf-p"><b>'+esc(nameOf(id))+'</b> '+(g.duo?'':ord(p.place)+' · ')+(p.dmg?'💥 '+p.dmg+' · ':'')+'Lv '+(p.level||"?")+
   '<br><small>'+esc(bigTraits(p).join(" · "))+(carries(p).length?' — '+esc(carries(p).join(", ")):'')+'</small></div>').join("")+'</div>';
}
function draw(){
 let h='<div class="tf-top" style="margin-top:14px;padding-top:12px;border-top:1px solid #22344b"><div><h3 style="margin:0">🐧 Our Double Up stats</h3><small>'+esc(nameOf(DUO[0]))+' &amp; '+esc(nameOf(DUO[1]))+'</small></div>'+
  '<button class="btn secondary small" type="button" data-tft="toggle">'+(open?'Hide ▲':'Show stats ▼')+'</button></div>';
 /* Folded up by default so the meta is what you see first. */
 if(!open){if(body._h!==h){body._h=h;body.innerHTML=h;}return;}
 h+='<div class="tf-top" style="margin-top:8px"><span></span><button class="btn small" type="button" data-tft="refresh"'+(busy?' disabled':'')+'>'+(busy?'⏳ Pulling…':'🔄 Refresh')+'</button></div>'+(msg?'<p class="tf-note">'+esc(msg)+'</p>':'');
 if(games===null)h+='<p class="tf-note">Loading…</p>';
 else if(!games.length)h+='<p class="tf-note">No games saved yet. Tap 🔄 Refresh after you play.</p>';
 else{
  const duo=games.filter(g=>g.duo),solo=games.filter(g=>!g.duo);
  if(duo.length){const tp=duo.map(teamPlace);
   h+='<div class="tf-sum"><div><b>'+duo.length+'</b><small>games</small></div><div><b>'+avg(tp).toFixed(1)+'</b><small>avg place</small></div><div><b>'+tp.filter(x=>x===1).length+'</b><small>wins</small></div><div><b>'+pct(tp.filter(x=>x<=2).length,tp.length)+'</b><small>top 2</small></div></div>'+
    '<h3>Each of you</h3><div class="tf-me">'+DUO.map(id=>playerCard(id,duo)).join("")+'</div>';}
  if(solo.length)h+='<h3>Solo games</h3><div class="tf-me">'+DUO.map(id=>playerCard(id,solo.filter(g=>g.us[id]),true)).join("")+'</div>';
  h+='<h3>Recent games</h3>'+games.slice(0,shown).map(gameRow).join("")+(games.length>shown?'<button class="btn secondary small" type="button" data-tft="more">Show more</button>':'');
 }
 if(body._h!==h){body._h=h;body.innerHTML=h;}
}
sec.addEventListener("click",e=>{const b=e.target.closest("[data-tft]");if(!b)return;if(b.dataset.tft==="refresh")refresh();if(b.dataset.tft==="more"){shown+=12;draw();}if(b.dataset.tft==="toggle"){open=!open;draw();}});
/* Load the saved games (and the meta page) the first time the tab is opened. */
let loaded=false;
new MutationObserver(()=>{if(document.body.dataset.tab==="tft"){drawMeta();if(!loaded){loaded=true;load();}else draw();}}).observe(document.body,{attributes:true,attributeFilter:["data-tab"]});
draw();
})();
