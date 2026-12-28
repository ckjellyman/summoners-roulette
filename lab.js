(function(){
/* 🧪 Build Lab: anyone makes their own build (champion, lane, full rune page, skill order, items, what it's
   about) and either
   - 💡 suggests it for the wheel: Cody looks it over and ✅ puts it on that lane's Fun Builds wheel, or
   - 🎮 plays it this game: locks you in on it like a Fun Builds pick (guide, challenges and stats all work).
   Builds live in the stats store at rooms/ST0S/lab/<id>, shared by every phone:
   {title,champ,lane,skill,start[],core[],sit[],runes:{tree,primary[4],secTree,secondary[2],shards[3]},
    about,combo,tip,by,ts,status:"own"|"wait"|"ok"|"no"}
   Every build (but declined ones) is added to the guides, so a played build opens its guide on any phone;
   only ✅ approved ones go on the wheels. Loaded once when the page opens, and again on 🔄. */
const DB="https://summoner-s-roulette-default-rtdb.firebaseio.com",STORE=DB+"/rooms/"+(window.SR_STATS_ROOM||"ST0S")+"/lab";
const APPROVER="cody";
const API=window.squadAPI,G=window.srGamble,B=window.SR_BUILDS;if(!B)return;
const me=()=>typeof currentPlayer!=="undefined"?currentPlayer:"";
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const norm=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]/g,"");
const LANES={top:"🛡️ Top",jungle:"🌲 Jungle",mid:"✨ Mid",adc:"🏹 ADC",support:"💚 Support"};
const SHARDS=[["adaptive force","attack speed","ability haste"],["adaptive force","move speed","health scaling"],["health","tenacity and slow resist","health scaling"]];
const SHARD_ICONS={"adaptive force":"AdaptiveForceIcon","attack speed":"AttackSpeedIcon","ability haste":"CDRScalingIcon","move speed":"MovementSpeedIcon","health scaling":"HealthScalingIcon","health":"HealthPlusIcon","tenacity and slow resist":"TenacityIcon"};
const SHARD_LABEL={"adaptive force":"Adaptive","attack speed":"Att. speed","ability haste":"Haste","move speed":"Move speed","health scaling":"Scaling HP","health":"Health","tenacity and slow resist":"Tenacity"};
const GROUPS={start:["🎒 Start",3],core:["⭐ Core",4],sit:["🔁 Situational",6]};
const STATUS={own:"🎮 Played",wait:"⏳ Waiting for Cody",ok:"✅ On the wheel",no:"✖ Not on the wheel"};

const A=()=>typeof riotAssets!=="undefined"?riotAssets:{champions:{},items:{},runes:[]};
const ROOT=()=>typeof ddragonRoot!=="undefined"?ddragonRoot:"https://ddragon.leagueoflegends.com/cdn/";
const ready=()=>Object.keys(A().champions||{}).length&&(A().runes||[]).length&&Object.keys(A().items||{}).length;
const champOf=name=>Object.values(A().champions||{}).find(c=>norm(c.name)===norm(name))||null;
const champImg=c=>c?ROOT()+A().version+"/img/champion/"+c.image.full:"";
const runeImg=icon=>ROOT()+"img/"+icon;
const shardImg=n=>"https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatMods"+SHARD_ICONS[n]+".png";
let itemList=null;
/* Summoner's Rift items you can buy, one per name. */
function items(){
 if(itemList)return itemList;
 const seen={},out=[];
 for(const it of Object.values(A().items||{})){
  if(!it.maps||!it.maps["11"]||!it.gold||!it.gold.purchasable||it.requiredChampion||it.inStore===false||it.hideFromAll)continue;
  const k=norm(it.name);if(!k||seen[k])continue;seen[k]=1;out.push(it);
 }
 out.sort((a,b)=>(b.gold.total||0)-(a.gold.total||0));
 return itemList=out;
}
const itemOf=name=>items().find(i=>norm(i.name)===norm(name));
const itemImg=it=>it?ROOT()+A().version+"/img/item/"+it.image.full:"";
const treeOf=name=>(A().runes||[]).find(t=>t.name===name)||null;

