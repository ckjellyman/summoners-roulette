(function(){
/* 🎲 Ways to earn rerolls. Rerolls live on each phone, so every phone grants its own player's.
   From the Riot match (once the game is settled):
     🩸 First blood +1 · 🛡️ Deathless +2 · ⭐ Best KDA in the squad +1
     ⚔️ Triple kill +1 · Quadra +2 · Penta +3 (your biggest multikill only)
     💔 Squad lost 2 in a row +1 (every second loss in a streak)
   From bets: 🔮 the free "Do we win?" bet right 3 games in a row +2 (games you skip don't break it).
   From the hub: ⚡ Reroll Rumble, a hard Lightning Round (win all 3) once per game +1.
   Each reward is written to the room (round/rr, round/rrCall, round/rumble) before it's given,
   so a reload or a second tab can never pay twice. */
const API=window.squadAPI,G=window.srGamble;if(!API||!G)return;
const me=()=>currentPlayer;
const S=()=>API.state()||{};
const U=o=>API.update(o);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

function give(n,why){
 if(!n)return;
 sessions[me()].rerollsLeft+=n;refreshSessionStatus();
 API.toast("🎲 <b>+"+n+" reroll"+(n===1?"":"s")+"</b> · "+why.join(" · "),6000);
 if(window.wheelChime)window.wheelChime();
 if(window.squadPost)window.squadPost("earned "+n+" reroll"+(n===1?"":"s")+": "+why.join(", "),"Rerolls");
}

/* Rewards from the match itself */
function matchRewards(r){
 const sq=(r.match&&r.match.squad)||{},p=sq[me()];if(!p)return null;
 let n=0;const why=[];
 if(p.firstBlood){n+=1;why.push("🩸 First blood");}
 if(p.d===0){n+=2;why.push("🛡️ Deathless");}
 const kda=x=>(x.k+x.a)/Math.max(1,x.d),ids=Object.keys(sq);
 if(ids.length>=2){const best=Math.max(...ids.map(id=>kda(sq[id])));if(kda(p)>=best-1e-9){n+=1;why.push("⭐ Best KDA in the squad");}}
 const MULTI={3:[1,"⚔️ Triple kill"],4:[2,"⚔️ Quadra kill"],5:[3,"⚔️ PENTAKILL"]};
 const m=MULTI[Math.min(5,p.multi||0)];if(m){n+=m[0];why.push(m[1]);}
 if(!r.match.win){
  const games=(S().session||{}).games||{};let streak=0;
  for(let k=r.n;k>0;k--){const g=k===r.n?{win:r.match.win}:games[k];if(!g||g.win)break;streak++;}
  if(streak>=2&&streak%2===0){n+=1;why.push("💔 Lost "+streak+" in a row");}
 }
 return {n,why};
}
let busy={};
function check(){
 if(!API.room())return;
 const r=G.round(),key=API.room()+":"+r.n+":"+me();
 if(r.phase!=="done")return;
 /* Match rewards */
 if(r.match&&!(r.rr||{})[me()]&&!busy["m"+key]){
  const res=matchRewards(r);
  if(res){busy["m"+key]=1;U({["round/rr/"+me()]:{n:res.n,why:res.why}});give(res.n,res.why);}
 }
 /* Free bet streak: waits for the bets to be paid (after the objection window) */
 if((r.paid||{})[me()]&&!(r.rrCall||{})[me()]&&!busy["c"+key]&&r.outcome){
  busy["c"+key]=1;
  const b=((r.bets||{})[me()]||{}).win,calls=((S().session||{}).calls||{})[me()]||0;
  let next=calls,got=0;
  if(b){const right=(b==="yes")===!!r.outcome.win;next=right?calls+1:0;if(next>=3){got=2;next=0;}}
  U({["round/rrCall/"+me()]:{got},["session/calls/"+me()]:next});
  if(got)give(got,["🔮 Called it 3 games in a row"]);
  else if(b&&next)API.toast("🔮 Free bet streak: "+next+"/3");
 }
}
API.onChange(()=>setTimeout(check,800));
setInterval(check,5000);

/* ⚡ Reroll Rumble: once per game, a hard Lightning Round. Win all 3 for a reroll. */
const played=()=>{const r=G.round();return ((r.rumble||{})[me()])||null;};
window.srRumbleCard=function(){
 if(!API.room())return "";
 const p=played();
 return '<div class="hub-card"><h3>⚡ Reroll Rumble</h3><p>A hard Lightning Round: 3 microgames, faster, and you have to win all 3. Win a reroll. Once per game.</p>'+
  (p?'<p><b>'+(p.won?'🏆 Won a reroll this game':'💀 Lost this game\'s try')+'</b> · next try after this game</p>':'<button class="btn small" type="button" data-rumble="1">⚡ Play</button>')+'</div>';
};
document.addEventListener("click",e=>{
 const t=e.target.closest("[data-rumble]");if(!t||played()||!window.openMinigame)return;
 const n=G.round().n;
 U({["round/rumble/"+me()]:{won:false,ts:API.TS}}); // claim the try first, so quitting midway still uses it
 if(window.hubRedraw)window.hubRedraw();
 window.openMinigame(won=>{
  if(G.round().n!==n)return;
  if(won){U({["round/rumble/"+me()]:{won:true,ts:API.TS}});if(window.srAch)window.srAch.unlock("rumble");give(1,["⚡ Reroll Rumble"]);}
  if(window.hubRedraw)window.hubRedraw();
 },"gauntlet",{win:"Win all 3: +1 reroll",lose:"Lose: try again next game",hard:true});
});

/* Rerolls survive a reload: saved on this phone for 12 hours (a new session resets them anyway). */
const SKEY="srSessions";
try{const v=JSON.parse(localStorage.getItem(SKEY)||"null");
 if(v&&Date.now()-v.at<12*3600e3&&v.s)for(const id in v.s)if(sessions[id]&&typeof v.s[id].rerollsLeft==="number"){sessions[id].rerollsLeft=v.s[id].rerollsLeft;sessions[id].used=v.s[id].used||sessions[id].used;}
 refreshSessionStatus();}catch(e){}
const save=()=>{try{localStorage.setItem(SKEY,JSON.stringify({at:Date.now(),s:sessions}));}catch(e){}};
setInterval(save,2000);addEventListener("pagehide",save);
})();
