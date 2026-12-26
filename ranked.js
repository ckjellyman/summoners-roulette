(function(){
/* 🏆 Rnkd tab: everyone's ranked at a glance. League Solo/Duo and Flex, plus TFT ranked and Double Up
   when Riot lets our TFT key through. Loaded from the worker (/ranked) when you open the tab, and again
   only when you tap 🔄. The worker caches each player for 10 minutes. */
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const TIERS={IRON:"#7d6d64",BRONZE:"#a5694b",SILVER:"#9aa8b4",GOLD:"#e0b54f",PLATINUM:"#4fb3a5",EMERALD:"#2fbf71",DIAMOND:"#6d8df0",MASTER:"#b468e0",GRANDMASTER:"#e0504f",CHALLENGER:"#f4d27a"};
const ORDER=["IRON","BRONZE","SILVER","GOLD","PLATINUM","EMERALD","DIAMOND","MASTER","GRANDMASTER","CHALLENGER"],DIV={IV:0,III:1,II:2,I:3};
const score=r=>r?ORDER.indexOf(r.tier)*400+(DIV[r.div]||0)*100+(r.lp||0):-1;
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
.rk-q .none{color:#6f7f93}`;
document.head.appendChild(st);

let data={},busy=false,at=0,loaded=false;
function q(label,r){
 if(!r)return '<div><small>'+label+'</small><span class="none">Unranked</span></div>';
 const n=r.wins+r.losses,wr=n?Math.round(r.wins/n*100):0,apex=/MASTER|CHALLENGER/.test(r.tier);
 return '<div><small>'+label+'</small><b style="color:'+(TIERS[r.tier]||"#f1d99a")+'">'+esc(cap(r.tier))+(apex?"":" "+esc(r.div))+'</b> '+(r.lp||0)+' LP<br>'+
  r.wins+'W '+r.losses+'L · '+wr+'%</div>';
}
function draw(){
 const L=window.srLive,ids=L?Object.keys(L.riotIds):[],me=typeof currentPlayer!=="undefined"?currentPlayer:"";
 const anyTft=ids.some(id=>data[id]&&data[id].tftOk);
 const sorted=ids.slice().sort((a,b)=>score((data[b]||{}).solo)-score((data[a]||{}).solo));
 sec.innerHTML='<div class="rk-top"><h3 style="margin:0">🏆 Ranked</h3><button type="button" class="btn small secondary" data-rk="go"'+(busy?" disabled":"")+'>'+(busy?"Loading…":"🔄 Refresh")+'</button></div>'+
  (at?'<small class="rk-note">Updated '+new Date(at).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})+'</small>':'')+
  sorted.map(id=>{const d=data[id];
   const body=!d?'<span class="rk-note">'+(busy?"Loading…":"Not loaded")+'</span>':d.error?'<span class="rk-note">'+esc(d.error)+'</span>':
    '<div class="rk-q">'+q("Solo/Duo",d.solo)+q("Flex",d.flex)+(d.tftOk?q("TFT",d.tft)+q("Double Up",d.doubleUp):"")+'</div>';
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
sec.addEventListener("click",e=>{if(e.target.closest('[data-rk="go"]'))load();});
/* Load the first time the tab opens. Opening it again doesn't reload; tap 🔄 for that. */
const onTab=()=>{if(document.body.dataset.tab==="rnkd"&&!loaded&&!busy)load();};
new MutationObserver(onTab).observe(document.body,{attributes:true,attributeFilter:["data-tab"]});
draw();onTab();
})();
