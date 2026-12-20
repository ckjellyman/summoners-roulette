(function(){
/* 🧭 Champ Helper: type a champion (yours or the enemy's) and a lane.
     🛡️ Counter it      the picks that do best against them in that lane
     ✅ Good against     who they beat, so you know what not to pick into
     🤝 Best lane partner (bot and support only, once duo data is in SR_DUO)
   Your own 🎯 Mains are marked ⭐ so you can see a counter you actually play (top 8 per lane).
   Data: counters.js (SR_COUNTER) and, when present, duos.js (SR_DUO), lolalytics snapshots. */
const DATA=window.SR_COUNTER;if(!DATA)return;
const LANES=[["top","Top"],["jungle","Jungle"],["middle","Mid"],["bottom","Bot"],["support","Support"]];
const TOP_LANE={top:"top",jungle:"jungle",middle:"mid",bottom:"adc",support:"support"};
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const champs=()=>Object.values((typeof riotAssets!=="undefined"&&riotAssets.champions)||{});
const byKey=k=>champs().find(c=>c.key===String(k));
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z]/g,"");
const img=c=>'https://ddragon.leagueoflegends.com/cdn/'+((typeof riotAssets!=="undefined"&&riotAssets.version)||"16.24.1")+'/img/champion/'+c.id+'.png';

const st=document.createElement("style");st.textContent=`
.ch-card{width:min(100%,640px)!important;text-align:left}
.ch-card h2,.ch-card .mg-kicker{text-align:center}
.ch-search{display:flex;gap:6px;margin:8px 0}
.ch-search input{flex:1;min-width:0;padding:10px 12px;border-radius:8px;border:1px solid #8e7547;background:#0b1421;color:#f0e6d2;font:700 1rem system-ui}
.ch-lanes{display:flex;gap:5px;flex-wrap:wrap;margin:4px 0 10px}
.ch-lanes button{border:1px solid #45566d;background:#0b1421;color:#f0e6d2;border-radius:99px;padding:6px 12px;font:700 .85rem system-ui;cursor:pointer}
.ch-lanes button.on{border-color:#c8aa6e;background:#1d2a3d;color:#f1d99a}
.ch-lanes button[disabled]{opacity:.35;cursor:default}
.ch-head{display:flex;align-items:center;gap:10px;margin:6px 0}
.ch-head img{width:48px;height:48px;border-radius:8px;border:1px solid #c8aa6e}
.ch-head small{display:block;color:#a09b8c}
.ch-sec h4{margin:12px 0 6px;color:#c8aa6e;font:800 .75rem system-ui;letter-spacing:.08em;text-transform:uppercase}
.ch-sec p.tip{margin:-2px 0 6px;color:#a09b8c;font-size:.78rem}
.ch-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}
.ch-pick{display:flex;align-items:center;gap:7px;padding:5px 7px;border:1px solid #2f4258;border-radius:8px;background:#0f1c2c;cursor:pointer;color:#f0e6d2;font:inherit;text-align:left}
.ch-pick:hover{border-color:#8e7547}
.ch-pick img{width:34px;height:34px;border-radius:6px}
.ch-pick b{display:block;font-size:.85rem;line-height:1.15}
.ch-pick small{color:#a09b8c;font-size:.72rem}
.ch-pick.mine{border-color:#c8aa6e;box-shadow:0 0 8px #c8aa6e44}
.ch-good{color:#6fdc8c}.ch-bad{color:#ff7b7b}
.ch-empty{color:#a09b8c;font-size:.85rem;margin:8px 0}
.ch-src{color:#6f6b60;font-size:.72rem;margin-top:10px;text-align:center}`;
document.head.appendChild(st);

let ov=null,cur=null,lane=null;
function myMains(){
 const t=window.SR_TOP&&typeof currentPlayer!=="undefined"&&window.SR_TOP[currentPlayer];if(!t)return new Set();
 return new Set(Object.values(t).flat().map(x=>norm(x[0])));
}
function find(q){
 const n=norm(q);if(!n)return null;
 const all=champs().filter(c=>DATA.c[c.key]);
 return all.find(c=>norm(c.name)===n)||all.find(c=>norm(c.id)===n)||all.find(c=>norm(c.name).startsWith(n))||all.find(c=>norm(c.name).includes(n))||null;
}
function bestLane(c){const d=DATA.c[c.key]||{};return Object.keys(d).sort((a,b)=>(d[b].share||0)-(d[a].share||0))[0]||null;}
/* Bot lists only show real ADCs (Marksmen, plus Nilah and Yasuo). Bot-lane mages like Swain, Veigar and Ziggs
   top every list on win rate, so they're left out (also filtered when counters.js/duos.js were built). */
