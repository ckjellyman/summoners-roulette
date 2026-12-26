(function(){
/* 🏆 Rnkd tab: everyone's ranked at a glance, one short row per player. Tap a row to open it.
   - Ranks (Solo/Duo, Flex, and TFT once Riot lets our TFT key through) come from the worker's /ranked.
     The season W/L on each row is Riot's own count, so it's always the whole season.
   - Season KDA and the per-champion record come from every ranked game this season. Each game is fetched
     from Riot once (worker /ids + /m) and saved in the stats store at rooms/ST0S/rk/<player>/<matchId>,
     so the season fills in over a few visits and then only new games are fetched.
   Loads when the tab is first opened, and again only when you tap 🔄. */
const DB="https://summoner-s-roulette-default-rtdb.firebaseio.com",STORE=DB+"/rooms/"+(window.SR_STATS_ROOM||"ST0S")+"/rk";
const BUDGET=60; // games fetched from Riot per visit, across everyone (the Riot key allows ~100 calls per 2 minutes)
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const TIERS={IRON:"#7d6d64",BRONZE:"#a5694b",SILVER:"#9aa8b4",GOLD:"#e0b54f",PLATINUM:"#4fb3a5",EMERALD:"#2fbf71",DIAMOND:"#6d8df0",MASTER:"#b468e0",GRANDMASTER:"#e0504f",CHALLENGER:"#f4d27a"};
const ORDER=["IRON","BRONZE","SILVER","GOLD","PLATINUM","EMERALD","DIAMOND","MASTER","GRANDMASTER","CHALLENGER"],DIV={IV:0,III:1,II:2,I:3};
const score=r=>r?ORDER.indexOf(r.tier)*400+(DIV[r.div]||0)*100+(r.lp||0):-1;
const cap=s=>String(s||"").charAt(0)+String(s||"").slice(1).toLowerCase();
const kda=t=>t.d?((t.k+t.a)/t.d).toFixed(1):(t.k+t.a?"Perfect":"0.0");
const wl=(w,l)=>'<span class="w">'+w+'W</span> <span class="l">'+l+'L</span>';
/* The ranked season starts in early January (Jan 8, 2026). Games from before then belong to last season. */
function seasonStart(){const now=new Date(),y=now.getUTCFullYear(),s=Date.UTC(y,0,8);return Math.floor((now.getTime()>=s?s:Date.UTC(y-1,0,8))/1000);}
/* Champion name and picture from Data Dragon, by Riot's number. */
function champ(key){
 const all=typeof riotAssets!=="undefined"?riotAssets.champions||{}:{};
 const c=all[key]||Object.values(all).find(x=>String(x.key)===String(key));
 return c?{name:c.name,url:ddragonRoot+riotAssets.version+"/img/champion/"+c.image.full}:{name:"Champion "+key,url:""};
}

const sec=document.createElement("section");sec.className="panel sr-rnk";sec.dataset.screen="rnkd";
const wrap=document.querySelector(".wrap");if(!wrap)return;const foot=wrap.querySelector(".footer");if(foot)foot.insertAdjacentElement("beforebegin",sec);else wrap.appendChild(sec);
const st=document.createElement("style");st.textContent=`
.sr-rnk .rk-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.sr-rnk .rk-note{color:#9fb0c4;font:600 .78rem system-ui}
.rk-p{border-radius:12px;background:#0d1828;border:1px solid #22344b;margin-top:8px}
.rk-p.me{border-color:#c8aa6e}
.rk-p>summary{list-style:none;cursor:pointer;padding:9px 10px;display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center}
.rk-p>summary::-webkit-details-marker{display:none}
.rk-p>summary b.n{font:800 .95rem system-ui;color:#f0e6d2}
.rk-p>summary .s{font:700 .76rem system-ui;color:#c9d6e6;text-align:right;white-space:nowrap}
.rk-p>summary .r{grid-column:1/-1;font:700 .74rem system-ui;color:#9fb0c4;display:flex;gap:10px;flex-wrap:wrap}
.rk-p>summary .r i{font-style:normal}
.rk-p>summary b.n:before{content:"▸ ";color:#9fb0c4}.rk-p[open]>summary b.n:before{content:"▾ "}
.rk-p[open]>summary{border-bottom:1px solid #1c2a3d}
.rk-b{padding:8px 10px 10px}
.rk-q{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
.rk-q div{padding:7px 8px;border-radius:10px;background:#0b1421;border:1px solid #1c2a3d;font:600 .78rem system-ui;color:#c9d6e6}
.rk-q small{display:block;color:#9fb0c4;font:700 .66rem system-ui;text-transform:uppercase;letter-spacing:.04em}
.rk-q b{font:900 .95rem system-ui}
.rk-q .none{color:#6f7f93}
.rk-line{margin-top:8px;font:700 .8rem system-ui;color:#c9d6e6}.rk-line small{color:#9fb0c4;font-weight:600}
.rk-c{display:grid;grid-template-columns:26px 1fr auto auto;gap:4px 8px;align-items:center;margin-top:6px;font:700 .76rem system-ui;color:#c9d6e6}
.rk-c img{width:26px;height:26px;border-radius:7px}
.rk-c b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rk-h{margin-top:10px;color:#9fb0c4;font:700 .68rem system-ui;text-transform:uppercase;letter-spacing:.04em}
.sr-rnk .w{color:#2fbf71}.sr-rnk .l{color:#e0504f}
.rk-more>summary{cursor:pointer;color:#9fb0c4;font:700 .74rem system-ui;margin-top:6px}`;
document.head.appendChild(st);

let data={},season={},total={},busy=false,syncing="",at=0,loaded=false;
const opened=new Set();
function q(label,r){
 if(!r)return '<div><small>'+label+'</small><span class="none">Unranked</span></div>';
 const n=r.wins+r.losses,wr=n?Math.round(r.wins/n*100):0,apex=/MASTER|CHALLENGER/.test(r.tier);
 return '<div><small>'+label+'</small><b style="color:'+(TIERS[r.tier]||"#f1d99a")+'">'+esc(cap(r.tier))+(apex?"":" "+esc(r.div))+'</b> '+(r.lp||0)+' LP<br>'+wl(r.wins,r.losses)+' · '+wr+'%</div>';
}
const short=(label,r)=>r?'<i>'+label+' <b style="color:'+(TIERS[r.tier]||"#f1d99a")+'">'+esc(cap(r.tier))+(/MASTER|CHALLENGER/.test(r.tier)?"":" "+esc(r.div))+'</b></i>':'';
function champRows(list){
 return '<div class="rk-c">'+list.map(r=>{const ch=champ(r.c);
  return (ch.url?'<img src="'+ch.url+'" alt="">':'<span></span>')+'<b>'+esc(ch.name)+'</b><span>'+wl(r.w,r.g-r.w)+'</span><span>'+kda(r)+' KDA</span>';}).join("")+'</div>';
}
function seasonBlock(id){
 const games=Object.values(season[id]||{}).sort((a,b)=>b.e-a.e),all=total[id];
 if(!games.length)return all===0?'<p class="rk-note">No ranked games this season.</p>':(syncing===id?'<p class="rk-note">Loading this season\'s games…</p>':"");
 const sum=g=>g.reduce((t,x)=>(t.g++,t.w+=x.w,t.k+=x.k,t.d+=x.d,t.a+=x.a,t),{g:0,w:0,k:0,d:0,a:0});
 const S=sum(games),last=sum(games.slice(0,10)),by={};
 for(const x of games){const e=by[x.c]||(by[x.c]={c:x.c,g:0,w:0,k:0,d:0,a:0});e.g++;e.w+=x.w;e.k+=x.k;e.d+=x.d;e.a+=x.a;}
 const rows=Object.values(by).sort((a,b)=>b.g-a.g||b.w-a.w);
 return '<div class="rk-line">Season: '+wl(S.w,S.g-S.w)+' · '+kda(S)+' KDA'+(all>S.g?' <small>('+S.g+' of '+all+' games loaded, more next visit)</small>':'')+'</div>'+
  '<div class="rk-line">Last '+last.g+': '+wl(last.w,last.g-last.w)+' · '+kda(last)+' KDA</div>'+
  '<div class="rk-h">Season by champion</div>'+champRows(rows.slice(0,5))+
  (rows.length>5?'<details class="rk-more"><summary>All '+rows.length+' champions</summary>'+champRows(rows.slice(5))+'</details>':'');
}
function draw(){
 const L=window.srLive,ids=L?Object.keys(L.riotIds):[],me=typeof currentPlayer!=="undefined"?currentPlayer:"";
 const anyTft=ids.some(id=>data[id]&&data[id].tftOk);
 const sorted=ids.slice().sort((a,b)=>score((data[b]||{}).solo)-score((data[a]||{}).solo)||score((data[b]||{}).flex)-score((data[a]||{}).flex));
 sec.innerHTML='<div class="rk-top"><h3 style="margin:0">🏆 Ranked</h3><button type="button" class="btn small secondary" data-rk="go"'+(busy||syncing?" disabled":"")+'>'+(busy||syncing?"Loading…":"🔄 Refresh")+'</button></div>'+
  '<small class="rk-note">'+(at?'Updated '+new Date(at).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})+'. ':'')+'Tap a name for season stats.</small>'+
  sorted.map(id=>{const d=data[id]||{};
   const w=(d.solo?d.solo.wins:0)+(d.flex?d.flex.wins:0),l=(d.solo?d.solo.losses:0)+(d.flex?d.flex.losses:0);
   const head='<summary><b class="n">'+esc(nameOf(id))+'</b><span class="s">'+(d.solo||d.flex?wl(w,l):data[id]?'<span class="rk-note">Unranked</span>':'')+'</span>'+
    '<span class="r">'+(short("Solo",d.solo)+short("Flex",d.flex)+(d.tftOk?short("TFT",d.tft)+short("Double Up",d.doubleUp):"")||(d.error?esc(d.error):busy?"Loading…":""))+'</span></summary>';
   const body=d.error?'':'<div class="rk-b"><div class="rk-q">'+q("Solo/Duo",d.solo)+q("Flex",d.flex)+(d.tftOk?q("TFT",d.tft)+q("Double Up",d.doubleUp):"")+'</div>'+seasonBlock(id)+'</div>';
   return '<details class="rk-p'+(id===me?" me":"")+'" data-p="'+id+'"'+(opened.has(id)?" open":"")+'>'+head+body+'</details>';}).join("")+
  (loaded&&!anyTft?'<p class="rk-note">TFT ranks show up here once Riot approves our TFT key.</p>':'');
}
/* Fetch this season's ranked games we don't have yet, newest first, and save each one. */
async function sync(id,budget){
 const L=window.srLive,d=data[id];if(!d||!d.puuid)return 0;
 const have=season[id]||(season[id]={});let ids=[];
 for(let start=0;start<1000;start+=100){
  const r=await fetch(L.proxy+"/ids?puuid="+encodeURIComponent(d.puuid)+"&startTime="+seasonStart()+"&start="+start);if(!r.ok)break;
  const page=(await r.json()).ids||[];ids=ids.concat(page);if(page.length<100)break;
 }
 total[id]=ids.length;
 let used=0;
 for(const mid of ids){
  if(have[mid])continue;if(used>=budget)break;used++;
  try{const r=await fetch(L.proxy+"/m?id="+encodeURIComponent(mid));if(!r.ok){if(r.status===404)continue;break;}
   const m=await r.json(),p=m.p&&m.p[d.puuid];if(!p||(m.queue!==420&&m.queue!==440))continue;
   const rec={c:p.champId,w:p.win?1:0,k:p.k,d:p.d,a:p.a,q:m.queue,e:m.end};have[mid]=rec;
   fetch(STORE+"/"+id+"/"+mid+".json",{method:"PUT",body:JSON.stringify(rec)}).catch(()=>{});
   if(used%5===0)draw();
  }catch(e){break;}
 }
 return used;
}
async function load(){
 const L=window.srLive;if(busy||syncing||!L||!L.proxy)return;
 busy=true;draw();
 try{const r=await fetch(STORE+".json");season=(r.ok&&await r.json())||{};}catch(e){}
 await Promise.all(Object.entries(L.riotIds).map(async([id,rid])=>{
  try{const r=await fetch(L.proxy+"/ranked?riotId="+encodeURIComponent(rid));const d=await r.json();
   data[id]=r.ok?d:{error:d&&d.error||"Riot didn't answer"};}
  catch(e){data[id]={error:"Couldn't reach Riot"};}
 }));
 busy=false;loaded=true;at=Date.now();draw();
 /* Then season games, one player at a time so Riot doesn't rate-limit us. */
 let budget=BUDGET;
 for(const id of Object.keys(L.riotIds)){syncing=id;draw();try{budget-=await sync(id,budget);}catch(e){}}
 syncing="";draw();
}
sec.addEventListener("click",e=>{if(e.target.closest('[data-rk="go"]'))load();});
sec.addEventListener("toggle",e=>{const p=e.target.closest&&e.target.closest(".rk-p");if(!p||e.target!==p)return;if(p.open)opened.add(p.dataset.p);else opened.delete(p.dataset.p);},true);
/* Load the first time the tab opens. Opening it again doesn't reload; tap 🔄 for that. */
const onTab=()=>{if(document.body.dataset.tab==="rnkd"&&!loaded&&!busy)load();};
new MutationObserver(onTab).observe(document.body,{attributes:true,attributeFilter:["data-tab"]});
draw();onTab();
})();
