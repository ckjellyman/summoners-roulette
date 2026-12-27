(function(){
/* 🎭 Team Comp and 🎯 Team Strategy wheels (600 gold each in the 🛒 Shop, rooms only).
   Anyone can buy one before anybody locks in. The buyer's page rolls the result and writes it to
   rooms/<C>/round/team = {type:"comp"|"strat", idx, sub, by, ts}. Every page then spins the same
   wheel to the same slice, skips everyone's normal wheels and locks each player in on the team
   result (lock kind "team"). Bets and the rest of the game carry on as normal.
   After the game it's a challenge worth TEAM_GOLD: Riot checks what it can (champion played,
   summoner spells, Heartsteel), the rest is "did we do it?". */
const API=window.squadAPI,G=window.srGamble;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
const PRICE=600,TEAM_GOLD=150;
const TELEPORT=12,HEARTSTEEL=3084;

const COMP=[
 {icon:"🥷",name:"All stealth",color:"#4b3a7a",champs:["Twitch","Teemo","Shaco","Evelynn","Akshan","Vayne","Rengar","Kha'Zix","Akali","Wukong","LeBlanc","Pyke","Kai'Sa","Senna","Viego","Talon","Neeko","Qiyana"],extra:["Galio","Shen","Orianna"],extraNote:"Combo picks to go with the stealth"},
 {icon:"🍄",name:"All yordles",color:"#5d8a3a",hideList:true,note:"Any yordle.",champs:["Teemo","Tristana","Veigar","Lulu","Poppy","Corki","Heimerdinger","Kennen","Rumble","Ziggs","Gnar","Fizz","Kled","Vex","Amumu","Yuumi"]},
 {icon:"🏹",name:"All marksmen",color:"#a8692a",tag:"Marksman",note:"Any champion Riot calls a marksman.",champs:["Jinx","Caitlyn","Ashe","Vayne","Draven","Ezreal","Jhin","Kai'Sa","Lucian","Miss Fortune","Sivir","Tristana","Twitch","Varus","Xayah","Zeri","Aphelios","Kalista","Kog'Maw","Samira","Nilah","Smolder","Corki","Senna","Quinn","Graves","Kindred"]},
 {icon:"🪝",name:"All hooks",color:"#2f7f8a",champs:["Thresh","Nautilus","Pyke","Blitzcrank","Darius","Ivern","Kalista","Urgot","Skarner"]},
 {icon:"🌍",name:"All global ults",short:"Global ults",color:"#2f5fa8",champs:["Shen","Pantheon","Twisted Fate","Briar","Xerath","Gangplank","Ezreal","Ashe","Jinx","Draven","Ziggs","Karthus","Soraka","Nocturne","Senna"]},
 {icon:"🛡️",name:"All supports",color:"#3f9a6a",hideList:true,tag:"Support",note:"Any support. Someone still has to go top and jungle.",champs:["Thresh","Leona","Nautilus","Lulu","Janna","Nami","Soraka","Sona","Yuumi","Karma","Morgana","Blitzcrank","Braum","Rakan","Pyke","Bard","Zyra","Brand","Taric","Alistar","Rell","Milio","Renata Glasc","Seraphine","Senna","Zilean"]},
 {icon:"❤️",name:"All Heartsteel",color:"#a83a4a",note:"Any champion. Everyone builds Heartsteel.",champs:[]},
 {icon:"💀",name:"Revives and death passives",short:"Revives",color:"#5a5a6a",champs:["Zac","Sion","Kog'Maw","Zilean","Anivia","Akshan","Kindred","Karthus","Taric","Kayle","Tryndamere","Renata Glasc"]},
 {icon:"💨",name:"Run fast",color:"#c4a32a",note:"Team speed buffs or just fast.",champs:["Kled","Karma","Zilean","Master Yi","Nami","Nunu","Sivir","Rakan","Olaf","Hecarim","Rammus","Singed","Bard","Janna","Lulu"]}
];
const INVADE=["their top side jungle","their bot side jungle","top lane","mid lane","bot lane"];
const STRAT=[
 {icon:"🌀",name:"Everyone takes TP",short:"All TP",color:"#7a4fb0",desc:"Everyone runs Teleport this game.",spell:TELEPORT},
 {icon:"⬆️",name:"Roam top",color:"#a8562a",desc:"Kill their top laner as much as possible. Every free moment goes top."},
 {icon:"⬇️",name:"Roam bot",color:"#2a7fa8",desc:"Kill their bot lane as much as possible. Every free moment goes bot."},
 {icon:"🐺",name:"Hunt their jungler",short:"Hunt jungler",color:"#6a3a3a",desc:"Hunt their jungler all game. Anyone nearby joins when they show."},
 {icon:"🐉",name:"Every dragon",color:"#c4602a",desc:"Take every dragon when it spawns, with everyone there."},
 {icon:"👏",name:"\"wp\" on every kill",short:"\"wp\" on kills",color:"#2a8a7a",desc:"Everyone types \"wp\" in chat whenever an enemy dies."},
 {icon:"🚪",name:"Level 1 invade",color:"#8a2a5a",desc:"Everyone invades at level 1.",sub:INVADE},
 {icon:"🛟",name:"Play safe",color:"#2a6a8a",desc:"\"Play safe\": 4 or 5 of you dive one lane under their tower, at least 2 or 3 times by 20 minutes."},
 {icon:"🎯",name:"Hunt the ADC",color:"#a82a2a",desc:"After 15 minutes, hunt their ADC. Every ult goes on the ADC."}
];
const WHEELS={
 comp:{icon:"🎭",title:"Team Comp",list:COMP,desc:"Everyone skips their wheel and plays a champion that fits the theme the team wheel lands on."},
 strat:{icon:"🎯",title:"Team Strategy",list:STRAT,desc:"Everyone skips their wheel, picks their own champions, and plays the strategy the team wheel lands on."}
};
const sliceOf=t=>t&&WHEELS[t.type]?WHEELS[t.type].list[t.idx]:null;
const labelOf=t=>{const s=sliceOf(t);if(!s)return "";return s.icon+" "+s.name+(t.sub?": "+t.sub:"");};

/* ---------- Room data ---------- */
const round=()=>G.round();
const team=()=>{const r=round(),t=r.team;return t&&WHEELS[t.type]?t:null;};
const lockedFor=id=>G.lockedFor(id);
const isSkip=id=>{const c=(API.state().current||{})[id];return !!(c&&c.lock&&c.lock.kind==="skip");};
function blockReason(){
 if(!API.room())return "Join a room first";
 const r=round();
 if(r.phase!=="pick")return "Only before bets open";
 if(team())return "This game already has a team wheel";
 /* Players skipping the wheel (just bets) stay out of team wheels. */
 const ids=Object.keys(playerNames).filter(id=>lockedFor(id)&&!isSkip(id));
 if(ids.length)return ids.map(id=>playerNames[id]).join(", ")+(ids.length>1?" are":" is")+" already locked in. Team wheels are only before anyone locks in";
 return "";
}
function buy(type){
 if(blockReason()||!WHEELS[type])return;
 if(G.goldOf(me())<PRICE){API.toast("Not enough gold");return;}
 /* Never the same result as the last few team wheels of this type in this room. */
 const list=WHEELS[type].list,recent=(((API.state().teamLast||{})[type])||[]).filter(i=>i<list.length);
 const pool=list.map((x,i)=>i).filter(i=>!recent.includes(i)),idx=(pool.length?pool:list.map((x,i)=>i))[Math.floor(Math.random()*(pool.length||list.length))],s=list[idx];
 const sub=s.sub?s.sub[Math.floor(Math.random()*s.sub.length)]:null;
 G.addGold(-PRICE,WHEELS[type].title+" wheel");
 API.update({"round/team":{type,idx,sub,by:me(),n:round().n,ts:API.TS},["teamLast/"+type]:[idx].concat(recent.filter(i=>i!==idx)).slice(0,4)});
 if(window.squadPost)window.squadPost("bought the "+WHEELS[type].icon+" "+WHEELS[type].title+" wheel for everyone!","🛒 Shop");
}

/* ---------- The shared spin ---------- */
const css=`
.tm-card{width:min(100%,520px)}
.mg-overlay.tm-ov{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(0,0,0,.88)}
.tm-card{overflow-x:hidden}
.tm-wheel{position:relative;width:min(78vw,300px);height:min(78vw,300px);margin:14px auto 6px}
.tm-disc{width:100%;height:100%;border-radius:50%;overflow:hidden;contain:paint;box-shadow:0 0 0 5px #c8aa6e,0 0 30px #0ac8b955}
.tm-wheel canvas{display:block;width:100%;height:100%;will-change:transform;transition:transform 5s cubic-bezier(.12,.72,.08,1)}
.tm-wheel i{position:absolute;left:50%;top:-10px;transform:translateX(-50%);width:0;height:0;border-left:13px solid transparent;border-right:13px solid transparent;border-top:24px solid #f1d99a;filter:drop-shadow(0 2px 3px #000)}
.tm-res{min-height:1.5em;font:800 1.2rem Georgia,serif;color:#f1d99a;margin-top:6px}
.tm-desc{color:#cdbe91;margin:6px 0}
.tm-champs{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:8px 0}
.tm-champs span{display:inline-flex;align-items:center;gap:5px;padding:4px 9px 4px 4px;border-radius:99px;background:#0b1421;border:1px solid #233246;font:700 .8rem system-ui;color:#f0e6d2}
.tm-champs img{width:22px;height:22px;border-radius:50%}
.tm-sub{font:800 .72rem system-ui;letter-spacing:.08em;text-transform:uppercase;color:#0ac8b9;margin-top:10px}
.tm-banner{margin:8px auto;max-width:560px;padding:9px 12px;border-radius:10px;border:1px solid #c8aa6e;background:linear-gradient(90deg,#1a1430,#0b1421);color:#f0e6d2;font:700 .92rem system-ui;text-align:center}
.tm-banner button{margin-left:8px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

function champImg(name){
 const champs=(typeof riotAssets!=="undefined"&&riotAssets.champions)||{};
 const c=Object.values(champs).find(x=>norm(x.name)===norm(name)||norm(x.id)===norm(name)||norm(x.name).startsWith(norm(name)));
 return c&&typeof ddragonRoot!=="undefined"&&riotAssets.version?ddragonRoot+riotAssets.version+"/img/champion/"+c.image.full:"";
}
function champChips(list){
 return '<div class="tm-champs">'+list.map(n=>{const u=champImg(n);return '<span>'+(u?'<img src="'+u+'" alt="" onerror="this.remove()">':'')+esc(n)+'</span>';}).join("")+'</div>';
}
function resultHtml(t){
 const s=sliceOf(t),w=WHEELS[t.type];if(!s)return "";
 let h='<div class="tm-desc">'+(t.type==="comp"?esc(s.note||"Everyone plays one of these."):esc(s.desc)+(t.sub?" Where: <b>"+esc(t.sub)+"</b>.":""))+'</div>';
 if(t.type==="comp"&&s.champs.length&&!s.hideList)h+=champChips(s.champs);
 if(s.extra)h+='<div class="tm-sub">'+esc(s.extraNote||"Also fits")+'</div>'+champChips(s.extra);
 h+='<p class="mg-sub" style="margin-top:10px">'+(t.type==="strat"?"Pick any champions you want. ":"")+'Everyone who does it gets <b class="gb-gold">+'+TEAM_GOLD+'</b> gold. '+(canRiot(t)?"📡 Riot checks it after the game.":"After the game you each say if you did it.")+'</p>';
 return h;
}
function drawWheel(cv,list){
 const ctx=cv.getContext("2d"),N=list.length,R=cv.width/2,seg=Math.PI*2/N;
 list.forEach((s,i)=>{
  const a0=-Math.PI/2+i*seg;
  ctx.beginPath();ctx.moveTo(R,R);ctx.arc(R,R,R,a0,a0+seg);ctx.closePath();ctx.fillStyle=s.color;ctx.fill();
  ctx.strokeStyle="#0b1421";ctx.lineWidth=3;ctx.stroke();
  ctx.save();ctx.translate(R,R);ctx.rotate(a0+seg/2);ctx.textAlign="right";ctx.fillStyle="#fff";ctx.font="bold 30px system-ui";
  ctx.shadowColor="#000";ctx.shadowBlur=4;ctx.fillText(s.icon,R-16,10);
  ctx.font="bold 19px system-ui";const n0=s.short||s.name,nm=n0.length>16?n0.slice(0,15)+"…":n0;ctx.fillText(nm,R-58,7);ctx.restore();
 });
 ctx.beginPath();ctx.arc(R,R,34,0,Math.PI*2);ctx.fillStyle="#071723";ctx.fill();ctx.lineWidth=5;ctx.strokeStyle="#c8aa6e";ctx.stroke();
}
let ov=null;
function overlay(t,animate){
 if(ov)ov.remove();
 const w=WHEELS[t.type];
 ov=document.createElement("div");ov.className="mg-overlay tm-ov";
 ov.innerHTML='<div class="mg-card tm-card"><div class="mg-kicker">'+w.icon+' Team wheel · bought by '+esc(playerNames[t.by]||t.by)+'</div><h2>'+w.title+'</h2>'+
  '<p class="mg-sub">'+esc(w.desc)+'</p><div class="tm-wheel"><div class="tm-disc"><canvas width="600" height="600"></canvas></div><i></i></div><div class="tm-res">&nbsp;</div><div class="tm-body"></div>'+
  '<button class="btn'+(animate?' hidden':'')+'" type="button" data-tmx>Let\'s go</button></div>';
 document.body.appendChild(ov);
 const cv=ov.querySelector("canvas"),N=w.list.length,segDeg=360/N;
 drawWheel(cv,w.list);
 const show=()=>{
  if(!ov)return;
  ov.querySelector(".tm-res").textContent=labelOf(t);
  ov.querySelector(".tm-body").innerHTML=resultHtml(t);
  ov.querySelector("[data-tmx]").classList.remove("hidden");
 };
 ov.querySelector("[data-tmx]").onclick=()=>{ov.remove();ov=null;sync();};
 /* Land the slice under the pointer: rotating clockwise by R moves angle a to a+R. */
 const jitter=(Math.random()-.5)*segDeg*.6,rot=360*6-((t.idx+.5)*segDeg)+jitter;
 if(!animate){cv.style.transition="none";cv.style.transform="rotate("+rot+"deg)";show();return;}
 try{if(typeof playWheelTicks==="function")playWheelTicks();}catch(e){}
 requestAnimationFrame(()=>requestAnimationFrame(()=>{cv.style.transform="rotate("+rot+"deg)";}));
 setTimeout(()=>{if(window.wheelChime)window.wheelChime();show();},5200);
}

/* ---------- Everyone skips their wheel and locks in on the team result ---------- */
function lockMe(t){
 const n=round().n,id=me(),c=((API.state().current||{})[id])||{};
 /* Already locked in on anything this game (the team pick, skipping, or your own pick after going back
    to the Main Wheel): never overwrite it. Team wheels can only be bought before anyone locks in, so a
    different lock means you chose to leave the team wheel. */
 if(c.locked&&c.lockedRound===n&&c.lock)return;
 /* Went back to the Main Wheel (↩ under the wheel): you're off the team wheel this game. */
 if((round().teamOut||{})[id])return;
 if(G.clearPending)G.clearPending();
 try{if(typeof cancelSpin==="function")cancelSpin();if(typeof goMain==="function")goMain();}catch(e){}
 const lock={kind:"team",team:t.type,idx:t.idx,sub:t.sub||null,pick:labelOf(t),role:""};
 API.update({["current/"+id]:{steps:[{wheel:WHEELS[t.type].icon+" "+WHEELS[t.type].title,result:labelOf(t)}],ts:API.TS,round:n,locked:true,lockedRound:n,lock}});
}
const banner=document.createElement("div");banner.className="tm-banner hidden";
{const lb=document.querySelector(".gb-lockbar");if(lb)lb.insertAdjacentElement("beforebegin",banner);}
banner.addEventListener("click",e=>{
 if(e.target.closest("[data-tmo]")){const t=team();if(t)overlay(t,false);}
});
let seen={};
function sync(){
 /* Once the game is over the team wheel was for that game; the wheel has moved on. */
 const t=API.room()&&!["settle","done"].includes(round().phase)?team():null;
 if(!t||(round().teamOut||{})[me()]){banner.classList.add("hidden");return;}
 const key=API.room()+":"+round().n+":"+(t.ts||"");
 const h=WHEELS[t.type].icon+" Team wheel: <b>"+esc(labelOf(t))+'</b><button class="btn secondary small" type="button" data-tmo>'+(t.type==="comp"?"See champions":"Details")+'</button>';
 if(banner._h!==h){banner._h=h;banner.innerHTML=h;}
 banner.classList.remove("hidden");
 if(!seen[key]){seen[key]=true;overlay(t,API.now()-(t.ts||0)<20000);}
 /* Lock in once you've seen the result, so the lobby popup doesn't cover the spin. */
 if(!ov||!document.body.contains(ov))lockMe(t);
}
API.onChange(sync);
setTimeout(sync,1500);
setInterval(sync,3000);

/* ---------- After the game: did we do it? ---------- */
function champMatches(s,p){
 if(!p||!p.champion)return null;
 const champs=(typeof riotAssets!=="undefined"&&riotAssets.champions)||{};
 const c=Object.values(champs).find(x=>norm(x.id)===norm(p.champion));
 if(s.tag&&c&&(c.tags||[]).includes(s.tag))return true;
 const names=[norm(p.champion)];if(c)names.push(norm(c.id),norm(c.name));
 return s.champs.concat(s.extra||[]).some(w=>names.some(n=>n===norm(w)||n.startsWith(norm(w))));
}
function canRiot(t){const s=sliceOf(t);return !!s&&(t.type==="comp"||!!s.spell);}
/* true / false, or null when Riot can't tell. */
function check(lock,p){
 const t={type:lock.team,idx:lock.idx,sub:lock.sub},s=sliceOf(t);
 if(!s||!p)return null;
 if(t.type==="comp"){
  if(!s.champs.length)return p.buys?p.buys.some(([id])=>id===HEARTSTEEL):null;
  return champMatches(s,p);
 }
 if(s.spell)return p.spells?p.spells.includes(s.spell):null;
 return null;
}
window.srTeam={PRICE,GOLD:TEAM_GOLD,WHEELS,buy,blockReason,check,labelOf,team,canRiot:lock=>canRiot({type:lock.team,idx:lock.idx})};
})();
