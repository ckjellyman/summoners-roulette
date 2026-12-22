(function(){
/* 🛒 Shop: spend your session gold.
   For yourself:  🎟 Extra reroll, 🛡️ Shield (blocks the next sabotage aimed at you).
   Sabotage (rooms only, anonymous, only on players who haven't locked in yet):
     📜 Forced rule: a spin of their Rules Wheel lands on their card.
     🧭 Pick their lane: they have to play the lane you choose (trade for it in champ select).
     🎯 No autofill: they have to pick a lane themselves now and queue for it.
     Both lane sabotages only work before the target has spun this game, so they can fix their queue.
     🔁 Forced reroll: their result is thrown out and they spin the Main Wheel again.
     🎰 Rigged wheel: their next Main Wheel spin lands on Fun, Low Mastery or Rules. They find out after.
   Each sabotage can hit the same player once per game. Sabotages are stored in rooms/<C>/shop/hits
   and the target's own page applies them (their rules, their wheel). If the target locks in
   before it lands, the buyer gets the gold back. A Shield blocks it and the gold is gone. */
const API=window.squadAPI,G=window.srGamble;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ITEMS={
 reroll:{icon:"🎟",name:"Extra reroll",price:200,self:true,desc:"+1 reroll for this session."},
 shield:{icon:"🛡️",name:"Shield",price:250,self:true,room:true,desc:"Blocks the next sabotage aimed at you. You can hold one at a time."},
 rule:{icon:"📜",name:"Forced rule",price:350,desc:"Spins their Rules Wheel. The rule lands on their card."},
 lane:{icon:"🧭",name:"Pick their lane",price:300,desc:"They have to play the lane you choose. Only before they spin, so they can change their queue."},
 ownlane:{icon:"🎯",name:"No autofill",price:250,desc:"They have to pick a lane right now and queue for it. Only before they spin."},
 forcereroll:{icon:"🔁",name:"Forced reroll",price:400,desc:"Throws out their result. They spin the Main Wheel again."},
 rig:{icon:"🎰",name:"Rigged wheel",price:375,desc:"Their next Main Wheel spin lands where you choose. They only find out after it lands. Only before they spin."}
};
/* Main Wheel slices the Rigged wheel can force, by their label on the wheel. */
const RIG={fun:["🎨 Fun","Fun wheel"],low:["🥴 Low Mastery","The low wheel"],rules:["📜 Rules","Rules Wheel"]};
const SABOTAGE=["rule","lane","ownlane","forcereroll","rig"];
const LANE_TYPES=["lane","ownlane"];
const LANES={top:"🛡️ Top",jungle:"🌲 Jungle",mid:"✨ Mid",adc:"🏹 ADC",support:"💚 Support"};

const css=`
#shopOpen{margin-left:6px}
.sr-tools{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:4px 0}
.sr-tools .btn{margin-left:0!important}
.sr-tools #myBuildOpen{padding:10px 22px;font-size:.95rem}
.sr-more{margin-top:2px}
.mg-card.sh-card{width:min(100%,520px);text-align:left}
.sh-gold{font:800 1.05rem system-ui;color:#f1d99a}
.sh-sec{margin:14px 0 6px;font:800 .75rem system-ui;letter-spacing:.08em;text-transform:uppercase;color:#0ac8b9}
.sh-item{display:grid;grid-template-columns:34px 1fr auto;gap:10px;align-items:center;padding:9px 10px;margin-bottom:6px;border-radius:10px;background:#0b1421;border:1px solid #233246}
.sh-item .ic{font-size:1.5rem;text-align:center}
.sh-item b{color:#f0e6d2}.sh-item small{display:block;color:#a09b8c;font-size:.78rem;margin-top:2px}
.sh-item .why{color:#e0504f}
.sh-buy{white-space:nowrap}
.sh-buy:disabled{opacity:.45;cursor:not-allowed;filter:grayscale(.6);transform:none}
.sh-targets,.sh-lanes{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}
.sh-chip{padding:7px 11px;border-radius:99px;border:1px solid #45566d;background:#101c2c;color:#f0e6d2;font:700 .85rem system-ui;cursor:pointer}
.sh-chip.on{border-color:#e4c77f;background:#2a2212;box-shadow:0 0 10px #e4c77f55}
.sh-chip:disabled{opacity:.4;cursor:not-allowed}
.sh-note{font:500 .78rem system-ui;color:#8a8576;margin-top:8px}
.role.sh-blocked{opacity:.3;filter:grayscale(1)}
.role.sh-forced{border-color:#e0504f!important;box-shadow:0 0 14px #e0504f66!important}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* ---------- Room data ---------- */
const shop=()=>API.state().shop||{};
const hits=()=>shop().hits||{};
const hasShield=id=>!!(shop().shield||{})[id];
const roundN=()=>API.roundN();
const locked=id=>!!(G&&G.lockedFor&&G.lockedFor(id));
const cardOf=id=>(API.state().current||{})[id]||null;
function members(){
 const ids=new Set(API.online());Object.keys(API.state().current||{}).forEach(id=>ids.add(id));
 return [...ids].filter(id=>playerNames[id]&&id!==me());
}
const usedOn=(id,type)=>Object.values(hits()).some(h=>h&&h.to===id&&h.type===type&&h.round===roundN()&&h.res!=="fizzled");
/* Has this player spun anything this game? */
const spun=id=>{const c=cardOf(id);return !!(c&&c.round===roundN()&&(c.steps||[]).length);};

/* Why can't this sabotage hit that player right now? "" means it can. */
function blockReason(type,id){
 if(!id)return "Pick a target";
 if(locked(id))return playerNames[id]+" is already locked in";
 if(type==="rig"&&spun(id))return playerNames[id]+" already spun. Rig it before they spin";
 if(LANE_TYPES.includes(type)){
  if(LANE_TYPES.some(t=>usedOn(id,t)))return playerNames[id]+"'s lane is already set this game";
  if(spun(id))return playerNames[id]+" already spun. Lane sabotages only work before the spin";
 }
 if(usedOn(id,type))return playerNames[id]+" already got one this game";
 if(type==="forcereroll"&&!spun(id))return playerNames[id]+" hasn't spun anything yet";
 return "";
}

/* ---------- Buying ---------- */
function pay(type,why){
 const it=ITEMS[type];
 if(G.goldOf(me())<it.price){API.toast("Not enough gold");return false;}
 G.addGold(-it.price,why||it.name);return true;
}
function buy(type,target,lane){
 const it=ITEMS[type];
 if(type==="reroll"){
  if(!pay(type))return;
  sessions[me()].rerollsLeft++;refreshSessionStatus();
  API.toast("🎟 +1 reroll. You have "+sessions[me()].rerollsLeft+".");
 }else if(type==="shield"){
  if(!API.room()||hasShield(me()))return;
  if(!pay(type))return;
  API.write("shop/shield/"+me(),true);
  API.toast("🛡️ Shield up. The next sabotage aimed at you gets blocked.");
 }else{
  if(!API.room()||blockReason(type,target))return;
  if(type==="lane"&&!LANES[lane])return;
  if(type==="rig"&&!RIG[lane])return;
  if(!pay(type,it.name+" on "+playerNames[target]))return;
  API.write("shop/hits/"+API.key(),{by:me(),to:target,type,lane:lane||null,round:roundN(),price:it.price,ts:API.TS});
  API.toast("😈 Sent. "+esc(playerNames[target])+" won't know it was you.");
 }
 draw();
}

/* 🎨 Pick your fun build (free): put that lane's Fun Builds wheel up with your choice as the result,
   exactly as if the wheel had landed on it, so Lock In, the build guide and the room card all work as usual. */
window.srPickBuild=()=>{if(window.srLibrary)window.srLibrary.open({onPick:pickBuild});};
function pickBuild(lane,label){
 if(G.lockedFor&&G.lockedFor(me())){API.toast("You're locked in this game");return;}
 const entries=(wheelData.fun||{})[lane]||[];
 const names=entries.map(e=>Array.isArray(e)?e[0]:e),REV={"AP Miss Fortune":"AP MF","AP Blitzcrank":"AP Blitz"};
 const wl=names.includes(label)?label:names.includes(REV[label])?REV[label]:null;
 if(!wl){API.toast("That build isn't on the "+(LANES[lane]||lane)+" wheel");return;}
 if(G.clearPending)G.clearPending();
 setWheel(roleNames[lane]+" · Fun Builds","You picked your own "+roleNames[lane]+" fun build.",entries,"🎡 Spin Fun Builds","","fun",lane);
 spinButton.classList.add("hidden");resultBox.textContent="Result: "+wl+" (picked)";
 try{const u=sessions[me()].used;u.fun=u.fun||[];if(!u.fun.includes(wl))u.fun.push(wl);}catch(e){}
 window.handleResult(wl);
 if(window.squadPost)window.squadPost("picked their own fun build: "+wl,"🎨 Shop");
 setTimeout(()=>{const lb=document.getElementById("lockIn");if(lb)lb.scrollIntoView({behavior:"smooth",block:"center"});},400);
}

/* ---------- Landing a sabotage (runs on the target's page) ---------- */
const handled=new Set();
function landHits(){
 if(!API.room())return;
 for(const [k,h] of Object.entries(hits())){
  if(!h||h.to!==me()||h.res||handled.has(k))continue;
  handled.add(k);
  let res="applied",detail="";
  if(h.round!==roundN()||locked(me())||((LANE_TYPES.includes(h.type)||h.type==="rig")&&spun(me())))res="fizzled";
  else if(hasShield(me())){res="blocked";API.remove("shop/shield/"+me());}
  if(res==="applied")detail=apply(h)||"";
  API.update({["shop/hits/"+k+"/res"]:res,["shop/hits/"+k+"/detail"]:detail});
  if(res==="blocked"){
   API.toast("🛡️ Your shield blocked a "+esc(ITEMS[h.type].name.toLowerCase())+"!",6000);
   if(window.squadPost)window.squadPost("blocked a "+ITEMS[h.type].name.toLowerCase()+" with a shield","🛡️ Shield");
  }
 }
}
function apply(h){
 if(h.type==="rule"){
  const have=((cardOf(me())||{}).steps||[]).map(s=>s.result);
  const all=typeof rulesForPlayer==="function"?rulesForPlayer():[];
  const fresh=all.filter(r=>!have.includes(r)),pool=fresh.length?fresh:all;
  const rule=pool[Math.floor(Math.random()*pool.length)]||"Play it straight (the rule wheel was empty)";
  if(window.squadStep)window.squadStep("😈 Forced rule",rule,true);
  if(window.squadPost)window.squadPost("got hit with a forced rule: "+rule,"😈 Sabotage");
  showHit("📜 Someone forced a rule on you","<b>"+esc(rule)+"</b>","It's on your card now.");
  return rule;
 }
 if(h.type==="lane"){
  const name=LANES[h.lane]||h.lane;
  if(window.squadPost)window.squadPost("has to play "+name.replace(/^\S+ /,""),"😈 Sabotage");
  showHit("🧭 Someone picked your lane","<b>"+esc(name)+"</b>","<b>Change your queue</b> to this lane before you all queue up. Your Fun Build and Low Mastery wheels are stuck on it this game.");
  /* Already on another lane's wheel? Back to choosing a lane. */
  if(currentWheelRole&&currentWheelRole!==h.lane&&(currentWheelKind==="fun"||currentWheelKind==="low"||currentWheelKind==="top")&&!busy){
   if(G.clearPending)G.clearPending();showRoleChoice(currentWheelKind);
  }
  enforceLane();
  return h.lane;
 }
 if(h.type==="ownlane"){
  if(window.squadPost)window.squadPost("can't autofill this game. Picking a lane…","😈 Sabotage");
  return "";
 }
 /* Rigged wheel: nothing shows yet. The next Main Wheel spin lands on it, then they find out. */
 if(h.type==="rig")return h.lane;
 if(h.type==="forcereroll"){
  if(G.clearPending)G.clearPending();
  if(!busy)goMain();
  if(window.squadPost)window.squadPost("got forced to reroll","😈 Sabotage");
  showHit("🔁 Someone forced you to reroll","Your result is gone.","Spin the Main Wheel again. This one's free.");
  return "";
 }
 return "";
}
let ov=null,box=null;
function modal(html,wide){
 if(!ov){ov=document.createElement("div");ov.className="mg-overlay";box=document.createElement("div");box.className="mg-card";ov.appendChild(box);document.body.appendChild(ov);
  ov.addEventListener("click",e=>{if(e.target===ov&&!ov.dataset.stuck)close();});}
 delete ov.dataset.stuck;delete ov.dataset.ownlane;
 box.classList.toggle("sh-card",!!wide);box.innerHTML=html;return box;
}
function close(){if(ov){ov.remove();ov=null;}}
function showHit(title,big,sub){
 const c=modal('<div class="mg-kicker">😈 Sabotage</div><h2>'+title+'</h2><p class="fb-quote" style="font:600 1.15rem Georgia,serif;color:#f1d99a">'+big+'</p><p class="mg-sub">'+sub+'</p><button class="btn" type="button" id="shOk">Ugh. Fine.</button>');
 c.querySelector("#shOk").onclick=close;
}

/* The buyer hears how it went, and gets refunded if it couldn't land. */
const told=new Set();
function followUp(){
 if(!API.room())return;
 for(const [k,h] of Object.entries(hits())){
  if(!h||h.by!==me()||!h.res||told.has(k))continue;
  if(h.res==="fizzled"){
   if(h.refunded){told.add(k);continue;}
   told.add(k);API.write("shop/hits/"+k+"/refunded",true);
   G.addGold(h.price||ITEMS[h.type].price,"Refund: "+(playerNames[h.to]||h.to)+" locked in first");
  }else{
   told.add(k);
   if(Date.now()-(h.ts||0)>10*60*1000)continue; // old news from before you loaded the page
   const who=esc(playerNames[h.to]||h.to);
   if(h.res==="blocked")API.toast("🛡️ "+who+"'s shield blocked your "+ITEMS[h.type].name.toLowerCase()+".",5000);
   else if(h.type==="rig")API.toast("🎰 "+who+"'s wheel is rigged. It lands on "+esc((RIG[h.lane]||["",h.lane])[0])+" next spin.",5000);
   else API.toast("😈 Your "+ITEMS[h.type].name.toLowerCase()+" landed on "+who+(h.detail&&h.type==="rule"?": "+esc(h.detail):"")+".",5000);
  }
 }
}

/* ---------- No autofill: the target picks a lane before doing anything else ---------- */
function ownLaneChoice(){
 if(!API.room()||locked(me()))return;
 const e=Object.entries(hits()).find(([,h])=>h&&h.to===me()&&h.type==="ownlane"&&h.res==="applied"&&!h.lane&&h.round===roundN());
 if(!e||(ov&&ov.dataset.ownlane===e[0]))return;
 const [k]=e;
 const c=modal('<div class="mg-kicker">😈 Sabotage</div><h2>🎯 No autofill for you</h2>'+
  '<p class="mg-sub">Someone decided you have to pick your lane this game. Choose it, then <b>change your queue</b> before you all queue up.</p>'+
  '<div class="sh-lanes" style="justify-content:center">'+Object.entries(LANES).map(([l,v])=>'<button class="sh-chip" type="button" data-own="'+l+'">'+v+'</button>').join("")+'</div>');
 ov.dataset.stuck="1";ov.dataset.ownlane=k;
 c.querySelectorAll("[data-own]").forEach(b=>b.onclick=()=>{
  const l=b.dataset.own;
  API.write("shop/hits/"+k+"/lane",l);
  if(window.squadPost)window.squadPost("is playing "+LANES[l].replace(/^\S+ /,"")+" this game (no autofill)","😈 Sabotage");
  close();API.toast("🎯 You're playing "+LANES[l]+". Change your queue!",6000);enforceLane();
 });
}

/* ---------- 🎰 Rigged wheel: the next Main Wheel spin lands on the chosen slice ---------- */
function myRig(){
 if(!API.room()||locked(me()))return null;
 const e=Object.entries(hits()).find(([,h])=>h&&h.to===me()&&h.type==="rig"&&h.res==="applied"&&!h.used&&h.round===roundN());
 return e?{k:e[0],h:e[1]}:null;
}
let rigLanded=null;
const baseChoose=window.chooseWeighted;
window.chooseWeighted=function(){
 const r=currentStage==="main"&&!currentWheelKind?myRig():null;
 if(r){
  const want=(RIG[r.h.lane]||[])[1],i=currentEntries.findIndex(e=>e.label===want);
  if(i>=0){rigLanded=r;API.update({["shop/hits/"+r.k+"/used"]:true});return i;}
 }
 return baseChoose.apply(this,arguments);
};
const baseHandle=window.handleResult;
window.handleResult=function(label){
 const out=baseHandle.apply(this,arguments);
 if(rigLanded){
  const r=rigLanded;rigLanded=null;
  setTimeout(()=>{
   if(window.squadPost)window.squadPost("found out their wheel was rigged 🎰","😈 Sabotage");
   showHit("🎰 Your wheel was rigged!","<b>"+esc(label)+"</b>","Someone paid to make it land there. You can still use a reroll if you have one.");
  },700);
 }
 return out;
};

/* ---------- Forced lane: only that lane's button works ---------- */
function forcedLane(){
 if(!API.room())return "";
 const h=Object.values(hits()).find(h=>h&&h.to===me()&&LANE_TYPES.includes(h.type)&&h.lane&&h.res==="applied"&&h.round===roundN());
 return h&&!locked(me())?h.lane:"";
}
function enforceLane(){
 const lane=forcedLane();
 document.querySelectorAll("#flowRoles .role").forEach(b=>{
  b.classList.toggle("sh-blocked",!!lane&&b.dataset.role!==lane);
  b.classList.toggle("sh-forced",!!lane&&b.dataset.role===lane);
 });
}
const roleGrid=document.getElementById("flowRoles");
if(roleGrid)roleGrid.addEventListener("click",e=>{
 const b=e.target.closest(".role"),lane=forcedLane();
 if(b&&lane&&b.dataset.role!==lane){e.preventDefault();e.stopImmediatePropagation();API.toast("🧭 Someone picked your lane this game: "+LANES[lane]);}
},true);

/* ---------- Shop window ---------- */
let sel={target:"",lane:"",rig:""};
function itemRow(type,why,extra){
 const it=ITEMS[type],poor=G.goldOf(me())<it.price,reason=why||(poor?"Not enough gold":"");
 return '<div class="sh-item"><div class="ic">'+it.icon+'</div><div><b>'+it.name+'</b><small>'+it.desc+'</small>'+
  (reason?'<small class="why">'+esc(reason)+'</small>':'')+(extra||"")+'</div>'+
  '<button class="btn small sh-buy" type="button" data-buy="'+type+'"'+(reason?' disabled':'')+'>💰 '+it.price+'</button></div>';
}
function draw(){
 if(!ov||!box||!box.classList.contains("sh-card"))return;
 const room=!!API.room(),ms=room?members():[];
 if(sel.target&&!ms.includes(sel.target))sel.target="";
 let h='<div class="mg-kicker">🛒 Shop</div><h2>Spend your gold</h2><div class="sh-gold">💰 '+G.goldOf(me())+' gold</div>';
 {const why=G.lockedFor&&G.lockedFor(me())?"You're locked in this game":busy?"Wait for the wheel to stop":"";
  h+='<div class="sh-sec">For you</div><div class="sh-item"><div class="ic">🎨</div><div><b>Pick your fun build</b><small>Skip the spin: choose any fun build from the library for your lane.</small>'+(why?'<small class="why">'+esc(why)+'</small>':'')+'</div>'+
   '<button class="btn small sh-buy" type="button" data-pickbuild'+(why?' disabled':'')+'>Free</button></div>';}
 h+=itemRow("reroll");
 if(room)h+=itemRow("shield",hasShield(me())?"You already have a shield up":"");
 if(!room)h+='<p class="sh-note">Join a room to buy a Shield or sabotage your friends.</p>';
 else{
  const T=window.srTeam;
  if(T){
   h+='<div class="sh-sec">Team wheels · everyone plays</div>';
   const why=T.blockReason(),poor=G.goldOf(me())<T.PRICE;
   Object.entries(T.WHEELS).forEach(([k,w])=>{const reason=why||(poor?"Not enough gold":"");
    h+='<div class="sh-item"><div class="ic">'+w.icon+'</div><div><b>'+w.title+'</b><small>'+w.desc+' Can\'t be blocked. Everyone who does it gets +'+T.GOLD+' gold.</small>'+(reason?'<small class="why">'+esc(reason)+'</small>':'')+'</div>'+
     '<button class="btn small sh-buy" type="button" data-team="'+k+'"'+(reason?' disabled':'')+'>💰 '+T.PRICE+'</button></div>';});
  }
  h+='<div class="sh-sec">Sabotage · anonymous</div>';
  if(!ms.length)h+='<p class="sh-note">Nobody else is in the room yet.</p>';
  else{
   h+='<div class="sh-targets">'+ms.map(id=>'<button class="sh-chip'+(sel.target===id?" on":"")+'" type="button" data-target="'+id+'">'+(locked(id)?"🔒 ":"")+esc(playerNames[id])+'</button>').join("")+'</div>';
   const t=sel.target;
   h+=itemRow("rule",blockReason("rule",t));
   const lanes='<div class="sh-lanes">'+Object.entries(LANES).map(([k,v])=>'<button class="sh-chip'+(sel.lane===k?" on":"")+'" type="button" data-lane="'+k+'">'+v+'</button>').join("")+'</div>';
   h+=itemRow("lane",blockReason("lane",t)||(sel.lane?"":"Pick a lane"),lanes);
   h+=itemRow("ownlane",blockReason("ownlane",t));
   h+=itemRow("forcereroll",blockReason("forcereroll",t));
   const slices='<div class="sh-lanes">'+Object.entries(RIG).map(([k,v])=>'<button class="sh-chip'+(sel.rig===k?" on":"")+'" type="button" data-rig="'+k+'">'+v[0]+'</button>').join("")+'</div>';
   h+=itemRow("rig",blockReason("rig",t)||(sel.rig?"":"Pick where it lands"),slices);
   h+='<p class="sh-note">Lane sabotages only work before the target spins, so they have time to change their queue. Everything only works on players who haven\'t locked in. If they lock in before it lands, you get your gold back. A Shield blocks it, and the gold is gone.</p>';
  }
 }
 if(window.srCos)h+=window.srCos.shopHtml();
 h+='<div class="mg-row" style="justify-content:center;margin-top:10px"><button class="btn secondary" type="button" id="shX">Close</button></div>';
 const y=box.scrollTop;box.innerHTML=h;box.scrollTop=y;
 box.querySelectorAll("[data-cos]").forEach(b=>b.onclick=()=>{window.srCos.act(b.dataset.cos);draw();});
 box.querySelector("#shX").onclick=close;
 box.querySelectorAll("[data-target]").forEach(b=>b.onclick=()=>{sel.target=b.dataset.target;draw();});
 box.querySelectorAll("[data-lane]").forEach(b=>b.onclick=()=>{sel.lane=b.dataset.lane;draw();});
 box.querySelectorAll("[data-rig]").forEach(b=>b.onclick=()=>{sel.rig=b.dataset.rig;draw();});
 box.querySelectorAll("[data-team]").forEach(b=>b.onclick=()=>{const T=window.srTeam,w=T&&T.WHEELS[b.dataset.team];if(!w||!confirm("Buy the "+w.title+" wheel for "+T.PRICE+" gold? Everyone skips their wheels this game."))return;T.buy(b.dataset.team);draw();});
 {const pb=box.querySelector("[data-pickbuild]");if(pb)pb.onclick=()=>{close();if(window.srLibrary)window.srLibrary.open({onPick:pickBuild});};}
 box.querySelectorAll("[data-buy]").forEach(b=>b.onclick=()=>{
  const type=b.dataset.buy,it=ITEMS[type];
  if(SABOTAGE.includes(type)&&!confirm(it.name+(type==="lane"?" ("+LANES[sel.lane].replace(/^\S+ /,"")+")":type==="rig"?" ("+RIG[sel.rig][0]+")":"")+" on "+playerNames[sel.target]+" for "+it.price+" gold?"))return;
  buy(type,sel.target,type==="rig"?sel.rig:sel.lane);
 });
}
function openShop(){modal("",true);draw();}

/* 🛒 Shop lives in the bottom-left corner (Counters & Duos is bottom-right), with your gold on it.
   Like that button, it shrinks to just the icon once you scroll down. */
const btn=document.createElement("button");btn.type="button";btn.id="shopOpen";btn.className="ch-fab sh-fab";btn.setAttribute("aria-label","Shop");btn.onclick=openShop;
document.body.appendChild(btn);
{const s2=document.createElement("style");s2.textContent=".ch-fab.sh-fab{right:auto;left:10px}.sh-fab .lb small{font-weight:800;opacity:.75;margin-left:4px}";document.head.appendChild(s2);}
let fabH="";
function drawFab(){
 const h='<span class="ic">🛒</span><span class="lb">Shop<small>💰 '+G.goldOf(me())+'</small></span>';
 if(h!==fabH){fabH=h;btn.innerHTML=h;}
 btn.classList.toggle("mini",scrollY>450);
}
addEventListener("scroll",drawFab,{passive:true});setInterval(drawFab,1500);drawFab();
/* One short row under your gold: 📚 Builds (the one you need most) and ⋯ More, which opens
   Stats, Recap, Feedback, Live game and Emote. Once your game is live, 📺 LIVE moves up next to Builds. */
const gs=document.getElementById("goldStatus");
if(gs){
 const row=document.createElement("div");row.className="sr-tools";gs.insertAdjacentElement("afterend",row);
 const more=document.createElement("div");more.className="sr-tools sr-more hidden";row.insertAdjacentElement("afterend",more);
 const mb=document.createElement("button");mb.type="button";mb.id="srMoreBtn";mb.className="btn secondary small";mb.textContent="⋯ More";
 mb.onclick=()=>{more.classList.toggle("hidden");mb.textContent=more.classList.contains("hidden")?"⋯ More":"✕ Less";};
 const b=document.getElementById("myBuildOpen");if(b)row.appendChild(b);
 /* 🛒 The Shop right by the wheel, where rerolls and sabotage get used. */
 const sb=document.createElement("button");sb.type="button";sb.className="btn small";sb.id="wheelShop";sb.textContent="🛒 Shop";sb.onclick=()=>openShop();row.appendChild(sb);
 [document.getElementById("statsOpen"),document.getElementById("recapOpen"),document.getElementById("fbOpen"),document.getElementById("liveOpen")].forEach(x=>{if(x)more.appendChild(x);});
 row.appendChild(mb);
 const live=document.getElementById("liveOpen");
 const placeLive=()=>{if(!live)return;const want=live.classList.contains("found")?row:more;if(live.parentElement!==want){if(want===row)row.insertBefore(live,mb);else more.appendChild(live);}};
 setInterval(placeLive,1000);
}

API.onChange(()=>{landHits();followUp();ownLaneChoice();enforceLane();draw();});
setInterval(enforceLane,1000);
setTimeout(()=>{landHits();followUp();ownLaneChoice();enforceLane();},1500);

window.srShop={open:openShop,items:ITEMS};
})();