const botMage=c=>!((c.tags||[]).includes("Marksman")||c.name==="Nilah"||c.name==="Yasuo");
function noBotMages(rows){return (rows||[]).filter(([k])=>{const c=byKey(k);return c&&!botMage(c);});}
/* label(wr) -> [shown %, text, good?] */
function list(rows,mine,label){
 if(!rows||!rows.length)return '<div class="ch-empty">Not enough games to say.</div>';
 return '<div class="ch-list">'+rows.map(([k,wr,n])=>{const c=byKey(k);if(!c)return "";
  const [v,t,good]=label(wr),isMine=mine.has(norm(c.name));
  return '<button type="button" class="ch-pick'+(isMine?' mine':'')+'" data-go="'+esc(c.name)+'"><img alt="" src="'+img(c)+'"><span><b>'+(isMine?'⭐ ':'')+esc(c.name)+'</b><small class="'+(good?'ch-good':'ch-bad')+'">'+v.toFixed(1)+'% '+esc(t)+'</small> <small>· '+(n>=1000?(n/1000).toFixed(n>=10000?0:1)+'k':n)+' games</small></span></button>';}).join("")+'</div>';
}
function body(){
 if(!cur)return '<div class="ch-empty">Type a champion: the enemy you\'re laning against, or the one you want to play.</div>';
 const d=DATA.c[cur.key]||{},L=d[lane],mine=myMains(),name=esc(cur.name),laneName=(LANES.find(x=>x[0]===lane)||[,""])[1];
 let h='<div class="ch-lanes">'+LANES.map(([k,t])=>'<button type="button" data-lane="'+k+'" class="'+(k===lane?'on':'')+'"'+(d[k]?'':' disabled')+'>'+t+'</button>').join("")+'</div>';
 if(!L)return h+'<div class="ch-empty">No data for '+name+' in that lane.</div>';
 const bot=lane==="bottom",B=rows=>bot?noBotMages(rows):rows;
 h+='<div class="ch-head"><img alt="" src="'+img(cur)+'"><div><b>'+name+' · '+laneName+'</b><small>'+L.wr.toFixed(1)+'% win rate · '+(L.share||0).toFixed(0)+'% of their games are '+laneName+'</small></div></div>';
 h+='<div class="ch-sec"><h4>🛡️ Counter '+name+'</h4><p class="tip">Best picks into '+name+' '+laneName+'. ⭐ = one of your mains. Tap a champ to look them up.</p>'+list(B(L.weak),mine,wr=>[100-wr,"win vs "+cur.name,100-wr>=50])+'</div>';
 h+='<div class="ch-sec"><h4>✅ '+name+' is good against</h4><p class="tip">'+name+'\'s win rate into these. Avoid picking these into '+name+'.</p>'+list(B(L.strong),mine,wr=>[wr,"for "+cur.name,false])+'</div>';
 const duo=window.SR_DUO&&window.SR_DUO.c[cur.key]&&window.SR_DUO.c[cur.key][lane];
 if(duo&&(lane==="bottom"||lane==="support")){
  h+='<div class="ch-sec"><h4>🤝 Best '+(lane==="bottom"?"support":"bot laner")+' for '+name+'</h4><p class="tip">Highest win rate when they\'re on the same team.</p>'+list(lane==="support"?noBotMages(duo.best):duo.best,mine,wr=>[wr,"together",wr>=50])+'</div>';
  if(duo.common)h+='<div class="ch-sec"><h4>👥 Most played with '+name+'</h4><p class="tip">The '+(lane==="bottom"?"supports":"bot laners")+' people pick most with them, for more variety.</p>'+list(lane==="support"?noBotMages(duo.common):duo.common,mine,wr=>[wr,"together",wr>=50])+'</div>';
 }
 return h;
}
function draw(){
 if(!ov)return;
 ov.querySelector(".ch-body").innerHTML=body();
}
function show(c,l){cur=c;lane=c?(l&&DATA.c[c.key][l]?l:bestLane(c)):null;const i=ov&&ov.querySelector("#chQ");if(i&&c)i.value=c.name;draw();}
function open(name,l){
 if(ov)ov.remove();
 ov=document.createElement("div");ov.className="mg-overlay";
 const opts=champs().filter(c=>DATA.c[c.key]).map(c=>c.name).sort();
 ov.innerHTML='<div class="mg-card ch-card"><div class="mg-kicker">🧭 Champ Helper</div><h2>Counters &amp; duos</h2>'+
  '<div class="ch-search"><input id="chQ" list="chList" placeholder="Champion, e.g. Ashe" autocomplete="off"><datalist id="chList">'+opts.map(n=>'<option value="'+esc(n)+'">').join("")+'</datalist></div>'+
  '<div class="ch-body"></div><p class="ch-src">lolalytics · all ranks · patch '+esc(DATA.patch)+'</p><div class="mg-row"><button class="btn" data-x type="button">Close</button></div></div>';
 document.body.appendChild(ov);
 const q=ov.querySelector("#chQ");
 q.addEventListener("input",()=>{const c=find(q.value);if(c&&norm(c.name)===norm(q.value))show(c);});
 q.addEventListener("keydown",e=>{if(e.key==="Enter"){const c=find(q.value);if(c)show(c);}});
 ov.addEventListener("click",e=>{
  if(e.target===ov||e.target.closest("[data-x]")){ov.remove();ov=null;return;}
  const ln=e.target.closest("[data-lane]");if(ln&&!ln.disabled){lane=ln.dataset.lane;draw();return;}
  const go=e.target.closest("[data-go]");if(go){const c=find(go.dataset.go);if(c)show(c,lane);ov.querySelector(".mg-card").scrollTop=0;}
 });
 /* Reopening keeps the last champion you looked up. */
 if(name)show(find(name),l);else{show(cur,lane);if(!cur)setTimeout(()=>q.focus(),50);}
}
window.openChampHelper=open;
/* 🧭 Floating button on the right edge: opens the helper over whatever you're doing (the wheel stays as it was). */
st.textContent+=`.ch-fab{position:fixed;right:10px;bottom:86px;z-index:1040;display:flex;align-items:center;gap:7px;padding:11px 16px 11px 12px;border-radius:99px;border:2px solid #f1d99a;background:linear-gradient(180deg,#e7c77d,#b8904a);color:#1a1206;font:900 .95rem system-ui;letter-spacing:.02em;box-shadow:0 6px 18px #000b,0 0 14px #c8aa6e88;cursor:pointer;animation:chPulse 1.6s ease-in-out 1.2s 3}
.ch-fab .ic{font-size:1.35rem;line-height:1}
.ch-fab:hover,.ch-fab:focus-visible{filter:brightness(1.1);transform:translateY(-1px)}
@keyframes chPulse{0%,100%{box-shadow:0 6px 18px #000b,0 0 14px #c8aa6e88}50%{box-shadow:0 6px 18px #000b,0 0 0 8px #f1d99a55,0 0 28px #f1d99a}}
@media(max-width:380px){.ch-fab{font-size:.85rem;padding:9px 13px 9px 10px}}
.ch-fab.mini{padding:11px}.ch-fab.mini .lb{display:none}`;
const fab=document.createElement("button");fab.type="button";fab.className="ch-fab";fab.id="champHelperOpen";fab.setAttribute("aria-label","Champ Helper: counters and duos");
fab.innerHTML='<span class="ic">🧭</span><span class="lb">Counters &amp; Duos</span>';fab.onclick=()=>open();document.body.appendChild(fab);
/* Full label near the top of the page; just the 🧭 once you scroll down, so it doesn't cover Lock In or the bets. */
const fabSize=()=>fab.classList.toggle("mini",scrollY>450&&!fab.classList.contains("in-hl"));
addEventListener("scroll",fabSize,{passive:true});fabSize();
})();
