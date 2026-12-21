(function(){
/* 📚 Build library: every fun build on the wheels, searchable by build, champion, item or rune.
   Tap one to open its full guide (the guide opens on top; closing it comes back here). */
const B=window.SR_BUILDS;if(!B||!B.lanes)return;
const LANES={top:"🛡️ Top",jungle:"🌲 Jungle",mid:"✨ Mid",adc:"🏹 ADC",support:"💚 Support"};
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9 ]/g,"");
const all=[];
for(const [lane,entries] of Object.entries(B.lanes))for(const [label,builds] of Object.entries(entries)){
 const b=builds[0]||[],champ=b[1]||"",rn=(B.runes||{})[label]||{};
 const words=[label,champ,b[2],b[7]].concat(b[4]||[],b[5]||[],rn.primary||[],rn.secondary||[],builds.map(x=>x[0]));
 all.push({lane,label,champ,core:b[4]||[],key:b[2]||"",n:builds.length,hay:norm(words.join(" "))});
}
const ver=()=>(typeof riotAssets!=="undefined"&&riotAssets.version)||B.versionFallback;
function champId(name){
 const ch=typeof riotAssets!=="undefined"?Object.values(riotAssets.champions||{}).find(c=>norm(c.name)===norm(name)):null;
 return ch?ch.id:String(name).replace(/[^A-Za-z]/g,"");
}
const css=document.createElement("style");css.textContent=`
.lib-ov{z-index:1090}
.lib-mine{display:block;width:100%;margin:6px 0 4px}
.lib-card{max-width:560px;width:min(96vw,560px);text-align:left}
.lib-search{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid #8e7547;background:#0b1421;color:#f0e6d2;font:700 1rem system-ui;margin:6px 0}
.lib-lanes{display:flex;flex-wrap:wrap;gap:5px;margin:4px 0 8px}
.lib-lanes button{padding:5px 10px;border-radius:99px;border:1px solid #45566d;background:#101c2c;color:#c9c2b0;font:800 .78rem system-ui;cursor:pointer}
.lib-lanes button.on{border-color:#c8aa6e;background:#2a2212;color:#f1d99a}
.lib-list{display:flex;flex-direction:column;gap:5px;max-height:58vh;overflow:auto;padding-right:2px}
.lib-row{display:flex;align-items:center;gap:10px;padding:7px 9px;border-radius:10px;border:1px solid #22344b;background:#0d1828;color:#f0e6d2;cursor:pointer;text-align:left;font:inherit;width:100%}
.lib-row:hover{border-color:#c8aa6e}
.lib-row img{width:40px;height:40px;border-radius:8px;flex:none;background:#101c2c}
.lib-row b{display:block;font-size:.95rem}
.lib-row small{display:block;color:#9fb0c4;font-size:.74rem;line-height:1.3}
.lib-count{font:600 .78rem system-ui;color:#9fb0c4;margin:2px 0 6px}
`;document.head.appendChild(css);
let ov=null,lane="",q="",pickCb=null;
function rows(){
 const words=norm(q).split(" ").filter(Boolean);
 return all.filter(x=>(!lane||x.lane===lane)&&words.every(w=>x.hay.includes(w)));
}
function drawList(){
 if(!ov)return;
 const list=rows();
 ov.querySelector(".lib-count").textContent=list.length+" build"+(list.length===1?"":"s");
 ov.querySelector(".lib-list").innerHTML=list.length?list.map(x=>'<button type="button" class="lib-row" data-lane="'+x.lane+'" data-label="'+esc(x.label)+'"><img loading="lazy" alt="" src="https://ddragon.leagueoflegends.com/cdn/'+ver()+'/img/champion/'+champId(x.champ)+'.png"><span><b>'+esc(x.label)+'</b><small>'+LANES[x.lane]+' · '+esc(x.champ)+(x.key?' · '+esc(x.key):'')+(x.n>1?' · '+x.n+' variants':'')+'</small><small>'+esc(x.core.join(", "))+'</small></span></button>').join(""):'<p class="mg-sub">No builds match that.</p>';
}
function mineHtml(){
 const b=window.srMyBuild&&window.srMyBuild();if(!b)return "";
 return '<button type="button" class="btn lib-mine" data-mine>📖 Your build: '+esc(b.pick)+'</button>';
}
function open(opts){
 if(ov)ov.remove();
 pickCb=opts&&opts.onPick||null;
 ov=document.createElement("div");ov.className="mg-overlay lib-ov";
 ov.innerHTML='<div class="mg-card lib-card"><div class="mg-kicker">Summoner\'s Roulette</div><h2>'+(pickCb?'🎨 Pick your fun build':'📚 Build library')+'</h2>'+(pickCb?'<p class="mg-sub">Tap a build to make it yours this game. Then lock in.</p>':mineHtml())+
  '<input class="lib-search" type="search" placeholder="Search a build, champion, item or rune" value="'+esc(q)+'">'+
  '<div class="lib-lanes"><button type="button" data-l="" class="'+(lane?'':'on')+'">All</button>'+Object.entries(LANES).map(([k,v])=>'<button type="button" data-l="'+k+'" class="'+(lane===k?'on':'')+'">'+v+'</button>').join("")+'</div>'+
  '<div class="lib-count"></div><div class="lib-list"></div><div class="mg-row"><button class="btn secondary" type="button" data-x>Close</button></div></div>';
 document.body.appendChild(ov);
 const inp=ov.querySelector(".lib-search");inp.addEventListener("input",()=>{q=inp.value;drawList();});
 ov.addEventListener("click",e=>{
  if(e.target===ov||e.target.closest("[data-x]")){ov.remove();ov=null;return;}
  if(e.target.closest("[data-mine]")){if(window.srOpenMyBuild)window.srOpenMyBuild();return;}
  const l=e.target.closest("[data-l]");if(l){lane=l.dataset.l;ov.querySelectorAll("[data-l]").forEach(b=>b.classList.toggle("on",b===l));drawList();return;}
  const r=e.target.closest(".lib-row");if(!r)return;
  if(pickCb){const cb=pickCb;ov.remove();ov=null;cb(r.dataset.lane,r.dataset.label);return;}
  if(typeof showBuildGuide==="function")showBuildGuide(r.dataset.lane,r.dataset.label);
 });
 drawList();
}
window.srLibrary={open};
})();