/* ---------- Builds from the store, added to the guides and wheels ---------- */
let labs={},loaded=false,busy=false;
const baseNames=new Set();for(const l in B.lanes)for(const t in B.lanes[l])baseNames.add(norm(t));
function toBuild(b){
 const notes=["How it works: "+b.about,b.combo?"Combo: "+b.combo:"",b.tip?"Tip: "+b.tip:"","Made in the Build Lab by "+nameOf(b.by)].filter(Boolean).join("\n");
 return [b.title,b.champ,b.runes.primary[0],b.skill||"",b.core||[],b.sit||[],"",b.runes.secTree,notes];
}
function register(){
 const wd=typeof wheelData!=="undefined"?wheelData.fun:null,tg=typeof topGuides!=="undefined"?topGuides:null;
 for(const b of Object.values(labs)){
  if(!b||!b.title||!LANES[b.lane]||!b.runes)continue;
  const off=b.status==="no";
  if(!off){
   B.lanes[b.lane][b.title]=[toBuild(b)];
   B.runes=B.runes||{};B.runes[b.title]={primary:b.runes.primary,secondary:b.runes.secondary,shards:b.runes.shards};
   B.starters=B.starters||{};B.starters[b.title]=(b.start||[]).slice();
   if(tg)tg[b.lane+"::"+b.title]=B.lanes[b.lane][b.title];
  }
  if(wd&&wd[b.lane]){
   const i=wd[b.lane].indexOf(b.title);
   if(b.status==="ok"&&i<0)wd[b.lane].push(b.title);
   if(b.status!=="ok"&&i>=0)wd[b.lane].splice(i,1);
  }
 }
}
async function load(){
 if(busy)return;busy=true;drawList();
 try{const r=await fetch(STORE+".json");if(r.ok)labs=(await r.json())||{};}catch(e){}
 busy=false;loaded=true;register();drawList();
}
function put(id,b){labs[id]=b;register();drawList();return fetch(STORE+"/"+id+".json",{method:"PUT",body:JSON.stringify(b)}).then(r=>r.ok).catch(()=>false);}
function patch(id,u){Object.assign(labs[id],u);register();drawList();fetch(STORE+"/"+id+".json",{method:"PATCH",body:JSON.stringify(u)}).catch(()=>{});}

