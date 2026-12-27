(function(){
/* ⚔️ WoW tab: World of Warcraft: Forever characters through Raider.IO's Forever site (via our worker's
   /wow?game=forever, no key needed). Forever has no named realms, just one server per ruleset
   (Normal, PvP, RP) per region, so adding a character is a name, a server and a region.
   The list is shared in the stats store at rooms/ST0S/wowf/<key>, so it's the same on every phone.
   Loads when the tab is first opened, and again only when you tap 🔄. */
const DB="https://summoner-s-roulette-default-rtdb.firebaseio.com",STORE=DB+"/rooms/"+(window.SR_STATS_ROOM||"ST0S")+"/wowf";
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const SERVERS={normal:"Normal",pvp:"PvP",rp:"RP"};
const keyOf=c=>(c.region+"-"+c.server+"-"+c.name.toLowerCase()).replace(/[.#$\[\]\/\s]/g,"_");
const CLASS={Druid:"#FF7C0A",Hunter:"#AAD372",Mage:"#3FC7EB",Paladin:"#F48CBA",Priest:"#FFFFFF",Rogue:"#FFF468",Shaman:"#0070DD",Warlock:"#8788EE",Warrior:"#C69B6D"};
const ago=t=>{const d=(Date.now()-new Date(t).getTime())/864e5;return d<1?"today":d<2?"yesterday":Math.floor(d)+" days ago";};
/* Forever launched November 4, 2026; an older "last checked" date is a placeholder, so it isn't shown. */
const LAUNCH=Date.UTC(2026,10,4);

const sec=document.createElement("section");sec.className="panel sr-wow";sec.dataset.screen="wow";
const wrap=document.querySelector(".wrap");if(!wrap)return;const foot=wrap.querySelector(".footer");if(foot)foot.insertAdjacentElement("beforebegin",sec);else wrap.appendChild(sec);
const st=document.createElement("style");st.textContent=`
.sr-wow .wo-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.sr-wow .wo-note{color:#9fb0c4;font:600 .78rem system-ui}
.wo-c{border-radius:12px;background:#0d1828;border:1px solid #22344b;margin-top:8px}
.wo-c>summary{list-style:none;cursor:pointer;padding:9px 10px;display:grid;grid-template-columns:40px 1fr auto;gap:2px 10px;align-items:center}
.wo-c>summary::-webkit-details-marker{display:none}
.wo-c>summary img,.wo-c>summary .ph{width:40px;height:40px;border-radius:8px;grid-row:span 2}
.wo-c>summary b{font:800 .95rem system-ui}
.wo-c>summary small{grid-column:2;color:#9fb0c4;font:600 .74rem system-ui}
.wo-c>summary .sc{grid-row:span 2;text-align:right;font:900 1.05rem system-ui;color:#f1d99a}
.wo-c>summary .sc small{display:block;font:700 .64rem system-ui;color:#9fb0c4}
.wo-c[open]>summary{border-bottom:1px solid #1c2a3d}
.wo-b{padding:8px 10px 10px;font:600 .8rem system-ui;color:#c9d6e6}
.wo-h{margin-top:10px;color:#9fb0c4;font:700 .68rem system-ui;text-transform:uppercase;letter-spacing:.04em}
.wo-g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:6px}
.wo-g div{padding:7px 8px;border-radius:10px;background:#0b1421;border:1px solid #1c2a3d;text-align:center}
.wo-g b{display:block;font:900 1rem system-ui;color:#f1d99a}.wo-g small{color:#9fb0c4;font:700 .64rem system-ui}
.wo-l{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.wo-add{display:grid;grid-template-columns:1fr 90px 64px;gap:6px;margin-top:8px}
.wo-add input,.wo-add select{min-width:0;padding:8px;border-radius:10px;border:1px solid #22344b;background:#0b1421;color:#f0e6d2;font:600 .85rem system-ui}
.wo-add button{grid-column:1/-1}`;
document.head.appendChild(st);

let chars={},info={},busy=false,loaded=false,adding=false,msg="";
const opened=new Set();
const ilvlOf=d=>{const v=d&&!d.error&&d.gear&&d.gear.item_level_equipped;return v?Math.round(v*10)/10:null;};
function card(k){
 const c=chars[k],d=info[k],where=(SERVERS[c.server]||esc(c.server))+" · "+esc(String(c.region).toUpperCase());
 if(!d)return '<details class="wo-c"><summary><span class="ph"></span><b>'+esc(c.name)+'</b><span class="sc"></span><small>'+where+' · '+(busy?"Loading…":"Not loaded")+'</small></summary></details>';
 if(d.error)return '<details class="wo-c" data-k="'+k+'"'+(opened.has(k)?" open":"")+'><summary><span class="ph"></span><b>'+esc(c.name)+'</b><span class="sc"></span><small>'+where+' · '+esc(d.error)+'</small></summary>'+
  '<div class="wo-b"><button type="button" class="btn small secondary" data-wodel="'+k+'">Remove</button></div></details>';
 const ilvl=ilvlOf(d),raids=Object.entries(d.raid_progression||{}).reverse();
 const seen=d.last_crawled_at&&new Date(d.last_crawled_at).getTime()>=LAUNCH?ago(d.last_crawled_at):"";
 const fac=d.faction?d.faction[0].toUpperCase()+d.faction.slice(1):"";
 const extra=[d.level>0?"Level "+d.level:"",fac,d.guild&&d.guild.name?"<"+d.guild.name+">":"",d.is_self_found?"Self-found":"",d.is_ghost?"👻 Died (ghost)":""].filter(Boolean);
 return '<details class="wo-c" data-k="'+k+'"'+(opened.has(k)?" open":"")+'><summary>'+(d.thumbnail_url?'<img src="'+esc(d.thumbnail_url)+'" alt="">':'<span class="ph"></span>')+
  '<b style="color:'+(CLASS[d.class]||"#f0e6d2")+'">'+esc(d.name)+'</b><span class="sc">'+(ilvl||"–")+'<small>item level</small></span>'+
  '<small>'+esc(d.race||"")+' '+esc(d.class||"")+' · '+where+'</small></summary>'+
  '<div class="wo-b">'+
  '<div class="wo-g"><div><b>'+(ilvl||"–")+'</b><small>Item level</small></div><div><b>'+(d.honorable_kills||0)+'</b><small>Honor kills</small></div><div><b>'+(raids[0]?esc(raids[0][1].summary):"–")+'</b><small>Raid</small></div></div>'+
  (extra.length?'<div style="margin-top:8px">'+extra.map(esc).join(" · ")+'</div>':'')+
  (d.makgora_kills?'<div>⚔️ Mak\'gora wins: <b>'+d.makgora_kills+'</b></div>':'')+
  (raids.length?'<div class="wo-h">Raids</div>'+raids.map(([n,r])=>'<div>'+esc(n.replace(/^tier-forever-(\d+)$/,"Forever raid tier $1").replace(/-/g," "))+': <b>'+esc(r.summary)+'</b></div>').join(""):'')+
  (seen?'<div class="wo-note" style="margin-top:8px">Raider.IO last checked: '+seen+'</div>':'')+
  '<div class="wo-l"><a class="btn small secondary" target="_blank" rel="noopener" href="'+esc(d.profile_url)+'">Raider.IO ↗</a>'+
  '<button type="button" class="btn small secondary" data-wodel="'+k+'">Remove</button></div>'+
  '</div></details>';
}
function draw(){
 const keys=Object.keys(chars).sort((a,b)=>(ilvlOf(info[b])||-1)-(ilvlOf(info[a])||-1));
 sec.innerHTML='<div class="wo-top"><h3 style="margin:0">⚔️ WoW: Forever</h3><button type="button" class="btn small secondary" data-wo="go"'+(busy?" disabled":"")+'>'+(busy?"Loading…":"🔄 Refresh")+'</button></div>'+
  (keys.length?keys.map(card).join(""):(loaded?'<p class="wo-note">No characters yet. Add one below.</p>':''))+
  (adding?'<div class="wo-add"><input id="woName" placeholder="Character name" maxlength="24" autocomplete="off">'+
   '<select id="woServer"><option value="normal">Normal</option><option value="pvp">PvP</option><option value="rp">RP</option></select>'+
   '<select id="woRegion"><option>us</option><option>eu</option></select><button type="button" class="btn small" data-wo="save">Add character</button></div>'+(msg?'<p class="wo-note">'+esc(msg)+'</p>':''):
   '<div class="wo-l"><button type="button" class="btn small" data-wo="add">+ Add a character</button></div>')+
  '<div class="wo-h">Handy sites</div><div class="wo-l">'+
  [["Raider.IO Forever","https://forever.raiderio.com"],["Wowhead Forever","https://www.wowhead.com/forever"],["Forever forums","https://us.forums.blizzard.com/en/wow/c/wow-forever/347"]]
  .map(l=>'<a class="btn small secondary" target="_blank" rel="noopener" href="'+l[1]+'">'+l[0]+' ↗</a>').join("")+'</div>';
}
async function get(c){
 const L=window.srLive;
 try{
  const r=await fetch(L.proxy+"/wow?game=forever&region="+c.region+"&realm="+c.server+"&name="+encodeURIComponent(c.name));
  const d=await r.json().catch(()=>({error:"Raider.IO didn't answer"}));
  if(!r.ok)return {error:/find requested character/i.test(d.error||"")?"Not on Raider.IO yet":(d.error||"Raider.IO didn't answer")};
  return d;
 }catch(e){return {error:"Raider.IO didn't answer"};}
}
async function load(){
 const L=window.srLive;if(busy||!L||!L.proxy)return;
 busy=true;draw();
 try{const r=await fetch(STORE+".json");chars=(r.ok&&await r.json())||{};}catch(e){}
 await Promise.all(Object.entries(chars).map(([k,c])=>get(c).then(d=>{info[k]=d;})));
 busy=false;loaded=true;draw();
}
async function save(){
 const name=(sec.querySelector("#woName").value||"").trim(),server=sec.querySelector("#woServer").value,region=sec.querySelector("#woRegion").value;
 if(!name){msg="Type the character name.";draw();return;}
 const c={name,server,region},k=keyOf(c);msg="Looking them up…";draw();
 const d=await get(c);
 if(d.error){msg="Couldn't find "+name+" on "+SERVERS[server]+" ("+region.toUpperCase()+"). Check the spelling and server. Raider.IO only knows characters it has seen in game, so a new one can take a while.";draw();return;}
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
