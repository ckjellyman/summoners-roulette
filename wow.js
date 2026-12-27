(function(){
/* ⚔️ WoW tab: World of Warcraft characters through Raider.IO (via our worker's /wow, no key needed).
   Anyone can add a character (name, realm, region). The list is shared in the stats store at
   rooms/ST0S/wow/<key>, so it's the same on every phone. Each character shows item level, Mythic+ score,
   raid progress and best runs, plus this week's affixes and links to the usual sites.
   Loads when the tab is first opened, and again only when you tap 🔄. */
const DB="https://summoner-s-roulette-default-rtdb.firebaseio.com",STORE=DB+"/rooms/"+(window.SR_STATS_ROOM||"ST0S")+"/wow";
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const slug=s=>String(s||"").trim().toLowerCase().replace(/['’]/g,"").replace(/\s+/g,"-");
const keyOf=c=>(c.region+"-"+slug(c.realm)+"-"+c.name.toLowerCase()).replace(/[.#$\[\]\/]/g,"_");
const CLASS={"Death Knight":"#C41E3A","Demon Hunter":"#A330C9",Druid:"#FF7C0A",Evoker:"#33937F",Hunter:"#AAD372",Mage:"#3FC7EB",Monk:"#00FF98",Paladin:"#F48CBA",Priest:"#FFFFFF",Rogue:"#FFF468",Shaman:"#0070DD",Warlock:"#8788EE",Warrior:"#C69B6D"};
const ago=t=>{const d=(Date.now()-new Date(t).getTime())/864e5;return d<1?"today":d<2?"yesterday":Math.floor(d)+" days ago";};

const sec=document.createElement("section");sec.className="panel sr-wow";sec.dataset.screen="wow";
const wrap=document.querySelector(".wrap");if(!wrap)return;const foot=wrap.querySelector(".footer");if(foot)foot.insertAdjacentElement("beforebegin",sec);else wrap.appendChild(sec);
const st=document.createElement("style");st.textContent=`
.sr-wow .wo-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.sr-wow .wo-note{color:#9fb0c4;font:600 .78rem system-ui}
.wo-c{border-radius:12px;background:#0d1828;border:1px solid #22344b;margin-top:8px}
.wo-c>summary{list-style:none;cursor:pointer;padding:9px 10px;display:grid;grid-template-columns:40px 1fr auto;gap:2px 10px;align-items:center}
.wo-c>summary::-webkit-details-marker{display:none}
.wo-c>summary img{width:40px;height:40px;border-radius:8px;grid-row:span 2}
.wo-c>summary b{font:800 .95rem system-ui}
.wo-c>summary small{grid-column:2;color:#9fb0c4;font:600 .74rem system-ui}
.wo-c>summary .sc{grid-row:span 2;text-align:right;font:900 1.05rem system-ui}
.wo-c>summary .sc small{display:block;font:700 .64rem system-ui;color:#9fb0c4}
.wo-c[open]>summary{border-bottom:1px solid #1c2a3d}
.wo-b{padding:8px 10px 10px;font:600 .8rem system-ui;color:#c9d6e6}
.wo-h{margin-top:10px;color:#9fb0c4;font:700 .68rem system-ui;text-transform:uppercase;letter-spacing:.04em}
.wo-g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:6px}
.wo-g div{padding:7px 8px;border-radius:10px;background:#0b1421;border:1px solid #1c2a3d;text-align:center}
.wo-g b{display:block;font:900 1rem system-ui;color:#f1d99a}.wo-g small{color:#9fb0c4;font:700 .64rem system-ui}
.wo-r{display:grid;grid-template-columns:1fr auto auto;gap:3px 10px;margin-top:4px}
.wo-r .k{color:#f1d99a;font-weight:800}.wo-r .t{color:#6f7f93}
.wo-l{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.wo-add{display:grid;grid-template-columns:1fr 1fr 70px;gap:6px;margin-top:8px}
.wo-add input,.wo-add select{min-width:0;padding:8px;border-radius:10px;border:1px solid #22344b;background:#0b1421;color:#f0e6d2;font:600 .85rem system-ui}
.wo-add button{grid-column:1/-1}
.wo-aff{margin-top:8px;padding:9px 10px;border-radius:12px;background:#0b1421;border:1px solid #1c2a3d;font:600 .8rem system-ui;color:#c9d6e6}
.wo-aff b{color:#f1d99a}`;
document.head.appendChild(st);

let chars={},info={},affixes=null,busy=false,loaded=false,adding=false,msg="";
const opened=new Set();
function card(k){
 const c=chars[k],d=info[k];
 if(!d)return '<details class="wo-c"><summary><span></span><b>'+esc(c.name)+'</b><span class="sc"></span><small>'+esc(c.realm)+' · '+(busy?"Loading…":"Not loaded")+'</small></summary></details>';
 if(d.error)return '<details class="wo-c" data-k="'+k+'"'+(opened.has(k)?" open":"")+'><summary><span></span><b>'+esc(c.name)+'</b><span class="sc"></span><small>'+esc(c.realm)+' · '+esc(d.error)+'</small></summary>'+
  '<div class="wo-b"><button type="button" class="btn small secondary" data-wodel="'+k+'">Remove</button></div></details>';
 const season=(d.mythic_plus_scores_by_season||[])[0]||{},score=Math.round((season.scores||{}).all||0),scol=(((season.segments||{}).all)||{}).color||"#f1d99a";
 const ilvl=d.gear&&d.gear.item_level_equipped,raids=Object.entries(d.raid_progression||{}).slice(-2).reverse();
 const best=(d.mythic_plus_best_runs||[]).slice().sort((a,b)=>b.mythic_level-a.mythic_level).slice(0,8);
 const recent=(d.mythic_plus_recent_runs||[]).slice(0,5);
 const run=r=>'<span>'+esc(r.short_name||r.dungeon)+'</span><span class="k">+'+r.mythic_level+(r.num_keystone_upgrades?" "+"★".repeat(r.num_keystone_upgrades):r.num_keystone_upgrades===0?" ✗":"")+'</span><span class="t">'+ago(r.completed_at)+'</span>';
 const realmSlug=slug(c.realm),armory="https://worldofwarcraft.blizzard.com/en-"+c.region+"/character/"+c.region+"/"+realmSlug+"/"+encodeURIComponent(c.name.toLowerCase());
 const logs="https://www.warcraftlogs.com/character/"+c.region+"/"+realmSlug+"/"+encodeURIComponent(c.name.toLowerCase());
 return '<details class="wo-c" data-k="'+k+'"'+(opened.has(k)?" open":"")+'><summary>'+(d.thumbnail_url?'<img src="'+esc(d.thumbnail_url)+'" alt="">':'<span></span>')+
  '<b style="color:'+(CLASS[d.class]||"#f0e6d2")+'">'+esc(d.name)+'</b><span class="sc" style="color:'+esc(scol)+'">'+score+'<small>M+ score</small></span>'+
  '<small>'+esc(d.active_spec_name||"")+' '+esc(d.class||"")+' · '+(ilvl?ilvl+' ilvl':'')+'</small></summary>'+
  '<div class="wo-b">'+
  '<div class="wo-g"><div><b>'+(ilvl||"–")+'</b><small>Item level</small></div><div><b style="color:'+esc(scol)+'">'+score+'</b><small>M+ score</small></div><div><b>'+(best[0]?"+"+best[0].mythic_level:"–")+'</b><small>Best key</small></div></div>'+
  (raids.length?'<div class="wo-h">Raids</div>'+raids.map(([n,r])=>'<div>'+esc(n.replace(/-/g," ").replace(/\b\w/g,x=>x.toUpperCase()))+': <b>'+esc(r.summary)+'</b></div>').join(""):'')+
  (best.length?'<div class="wo-h">Best keys this season</div><div class="wo-r">'+best.map(run).join("")+'</div>':'<div class="wo-h">No Mythic+ runs this season</div>')+
  (recent.length?'<div class="wo-h">Recent keys</div><div class="wo-r">'+recent.map(run).join("")+'</div>':'')+
  '<div class="wo-l"><a class="btn small secondary" target="_blank" rel="noopener" href="'+esc(d.profile_url)+'">Raider.IO ↗</a><a class="btn small secondary" target="_blank" rel="noopener" href="'+esc(armory)+'">Armory ↗</a>'+
  '<a class="btn small secondary" target="_blank" rel="noopener" href="'+esc(logs)+'">Logs ↗</a><button type="button" class="btn small secondary" data-wodel="'+k+'">Remove</button></div>'+
  '</div></details>';
}
function draw(){
 const keys=Object.keys(chars).sort((a,b)=>{const s=k=>{const d=info[k];return d&&!d.error?(((d.mythic_plus_scores_by_season||[])[0]||{}).scores||{}).all||0:-1;};return s(b)-s(a);});
 sec.innerHTML='<div class="wo-top"><h3 style="margin:0">⚔️ World of Warcraft</h3><button type="button" class="btn small secondary" data-wo="go"'+(busy?" disabled":"")+'>'+(busy?"Loading…":"🔄 Refresh")+'</button></div>'+
  (affixes&&affixes.affix_details?'<div class="wo-aff">This week: <b>'+affixes.affix_details.map(a=>esc(a.name)).join(", ")+'</b></div>':'')+
  (keys.length?keys.map(card).join(""):(loaded?'<p class="wo-note">No characters yet. Add one below.</p>':''))+
  (adding?'<div class="wo-add"><input id="woName" placeholder="Character" maxlength="24" autocomplete="off"><input id="woRealm" placeholder="Realm" maxlength="40" autocomplete="off">'+
   '<select id="woRegion"><option>us</option><option>eu</option><option>kr</option><option>tw</option></select><button type="button" class="btn small" data-wo="save">Add character</button></div>'+(msg?'<p class="wo-note">'+esc(msg)+'</p>':''):
   '<div class="wo-l"><button type="button" class="btn small" data-wo="add">+ Add a character</button></div>')+
  '<div class="wo-h">Handy sites</div><div class="wo-l">'+
  [["Wowhead","https://www.wowhead.com"],["Raider.IO","https://raider.io"],["Warcraft Logs","https://www.warcraftlogs.com"],["Murlok (meta builds)","https://murlok.io"],["Icy Veins","https://www.icy-veins.com/wow/"]]
  .map(l=>'<a class="btn small secondary" target="_blank" rel="noopener" href="'+l[1]+'">'+l[0]+' ↗</a>').join("")+'</div>';
}
async function get(params){
 const L=window.srLive;const r=await fetch(L.proxy+"/wow?"+params);const d=await r.json().catch(()=>({error:"Raider.IO didn't answer"}));
 if(!r.ok)return {error:d.error||"Raider.IO didn't answer"};return d;
}
async function load(){
 const L=window.srLive;if(busy||!L||!L.proxy)return;
 busy=true;draw();
 try{const r=await fetch(STORE+".json");chars=(r.ok&&await r.json())||{};}catch(e){}
 const region=(Object.values(chars)[0]||{}).region||"us";
 await Promise.all([get("affixes=1&region="+region).then(d=>{affixes=d.error?null:d;}),
  ...Object.entries(chars).map(([k,c])=>get("region="+c.region+"&realm="+encodeURIComponent(slug(c.realm))+"&name="+encodeURIComponent(c.name)).then(d=>{info[k]=d;}))]);
 busy=false;loaded=true;draw();
}
async function save(){
 const name=(sec.querySelector("#woName").value||"").trim(),realm=(sec.querySelector("#woRealm").value||"").trim(),region=sec.querySelector("#woRegion").value;
 if(!name||!realm){msg="Type the character name and realm.";draw();return;}
 const c={name,realm,region},k=keyOf(c);msg="Looking them up…";draw();
 const d=await get("region="+region+"&realm="+encodeURIComponent(slug(realm))+"&name="+encodeURIComponent(name));
 if(d.error){msg="Couldn't find "+name+" on "+realm+" ("+region.toUpperCase()+"). Check the spelling and realm.";draw();return;}
 c.name=d.name||name;chars[k]=c;info[k]=d;opened.add(k);adding=false;msg="";draw();
 fetch(STORE+"/"+k+".json",{method:"PUT",body:JSON.stringify(c)}).catch(()=>{});
}
sec.addEventListener("click",e=>{
 const b=e.target.closest("[data-wo]");
 if(b){const a=b.dataset.wo;if(a==="go")load();else if(a==="add"){adding=true;msg="";draw();const n=sec.querySelector("#woName");if(n)n.focus();}else if(a==="save")save();return;}
 const del=e.target.closest("[data-wodel]");
 if(del){const k=del.dataset.wodel;if(!confirm("Remove "+(chars[k]||{}).name+" from the WoW tab?"))return;
  delete chars[k];delete info[k];draw();fetch(STORE+"/"+k+".json",{method:"DELETE"}).catch(()=>{});}
});
sec.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.closest(".wo-add"))save();});
sec.addEventListener("toggle",e=>{const p=e.target;if(!p.classList||!p.classList.contains("wo-c")||!p.dataset.k)return;if(p.open)opened.add(p.dataset.k);else opened.delete(p.dataset.k);},true);
const onTab=()=>{if(document.body.dataset.tab==="wow"&&!loaded&&!busy)load();};
new MutationObserver(onTab).observe(document.body,{attributes:true,attributeFilter:["data-tab"]});
draw();onTab();
})();
