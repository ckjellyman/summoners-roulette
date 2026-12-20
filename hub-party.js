(function(){
/* 🎉 Party games for the Pregame Hub (3+ players welcome):
   🎭 Imposter  (hub/imp): everyone gets the same champion except the imposter, who gets a
      different one from the same class. Take turns typing one word about your champion, then vote.
   🕵️ Guess Who (hub/gw/<key>): 2 players, 24 champions. Ask yes/no questions, cross champions out,
      guess the other player's champion. A wrong guess loses.
   🧠 Trivia    (hub/tv): quick questions from Riot's own data (skins, base stats, titles, abilities,
      splash art). Faster right answers score more.
   Everything lives in the room. The secret champions are readable in the room's data, so no peeking. */
const API=window.squadAPI;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const hub=()=>(API.room()&&API.state().hub)||{};
const online=()=>API.room()?API.online():[];
const now=()=>API.now();
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const champs=()=>Object.values((typeof riotAssets!=="undefined"&&riotAssets.champions)||{});
const champ=id=>((typeof riotAssets!=="undefined"&&riotAssets.champions)||{})[id];
const champImg=c=>c&&c.image?ddragonRoot+riotAssets.version+"/img/champion/"+c.image.full:"";
const SPLASH="https://ddragon.leagueoflegends.com/cdn/img/champion/splash/";
const ready=()=>champs().length>50;
const addScore=(u,id,g)=>{u["hub/score/"+id+"/"+g]=(((hub().score||{})[id]||{})[g]||0)+1;};
const post=(t,w)=>{if(window.squadPost)window.squadPost(t,w);};

const css=`
.mg-card.hp-mod{width:min(100%,640px)}
.hp-players{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.hp-pl{padding:5px 10px;border-radius:99px;background:#101c2c;border:1px solid #45566d;color:#f0e6d2;font:700 .82rem system-ui}
.hp-pl.on{border-color:#0ac8b9;box-shadow:0 0 10px #0ac8b966}.hp-pl.out{opacity:.45}
.hp-secret{display:flex;align-items:center;gap:12px;padding:10px;border-radius:12px;background:#0b1421;border:1px solid #8e7547;margin:8px 0;text-align:left}
.hp-secret img{width:64px;height:64px;border-radius:10px}
.hp-secret b{font:800 1.1rem Georgia,serif;color:#f1d99a}
.hp-imp{border-color:#e84057;background:#2a0d14}
.hp-role{margin:10px 0;padding:14px;border-radius:14px;text-align:center;border:3px solid}
.hp-role .big{font:900 1.45rem system-ui;letter-spacing:.03em;margin-bottom:8px}
.hp-role .who{display:flex;align-items:center;justify-content:center;gap:12px;text-align:left}
.hp-role img{width:72px;height:72px;border-radius:12px;flex:0 0 auto}
.hp-role .tip{font-size:.88rem;color:#e9e3d3;margin-top:8px}
.hp-role.bad{border-color:#e84057;background:linear-gradient(160deg,#4a0f1c,#1a0810)}.hp-role.bad .big{color:#ff6b81}
.hp-role.good{border-color:#4fd18b;background:linear-gradient(160deg,#103a26,#08180f)}.hp-role.good .big{color:#6dffaf}
.hp-role .cn{font:800 1.2rem Georgia,serif;color:#f1d99a}
.hp-role.hid{border-color:#45566d;background:#0b1421}.hp-role.hid .big,.hp-role.hid .who,.hp-role.hid .tip{display:none}
.hp-role .hidmsg{font:800 1.05rem system-ui;color:#c9c2b0}
.hp-steps{display:flex;gap:4px;justify-content:center;flex-wrap:wrap;margin:6px 0 2px}
.hp-steps span{padding:4px 9px;border-radius:99px;border:1px solid #45566d;color:#6f7d8f;font:800 .72rem system-ui}
.hp-steps span.now{border-color:#f1d99a;color:#1a1206;background:#e7c77d}
.hp-steps span.done{color:#a09b8c;border-color:#2f4258}
.hp-how{margin:8px 0;padding:10px 12px 10px 28px;border-radius:12px;background:#0b1421;text-align:left;color:#d9d2c0;font-size:.9rem}
.hp-how li{margin:3px 0}
.hp-turn{padding:10px;border-radius:12px;background:#12324a;border:2px solid #0ac8b9;font:800 1.05rem system-ui;color:#e9f3ff;margin:8px 0}
.hp-clues{max-height:220px;overflow:auto;text-align:left;margin:8px 0;padding:8px;border-radius:10px;background:#0b1421}
.hp-clue{padding:3px 0;color:#e9f3ff;font-size:.92rem}.hp-clue small{color:#a09b8c}
.hp-row{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:8px}
.hp-row input{flex:1;min-width:160px;max-width:300px;padding:8px 10px;border-radius:10px;border:1px solid #8e7547;background:#0b1421;color:#f0e6d2;font-weight:700}
.hp-board{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin:8px 0}
.hp-ch{position:relative;padding:0;border:2px solid #233246;border-radius:8px;background:#0b1421;cursor:pointer;overflow:hidden;color:#f0e6d2}
.hp-ch img{width:100%;display:block;aspect-ratio:1}
.hp-ch span{display:block;font:700 .62rem system-ui;padding:2px 1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hp-ch.x img{filter:grayscale(1) brightness(.35)}.hp-ch.x::after{content:"✕";position:absolute;inset:0;display:grid;place-items:center;font:900 2rem system-ui;color:#e84057}
.hp-ch.mine{border-color:#f1d99a}.hp-guess .hp-ch:hover{border-color:#0ac8b9}
.hp-log{max-height:150px;overflow:auto;text-align:left;padding:6px 8px;border-radius:10px;background:#0b1421;font-size:.88rem;color:#e9f3ff}
.hp-q{font:800 1.15rem Georgia,serif;color:#f0e6d2;margin:6px 0}
.hp-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:10px 0}
.hp-opt{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px;border-radius:12px;border:2px solid #45566d;background:#101c2c;color:#f0e6d2;font:800 .9rem system-ui;cursor:pointer}
.hp-opt img{width:72px;height:72px;border-radius:10px}
.hp-opt.pick{border-color:#0ac8b9}.hp-opt.right{border-color:#4fd18b;background:#173a28}.hp-opt.wrong{border-color:#e84057;background:#2a0d14}
.hp-opt small{font-weight:600;color:#c9c2b0}
.hp-zoom{width:min(100%,360px);height:200px;margin:8px auto;border-radius:12px;background-size:420%;border:2px solid #8e7547}
.hp-spell{width:72px;height:72px;border-radius:12px;border:2px solid #8e7547;display:block;margin:8px auto}
.hp-score{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;font:700 .85rem system-ui;color:#e9f3ff}
.hp-timer{font:800 1rem system-ui;color:#ffd56a}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* ---------- Modal ---------- */
let ov=null,box=null,view=null,lastH="",hideRole=false;
function close(){if(ov){ov.remove();ov=null;}view=null;lastH="";}
window.hubPartyView=()=>ov&&view?(view.g==="gw"?"gw:"+view.k:view.g):null;
function open(v){
 if(!ov){ov=document.createElement("div");ov.className="mg-overlay";box=document.createElement("div");box.className="mg-card hp-mod";ov.appendChild(box);document.body.appendChild(ov);
  ov.addEventListener("click",e=>{if(e.target===ov)close();});}
 view=v;lastH="";render();
}
function render(){
 if(!view||!box)return;
 const h=view.g==="imp"?impHtml():view.g==="gw"?gwHtml(view.k):tvHtml();
 if(h===lastH){tick();return;}
 const keep={};let focus=null;
 box.querySelectorAll("input").forEach(i=>{if(i.id){keep[i.id]=i.value;if(document.activeElement===i)focus=i.id;}});
 /* Keep the scroll position and don't let focus() jump the page (less jumping around). */
 const y=box.scrollTop;
 lastH=h;box.innerHTML=h;
 box.querySelectorAll("input").forEach(i=>{if(i.id&&keep[i.id]!=null)i.value=keep[i.id];});
 if(focus&&box.querySelector("#"+focus))box.querySelector("#"+focus).focus({preventScroll:true});
 box.scrollTop=y;
 tick();
}
/* Countdowns update on their own so typing isn't interrupted. */
function tick(){
 if(!box)return;
 box.querySelectorAll("[data-until]").forEach(el=>{const s=Math.max(0,Math.ceil((+el.dataset.until-now())/1000));el.textContent=s+"s";});
}
const playersHtml=(ids,cls)=>'<div class="hp-players">'+ids.map(id=>'<span class="hp-pl'+(cls?cls(id):'')+'">'+esc(nameOf(id))+'</span>').join("")+'</div>';
const champOptions=()=>'<datalist id="hpChamps">'+champs().map(c=>'<option value="'+esc(c.name)+'">').join("")+'</datalist>';

/* ======================= 🎭 Imposter ======================= */
const imp=()=>hub().imp||{};
const impPlayers=()=>Object.keys(imp().p||{});
function impHtml(){
 const s=imp(),ps=impPlayers(),joined=ps.includes(me()),phase=s.phase||"lobby";
 let h='<div class="mg-kicker">🎭 Imposter · 3+ players</div><h2>Imposter</h2>';
 if(phase==="lobby"){
  h+='<ol class="hp-how"><li><b>Everyone gets a champion.</b> All of you get the <b>same</b> one, except one secret <b>imposter</b> who gets a different one.</li>'+
   '<li>Your screen tells you in big letters: <b style="color:#ff6b81">🎭 YOU ARE THE IMPOSTER</b> or <b style="color:#6dffaf">✅ YOU ARE CREW</b>.</li>'+
   '<li><b>Clues:</b> take turns typing <b>one word</b> about your champion. Not too obvious, or the imposter learns it!</li>'+
   '<li><b>Vote:</b> everyone votes who the imposter is. Most votes is out.</li>'+
   '<li>Caught imposters get <b>one last guess</b> at the crew\'s champion. Right guess = imposter still wins.</li></ol>'+'<div class="hp-row"><a class="btn secondary small" href="imposter-how-to.mp4" target="_blank" rel="noopener">▶ Watch how to play (2 min video)</a></div>'+
   playersHtml(ps,id=>online().includes(id)?'':' out')+
   '<div class="hp-row"><label style="color:#c9c2b0">Rounds of clues <select id="impRounds">'+[1,2,3].map(n=>'<option'+((s.rounds||2)===n?' selected':'')+'>'+n+'</option>').join("")+'</select></label></div>'+
   '<div class="hp-row">'+(joined?'<button class="btn secondary small" data-imp="leave" type="button">Leave</button>':'<button class="btn small" data-imp="join" type="button">✋ Join</button>')+
   (joined&&ps.length>=3?'<button class="btn small" data-imp="start" type="button">▶ Start ('+ps.length+' players)</button>':'')+
   '<button class="btn secondary small" data-x type="button">Close</button></div>'+(ps.length<3?'<p class="mg-sub">Needs at least 3 players.</p>':'');
  return h;
 }
 const order=s.order||[],n=order.length||1,cur=order[(s.turn||0)%n];
 const mineC=joined?champ(s.imp===me()?s.impChamp:s.champ):null,isImp=s.imp===me();
 const STEPS=[["clue","1 · Clues"],["vote","2 · Vote"],["guess","3 · Last guess"],["done","Result"]],si=STEPS.findIndex(x=>x[0]===phase);
 h+='<div class="hp-steps">'+STEPS.map((x,i)=>'<span class="'+(i===si?'now':i<si?'done':'')+'">'+x[1]+'</span>').join("")+'</div>';
 if(joined&&mineC&&phase!=="done"){
  h+='<div class="hp-role '+(isImp?'bad':'good')+(hideRole?' hid':'')+'" data-imp="peek"><div class="big">'+(isImp?'🎭 YOU ARE THE IMPOSTER':'✅ YOU ARE CREW')+'</div>'+
   '<div class="who"><img src="'+champImg(mineC)+'" alt=""><div>'+(isImp?'Your fake champion: <span class="cn">'+esc(mineC.name)+'</span><br><small>Everyone else has a <b>different</b> champion from the same class. Give vague clues, blend in, and work out what theirs is.</small>':
   'Your champion: <span class="cn">'+esc(mineC.name)+'</span><br><small>Everyone has this one except the imposter. Prove you know it without giving it away.</small>')+'</div></div>'+
   '<div class="tip">Tap this box to hide it from nosy neighbours.</div>'+(hideRole?'<div class="hidmsg">🙈 Role hidden · tap to show</div>':'')+'</div>';
 }else if(!joined)h+='<p class="mg-sub">👀 You\'re watching this game.</p>';
 const clues=Object.values(s.clues||{}).sort((a,b)=>(a.ts||0)-(b.ts||0));
 const cluesH='<div class="hp-clues">'+(clues.length?clues.map(c=>'<div class="hp-clue"><small>R'+c.r+'</small> <b>'+esc(nameOf(c.id))+':</b> '+esc(c.t)+'</div>').join(""):'<small style="color:#a09b8c">No clues yet.</small>')+'</div>';
 if(phase==="clue"){
  h+='<div class="hp-turn">'+(cur===me()?'✍️ Your turn! Type one word about your champion.':'⏳ '+esc(nameOf(cur))+' is thinking of a clue…')+'<br><small style="font-weight:600;color:#a9c4d6">Round '+s.round+' of '+s.rounds+'</small></div>';
  h+=playersHtml(order,id=>id===cur?' on':'');
  if(cur===me())h+='<div class="hp-row"><input id="impClue" maxlength="30" placeholder="One word about your champion" autocomplete="off"><button class="btn small" data-imp="clue" type="button">Send</button></div>';
  h+='<div class="hp-row">';
  if(cur!==me()&&now()-(s.ts||0)>45000)h+='<button class="btn secondary small" data-imp="skip" type="button">⏩ Skip '+esc(nameOf(cur))+'</button>';
  if(joined&&(s.round>1||s.turn>=n))h+='<button class="btn secondary small" data-imp="callvote" type="button">🗳️ Vote now</button>';
  h+='<button class="btn secondary small" data-x type="button">Close</button></div>';
 }
 if(phase==="vote"){
  const votes=s.votes||{},myVote=votes[me()];
  h+='<div class="hp-q">🗳️ Who\'s the imposter?</div><p class="mg-sub">'+Object.keys(votes).length+' of '+order.length+' voted.</p>';
  if(joined)h+='<div class="hp-row">'+order.filter(id=>id!==me()).map(id=>'<button class="btn small'+(myVote===id?'':' secondary')+'" data-impvote="'+id+'" type="button">'+(myVote===id?'✅ ':'')+esc(nameOf(id))+'</button>').join("")+'</div>';
  h+='<div class="hp-row">'+(now()-(s.ts||0)>60000?'<button class="btn secondary small" data-imp="reveal" type="button">Reveal now</button>':'')+'<button class="btn secondary small" data-x type="button">Close</button></div>';
 }
 if(phase==="guess"){
  h+='<div class="hp-q">😬 '+esc(nameOf(s.imp))+' was caught!</div><p class="mg-sub">Last chance: if the imposter guesses everyone else\'s champion, the imposter still wins.</p>';
  if(s.imp===me())h+='<div class="hp-row"><input id="impGuess" list="hpChamps" placeholder="Their champion" autocomplete="off"><button class="btn small" data-imp="guess" type="button">Guess</button></div>'+champOptions();
  h+='<div class="hp-row"><button class="btn secondary small" data-x type="button">Close</button></div>';
 }
 if(phase==="done"){
  const r=s.result||{},a=champ(s.champ),b=champ(s.impChamp);
  h+='<div class="hp-q">'+(r.winner==="imp"?'🎭 The imposter wins!':'🏆 Everyone else wins!')+'</div><p class="mg-sub">'+esc(r.why||"")+'</p>'+
   '<p class="mg-sub">The champion was <b>'+esc(a&&a.name)+'</b>. '+esc(nameOf(s.imp))+' (the imposter) had <b>'+esc(b&&b.name)+'</b>.</p>'+
   '<div class="hp-row">'+(joined?'<button class="btn small" data-imp="again" type="button">↻ Play again</button>':'')+'<button class="btn secondary small" data-x type="button">Close</button></div>';
 }
 /* The thing to do right now sits above the clue history, so it's never scrolled out of sight. */
 if(phase!=="lobby")h+='<div class="mg-kicker" style="margin-top:10px">Clues so far</div>'+cluesH;
 return h;
}
function impStart(){
 const ps=impPlayers();if(ps.length<3||!ready())return;
 const a=champs()[Math.floor(Math.random()*champs().length)];
 const same=champs().filter(c=>c.id!==a.id&&(c.tags||[]).some(t=>(a.tags||[]).includes(t)));
 const b=same[Math.floor(Math.random()*same.length)];
 const order=shuffle(ps),rounds=+((box&&box.querySelector("#impRounds")||{}).value||imp().rounds||2);
 API.update({"hub/imp/phase":"clue","hub/imp/order":order,"hub/imp/champ":a.id,"hub/imp/impChamp":b.id,"hub/imp/imp":order[Math.floor(Math.random()*order.length)],
  "hub/imp/turn":0,"hub/imp/round":1,"hub/imp/rounds":rounds,"hub/imp/clues":null,"hub/imp/votes":null,"hub/imp/result":null,"hub/imp/ts":API.TS});
 post("started a game of Imposter 🎭","🎮 Hub");
}
function impAdvance(clue){
 const s=imp(),order=s.order||[],n=order.length,cur=order[(s.turn||0)%n];
 const u={};
 if(clue!=null)u["hub/imp/clues/"+API.key()]={id:cur,t:clue,r:s.round,ts:API.TS};
 const t=(s.turn||0)+1,r=Math.floor(t/n)+1;
 u["hub/imp/turn"]=t;u["hub/imp/round"]=Math.min(r,s.rounds);u["hub/imp/ts"]=API.TS;
 if(r>s.rounds)u["hub/imp/phase"]="vote";
 API.update(u);
}
/* When every player has voted, any page settles it (they all get the same answer). */
function impSettle(force){
 const s=imp();if(s.phase!=="vote")return;
 const order=s.order||[],votes=s.votes||{};
 if(!force&&!order.every(id=>votes[id]||!online().includes(id)))return;
 const count={};Object.values(votes).forEach(v=>count[v]=(count[v]||0)+1);
 const top=Object.entries(count).sort((a,b)=>b[1]-a[1]);
 const tie=top.length>1&&top[0][1]===top[1][1],out=top.length&&!tie?top[0][0]:null;
 if(out===s.imp){API.update({"hub/imp/phase":"guess","hub/imp/ts":API.TS});return;}
 const u={"hub/imp/phase":"done","hub/imp/result":{winner:"imp",why:out?"Everyone voted out "+nameOf(out)+", who was innocent.":"The vote was a tie, so nobody got voted out."}};
 addScore(u,s.imp,"imp");API.update(u);
 post(nameOf(s.imp)+" won Imposter as the imposter 🎭","🎮 Hub");
}
function impGuess(text){
 const s=imp();if(s.phase!=="guess"||s.imp!==me())return;
 const a=champ(s.champ),right=a&&text.trim().toLowerCase()===a.name.toLowerCase();
 const u={"hub/imp/phase":"done","hub/imp/result":right?{winner:"imp",why:nameOf(s.imp)+" got caught but guessed "+a.name+"!"}:{winner:"crew",why:nameOf(s.imp)+" got caught and guessed "+text+"."}};
 if(right)addScore(u,s.imp,"imp");else (s.order||[]).filter(id=>id!==s.imp).forEach(id=>addScore(u,id,"imp"));
 API.update(u);
 post(right?nameOf(s.imp)+" was caught but still won Imposter by guessing the champion 🎭":"The crew caught "+nameOf(s.imp)+" in Imposter 🎭","🎮 Hub");
}

/* ======================= 🕵️ Guess Who ======================= */
const gws=()=>Object.entries(hub().gw||{}).filter(([,g])=>g&&g.p&&now()-(g.ts||0)<3*3600000);
function gwNew(){
 if(!ready())return;
 const mine=gws().find(([,g])=>g.p[0]===me()&&!g.p[1]);
 if(mine)return open({g:"gw",k:mine[0]});
 const k=API.key(),board=shuffle(champs()).slice(0,24).map(c=>c.id);
 API.write("hub/gw/"+k,{p:[me()],board,ts:API.TS});
 post("opened a Guess Who table 🕵️. Come play!","🎮 Hub");
 open({g:"gw",k});
}
function gwJoin(k){
 const g=(hub().gw||{})[k];if(!g)return;
 if(g.p[1]||g.p[0]===me())return open({g:"gw",k});
 const picks=shuffle(g.board).slice(0,2);
 API.update({["hub/gw/"+k+"/p/1"]:me(),["hub/gw/"+k+"/sec"]:{[g.p[0]]:picks[0],[me()]:picks[1]},["hub/gw/"+k+"/turn"]:g.p[0],["hub/gw/"+k+"/ts"]:API.TS});
 open({g:"gw",k});
}
let guessMode=false;
function gwHtml(k){
 const g=(hub().gw||{})[k];
 if(!g)return '<div class="mg-kicker">🕵️ Guess Who</div><h2>That table closed</h2><div class="hp-row"><button class="btn" data-x type="button">OK</button></div>';
 const p=g.p||[],i=p.indexOf(me()),player=i>=0,opp=p[1-i],sec=g.sec||{},x=((g.x||{})[me()])||{};
 const myC=player&&sec[me()]?champ(sec[me()]):null,done=!!g.w;
 let h='<div class="mg-kicker">🕵️ Guess Who · '+esc(nameOf(p[0]))+' vs '+(p[1]?esc(nameOf(p[1])):'—')+'</div>';
 if(!p[1])return h+'<h2>Waiting for someone to join…</h2><div class="hp-row"><button class="btn secondary small" data-gw="close" type="button">Close table</button><button class="btn secondary small" data-x type="button">Back</button></div>';
 if(done)h+='<div class="hp-q">'+(g.w===me()?'🏆 You win!':'🏆 '+esc(nameOf(g.w))+' wins!')+'</div><p class="mg-sub">'+esc(g.why||"")+'</p>';
 else h+='<div class="hp-q">'+(g.turn===me()?(g.ask?'Waiting for '+esc(nameOf(opp))+' to answer…':'Your turn: ask a yes/no question or guess'):esc(nameOf(g.turn))+'\'s turn')+'</div>';
 if(myC)h+='<div class="hp-secret"><img src="'+champImg(myC)+'" alt=""><div>Your champion: <b>'+esc(myC.name)+'</b><br><small>'+esc(nameOf(opp))+' is trying to guess this one.</small></div></div>';
 if(!player)h+='<p class="mg-sub">👀 You\'re watching. '+(done?'':'Secrets are shown when the game ends.')+'</p>';
 /* Question / answer */
 if(player&&!done){
  if(g.ask&&g.ask.by!==me())h+='<div class="hp-q">❓ '+esc(nameOf(g.ask.by))+' asks: "'+esc(g.ask.q)+'"</div><div class="hp-row"><button class="btn small" data-gwa="Yes" type="button">👍 Yes</button><button class="btn small" data-gwa="No" type="button">👎 No</button><button class="btn secondary small" data-gwa="Kind of" type="button">🤷 Kind of</button></div>';
  if(g.turn===me()&&!g.ask)h+='<div class="hp-row"><input id="gwQ" maxlength="80" placeholder="Does your champion have a weapon?" autocomplete="off"><button class="btn small" data-gw="ask" type="button">Ask</button><button class="btn secondary small" data-gw="guess" type="button">'+(guessMode?'Cancel guess':'🎯 Guess')+'</button></div>';
 }
 /* Board */
 h+='<div class="hp-board'+(guessMode&&g.turn===me()&&!done?' hp-guess':'')+'">'+(g.board||[]).map((id,n)=>{const c=champ(id);if(!c)return '';
  const reveal=done&&(id===sec[p[0]]||id===sec[p[1]]);
  return '<button type="button" class="hp-ch'+(x[n]?' x':'')+(reveal||(myC&&id===myC.id)?' mine':'')+'" data-gwch="'+n+'" title="'+esc(c.name)+'"><img src="'+champImg(c)+'" alt="" loading="lazy"><span>'+esc(c.name)+'</span></button>';}).join("")+'</div>';
 if(player&&!done)h+='<p class="mg-sub">'+(guessMode&&g.turn===me()?'🎯 Click the champion you think they have. A wrong guess loses!':'Click champions to cross them out.')+'</p>';
 const log=Object.values(g.log||{}).sort((a,b)=>(a.ts||0)-(b.ts||0));
 if(log.length)h+='<div class="hp-log">'+log.map(l=>'<div><b>'+esc(nameOf(l.id))+':</b> '+esc(l.t)+'</div>').join("")+'</div>';
 h+='<div class="hp-row">'+(player&&!done?'<button class="btn secondary small" data-gw="resign" type="button">🏳️ Give up</button>':'')+
  (player&&done?'<button class="btn small" data-gw="rematch" type="button">↻ Rematch</button><button class="btn secondary small" data-gw="close" type="button">Close table</button>':'')+
  '<button class="btn secondary small" data-x type="button">'+(player?'Back':'Stop watching')+'</button></div>';
 return h;
}
function gwAct(k,a,arg){
 const g=(hub().gw||{})[k];if(!g)return;
 const P="hub/gw/"+k,p=g.p,opp=p[1-p.indexOf(me())];
 if(a==="close"){close();API.remove(P);return;}
 if(a==="rematch"){const board=shuffle(champs()).slice(0,24).map(c=>c.id),picks=shuffle(board).slice(0,2);
  API.write(P,{p:[p[1],p[0]],board,sec:{[p[0]]:picks[0],[p[1]]:picks[1]},turn:p[1],ts:API.TS});guessMode=false;return;}
 if(g.w)return;
 if(a==="resign"){if(!confirm("Give up this game?"))return;const u={[P+"/w"]:opp,[P+"/why"]:nameOf(me())+" gave up.",[P+"/ts"]:API.TS};addScore(u,opp,"gw");API.update(u);return;}
 if(a==="guess"){guessMode=!guessMode;lastH="";render();return;}
 if(a==="ask"&&g.turn===me()&&!g.ask){const q=String(arg||"").trim();if(!q)return;API.update({[P+"/ask"]:{q,by:me()},[P+"/log/"+API.key()]:{id:me(),t:"❓ "+q,ts:API.TS},[P+"/ts"]:API.TS});const inp=box&&box.querySelector("#gwQ");if(inp)inp.value="";return;}
 if(a==="answer"&&g.ask&&g.ask.by!==me()){API.update({[P+"/ask"]:null,[P+"/turn"]:me(),[P+"/log/"+API.key()]:{id:me(),t:arg,ts:API.TS},[P+"/ts"]:API.TS});return;}
}
function gwClick(k,n){
 const g=(hub().gw||{})[k];if(!g||!g.p.includes(me()))return;
 const P="hub/gw/"+k,opp=g.p[1-g.p.indexOf(me())];
 if(guessMode&&g.turn===me()&&!g.w&&!g.ask){
  const id=g.board[n],c=champ(id),right=id===(g.sec||{})[opp];
  if(!confirm("Guess "+(c?c.name:id)+"? A wrong guess loses."))return;
  guessMode=false;
  const w=right?me():opp,u={[P+"/w"]:w,[P+"/why"]:right?nameOf(me())+" guessed "+c.name+"!":nameOf(me())+" guessed "+c.name+", but it was "+(champ(g.sec[opp])||{}).name+".",[P+"/ts"]:API.TS};
  addScore(u,w,"gw");API.update(u);
  post(nameOf(w)+" won Guess Who 🕵️","🎮 Hub");return;
 }
 const cur=((g.x||{})[me()]||{})[n];
 API.write(P+"/x/"+me()+"/"+n,cur?null:true);
}

/* ======================= 🧠 Trivia ======================= */
const tv=()=>hub().tv||{};
const TOTAL=10,QMS=15000,REVEAL_MS=5000;
const detail={};
async function champDetail(id){
 if(!detail[id])detail[id]=fetch(ddragonRoot+riotAssets.version+"/data/en_US/champion/"+id+".json").then(r=>r.json()).then(j=>j.data[id]);
 return detail[id];
}
const two=()=>{const a=shuffle(champs());return [a[0],a[1]];};
const opt=c=>({label:c.name,img:champImg(c)});
/* Each question comes straight from Riot's data files, so the answers are always right. */
const QUESTIONS=[
 async()=>{let a,b,da,db;for(let i=0;i<6;i++){[a,b]=two();[da,db]=await Promise.all([champDetail(a.id),champDetail(b.id)]);if(da.skins.length!==db.skins.length)break;}
  const sa=da.skins.length-1,sb=db.skins.length-1;return {text:"Who has more skins?",opts:[{...opt(a),note:sa+" skins"},{...opt(b),note:sb+" skins"}],correct:sa>sb?0:1};},
 async()=>stat("Who has the faster base move speed?","movespeed",""),
 async()=>stat("Who has the longer attack range?","attackrange",""),
 async()=>stat("Who has more base health?","hp"," HP"),
 async()=>stat("Who has more base armor?","armor"," armor"),
 async()=>{const cs=shuffle(champs()).slice(0,4);return {text:"Who is \""+cs[0].title+"\"?",opts:shuffle(cs.map((c,i)=>({...opt(c),ok:i===0}))).map(o=>o),correctBy:"ok"};},
 async()=>{const cs=shuffle(champs()).slice(0,4),d=await champDetail(cs[0].id),sp=d.spells[Math.floor(Math.random()*d.spells.length)];
  return {text:"Whose ability is "+sp.name+"?",spell:ddragonRoot+riotAssets.version+"/img/spell/"+sp.image.full,opts:shuffle(cs.map((c,i)=>({...opt(c),ok:i===0}))),correctBy:"ok"};},
 async()=>{const cs=shuffle(champs()).slice(0,4);return {text:"Whose splash art is this?",zoom:SPLASH+cs[0].id+"_0.jpg",zx:Math.floor(Math.random()*80)+10,zy:Math.floor(Math.random()*60)+20,
  opts:shuffle(cs.map((c,i)=>({label:c.name,ok:i===0}))),correctBy:"ok"};}
];
/* lolalytics snapshot questions (champ-stats.js): all ranks, patch 16.24, each champion's main lane. */
const LOLA=()=>(window.SR_LOLA&&window.SR_LOLA.data)||{};
const LANE_N={top:"top",jungle:"jungle",middle:"mid",bottom:"bot",support:"support"};
function lolaQ(text,key,fmt){
 const pool=champs().filter(c=>LOLA()[c.key]);let a,b;
 for(let i=0;i<30;i++){const s=shuffle(pool);a=s[0];b=s[1];if(Math.abs(LOLA()[a.key][key]-LOLA()[b.key][key])>=(key==="games"?1000:0.2))break;}
 const A=LOLA()[a.key],B=LOLA()[b.key],note=(x)=>fmt(x[key])+" ("+(LANE_N[x.lane]||x.lane)+")";
 return {text,sub:"lolalytics, all ranks, patch "+window.SR_LOLA.patch+", their main lane",opts:[{...opt(a),note:note(A)},{...opt(b),note:note(B)}],correct:A[key]>B[key]?0:1};
}
const pct=x=>x.toFixed(2)+"%";
if(window.SR_LOLA)QUESTIONS.push(
 async()=>lolaQ("Who has the higher win rate?","wr",pct),
 async()=>lolaQ("Who has the higher win rate?","wr",pct),
 async()=>lolaQ("Who gets banned more?","br",pct),
 async()=>lolaQ("Who gets picked more?","pr",pct),
 async()=>lolaQ("Who has more ranked games this patch?","games",x=>x.toLocaleString()+" games")
);
function stat(text,key,unit){
 let a,b;for(let i=0;i<20;i++){[a,b]=two();if(a.stats[key]!==b.stats[key])break;}
 return {text,opts:[{...opt(a),note:a.stats[key]+unit},{...opt(b),note:b.stats[key]+unit}],correct:a.stats[key]>b.stats[key]?0:1};
}
async function makeQ(){
 const q=await QUESTIONS[Math.floor(Math.random()*QUESTIONS.length)]();
 if(q.correctBy){q.correct=q.opts.findIndex(o=>o.ok);q.opts.forEach(o=>delete o.ok);delete q.correctBy;}
 return q;
}
let making=false;
async function tvNext(){
 const s=tv();if(making)return;making=true;
 try{
  const n=(s.n||0)+1;
  if(n>TOTAL){const sc=s.score||{},best=Math.max(0,...Object.values(sc));const u={"hub/tv/phase":"done","hub/tv/ts":API.TS};
   if(best>0)Object.keys(sc).filter(id=>sc[id]===best).forEach(id=>addScore(u,id,"tv"));API.update(u);
   post("finished Trivia. Winner: "+Object.keys(sc).filter(id=>sc[id]===best).map(nameOf).join(" & ")+" 🧠","🎮 Hub");return;}
  const q=await makeQ();
  API.update({"hub/tv/phase":"q","hub/tv/n":n,"hub/tv/q":q,"hub/tv/ans":null,"hub/tv/start":API.TS,"hub/tv/ts":API.TS});
 }finally{making=false;}
}
function tvStart(){
 if(!ready())return;
 API.update({"hub/tv/host":me(),"hub/tv/n":0,"hub/tv/score":null,"hub/tv/phase":"q","hub/tv/q":null});
 post("started Champion Trivia 🧠. Jump in!","🎮 Hub");
 setTimeout(tvNext,300);
}
function tvAnswer(i){
 const s=tv();if(s.phase!=="q"||!s.q||((s.ans||{})[me()]))return;
 const ms=Math.max(0,now()-(s.start||now()));
 API.write("hub/tv/ans/"+me(),{a:i,ms});
}
/* The host's page runs the clock. If the host leaves, anyone can take over. */
function tvHost(){
 const s=tv();if(!API.room()||s.host!==me()||!s.phase||s.phase==="done"||s.phase==="lobby")return;
 const ps=Object.keys(s.p||{}).filter(id=>online().includes(id));
 if(s.phase==="q"&&s.q){
  const ans=s.ans||{},all=ps.length&&ps.every(id=>ans[id]);
  if(all||now()-(s.start||0)>QMS+1000){
   const u={"hub/tv/phase":"reveal","hub/tv/ts":API.TS},sc=Object.assign({},s.score||{});
   for(const id in ans)if(ans[id].a===s.q.correct)sc[id]=(sc[id]||0)+100+Math.round(50*Math.max(0,1-ans[id].ms/QMS));
   u["hub/tv/score"]=sc;API.update(u);
  }
 }else if(s.phase==="reveal"&&now()-(s.ts||0)>REVEAL_MS)tvNext();
}
function tvHtml(){
 const s=tv(),ps=Object.keys(s.p||{}),joined=ps.includes(me()),phase=s.phase||"lobby",sc=s.score||{};
 let h='<div class="mg-kicker">🧠 Champion Trivia · '+TOTAL+' questions · answers from Riot\'s data + lolalytics</div>';
 const board='<div class="hp-score">'+ps.slice().sort((a,b)=>(sc[b]||0)-(sc[a]||0)).map(id=>'<span>'+esc(nameOf(id))+' <b>'+(sc[id]||0)+'</b></span>').join(" · ")+'</div>';
 if(phase==="lobby"||phase==="done"){
  h+='<h2>'+(phase==="done"?'🏆 Trivia results':'Champion Trivia')+'</h2>'+(phase==="done"?board:'<p class="mg-sub">Who has more skins, faster move speed, longer range, whose ability or splash is this… Faster right answers score more.</p>')+
   playersHtml(ps,id=>online().includes(id)?'':' out')+
   '<div class="hp-row">'+(joined?'':'<button class="btn small" data-tv="join" type="button">✋ Join</button>')+(joined?'<button class="btn small" data-tv="start" type="button">▶ '+(phase==="done"?'New game':'Start')+'</button>':'')+
   (joined?'<button class="btn secondary small" data-tv="leave" type="button">Leave</button>':'')+'<button class="btn secondary small" data-x type="button">Close</button></div>';
  return h;
 }
 const q=s.q;
 if(!q)return h+'<h2>Getting a question…</h2>';
 const ans=s.ans||{},mine=ans[me()],rev=phase==="reveal";
 h+='<div class="hp-q">Q'+s.n+'/'+TOTAL+': '+esc(q.text)+'</div>'+(q.sub?'<p class="mg-sub" style="margin:0">'+esc(q.sub)+'</p>':'')+(rev?'':'<span class="hp-timer" data-until="'+((s.start||now())+QMS)+'"></span>');
 if(q.spell)h+='<img class="hp-spell" src="'+esc(q.spell)+'" alt="">';
 if(q.zoom)h+='<div class="hp-zoom" style="background-image:url('+esc(q.zoom)+');background-position:'+q.zx+'% '+q.zy+'%"></div>';
 h+='<div class="hp-opts">'+q.opts.map((o,i)=>{
  let cls="hp-opt";if(rev)cls+=i===q.correct?" right":(mine&&mine.a===i?" wrong":"");else if(mine&&mine.a===i)cls+=" pick";
  const who=rev?Object.keys(ans).filter(id=>ans[id].a===i).map(nameOf).join(", "):"";
  return '<button type="button" class="'+cls+'" data-tva="'+i+'"'+((mine||rev||!joined)?' disabled':'')+'>'+(o.img?'<img src="'+esc(o.img)+'" alt="">':'')+esc(o.label)+(rev&&o.note?'<small>'+esc(o.note)+'</small>':'')+(who?'<small>'+esc(who)+'</small>':'')+'</button>';
 }).join("")+'</div>';
 h+=board+'<p class="mg-sub">'+(joined?'':'👀 Join between games to play. ')+Object.keys(ans).length+' answered.</p>';
 const hostGone=s.host&&!online().includes(s.host);
 h+='<div class="hp-row">'+(joined&&hostGone?'<button class="btn secondary small" data-tv="host" type="button">Take over (host left)</button>':'')+(joined&&!s.p[me()]?'':'')+'<button class="btn secondary small" data-x type="button">Close</button></div>';
 return h;
}

/* ---------- Clicks ---------- */
document.addEventListener("click",e=>{
 const t=e.target.closest("[data-party],[data-x],[data-imp],[data-impvote],[data-gw],[data-gwa],[data-gwch],[data-gwjoin],[data-tv],[data-tva]");if(!t)return;
 if(t.dataset.party){
  if(!API.room())return;
  if(!ready()){API.toast("Champion list is still loading. Try again in a second.");return;}
  const g=t.dataset.party;
  if(g==="imp")open({g:"imp"});
  if(g==="tv")open({g:"tv"});
  if(g==="gwnew")gwNew();
  if(g==="gwopen")open({g:"gw",k:t.dataset.k});
  if(window.hubStopWaiting&&g!=="gwopen")window.hubStopWaiting();
  return;
 }
 if(t.dataset.gwjoin){gwJoin(t.dataset.gwjoin);return;}
 if(!box||!box.contains(t))return;
 if(t.hasAttribute("data-x")){close();return;}
 const a=t.dataset.imp;
 if(a==="peek"){hideRole=!hideRole;render();return;}
 if(a==="join")API.write("hub/imp/p/"+me(),API.TS);
 if(a==="leave")API.remove("hub/imp/p/"+me());
 if(a==="start"){hideRole=false;impStart();}
 if(a==="clue"){const v=String((box.querySelector("#impClue")||{}).value||"").trim();if(v)impAdvance(v);}
 if(a==="skip")impAdvance("(skipped)");
 if(a==="callvote")API.update({"hub/imp/phase":"vote","hub/imp/ts":API.TS});
 if(a==="reveal")impSettle(true);
 if(a==="guess"){const v=String((box.querySelector("#impGuess")||{}).value||"").trim();if(v)impGuess(v);}
 if(a==="again")API.update({"hub/imp/phase":"lobby","hub/imp/clues":null,"hub/imp/votes":null,"hub/imp/result":null});
 if(t.dataset.impvote)API.write("hub/imp/votes/"+me(),t.dataset.impvote);
 if(view&&view.g==="gw"){
  if(t.dataset.gw)gwAct(view.k,t.dataset.gw,t.dataset.gw==="ask"?(box.querySelector("#gwQ")||{}).value:null);
  if(t.dataset.gwa)gwAct(view.k,"answer",t.dataset.gwa);
  if(t.dataset.gwch!=null)gwClick(view.k,+t.dataset.gwch);
 }
 const v=t.dataset.tv;
 if(v==="join")API.write("hub/tv/p/"+me(),true);
 if(v==="leave")API.remove("hub/tv/p/"+me());
 if(v==="start")tvStart();
 if(v==="host")API.write("hub/tv/host",me());
 if(t.dataset.tva!=null)tvAnswer(+t.dataset.tva);
});
document.addEventListener("keydown",e=>{
 if(e.key!=="Enter"||!box||!box.contains(e.target))return;
 const id=e.target.id;
 if(id==="impClue")box.querySelector('[data-imp="clue"]').click();
 if(id==="impGuess")box.querySelector('[data-imp="guess"]').click();
 if(id==="gwQ")box.querySelector('[data-gw="ask"]').click();
});

/* ---------- Hub cards ---------- */
function cardsHtml(){
 const s=imp(),ps=impPlayers(),t=tv(),tps=Object.keys(t.p||{});
 const impStatus=s.phase&&s.phase!=="lobby"?(s.phase==="done"?'Game over':'Game in progress')+' · '+ps.length+' player'+(ps.length===1?'':'s'):ps.length?ps.map(id=>window.hubAwayName?window.hubAwayName(id):esc(nameOf(id))).join(", ")+' in the lobby':'Nobody yet';
 let h='<div class="hub-card"><h3>🎭 Imposter</h3><p>Everyone gets a champion, one person gets a different one. Give one-word clues, then vote. 3+ players.</p>'+
  '<div class="hub-row"><span>'+impStatus+'</span><button class="btn small" data-party="imp" type="button">Open</button></div></div>';
 h+='<div class="hub-card"><h3>🕵️ Guess Who</h3><p>24 champions. Ask yes/no questions and cross them out. A wrong guess loses.</p>';
 gws().forEach(([k,g])=>{
  const p=g.p,status=g.w?'🏆 '+esc(nameOf(g.w))+' won':p[1]?esc(nameOf(g.turn))+'\'s turn':'waiting for a player';
  const b=p.includes(me())?'<button class="btn small" data-party="gwopen" data-k="'+k+'" type="button">Play</button>':!p[1]?'<button class="btn small" data-gwjoin="'+k+'" type="button">Join</button>':'<button class="btn secondary small" data-party="gwopen" data-k="'+k+'" type="button">👀 Watch</button>';
  const an=id=>window.hubAwayName?window.hubAwayName(id):esc(nameOf(id));
  h+='<div class="hub-row"><span>'+an(p[0])+' vs '+(p[1]?an(p[1]):'—')+'<br><small>'+status+'</small></span>'+b+'</div>';
 });
 h+='<button class="btn secondary small" data-party="gwnew" type="button">+ New table</button></div>';
 h+='<div class="hub-card"><h3>🧠 Champion Trivia</h3><p>More skins? Faster? Whose ability is this? Answers come from Riot\'s data and a lolalytics snapshot.</p>'+
  '<div class="hub-row"><span>'+(t.phase&&t.phase!=="lobby"&&t.phase!=="done"?'Question '+(t.n||0)+'/'+TOTAL:tps.length?tps.map(id=>window.hubAwayName?window.hubAwayName(id):esc(nameOf(id))).join(", "):'Nobody yet')+'</span><button class="btn small" data-party="tv" type="button">Open</button></div></div>';
 return h;
}

/* Your-turn pings when the game isn't open. */
const pinged={};
function pings(){
 const s=imp(),order=s.order||[];
 if(s.phase==="clue"&&order[(s.turn||0)%order.length]===me()&&!(view&&view.g==="imp")){const k="imp:"+s.turn;if(!pinged[k]){pinged[k]=1;API.toast('🎭 Your turn to give a clue in Imposter. <a href="#pregameHub" style="color:#0ac8b9">Open the hub</a>',5000);}}
 if(s.phase==="vote"&&order.includes(me())&&!(s.votes||{})[me()]&&!(view&&view.g==="imp")){const k="impv:"+s.ts;if(!pinged[k]){pinged[k]=1;API.toast("🎭 Time to vote in Imposter!",5000);}}
 for(const [k,g] of gws()){if(g.w||!g.p.includes(me())||(view&&view.k===k))continue;
  const need=(g.turn===me()&&!g.ask)||(g.ask&&g.ask.by!==me());const key=k+":"+(g.ts||0);
  if(need&&pinged[k]!==key){pinged[k]=key;API.toast("🕵️ "+(g.ask&&g.ask.by!==me()?esc(nameOf(g.ask.by))+" asked you a question":"Your turn")+" in Guess Who.",5000);}}
}

API.onChange(()=>{impSettle(false);tvHost();render();pings();});
setInterval(()=>{tvHost();if(view)render();},1000);
window.hubParty={cardsHtml,open,close,_imp:imp,_tv:tv,_makeQ:makeQ};
if(window.hubRedraw)window.hubRedraw();
})();
