(function(){
/* 💰 Head-to-head bets: challenge one friend on a stat for this game ("I get more kills than you").
   Riot settles it automatically from the saved match (session/games/<n>). Rooms only.
   rooms/<CODE>/h2h/<key> {from,to,stat,amt,round,status:"offer"|"on"|"declined"|"cancelled",res,paid/<id>,ts}
   Gold is held when you commit: the challenger pays when sending (refunded if it isn't accepted),
   the friend pays when accepting. The winner gets both stakes; a tie, or a game Riot can't match, refunds.
   Or stake a rule (amt 0, stake:"rule"): no gold moves, and the loser's page puts a random rule
   from their Rules Wheel on their card next game (carried through their Main Wheel spin).
   Each player only touches their own gold. Also draws the hub's ⚔️ Duels & bets card. */
const API=window.squadAPI,G=window.srGamble;if(!API||!G)return;
const me=()=>currentPlayer;
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const STATS={
 k:{label:"more kills",icon:"🗡️"},
 d:{label:"fewer deaths",icon:"💀",low:true},
 a:{label:"more assists",icon:"🤝"},
 cs:{label:"more CS",icon:"🌾"},
 dmg:{label:"more damage to champions",icon:"💥"},
 vision:{label:"higher vision score",icon:"👁️"}
};
const AMTS=[50,100,250],OFFER_MS=120000;
const all=()=>(API.room()&&API.state().h2h)||{};
const roundN=()=>G.round().n;
/* Offers are for the game being picked; once a game is over that's already the next one. */
const open=()=>["pick","bet","settle","done"].includes(G.round().phase);

const css=`
.h2h-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 0;border-top:1px solid #1b2a3d}
.h2h-row b{flex:1;min-width:70px;color:#f0e6d2}
.h2h-bet{padding:3px 9px;border-radius:99px;border:1px solid #c8aa6e;background:#2a2212;color:#f1d99a;font-weight:800;font-size:.78rem;cursor:pointer}
.h2h-bet:disabled{opacity:.45;cursor:default}
.h2h-list{margin-top:6px;font:600 .8rem system-ui;color:#c9c2b0}
.h2h-list div{padding:3px 0}
.h2h-opts{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0}
.h2h-opts button,.h2h-amts button{padding:9px 6px;border-radius:9px;border:1px solid #45566d;background:#101c2c;color:#f0e6d2;font-weight:800;cursor:pointer}
.h2h-opts button.on,.h2h-amts button.on{border-color:#4fd18b;background:#1f4d33}
.h2h-amts{display:flex;gap:6px;justify-content:center;margin:8px 0}
.h2h-amts button:disabled{opacity:.4;cursor:default}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

let ov=null;
function modal(html){if(ov)ov.remove();ov=document.createElement("div");ov.className="mg-overlay";ov.innerHTML='<div class="mg-card">'+html+'</div>';document.body.appendChild(ov);
 ov.addEventListener("click",e=>{if(e.target===ov||e.target.closest("[data-x]"))close();});return ov;}
function close(){if(ov){ov.remove();ov=null;}}
const isRule=h=>h.stake==="rule";
const stakeTxt=h=>isRule(h)?'📜 loser takes a rule':h.amt+' 💰';
const line=h=>STATS[h.stat].icon+' '+esc(nameOf(h.from))+' vs '+esc(nameOf(h.to))+': '+STATS[h.stat].label+' · '+stakeTxt(h);

/* ---------- Sending ---------- */
function mine(id){return Object.values(all()).some(h=>h&&h.round===roundN()&&["offer","on"].includes(h.status)&&((h.from===me()&&h.to===id)||(h.from===id&&h.to===me())));}
function why(id){
 if(!API.room())return "Join a room first";
 if(!open())return "Only before the game goes live";
 if(mine(id))return "You already have a bet with "+nameOf(id)+" this game";
 return "";
}
function offer(to){
 const r=why(to);if(r){API.toast(r);return;}
 const cap=Math.min(G.goldOf(me()),G.goldOf(to));
 let stat="k",amt=0,rule=false;
 const o=modal('<div class="mg-kicker">Head-to-head bet</div><h2>💰 Bet '+esc(nameOf(to))+'</h2><p class="mg-sub">Pick what you\'ll beat them at this game. Riot settles it after the game.</p>'+
  '<div class="h2h-opts">'+Object.entries(STATS).map(([k,s])=>'<button type="button" data-st="'+k+'" class="'+(k===stat?'on':'')+'">'+s.icon+' I get '+s.label+'</button>').join("")+'</div>'+
  '<p class="mg-sub">Stake: gold (each of you puts it in, winner takes both) or a rule (loser gets one next game)</p><div class="h2h-amts">'+AMTS.map(a=>'<button type="button" data-am="'+a+'"'+(a>cap?' disabled':'')+'>'+a+' 💰</button>').join("")+'<button type="button" data-am="rule">📜 Rule</button></div>'+
  '<div class="mg-row"><button class="btn" type="button" id="h2hSend">Send bet</button><button class="btn secondary" type="button" data-x>Cancel</button></div>');
 o.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{stat=b.dataset.st;o.querySelectorAll("[data-st]").forEach(x=>x.classList.toggle("on",x===b));});
 o.querySelectorAll("[data-am]").forEach(b=>b.onclick=()=>{rule=b.dataset.am==="rule";amt=rule?0:+b.dataset.am;o.querySelectorAll("[data-am]").forEach(x=>x.classList.toggle("on",x===b));});
 o.querySelector("#h2hSend").onclick=()=>{
  if(!amt&&!rule){API.toast("Pick a stake");return;}
  const r2=why(to);if(r2){API.toast(r2);close();return;}
  if(G.goldOf(me())<amt){API.toast("Not enough gold");return;}
  const k=API.key();
  if(rule)API.write("h2h/"+k,{from:me(),to,stat,amt:0,stake:"rule",round:roundN(),status:"offer",ts:API.TS});
  else{API.write("h2h/"+k,{from:me(),to,stat,amt,round:roundN(),status:"offer",ts:API.TS,paid:{[me()]:"held"}});
   G.addGold(-amt,"Bet vs "+nameOf(to)+" (held)");}
  if(window.squadPost)window.squadPost("bet "+nameOf(to)+(rule?" (loser takes a rule)":" "+amt+" gold")+": "+STATS[stat].label+" this game","💰 Head-to-head");
  close();API.toast("💰 Sent. Waiting for "+esc(nameOf(to))+" to accept.");
 };
}

/* ---------- Receiving, expiring, settling (each page handles its own side) ---------- */
const asked=new Set(),ruling=new Set(),toldWin=new Set();
function tick(){
 if(!API.room())return;
 const now=API.now(),games=(API.state().session||{}).games||{};
 for(const [k,h] of Object.entries(all())){
  if(!h||!h.from)continue;
  const paid=h.paid||{};
  /* Offers die after 2 minutes or once the game goes live; the challenger gets their stake back. */
  if(h.status==="offer"&&h.from===me()&&(now-(h.ts||0)>OFFER_MS||h.round!==roundN()||!open())){API.write("h2h/"+k+"/status","cancelled");continue;}
  if(["declined","cancelled"].includes(h.status)&&h.from===me()&&paid[me()]==="held"){
   API.write("h2h/"+k+"/paid/"+me(),"refunded");G.addGold(h.amt,"Bet vs "+nameOf(h.to)+" "+(h.status==="declined"?"declined":"expired")+": refunded");continue;}
  if(h.status==="offer"&&h.to===me()&&!asked.has(k)&&open()){asked.add(k);ask(k,h);}
  /* Settle from the saved Riot match for that game. */
  if(h.status==="on"&&!h.res){const g=games[h.round];if(g&&g.squad)API.write("h2h/"+k+"/res",judge(h,g.squad));}
  if(h.status==="on"&&h.res&&paid[me()]==="held"&&(h.from===me()||h.to===me())){
   const res=h.res,other=h.from===me()?h.to:h.from;
   const back=res==="tie"||res==="void"?h.amt:res===me()?h.amt*2:0;
   API.write("h2h/"+k+"/paid/"+me(),"done");
   if(back)G.addGold(back,res===me()?"Won the bet vs "+nameOf(other)+" ("+STATS[h.stat].label+")":"Bet vs "+nameOf(other)+(res==="tie"?" tied":" couldn't be checked")+": refunded");
   else API.toast("💸 "+esc(nameOf(other))+" won your bet ("+STATS[h.stat].label+")",5000);
   if(res===me()&&window.squadPost)window.squadPost("won a "+h.amt+" gold bet vs "+nameOf(other)+" ("+STATS[h.stat].label+") 💰","💰 Head-to-head");
  }
  /* Rule stake: the loser takes a rule once the next game starts. */
  if(isRule(h)&&h.status==="on"&&h.res&&h.res!=="tie"&&h.res!=="void"&&!h.ruled&&(h.from===me()||h.to===me())&&h.res!==me()&&roundN()>h.round&&!ruling.has(k)){
   ruling.add(k);const other=h.res;
   const have=(((API.state().current||{})[me()]||{}).steps||[]).map(x=>x.result);
   const pool=typeof rulesForPlayer==="function"?rulesForPlayer():[],fresh=pool.filter(r=>!have.includes(r)),rs=fresh.length?fresh:pool;
   const rule=rs[Math.floor(Math.random()*rs.length)]||"Play it straight (the rule wheel was empty)";
   API.update({["h2h/"+k+"/ruled"]:rule});
   if(window.squadStep)window.squadStep("💰 Lost a bet to "+nameOf(other),rule,true);
   if(window.squadPost)window.squadPost("lost a bet to "+nameOf(other)+" and has to: "+rule,"💰 Head-to-head");
   modal('<div class="mg-kicker">Head-to-head bet</div><h2>📜 You lost the bet</h2><p class="mg-sub">'+esc(nameOf(other))+' beat you at '+STATS[h.stat].label+'. Your rule this game:</p><p style="font:700 1.15rem Georgia,serif;color:#f1d99a">'+esc(rule)+'</p><p class="mg-sub">It\'s on your card now.</p><div class="mg-row"><button class="btn" type="button" data-x>Ugh. Fine.</button></div>');
  }
  if(isRule(h)&&h.status==="on"&&h.res===me()&&!h.ruled&&!toldWin.has(k)&&(h.from===me()||h.to===me())){toldWin.add(k);
   if(now-(h.ts||0)<6*3600000)API.toast("🏆 You won the bet vs "+esc(nameOf(h.from===me()?h.to:h.from))+". They take a rule next game.",5000);}
  /* Tidy up old ones. */
  if(h.from===me()&&now-(h.ts||0)>6*3600000)API.remove("h2h/"+k);
 }
}
function judge(h,squad){
 const a=squad[h.from],b=squad[h.to],f=h.stat;
 if(!a||!b||a[f]==null||b[f]==null)return "void";
 if(a[f]===b[f])return "tie";
 const fromWins=STATS[f].low?a[f]<b[f]:a[f]>b[f];
 return fromWins?h.from:h.to;
}
function ask(k,h){
 if(window.wheelChime)window.wheelChime();
 const o=modal('<div class="mg-kicker">Head-to-head bet</div><h2>💰 '+esc(nameOf(h.from))+' bets you!</h2>'+
  '<p style="font:700 1.1rem Georgia,serif;color:#f1d99a">'+esc(nameOf(h.from))+' says they\'ll get '+STATS[h.stat].icon+' <b>'+STATS[h.stat].label+'</b> than you this game.</p>'+
  '<p class="mg-sub">'+(isRule(h)?'Stake: <b>📜 loser takes a rule</b> next game. Riot settles it after the game.':'Stake: <b>'+h.amt+' gold</b> each. Winner takes both, Riot settles it after the game.')+'</p>'+
  '<div class="mg-row"><button class="btn" type="button" id="h2hYes">Accept</button><button class="btn secondary" type="button" id="h2hNo">Decline</button></div>');
 o.querySelector("#h2hYes").onclick=()=>{
  const cur=all()[k];if(!cur||cur.status!=="offer"||!open()){API.toast("That bet expired");close();return;}
  if(isRule(cur)){API.write("h2h/"+k+"/status","on");}
  else{if(G.goldOf(me())<h.amt){API.toast("Not enough gold");return;}
   API.update({["h2h/"+k+"/status"]:"on",["h2h/"+k+"/paid/"+me()]:"held"});
   G.addGold(-h.amt,"Bet vs "+nameOf(h.from)+" (held)");}
  if(window.squadPost)window.squadPost("took "+nameOf(h.from)+"'s bet ("+STATS[h.stat].label+", "+(isRule(h)?"loser takes a rule":h.amt+" gold")+") 🔥","💰 Head-to-head");
  close();
 };
 o.querySelector("#h2hNo").onclick=()=>{API.write("h2h/"+k+"/status","declined");close();};
}

/* ---------- The hub card ---------- */
function cardHtml(){
 const room=!!API.room(),others=room?API.online().filter(id=>id!==me()):[];
 let h='<div class="hub-card"><h3>⚔️ Duels &amp; bets</h3><p>Challenge a friend: a quick <b>minigame duel</b> before you lock in, or a <b>head-to-head bet</b> on this game that Riot settles.</p>';
 if(!room)h+='<p class="hub-note">Join a room to challenge friends.</p>';
 else if(!others.length)h+='<p class="hub-note">Nobody else is here yet.</p>';
 else others.forEach(id=>{
  const duel=window.duelButton?window.duelButton(id):"",r=why(id);
  h+='<div class="h2h-row"><b>'+(window.srCosName?window.srCosName(id,esc(nameOf(id))):esc(nameOf(id)))+'</b>'+(duel||'<small class="hub-note">🎮 duel: before locking in</small>')+
   '<button type="button" class="h2h-bet" data-h2h="'+id+'"'+(r?' disabled title="'+esc(r)+'"':'')+'>💰 Bet</button></div>';
 });
 const list=Object.values(all()).filter(x=>x&&x.round>=roundN()-1&&(x.status==="on"||x.status==="offer")).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,5);
 if(list.length)h+='<div class="h2h-list">'+list.map(x=>'<div>'+line(x)+' · <small>'+(x.ruled?'📜 '+esc(nameOf(x.res===x.from?x.to:x.from))+': '+esc(x.ruled)+' · ':'')+(x.status==="offer"?'waiting':x.res?(x.res==="tie"?'tie':x.res==="void"?(isRule(x)?'no contest':'refunded'):'🏆 '+esc(nameOf(x.res))):'on')+'</small></div>').join("")+'</div>';
 return h+'</div>';
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-h2h]");if(b&&!b.disabled)offer(b.dataset.h2h);});
window.srH2H={cardHtml};
API.onChange(tick);setInterval(tick,3000);
})();