/* ---------- The page ---------- */
const sec=document.createElement("section");sec.className="panel sr-lab";sec.dataset.screen="lab";
const wrap=document.querySelector(".wrap");if(!wrap)return;
{const foot=wrap.querySelector(".footer");if(foot)foot.insertAdjacentElement("beforebegin",sec);else wrap.appendChild(sec);}
const st=document.createElement("style");st.textContent=`
.sr-lab h3{margin:0}
.lb-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.lb-note{color:#9fb0c4;font:600 .78rem system-ui;margin:4px 0}
.lb-h{margin:14px 0 6px;color:#c8aa6e;font:800 .74rem system-ui;text-transform:uppercase;letter-spacing:.06em}
.lb-in{width:100%;box-sizing:border-box;padding:9px 10px;border-radius:10px;border:1px solid #22344b;background:#0b1421;color:#f0e6d2;font:600 .9rem system-ui}
textarea.lb-in{min-height:56px;resize:vertical}
.lb-champ{display:flex;align-items:center;gap:10px}
.lb-champ img{width:44px;height:44px;border-radius:10px;border:1px solid #8e7547;flex:none}
.lb-chips{display:flex;flex-wrap:wrap;gap:5px}
.lb-chips button{padding:6px 10px;border-radius:99px;border:1px solid #45566d;background:#101c2c;color:#c9c2b0;font:800 .78rem system-ui;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
.lb-chips button.on{border-color:#c8aa6e;background:#2a2212;color:#f1d99a}
.lb-chips img{width:18px;height:18px}
.lb-row{display:flex;gap:6px;justify-content:center;margin:5px 0}
.lb-r{display:flex;flex-direction:column;align-items:center;gap:2px;width:62px;padding:4px 2px;border-radius:10px;border:1px solid transparent;background:none;color:#8d9aab;font:700 .58rem system-ui;cursor:pointer;text-align:center}
.lb-r img{width:34px;height:34px;border-radius:50%;filter:grayscale(1) brightness(.6)}
.lb-r.key img{width:42px;height:42px}
.lb-r.on{border-color:#c8aa6e;background:#1a1610;color:#f1d99a}.lb-r.on img{filter:none}
.lb-box{padding:8px;border-radius:12px;background:#0b1421;border:1px solid #1c2a3d;margin-top:6px}
.lb-sk{display:flex;align-items:center;gap:6px}
.lb-sk button{width:44px;height:40px;border-radius:10px;border:1px solid #45566d;background:#101c2c;color:#f0e6d2;font:900 1rem system-ui;cursor:pointer}
.lb-sk button.on{border-color:#c8aa6e;color:#f1d99a;background:#2a2212}
.lb-sk b{font:900 1rem system-ui;color:#f1d99a;margin-left:6px}
.lb-sel{display:flex;flex-wrap:wrap;gap:5px;min-height:40px;align-items:center}
.lb-it{position:relative;width:38px;height:38px;border-radius:8px;border:1px solid #8e7547;background:#101c2c;padding:0;cursor:pointer;flex:none}
.lb-it img{width:100%;height:100%;border-radius:7px;display:block}
.lb-it i{position:absolute;top:-6px;right:-6px;width:16px;height:16px;border-radius:50%;background:#a7252d;color:#fff;font:900 .62rem/16px system-ui;font-style:normal}
.lb-res{display:grid;grid-template-columns:repeat(auto-fill,minmax(40px,1fr));gap:5px;margin-top:6px;max-height:190px;overflow:auto}
.lb-res button{border:1px solid #22344b;background:#101c2c;border-radius:8px;padding:0;cursor:pointer;aspect-ratio:1}
.lb-res img{width:100%;height:100%;border-radius:7px;display:block}
.lb-act{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.lb-err{color:#ff8a8a;font:700 .8rem system-ui;margin-top:6px}
.lb-c{border-radius:12px;background:#0d1828;border:1px solid #22344b;margin-top:7px}
.lb-c>summary{list-style:none;cursor:pointer;padding:8px 10px;display:flex;align-items:center;gap:10px}
.lb-c>summary::-webkit-details-marker{display:none}
.lb-c>summary img{width:38px;height:38px;border-radius:8px;flex:none}
.lb-c>summary div{flex:1;min-width:0}.lb-c>summary b{display:block;font:800 .9rem system-ui}
.lb-c>summary small{color:#9fb0c4;font:600 .72rem system-ui}
.lb-c .lb-b{padding:4px 10px 10px;font:600 .8rem system-ui;color:#c9d6e6}
.lb-mini{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:4px 0}
.lb-mini img{width:28px;height:28px;border-radius:6px}
.lb-mini img.rn{border-radius:50%}`;
document.head.appendChild(st);

const blank=()=>({champ:"",lane:"",title:"",tree:"",primary:[null,null,null,null],secTree:"",secondary:[],shards:[null,null,null],skill:[],start:[],core:[],sit:[],group:"core",q:""});
let f=blank(),made=false,msg="",lastSaved=null;
const listEl=document.createElement("div");

