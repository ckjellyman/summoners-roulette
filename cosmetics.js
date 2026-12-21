(function(){
/* ✨ Cosmetics: things to spend gold on that you KEEP after the session ends (gold itself resets).
   Owned and equipped items live on this device: localStorage srCos:<player> = {own:{id:1}, eq:{slot:id}}.
   In a room your equipped look rides along in rooms/<CODE>/players/<you>/cos so friends see it.
   Slots: name (name colour), title (shown under your name), frame (your room card),
          wheel (glow around your wheel), burst (emoji rain when you lock in).
   Emotes are owned, not equipped: send one and it pops up on everyone's screen in the room. */
const API=window.squadAPI,G=window.srGamble;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const SLOTS={
 name:{label:"Name colour",note:"Your name on room cards and in the hub"},
 title:{label:"Title",note:"Shown under your name on your room card"},
 frame:{label:"Card frame",note:"A border on your room card"},
 wheel:{label:"Wheel glow",note:"A glow around your wheel"},
 burst:{label:"Lock-in effect",note:"Emoji rain when you lock in"},
 emote:{label:"Emotes",note:"Pop up on everyone's screen in the room. Buy once, use all night"}
};
const ITEMS={
 n_gold:{slot:"name",name:"Gilded",price:400,cls:"cn-gold"},
 n_teal:{slot:"name",name:"Hextech",price:400,cls:"cn-teal"},
 n_red:{slot:"name",name:"Noxian Red",price:400,cls:"cn-red"},
 n_rainbow:{slot:"name",name:"Prismatic",price:1200,cls:"cn-rainbow"},
 t_whisper:{slot:"title",name:"Wheel Whisperer",price:500},
 t_inter:{slot:"title",name:"Certified Inter",price:500},
 t_ward:{slot:"title",name:"Ward Bot",price:500},
 t_penta:{slot:"title",name:"Pentakill Prophet",price:500},
 t_hoard:{slot:"title",name:"Gold Hoarder",price:500},
 t_main:{slot:"title",name:"Main Character",price:500},
 t_goat:{slot:"title",name:"The GOAT",price:1500},
 f_gold:{slot:"frame",name:"Gilded",price:700,cls:"cf-gold"},
 f_hex:{slot:"frame",name:"Hextech",price:900,cls:"cf-hex"},
 f_prism:{slot:"frame",name:"Prismatic",price:1500,cls:"cf-prism"},
 w_fire:{slot:"wheel",name:"Infernal",icon:"🔥",price:900,cls:"cw-fire"},
 w_isles:{slot:"wheel",name:"Shadow Isles",icon:"💀",price:900,cls:"cw-isles"},
 w_star:{slot:"wheel",name:"Star Guardian",icon:"✨",price:1200,cls:"cw-star"},
 b_gem:{slot:"burst",name:"Diamonds",icon:"💎",price:600},
 b_fire:{slot:"burst",name:"Fire",icon:"🔥",price:600},
 b_crown:{slot:"burst",name:"Crowns",icon:"👑",price:600},
 b_fish:{slot:"burst",name:"Fish",icon:"🐟",price:600},
 e_clap:{slot:"emote",name:"Slow clap",icon:"👏",price:300},
 e_easy:{slot:"emote",name:"Too easy",icon:"💅",price:300},
 e_clown:{slot:"emote",name:"Clown",icon:"🤡",price:300},
 e_gg:{slot:"emote",name:"GG",icon:"🫡",price:300},
 e_cry:{slot:"emote",name:"Crying",icon:"😭",price:300}
};

const css=`
.cn-gold{color:#f1d99a!important;text-shadow:0 0 8px #c8aa6e99}
.cn-teal{color:#3ff0de!important;text-shadow:0 0 8px #0ac8b977}
.cn-red{color:#ff5a6e!important;text-shadow:0 0 8px #e8405777}
.cn-rainbow{background:linear-gradient(90deg,#ff5a6e,#f1d99a,#4fd18b,#3ff0de,#b07cff,#ff5a6e);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent;animation:cnRb 3s linear infinite}
@keyframes cnRb{to{background-position:200% 0}}
.cos-title{display:block;margin:-3px 0 6px;font:800 .68rem system-ui;letter-spacing:.06em;text-transform:uppercase;color:#c8aa6e}
.sq-card.cf-gold{border:2px solid #e7c77d!important;box-shadow:0 0 14px #c8aa6e66!important}
.sq-card.cf-hex{border:2px solid #0ac8b9!important;box-shadow:0 0 16px #0ac8b977,inset 0 0 18px #0ac8b922!important}
.sq-card.cf-prism{border:2px solid transparent!important;background:linear-gradient(#0b1421,#0b1421) padding-box,linear-gradient(120deg,#ff5a6e,#f1d99a,#4fd18b,#3ff0de,#b07cff,#ff5a6e) border-box!important;background-size:100% 100%,300% 300%!important;animation:cfPrism 4s linear infinite}
@keyframes cfPrism{to{background-position:0 0,300% 0}}
.cw-fire #activeWheelCanvas{filter:drop-shadow(0 0 18px #ff6a00cc) drop-shadow(0 0 6px #ffb347)}
.cw-isles #activeWheelCanvas{filter:drop-shadow(0 0 18px #2fe0a0cc) drop-shadow(0 0 6px #0b6b4f)}
.cw-star #activeWheelCanvas{filter:drop-shadow(0 0 18px #ff8ad8cc) drop-shadow(0 0 8px #b07cff)}
.cos-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px}
.cos-tile{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px;border-radius:10px;background:#0b1421;border:1px solid #233246;text-align:center}
.cos-tile.eq{border-color:#4fd18b;box-shadow:0 0 10px #4fd18b44}
.cos-prev{font:800 1rem system-ui;color:#f0e6d2;min-height:1.6em;display:flex;align-items:center;gap:4px}
.cos-prev.big{font-size:1.6rem}
.cos-tile small{color:#a09b8c;font-size:.72rem}
.cos-tile .btn{margin:0;padding:6px 10px;font-size:.72rem}
.cos-sw{display:inline-block;width:46px;height:28px;border-radius:7px;background:#0b1421;border:1px solid #45566d}
.cos-sw.cf-gold{border:2px solid #e7c77d;box-shadow:0 0 10px #c8aa6e66}.cos-sw.cf-hex{border:2px solid #0ac8b9;box-shadow:0 0 10px #0ac8b977}
.cos-sw.cf-prism{border:2px solid transparent;background:linear-gradient(#0b1421,#0b1421) padding-box,linear-gradient(120deg,#ff5a6e,#f1d99a,#4fd18b,#3ff0de,#b07cff) border-box}
.cos-rain{position:fixed;top:-60px;z-index:1300;pointer-events:none;font-size:2rem;animation:cosFall linear forwards}
@keyframes cosFall{to{transform:translateY(115vh) rotate(360deg)}}
.cos-emote{position:fixed;left:50%;top:40%;z-index:1300;pointer-events:none;transform:translate(-50%,-50%);text-align:center;animation:cosPop 2.8s ease-out forwards}
.cos-emote .e{font-size:6rem;line-height:1;filter:drop-shadow(0 8px 20px #000c)}
.cos-emote .w{margin-top:6px;padding:6px 14px;border-radius:99px;background:#0b1421ee;border:1px solid #c8aa6e;color:#f0e6d2;font:800 1rem system-ui;white-space:nowrap}
@keyframes cosPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.15)}22%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-70%) scale(1)}}
#cosEmoteBtn.hidden{display:none}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* ---------- What you own and wear ---------- */
const key=()=>"srCos:"+me();
function mine(){try{const v=JSON.parse(localStorage.getItem(key())||"null");if(v&&v.own&&v.eq)return v;}catch(e){}return {own:{},eq:{}};}
function save(v){try{localStorage.setItem(key(),JSON.stringify(v));}catch(e){}share();apply();}
/* Equipped look of anyone: yours from this device, friends' from the room. */
function eqOf(id){
 if(id===me())return mine().eq;
 const p=API&&API.room()?((API.state().players||{})[id]||{}):{};
 return (p&&p.cos)||{};
}
window.srCosEq=()=>mine().eq;
function share(){if(API&&API.room())API.write("players/"+me()+"/cos",mine().eq);}

/* Decorated name and extras for room cards and the hub. */
window.srCosName=(id,html)=>{const it=ITEMS[eqOf(id).name];return it?'<span class="'+it.cls+'">'+html+'</span>':html;};
window.srCosTitle=id=>{const it=ITEMS[eqOf(id).title];return it?'<span class="cos-title">'+esc(it.name)+'</span>':'';};
window.srCosFrame=id=>{const it=ITEMS[eqOf(id).frame];return it?' '+it.cls:'';};

/* Your wheel glow. */
function apply(){
 const area=document.querySelector(".built-wheel-area");if(!area)return;
 Object.values(ITEMS).filter(i=>i.slot==="wheel").forEach(i=>area.classList.remove(i.cls));
 const w=ITEMS[mine().eq.wheel];if(w)area.classList.add(w.cls);
 drawEmoteBtn();
}

/* ---------- Shop section (shop.js calls these) ---------- */
function tile(id){
 const it=ITEMS[id],m=mine(),own=!!m.own[id],eq=it.slot!=="emote"&&m.eq[it.slot]===id,poor=G.goldOf(me())<it.price;
 let prev;
 if(it.slot==="name")prev='<span class="'+it.cls+'">'+esc(nameOf(me()))+'</span>';
 else if(it.slot==="title")prev='<span class="cos-title" style="margin:0">'+esc(it.name)+'</span>';
 else if(it.slot==="frame")prev='<span class="cos-sw '+it.cls+'"></span>';
 else prev='<span class="big">'+it.icon+'</span>';
 const b=!own?'<button class="btn small" type="button" data-cos="buy:'+id+'"'+(poor?' disabled':'')+'>💰 '+it.price+'</button>':
  it.slot==="emote"?'<button class="btn secondary small" type="button" data-cos="send:'+id+'"'+(API.room()?'':' disabled')+'>Send</button>':
  '<button class="btn'+(eq?'':' secondary')+' small" type="button" data-cos="eq:'+id+'">'+(eq?'✓ Wearing':'Wear')+'</button>';
 return '<div class="cos-tile'+(eq?' eq':'')+'"><div class="cos-prev'+(it.icon?' big':'')+'">'+prev+'</div><small>'+esc(it.slot==="title"?"Title":it.name)+(own&&it.slot!=="emote"&&!eq?' · owned':'')+'</small>'+b+'</div>';
}
function shopHtml(){
 let h='<div class="sh-sec">✨ Cosmetics · yours to keep</div><p class="sh-note" style="margin-top:0">Gold resets every session, but these stay on your phone forever.</p>';
 for(const [slot,s] of Object.entries(SLOTS)){
  const ids=Object.keys(ITEMS).filter(k=>ITEMS[k].slot===slot);
  h+='<div style="margin:10px 0 4px;font:800 .8rem system-ui;color:#f0e6d2">'+s.label+' <small style="color:#8a8576;font-weight:600">· '+s.note+'</small></div><div class="cos-grid">'+ids.map(tile).join("")+'</div>';
 }
 return h;
}
function act(a){
 const [op,id]=a.split(":"),it=ITEMS[id];if(!it)return;
 const m=mine();
 if(op==="buy"){
  if(m.own[id])return;
  if(G.goldOf(me())<it.price){API.toast("Not enough gold");return;}
  if(!confirm("Buy "+(it.slot==="title"?'the title "'+it.name+'"':it.name+" ("+SLOTS[it.slot].label.toLowerCase()+")")+" for "+it.price+" gold? You keep it forever."))return;
  G.addGold(-it.price,"✨ "+it.name);m.own[id]=1;
  if(it.slot!=="emote")m.eq[it.slot]=id;
  save(m);
  if(window.squadPost)window.squadPost("bought "+(it.icon?it.icon+" ":"")+it.name+(it.slot==="title"?" (title)":"")+" ✨","🛒 Shop");
  if(it.slot==="burst")rain(it.icon);
 }
 if(op==="eq"&&m.own[id]){if(m.eq[it.slot]===id)delete m.eq[it.slot];else m.eq[it.slot]=id;save(m);}
 if(op==="send")sendEmote(id);
}
window.srCos={shopHtml,act,items:ITEMS};

/* ---------- Lock-in emoji rain ---------- */
function rain(icon){
 for(let i=0;i<34;i++){
  const s=document.createElement("span");s.className="cos-rain";s.textContent=icon;
  s.style.left=Math.random()*100+"vw";s.style.fontSize=(1.4+Math.random()*1.6)+"rem";
  s.style.animationDuration=(1.8+Math.random()*1.6)+"s";s.style.animationDelay=(Math.random()*.7)+"s";
  document.body.appendChild(s);setTimeout(()=>s.remove(),4500);
 }
}
document.addEventListener("click",e=>{
 if(!e.target.closest("#lockIn"))return;
 setTimeout(()=>{const b=ITEMS[mine().eq.burst];if(b&&G.lockedFor(me()))rain(b.icon);},80);
});

/* ---------- Emotes ---------- */
let lastSent=0;
function sendEmote(id){
 const it=ITEMS[id];if(!API.room()||!mine().own[id])return;
 if(Date.now()-lastSent<15000){API.toast("Easy there. One emote every 15 seconds.");return;}
 lastSent=Date.now();
 API.write("emote",{by:me(),e:id,ts:API.TS});
 closePicker();
}
let shownEmote=0;
function watchEmote(){
 const e=API.room()&&API.state().emote;if(!e||!e.ts||e.ts===shownEmote)return;
 const first=!shownEmote;shownEmote=e.ts;
 if(first&&API.now()-e.ts>8000)return; // an old one from before you loaded the page
 const it=ITEMS[e.e];if(!it)return;
 const d=document.createElement("div");d.className="cos-emote";
 d.innerHTML='<div class="e">'+it.icon+'</div><div class="w">'+window.srCosName(e.by,esc(nameOf(e.by)))+': '+esc(it.name)+'</div>';
 document.body.appendChild(d);setTimeout(()=>d.remove(),2900);
}
/* A small 😎 button in the tools row once you own an emote. */
const emBtn=document.createElement("button");emBtn.type="button";emBtn.id="cosEmoteBtn";emBtn.className="btn secondary small hidden";emBtn.textContent="😎 Emote";
let pick=null;
function closePicker(){if(pick){pick.remove();pick=null;}}
emBtn.onclick=()=>{
 const owned=Object.keys(ITEMS).filter(k=>ITEMS[k].slot==="emote"&&mine().own[k]);
 closePicker();pick=document.createElement("div");pick.className="mg-overlay";
 pick.innerHTML='<div class="mg-card"><div class="mg-kicker">😎 Emotes</div><h2>Send an emote</h2><p class="mg-sub">It pops up on everyone\'s screen in the room.</p><div class="cos-grid">'+owned.map(tile).join("")+'</div><div class="mg-row" style="justify-content:center;margin-top:10px"><button class="btn secondary" type="button" data-x>Close</button></div></div>';
 pick.addEventListener("click",ev=>{if(ev.target===pick||ev.target.closest("[data-x]"))closePicker();const b=ev.target.closest("[data-cos]");if(b)act(b.dataset.cos);});
 document.body.appendChild(pick);
};
function drawEmoteBtn(){
 const has=Object.keys(ITEMS).some(k=>ITEMS[k].slot==="emote"&&mine().own[k]);
 emBtn.classList.toggle("hidden",!(has&&API.room()));
 if(!emBtn.parentElement){const row=document.querySelector(".sr-more")||document.querySelector(".sr-tools");if(row)row.appendChild(emBtn);}
}

if(API){API.onChange(()=>{watchEmote();drawEmoteBtn();});}
document.getElementById("playerSelect").addEventListener("change",()=>{apply();share();});
setTimeout(()=>{apply();share();},1500);
apply();
})();
