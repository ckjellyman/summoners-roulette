(function(){
/* 🏆 Rnkd tab: everyone's ranked at a glance. League Solo/Duo and Flex, plus TFT ranked and Double Up
   when Riot lets our TFT key through. Loaded from the worker (/ranked) when you open the tab, and again
   only when you tap 🔄. The worker caches each player for 10 minutes.
   Each card shows their top 3 mastery champions, and 📊 Ranked champions breaks down their last 15 ranked games by champion. */
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const TIERS={IRON:"#7d6d64",BRONZE:"#a5694b",SILVER:"#9aa8b4",GOLD:"#e0b54f",PLATINUM:"#4fb3a5",EMERALD:"#2fbf71",DIAMOND:"#6d8df0",MASTER:"#b468e0",GRANDMASTER:"#e0504f",CHALLENGER:"#f4d27a"};
const ORDER=["IRON","BRONZE","SILVER","GOLD","PLATINUM","EMERALD","DIAMOND","MASTER","GRANDMASTER","CHALLENGER"],DIV={IV:0,III:1,II:2,I:3};
const score=r=>r?ORDER.indexOf(r.tier)*400+(DIV[r.div]||0)*100+(r.lp||0):-1;
/* Champion name and picture from Data Dragon, by Riot's number (mastery) or by name (match history). */
function champ(key){
 const all=typeof riotAssets!=="undefined"?riotAssets.champions||{}:{},k=String(key).toLowerCase();
 const c=all[key]||Object.values(all).find(x=>String(x.key)===String(key)||x.id.toLowerCase()===k);
 return c?{name:c.name,url:ddragonRoot+riotAssets.version+"/img/champion/"+c.image.full}:{name:String(key),url:""};
}
const pts=n=>n>=1e6?(n/1e6).toFixed(1)+"M":n>=1e3?Math.round(n/1e3)+"k":String(n);
const cap=s=>String(s||"").charAt(0)+String(s||"").slice(1).toLowerCase();

const sec=document.createElement("section");sec.className="panel sr-rnk";sec.dataset.screen="rnkd";
const wrap=document.querySelector(".wrap");if(!wrap)return;const foot=wrap.querySelector(".footer");if(foot)foot.insertAdjacentElement("beforebegin",sec);else wrap.appendChild(sec);
const st=document.createElement("style");st.textContent=`
.sr-rnk .rk-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.sr-rnk .rk-top small,.sr-rnk .rk-note{color:#9fb0c4;font:600 .8rem system-ui}
.rk-p{padding:10px;border-radius:12px;background:#0d1828;border:1px solid #22344b;margin-top:8px}
.rk-p.me{border-color:#c8aa6e}
.rk-p h4{margin:0 0 6px;font:800 .95rem system-ui;color:#f0e6d2}
.rk-q{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
.rk-q div{padding:7px 8px;border-radius:10px;background:#0b1421;border:1px solid #1c2a3d;font:600 .78rem system-ui;color:#c9d6e6}
.rk-q small{display:block;color:#9fb0c4;font:700 .66rem system-ui;text-transform:uppercase;letter-spacing:.04em}
.rk-q b{font:900 .95rem system-ui}
.rk-q .none{color:#6f7f93}
.rk-m{display:flex;gap:6px;margin-top:8px}
.rk-m span{flex:1;display:flex;align-items:center;gap:6px;padding:5px 6px;border-radius:10px;background:#0b1421;border:1px solid #1c2a3d;font:700 .72rem system-ui;color:#c9d6e6;min-width:0}
.rk-m img,.rk-c img{width:28px;height:28px;border-radius:7px;flex:none}
.rk-m small{display:block;color:#9fb0c4;font:600 .64rem system-ui}
.rk-m b,.rk-c b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.rk-cbtn{margin-top:8px;width:100%}
.rk-c{display:grid;grid-template-columns:28px 1fr auto auto;gap:4px 8px;align-items:center;margin-top:8px;font:700 .76rem system-ui;color:#c9d6e6}
.rk-c .h{grid-column:1/-1;color:#9fb0c4;font:700 .68rem system-ui;text-transform:uppercase;letter-spacing:.04em}
.rk-c .w{color:#2fbf71}.rk-c .l{color:#e0504f}`;
document.head.appendChild(st);

let data={},busy=false,at=0,loaded=false;
function q(label,r){
 if(!r)return '<div><small>'+label+'</small><span class="none">Unranked</span></div>';
 const n=r.wins+r.losses,wr=n?Math.round(r.wins/n*100):0,apex=/MASTER|CHALLENGER/.test(r.tier);
 return '<div><small>'+label+'</small><b style="color:'+(TIERS[r.tier]||"#f1d99a")+'">'+esc(cap(r.tier))+(apex?"":" "+esc(r.div))+'</b> '+(r.lp||0)+' LP<br>'+
  r.wins+'W '+r.losses+'L · '+wr+'%</div>';
}
function mastery(list){
 if(!list||!list.length)return "";
 return '<div class="rk-m">'+list.map(m=>{const c=champ(m.id);
  return '<span>'+(c.url?'<img src="'+c.url+'" alt="">':'')+'<span style="display:block;padding:0;border:0;background:none;min-width:0"><b>'+esc(c.name)+'</b><small>M'+m.level+' · '+pts(m.points)+'</small></span></span>';}).join("")+'</div>';
}
/* 📊 Per-champion record from their last ranked games (Solo/Duo + Flex), only when someone taps the button. */
const champs={};
function champStats(id){
 const c=champs[id];
 if(!c)return '<button type="button" class="btn small secondary rk-cbtn" data-rkc="'+id+'">📊 Ranked champions</button>';
 if(c.busy)return '<p class="rk-note">Loading ranked games…</p>';
 if(c.error)return '<p class="rk-note">'+esc(c.error)+'</p>';
 if(!c.rows.length)return '<p class="rk-note">No ranked games lately.</p>';
 return '<div class="rk-c"><span class="h">Last '+c.n+' ranked games</span>'+c.rows.map(r=>{const ch=champ(r.c),kda=r.d?((r.k+r.a)/r.d).toFixed(1):"Perfect";
  return (ch.url?'<img src="'+ch.url+'" alt="">':'<span></span>')+'<b>'+esc(ch.name)+'</b><span><span class="w">'+r.w+'W</span> <span class="l">'+(r.g-r.w)+'L</span></span><span>'+kda+' KDA</span>';}).join("")+'</div>';
}
async function loadChamps(id){
 const L=window.srLive,rid=L&&L.riotIds[id];if(!rid)return;
 champs[id]={busy:true};draw();
 try{
  const r=await fetch(L.proxy+"/games?type=ranked&count=15&riotId="+encodeURIComponent(rid)),d=await r.json();
  if(!r.ok)throw new Error(d&&d.error||"Riot didn't answer");
  const by={},games=(d.games||[]).filter(g=>g.queue===420||g.queue===440);
  for(const g of games){const p=g.players.find(x=>x.riotId.toLowerCase()===rid.toLowerCase());if(!p)continue;
   const e=by[p.champion]||(by[p.champion]={c:p.champion,g:0,w:0,k:0,d:0,a:0});e.g++;if(p.win)e.w++;e.k+=p.k;e.d+=p.d;e.a+=p.a;}
  champs[id]={n:games.length,rows:Object.values(by).sort((a,b)=>b.g-a.g||b.w-a.w).slice(0,5)};
 }catch(e){champs[id]={error:"Couldn't load ranked games ("+(e.message||"no connection")+"). Try again in a minute."};delete champs[id].busy;setTimeout(()=>{if(champs[id]&&champs[id].error){delete champs[id];draw();}},60000);}
 draw();
}
function draw(){
 const L=window.srLive,ids=L?Object.keys(L.riotIds):[],me=typeof currentPlayer!=="undefined"?currentPlayer:"";
 const anyTft=ids.some(id=>data[id]&&data[id].tftOk);
 const sorted=ids.slice().sort((a,b)=>score((data[b]||{}).solo)-score((data[a]||{}).solo));
 sec.innerHTML='<div class="rk-top"><h3 style="margin:0">🏆 Ranked</h3><button type="button" class="btn small secondary" data-rk="go"'+(busy?" disabled":"")+'>'+(busy?"Loading…":"🔄 Refresh")+'</button></div>'+
  (at?'<small class="rk-note">Updated '+new Date(at).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})+'</small>':'')+
  sorted.map(id=>{const d=data[id];
   const body=!d?'<span class="rk-note">'+(busy?"Loading…":"Not loaded")+'</span>':d.error?'<span class="rk-note">'+esc(d.error)+'</span>':
    '<div class="rk-q">'+q("Solo/Duo",d.solo)+q("Flex",d.flex)+(d.tftOk?q("TFT",d.tft)+q("Double Up",d.doubleUp):"")+'</div>'+
    mastery(d.mastery)+champStats(id);
   return '<div class="rk-p'+(id===me?" me":"")+'"><h4>'+esc(nameOf(id))+'</h4>'+body+'</div>';}).join("")+
  (loaded&&!anyTft?'<p class="rk-note">TFT ranks show up here once Riot approves our TFT key.</p>':'');
}
async function load(){
 const L=window.srLive;if(busy||!L||!L.proxy)return;
 busy=true;draw();
 await Promise.all(Object.entries(L.riotIds).map(async([id,rid])=>{
  try{const r=await fetch(L.proxy+"/ranked?riotId="+encodeURIComponent(rid));const d=await r.json();
   data[id]=r.ok?d:{error:d&&d.error||"Riot didn't answer"};}
  catch(e){data[id]={error:"Couldn't reach Riot"};}
 }));
 busy=false;loaded=true;at=Date.now();draw();
}
sec.addEventListener("click",e=>{if(e.target.closest('[data-rk="go"]'))load();const c=e.target.closest("[data-rkc]");if(c)loadChamps(c.dataset.rkc);});
/* Load the first time the tab opens. Opening it again doesn't reload; tap 🔄 for that. */
const onTab=()=>{if(document.body.dataset.tab==="rnkd"&&!loaded&&!busy)load();};
new MutationObserver(onTab).observe(document.body,{attributes:true,attributeFilter:["data-tab"]});
draw();onTab();
})();