function skeleton(){
 sec.innerHTML='<div class="lb-top"><h3>🧪 Build Lab</h3><button type="button" class="btn small secondary" data-lb="reload">🔄 Refresh</button></div>'+
  '<p class="lb-note">Make your own build. 💡 Suggest it and Cody can put it on the wheel, or 🎮 play it yourself this game.</p>'+
  '<div class="lb-form"></div>';
 sec.appendChild(listEl);
 if(!ready()){sec.querySelector(".lb-form").innerHTML='<p class="lb-note">Loading Riot data…</p>';return;}
 made=true;
 sec.querySelector(".lb-form").innerHTML=
  '<div class="lb-h">1 · Champion and lane</div><div class="lb-champ"><span class="lb-cimg"></span><input class="lb-in" id="lbChamp" list="lbChamps" placeholder="Champion" autocomplete="off"></div>'+
  '<datalist id="lbChamps">'+Object.values(A().champions).map(c=>c.name).sort().map(n=>'<option value="'+esc(n)+'">').join("")+'</datalist>'+
  '<div class="lb-chips lb-lanes" style="margin-top:6px"></div>'+
  '<input class="lb-in" id="lbTitle" maxlength="40" placeholder="Build name (like AP Shaco)" style="margin-top:6px" autocomplete="off">'+
  '<div class="lb-h">2 · Runes</div><div class="lb-runes"></div>'+
  '<div class="lb-h">3 · Skill order</div><div class="lb-skill"></div>'+
  '<div class="lb-h">4 · Items</div><div class="lb-items"></div>'+
  '<div class="lb-h">5 · What\'s it about?</div>'+
  '<textarea class="lb-in" id="lbAbout" maxlength="300" placeholder="How the build works (needed)"></textarea>'+
  '<input class="lb-in" id="lbCombo" maxlength="120" placeholder="Combo (optional), like Q → E → R" style="margin-top:6px" autocomplete="off">'+
  '<input class="lb-in" id="lbTip" maxlength="160" placeholder="Tip (optional)" style="margin-top:6px" autocomplete="off">'+
  '<div class="lb-act"><button type="button" class="btn small" data-lb="suggest">💡 Suggest for the wheel</button><button type="button" class="btn small secondary" data-lb="play">🎮 Play it this game</button><button type="button" class="btn small secondary" data-lb="clear">Start over</button></div>'+
  '<div class="lb-msg"></div>';
 drawChamp();drawLanes();drawRunes();drawSkill();drawItems();
}
function drawChamp(){const c=champOf(f.champ),el=sec.querySelector(".lb-cimg");if(el)el.innerHTML=c?'<img src="'+champImg(c)+'" alt="">':'';}
function drawLanes(){sec.querySelector(".lb-lanes").innerHTML=Object.entries(LANES).map(([k,n])=>'<button type="button" data-lane="'+k+'" class="'+(f.lane===k?"on":"")+'">'+n+'</button>').join("");}
function runeBtn(r,on,key,attr){return '<button type="button" class="lb-r'+(key?" key":"")+(on?" on":"")+'" '+attr+'><img src="'+runeImg(r.icon)+'" alt=""><span>'+esc(r.name)+'</span></button>';}
function drawRunes(){
 const trees=A().runes,t=treeOf(f.tree),s=treeOf(f.secTree);
 let h='<div class="lb-chips">'+trees.map(x=>'<button type="button" data-tree="'+esc(x.name)+'" class="'+(f.tree===x.name?"on":"")+'"><img src="'+runeImg(x.icon)+'" alt="">'+esc(x.name)+'</button>').join("")+'</div>';
 if(t){
  h+='<div class="lb-box">'+t.slots.map((sl,i)=>'<div class="lb-row">'+sl.runes.map(r=>runeBtn(r,f.primary[i]===r.name,i===0,'data-pr="'+i+'" data-rn="'+esc(r.name)+'"')).join("")+'</div>').join("")+'</div>';
  h+='<div class="lb-note" style="margin-top:8px">Second tree (pick 2)</div><div class="lb-chips">'+trees.filter(x=>x.name!==f.tree).map(x=>'<button type="button" data-sec="'+esc(x.name)+'" class="'+(f.secTree===x.name?"on":"")+'"><img src="'+runeImg(x.icon)+'" alt="">'+esc(x.name)+'</button>').join("")+'</div>';
  if(s)h+='<div class="lb-box">'+s.slots.slice(1).map(sl=>'<div class="lb-row">'+sl.runes.map(r=>runeBtn(r,f.secondary.includes(r.name),false,'data-sr="'+esc(r.name)+'"')).join("")+'</div>').join("")+'</div>';
  h+='<div class="lb-note" style="margin-top:8px">Shards</div><div class="lb-box">'+SHARDS.map((row,i)=>'<div class="lb-row">'+row.map(n=>'<button type="button" class="lb-r'+(f.shards[i]===n?" on":"")+'" data-sh="'+i+'" data-sn="'+n+'"><img src="'+shardImg(n)+'" alt=""><span>'+SHARD_LABEL[n]+'</span></button>').join("")+'</div>').join("")+'</div>';
 }
 sec.querySelector(".lb-runes").innerHTML=h;
}
function drawSkill(){
 sec.querySelector(".lb-skill").innerHTML='<div class="lb-sk">'+["Q","W","E"].map(k=>'<button type="button" data-sk="'+k+'" class="'+(f.skill.includes(k)?"on":"")+'">'+k+'</button>').join("")+
  '<b>'+(f.skill.length?f.skill.join(" → ")+" max":"")+'</b>'+(f.skill.length?'<button type="button" data-sk="x" style="width:auto;padding:0 10px;font-size:.75rem">Reset</button>':'')+'</div><p class="lb-note">Tap the abilities in the order you max them.</p>';
}
function itemTile(name,g,i){const it=itemOf(name);return '<button type="button" class="lb-it" data-rm="'+g+':'+i+'" title="'+esc(name)+'">'+(it?'<img src="'+itemImg(it)+'" alt="">':esc(name))+'<i>×</i></button>';}
function drawItems(){
 const g=f.group,[gn,max]=GROUPS[g];
 let h='<div class="lb-chips">'+Object.entries(GROUPS).map(([k,[n,m]])=>'<button type="button" data-grp="'+k+'" class="'+(g===k?"on":"")+'">'+n+' '+f[k].length+'/'+m+'</button>').join("")+'</div>';
 h+='<div class="lb-box"><div class="lb-sel">'+(f[g].length?f[g].map((n,i)=>itemTile(n,g,i)).join(""):'<span class="lb-note">No '+gn.slice(3).toLowerCase()+' items yet. Search below and tap to add.</span>')+'</div>'+
  '<input class="lb-in" id="lbQ" placeholder="Search items" value="'+esc(f.q)+'" autocomplete="off" style="margin-top:6px"><div class="lb-res"></div></div>';
 sec.querySelector(".lb-items").innerHTML=h;drawResults();
}
function drawResults(){
 const q=norm(f.q),el=sec.querySelector(".lb-res");if(!el)return;
 const list=items().filter(i=>!q||norm(i.name).includes(q)||norm(i.plaintext||"").includes(q)).slice(0,q?40:30);
 el.innerHTML=list.map(i=>'<button type="button" data-add="'+esc(i.name)+'" title="'+esc(i.name)+'"><img src="'+itemImg(i)+'" alt="'+esc(i.name)+'" loading="lazy"></button>').join("");
}
function readText(){
 const v=id=>((sec.querySelector("#"+id)||{}).value||"").trim();
 f.champ=v("lbChamp");f.title=v("lbTitle");f.about=v("lbAbout");f.combo=v("lbCombo");f.tip=v("lbTip");
}
function problems(){
 readText();
 const c=champOf(f.champ),p=[];
 if(!c)p.push("a champion");if(!f.lane)p.push("a lane");if(!f.title)p.push("a build name");
 if(!f.tree||f.primary.some(x=>!x))p.push("a keystone and one rune from each row");
 if(!f.secTree||f.secondary.length<2)p.push("2 runes from a second tree");
 if(f.shards.some(x=>!x))p.push("3 shards");
 if(f.skill.length<3)p.push("a skill order");
 if(!f.core.length)p.push("at least one core item");
 if(!f.about)p.push("what the build is about");
 if(f.title&&baseNames.has(norm(f.title)))p.push("a different name ("+f.title+" is already a build)");
 return p;
}
function setMsg(t,err){msg=t;const el=sec.querySelector(".lb-msg");if(el)el.innerHTML=t?'<div class="'+(err?"lb-err":"lb-note")+'">'+t+'</div>':'';}
function record(status){
 const c=champOf(f.champ);
 return {title:f.title,champ:c.name,lane:f.lane,skill:f.skill.join(" → "),start:f.start.slice(),core:f.core.slice(),sit:f.sit.slice(),
  runes:{tree:f.tree,primary:f.primary.slice(),secTree:f.secTree,secondary:f.secondary.slice(),shards:f.shards.slice()},
  about:f.about,combo:f.combo||"",tip:f.tip||"",by:me(),ts:Date.now(),status};
}
/* The same build from this form only saves once; another tap updates it. */
function idFor(){const ex=Object.entries(labs).find(([,b])=>b&&b.by===me()&&norm(b.title)===norm(f.title));return ex?ex[0]:("b"+Date.now().toString(36)+Math.random().toString(36).slice(2,5));}
async function submit(play){
 const p=problems();
 if(p.length){setMsg("Still need: "+p.join(", ")+".",true);return;}
 const taken=Object.entries(labs).find(([,b])=>b&&b.by!==me()&&b.status!=="no"&&norm(b.title)===norm(f.title));
 if(taken){setMsg("Someone already made a build called "+esc(f.title)+". Pick another name.",true);return;}
 const id=idFor(),old=labs[id];
 const status=old&&old.status==="ok"?"ok":play&&(!old||old.status==="own")?"own":"wait";
 const ok=await put(id,record(status));
 if(!ok){setMsg("Couldn't save it. Check your connection and try again.",true);return;}
 if(play){playIt(id);return;}
 if(window.squadPost&&API&&API.room())window.squadPost("made a build in the 🧪 Build Lab: "+f.title+" ("+f.champ+")","🧪 Build Lab");
 setMsg("💡 Sent! "+(me()===APPROVER?"It's in the list below: ✅ put it on the wheel when you're ready.":"Cody will see it in the list below."));
}
function playIt(id){
 const b=labs[id];if(!b)return;
 if(!G||!G.lockAs){setMsg("Couldn't lock in from here.",true);return;}
 if(G.canLock&&!G.canLock()){setMsg((G.lockedFor&&G.lockedFor(me()))?"You're already locked in this game. Use 🔓 Change my pick on the Wheel first.":"You can only lock in before the game starts.",true);return;}
 if(G.lockAs({kind:"fun",pick:b.title,role:b.lane,weight:0,wheel:"🧪 Build Lab"})){
  setMsg("🔒 Locked in on <b>"+esc(b.title)+"</b>. Its guide is under 📚 Builds.");
  if(API)API.toast("🔒 Locked in on "+esc(b.title),4000);
 }
}
sec.addEventListener("click",e=>{
 const t=e.target.closest("button");if(!t||!sec.contains(t))return;
 const d=t.dataset;
 if(d.lb==="reload"){load();return;}
 if(d.lb==="suggest"){submit(false);return;}
 if(d.lb==="play"){submit(true);return;}
 if(d.lb==="clear"){if(!confirm("Clear this build and start over?"))return;f=blank();made=false;skeleton();drawList();return;}
 if(d.lane){f.lane=d.lane;drawLanes();return;}
 if(d.tree){if(f.tree!==d.tree){f.tree=d.tree;f.primary=[null,null,null,null];if(f.secTree===d.tree){f.secTree="";f.secondary=[];}}drawRunes();return;}
 if(d.pr!=null){f.primary[+d.pr]=d.rn;drawRunes();return;}
 if(d.sec){if(f.secTree!==d.sec){f.secTree=d.sec;f.secondary=[];}drawRunes();return;}
 if(d.sr){
  /* Two runes from different rows of the second tree: picking a third row drops the oldest. */
  const s=treeOf(f.secTree),rowOf=n=>s.slots.findIndex(sl=>sl.runes.some(r=>r.name===n));
  if(f.secondary.includes(d.sr))f.secondary=f.secondary.filter(x=>x!==d.sr);
  else{const row=rowOf(d.sr);f.secondary=f.secondary.filter(x=>rowOf(x)!==row);f.secondary.push(d.sr);if(f.secondary.length>2)f.secondary.shift();}
  drawRunes();return;
 }
 if(d.sh!=null){f.shards[+d.sh]=d.sn;drawRunes();return;}
 if(d.sk){
  if(d.sk==="x")f.skill=[];else if(!f.skill.includes(d.sk))f.skill.push(d.sk);
  if(f.skill.length===2)f.skill.push(["Q","W","E"].find(k=>!f.skill.includes(k)));
  drawSkill();return;
 }
 if(d.grp){f.group=d.grp;drawItems();return;}
 if(d.add){const g=f.group,max=GROUPS[g][1];if(f[g].length>=max){setMsg(GROUPS[g][0]+" is full ("+max+" items).",true);return;}f[g].push(d.add);setMsg("");drawItems();const q=sec.querySelector("#lbQ");if(q&&f.q)q.focus();return;}
 if(d.rm){const [g,i]=d.rm.split(":");f[g].splice(+i,1);drawItems();return;}
 /* List buttons */
 const b=labs[d.id];if(!b)return;
 if(d.do==="guide"){if(typeof showBuildGuide==="function")showBuildGuide(b.lane,b.title);return;}
 if(d.do==="play"){playIt(d.id);drawList();return;}
 if(d.do==="ok"){patch(d.id,{status:"ok"});if(window.squadPost&&API&&API.room())window.squadPost("put "+b.title+" on the "+LANES[b.lane]+" Fun Builds wheel","🧪 Build Lab");return;}
 if(d.do==="no"){patch(d.id,{status:"no"});return;}
 if(d.do==="ask"){patch(d.id,{status:"wait"});return;}
 if(d.do==="off"){if(!confirm("Take "+b.title+" off the wheel?"))return;patch(d.id,{status:"wait"});return;}
 if(d.do==="del"){if(!confirm("Delete "+b.title+"?"))return;
  const wd=typeof wheelData!=="undefined"?wheelData.fun[b.lane]:null;if(wd){const i=wd.indexOf(b.title);if(i>=0)wd.splice(i,1);}
  delete labs[d.id];drawList();fetch(STORE+"/"+d.id+".json",{method:"DELETE"}).catch(()=>{});return;}
});
sec.addEventListener("input",e=>{
 if(e.target.id==="lbQ"){f.q=e.target.value;drawResults();}
 if(e.target.id==="lbChamp"){f.champ=e.target.value;drawChamp();}
});

/* ---------- The list ---------- */
const opened=new Set();
function card(id,b){
 const c=champOf(b.champ),mine=b.by===me(),boss=me()===APPROVER;
 const keyRune=(A().runes||[]).flatMap(t=>t.slots[0].runes).find(r=>r.name===b.runes.primary[0]);
 const btns=['<button type="button" class="btn small secondary" data-id="'+id+'" data-do="guide">📖 Guide</button>',
  '<button type="button" class="btn small secondary" data-id="'+id+'" data-do="play">🎮 Play it this game</button>'];
 if(boss&&b.status==="wait")btns.push('<button type="button" class="btn small" data-id="'+id+'" data-do="ok">✅ Put on the wheel</button><button type="button" class="btn small secondary" data-id="'+id+'" data-do="no">✖ Not this one</button>');
 if(boss&&b.status==="ok")btns.push('<button type="button" class="btn small secondary" data-id="'+id+'" data-do="off">Take off the wheel</button>');
 if(mine&&b.status==="own")btns.push('<button type="button" class="btn small secondary" data-id="'+id+'" data-do="ask">💡 Suggest for the wheel</button>');
 if(mine||boss)btns.push('<button type="button" class="btn small secondary" data-id="'+id+'" data-do="del">Delete</button>');
 return '<details class="lb-c" data-k="'+id+'"'+(opened.has(id)?" open":"")+'><summary>'+(c?'<img src="'+champImg(c)+'" alt="">':'')+
  '<div><b>'+esc(b.title)+'</b><small>'+esc(b.champ)+' · '+LANES[b.lane]+' · by '+esc(nameOf(b.by))+'<br>'+STATUS[b.status]+'</small></div></summary>'+
  '<div class="lb-b"><div class="lb-mini">'+(keyRune?'<img class="rn" src="'+runeImg(keyRune.icon)+'" alt="" title="'+esc(keyRune.name)+'">':'')+
  (b.core||[]).map(n=>{const it=itemOf(n);return it?'<img src="'+itemImg(it)+'" alt="" title="'+esc(n)+'">':'';}).join("")+'</div>'+
  '<div>'+esc(b.about)+'</div><div class="lb-act">'+btns.join("")+'</div></div></details>';
}
function drawList(){
 const all=Object.entries(labs).filter(([,b])=>b&&b.title&&b.runes&&LANES[b.lane]);
 const order={wait:0,ok:1,own:2,no:3};
 all.sort((a,b)=>(order[a[1].status]-order[b[1].status])||(b[1].ts-a[1].ts));
 const waiting=all.filter(([,b])=>b.status==="wait").length;
 listEl.innerHTML='<div class="lb-h" style="margin-top:20px">🧪 Lab builds'+(waiting?" · "+waiting+" waiting":"")+'</div>'+
  (busy&&!loaded?'<p class="lb-note">Loading…</p>':all.length?all.map(([id,b])=>card(id,b)).join(""):'<p class="lb-note">No Lab builds yet. Make the first one above.</p>');
}
listEl.addEventListener("toggle",e=>{const p=e.target;if(!p.dataset||!p.dataset.k)return;if(p.open)opened.add(p.dataset.k);else opened.delete(p.dataset.k);},true);

/* Draw the form once Riot's data is in (it's what the champion, rune and item pickers use). */
const onTab=()=>{if(document.body.dataset.tab!=="lab")return;if(!made){skeleton();drawList();if(!ready())setTimeout(onTab,800);}};
new MutationObserver(onTab).observe(document.body,{attributes:true,attributeFilter:["data-tab"]});
skeleton();drawList();onTab();
/* Load the builds right away, so approved ones are on the wheels and played ones have guides. */
load();
window.srLab={load,builds:()=>labs};
})();
