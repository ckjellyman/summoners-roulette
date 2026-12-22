(function(){
/* 🎲 More Pregame Hub games, all live in the room:
   🎲 Liar's Dice (2–6), 🕵️‍♂️ Codenames with champions (4+), 🎴 Color Clash (Uno-style, 2–6),
   ⚓ Sea Battle (Battleship-style, 1v1 tables), ✊ Rock Paper Scissors (1v1, first to 3),
   ⚡ Ability Rush (everyone at once, 10 ability questions from Riot's data).
   Stored at rooms/<CODE>/hub/{ld,cn,uno,ab} and hub/{bs,rps}/<table>. Game states that only the
   player whose turn it is changes are one JSON string (s); things two people can do at the same
   time (joining, placing ships, picking) get their own keys so nobody overwrites anybody. */
const API=window.squadAPI;if(!API)return;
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
const ready=()=>champs().length>50;
const post=(t)=>{if(window.squadPost)window.squadPost(t,"🎮 Hub");};
const addScore=(u,id,g)=>{u["hub/score/"+id+"/"+g]=(((hub().score||{})[id]||{})[g]||0)+1;};
const parse=(v,d)=>{try{return v?JSON.parse(v):d;}catch(e){return d;}};
const OLD_MS=3*3600000;
const LABELS={ld:"🎲 Liar's Dice",cn:"🕵️‍♂️ Codenames",uno:"🎴 Color Clash",ab:"⚡ Ability Rush",bs:"⚓ Sea Battle",rps:"✊ Rock Paper Scissors"};
window.HUB_MORE_LABELS=LABELS;

const css=document.createElement("style");css.textContent=`
.hm-mod{width:min(100%,640px)}
.hm-dice{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0}
.hm-die{width:44px;height:44px;border-radius:10px;background:#f0e6d2;color:#1a1206;display:grid;place-items:center;font:900 1.5rem system-ui;box-shadow:inset 0 -3px 0 #b9ad92}
.hm-die.wild{background:#ffe08a}.hm-die.hit{outline:3px solid #4fd18b}.hm-die.hid{background:#22344b;color:#6f7d8f;box-shadow:none}
.hm-die.sm{width:28px;height:28px;font-size:1rem;border-radius:7px}
.hm-pl{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:10px;background:#0b1421;margin:4px 0;text-align:left}
.hm-pl.turn{outline:2px solid #0ac8b9}.hm-pl.out{opacity:.45}
.hm-pl b{color:#f0e6d2}.hm-pl small{color:#9fb0c4}
.hm-bid{font:800 1.15rem Georgia,serif;color:#f1d99a;margin:8px 0}
.hm-step{display:flex;align-items:center;justify-content:center;gap:8px;margin:6px 0}
.hm-step button{width:42px;height:42px;border-radius:10px;border:1px solid #8e7547;background:#101c2c;color:#f0e6d2;font:900 1.2rem system-ui}
.hm-step b{min-width:48px;font:900 1.4rem system-ui;color:#f1d99a}
.hm-faces{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
.hm-faces button{width:46px;height:46px;border-radius:10px;border:2px solid #45566d;background:#f0e6d2;color:#1a1206;font:900 1.5rem system-ui}
.hm-faces button.on{border-color:#0ac8b9;box-shadow:0 0 10px #0ac8b9}
.hm-faces button:disabled{opacity:.3}
.hm-note{font:600 .82rem system-ui;color:#9fb0c4;margin:6px 0}
.hm-big{font:800 1.05rem system-ui;color:#e9f3ff;margin:8px 0;padding:10px;border-radius:12px;background:#12324a;border:2px solid #0ac8b9}
.hm-win{font:900 1.3rem system-ui;color:#ffe08a;margin:8px 0}
/* Codenames */
.cn-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin:8px 0}
.cn-c{position:relative;padding:0;border:3px solid #233246;border-radius:8px;background:#0b1421;color:#f0e6d2;overflow:hidden;cursor:pointer}
.cn-c img{width:100%;aspect-ratio:1;display:block}
.cn-c span{display:block;font:700 .56rem system-ui;padding:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cn-c.k-r{border-color:#e84057}.cn-c.k-b{border-color:#3a8dff}.cn-c.k-n{border-color:#b9ad92}.cn-c.k-a{border-color:#111;box-shadow:inset 0 0 0 2px #fff}
.cn-c.rev img{filter:brightness(.35)}
.cn-c.rev::after{position:absolute;inset:0;display:grid;place-items:center;font:900 1.6rem system-ui}
.cn-c.rev.k-r::after{content:"🟥"}.cn-c.rev.k-b::after{content:"🟦"}.cn-c.rev.k-n::after{content:"⬜"}.cn-c.rev.k-a::after{content:"💀"}
.cn-teams{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}
.cn-team{padding:8px;border-radius:12px;text-align:left}
.cn-team.red{background:#2a0d14;border:2px solid #e84057}.cn-team.blue{background:#0d1a2e;border:2px solid #3a8dff}
.cn-team h4{margin:0 0 4px;font:900 .95rem system-ui;color:#f0e6d2}
.cn-team div{font:700 .82rem system-ui;color:#e9f3ff}
.cn-clue{font:900 1.2rem system-ui;color:#ffe08a;margin:6px 0}
/* Color Clash */
.uno-hand{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:8px 0}
.uno-card{width:52px;height:76px;border-radius:9px;border:3px solid #f0e6d2;display:grid;place-items:center;font:900 1.25rem system-ui;color:#fff;text-shadow:0 1px 2px #000;cursor:pointer;padding:0}
.uno-card.sm{width:40px;height:58px;font-size:1rem}
.uno-card:disabled{opacity:.38;cursor:default}
.uno-r{background:#d8343f}.uno-g{background:#2e9e4f}.uno-b{background:#2f6fd6}.uno-y{background:#e0b91f;color:#1a1206;text-shadow:none}
.uno-w{background:conic-gradient(#d8343f 0 25%,#2e9e4f 0 50%,#2f6fd6 0 75%,#e0b91f 0)}
.uno-mid{display:flex;align-items:center;justify-content:center;gap:14px;margin:8px 0}
.uno-col{display:flex;gap:6px;justify-content:center;margin:6px 0}
.uno-col button{width:54px;height:40px;border-radius:10px;border:2px solid #fff;font:800 .8rem system-ui;color:#fff}
.uno-back{width:52px;height:76px;border-radius:9px;border:3px solid #f0e6d2;background:repeating-linear-gradient(45deg,#1c2a3d 0 6px,#2a3c55 6px 12px);display:grid;place-items:center;color:#f1d99a;font:900 .8rem system-ui;cursor:pointer}
/* Sea Battle */
.bs-wrap{display:grid;gap:10px;justify-content:center}
.bs-grid{display:grid;grid-template-columns:repeat(8,min(30px,calc((100vw - 90px)/8)));gap:2px;justify-content:center}
.bs-c{aspect-ratio:1;border:0;border-radius:4px;background:#12324a;padding:0;font:900 .9rem system-ui;color:#fff;cursor:pointer}
.bs-c.ship{background:#6f7d8f}.bs-c.miss{background:#0b1421;color:#6f7d8f}.bs-c.hit{background:#e84057}.bs-c.sunk{background:#5a1220}
.bs-c:disabled{cursor:default}
.bs-h{font:800 .8rem system-ui;color:#9fb0c4;text-transform:uppercase;letter-spacing:.06em;margin:4px 0}
/* RPS */
.rps-picks{display:flex;gap:8px;justify-content:center;margin:10px 0}
.rps-picks button{width:84px;height:84px;border-radius:16px;border:2px solid #45566d;background:#101c2c;font:400 2.4rem system-ui;cursor:pointer}
.rps-picks button.on{border-color:#0ac8b9;box-shadow:0 0 12px #0ac8b9}
.rps-sc{font:900 1.6rem system-ui;color:#f1d99a}
.rps-last{font:800 1.4rem system-ui;margin:6px 0}
/* Ability Rush */
.ab-img{width:84px;height:84px;border-radius:14px;border:2px solid #8e7547;display:block;margin:8px auto}
.ab-desc{padding:10px;border-radius:12px;background:#0b1421;color:#e9f3ff;font:600 .88rem system-ui;text-align:left;margin:8px 0}
`;document.head.appendChild(css);

/* ---------- Modal ---------- */
let ov=null,box=null,view=null,lastH="";
function close(){if(ov){ov.remove();ov=null;}view=null;lastH="";}
function open(v){
 if(!ov){ov=document.createElement("div");ov.className="mg-overlay";box=document.createElement("div");box.className="mg-card hm-mod";ov.appendChild(box);document.body.appendChild(ov);
  ov.addEventListener("click",e=>{if(e.target===ov)close();});}
 view=v;lastH="";ui={};render();
}
window.hubMoreView=()=>ov&&view?(view.k?view.g+":"+view.k:view.g):null;
let ui={};
function render(){
 if(!view||!box)return;
 const f={ld:ldHtml,cn:cnHtml,uno:unoHtml,ab:abHtml,bs:bsHtml,rps:rpsHtml}[view.g];
 const h=f?f(view.k):"";
 if(h===lastH){tick();return;}
 const keep={};box.querySelectorAll("input").forEach(i=>{if(i.id)keep[i.id]=i.value;});
 const focus=document.activeElement&&box.contains(document.activeElement)?document.activeElement.id:null;
 const y=box.scrollTop;lastH=h;box.innerHTML=h;
 box.querySelectorAll("input").forEach(i=>{if(i.id&&keep[i.id]!=null)i.value=keep[i.id];});
 if(focus&&box.querySelector("#"+focus))box.querySelector("#"+focus).focus({preventScroll:true});
 box.scrollTop=y;tick();
}
function tick(){if(box)box.querySelectorAll("[data-until]").forEach(el=>{el.textContent=Math.max(0,Math.ceil((+el.dataset.until-now())/1000))+"s";});}
const closeBtn='<button class="btn secondary small" data-x type="button">Close</button>';
const lobbyList=(ids)=>'<div class="hp-players">'+ids.map(id=>'<span class="hp-pl'+(online().includes(id)?'':' out')+'">'+esc(nameOf(id))+'</span>').join("")+'</div>';
const kick=(t)=>'<div class="mg-kicker">'+t+'</div>';

/* ======================= 🎲 Liar's Dice ======================= */
const FACE=["","⚀","⚁","⚂","⚃","⚄","⚅"];
const ld=()=>hub().ld||{};
const ldS=()=>parse(ld().s,null);
const ldPlayers=()=>Object.keys(ld().p||{});
const roll=n=>Array.from({length:n},()=>1+Math.floor(Math.random()*6));
function ldSave(s,extra){API.update(Object.assign({"hub/ld/s":JSON.stringify(s),"hub/ld/ts":API.TS},extra||{}));}
function ldStart(){
 const ps=shuffle(ldPlayers().filter(id=>online().includes(id)));if(ps.length<2){API.toast("Liar's Dice needs at least 2 players.");return;}
 const dice={},cnt={};ps.forEach(id=>{cnt[id]=5;dice[id]=roll(5);});
 ldSave({phase:"bid",order:ps,dice,cnt,turn:0,bid:null,last:null,round:1});
 post("started Liar's Dice 🎲");
}
const ldTotal=s=>Object.values(s.cnt).reduce((a,b)=>a+b,0);
const ldAlive=s=>s.order.filter(id=>s.cnt[id]>0);
function ldBid(q,f){
 const s=ldS();if(!s||s.phase!=="bid"||s.order[s.turn]!==me())return;
 const b=s.bid;if(b&&!(q>b.q||(q===b.q&&f>b.f)))return;
 s.bid={q,f,by:me()};
 let i=s.turn;do{i=(i+1)%s.order.length;}while(s.cnt[s.order[i]]<=0);s.turn=i;
 ldSave(s);
}
function ldCall(){
 const s=ldS();if(!s||s.phase!=="bid"||s.order[s.turn]!==me()||!s.bid)return;
 const {q,f,by}=s.bid;let count=0;
 for(const id of s.order)for(const d of (s.dice[id]||[]))if(d===f||d===1)count++;
 const loser=count>=q?me():by;s.cnt[loser]--;
 s.last={caller:me(),bidder:by,q,f,count,loser};s.phase="reveal";s.ts=now();
 ldSave(s);
}
function ldNext(){
 const s=ldS();if(!s||s.phase!=="reveal")return;
 const alive=ldAlive(s);
 if(alive.length<2){s.phase="done";s.w=alive[0];const u={};addScore(u,s.w,"ld");ldSave(s,u);post(s.w===me()?"won Liar's Dice 🎲":"finished Liar's Dice: "+nameOf(s.w)+" wins 🎲");return;}
 alive.forEach(id=>s.dice[id]=roll(s.cnt[id]));s.order.forEach(id=>{if(s.cnt[id]<=0)s.dice[id]=[];});
 let i=s.order.indexOf(s.last.loser);while(s.cnt[s.order[i]]<=0)i=(i+1)%s.order.length;
 s.turn=i;s.bid=null;s.phase="bid";s.round++;
 ldSave(s);
}
function ldHtml(){
 const s=ldS(),ps=ldPlayers(),joined=ps.includes(me());
 let h=kick("🎲 Liar's Dice · 2–6 players");
 if(!s||s.phase==="done"){
  h+='<h2>'+(s&&s.w?'🏆 '+esc(nameOf(s.w))+' wins!':'Liar\'s Dice')+'</h2>'+
   '<ol class="hp-how"><li>Everyone rolls 5 hidden dice.</li><li>Take turns bidding on <b>all the dice on the table</b>, like "four ⚄s". Each bid must be higher: more dice, or the same number of a higher face.</li><li>Think the last bid is a lie? Call <b>Liar!</b> Everyone shows their dice. ⚀ ones are wild and count as any face.</li><li>Wrong bid: the bidder loses a die. Bid was true: the caller loses a die. Last one with dice wins.</li></ol>'+
   lobbyList(ps)+'<div class="hp-row">'+(joined?'<button class="btn small" data-ld="start" type="button"'+(ps.length<2?' disabled':'')+'>▶ Start'+(ps.length<2?' (need 2)':'')+'</button><button class="btn secondary small" data-ld="leave" type="button">Leave</button>':'<button class="btn small" data-ld="join" type="button">✋ Join</button>')+closeBtn+'</div>';
  return h;
 }
 const mineIn=s.order.includes(me()),turnId=s.order[s.turn],rev=s.phase==="reveal";
 h+='<h2>Round '+s.round+'</h2><p class="hm-note">'+ldTotal(s)+' dice on the table · ⚀ ones are wild</p>';
 h+=s.order.map(id=>{
  const d=s.dice[id]||[],out=s.cnt[id]<=0&&!(rev&&s.last.loser===id&&s.cnt[id]===0&&d.length);
  const show=rev||id===me();
  return '<div class="hm-pl'+(id===turnId&&!rev?' turn':'')+(s.cnt[id]<=0?' out':'')+'"><span><b>'+esc(nameOf(id))+'</b>'+(id===turnId&&!rev?' <small>· bidding</small>':'')+(s.cnt[id]<=0?' <small>· out</small>':'')+'</span><span class="hm-dice" style="margin:0">'+
   d.map(x=>'<span class="hm-die sm'+(show?(x===1?' wild':'')+(rev&&(x===s.last.f||x===1)?' hit':''):' hid')+'">'+(show?FACE[x]:'?')+'</span>').join("")+'</span></div>';
 }).join("");
 if(mineIn&&!rev&&s.dice[me()]&&s.dice[me()].length)h+='<p class="hm-note">Your dice</p><div class="hm-dice">'+s.dice[me()].map(x=>'<span class="hm-die'+(x===1?' wild':'')+'">'+FACE[x]+'</span>').join("")+'</div>';
 if(s.bid&&!rev)h+='<div class="hm-bid">Bid: '+esc(nameOf(s.bid.by))+' says '+s.bid.q+' × '+FACE[s.bid.f]+'</div>';
 if(rev){const L=s.last;
  h+='<div class="hm-big">'+esc(nameOf(L.caller))+' called Liar on '+L.q+' × '+FACE[L.f]+'. There were <b>'+L.count+'</b>. '+(L.count>=L.q?'The bid was true!':'It was a lie!')+'<br>'+esc(nameOf(L.loser))+' loses a die.</div>'+
   '<div class="hp-row"><button class="btn small" data-ld="next" type="button">Next round ▶</button>'+closeBtn+'</div>';
  return h;
 }
 if(turnId===me()){
  const b=s.bid,minQ=b?b.q:1;
  if(ui.q==null||ui.q<minQ)ui.q=b?b.q:Math.max(1,Math.round(ldTotal(s)/3));
  const okFace=f=>!b||ui.q>b.q||(ui.q===b.q&&f>b.f);
  if(ui.f!=null&&!okFace(ui.f))ui.f=null;
  h+='<div class="hm-big" style="margin-bottom:4px">🎯 Your turn: raise the bid'+(b?' or call Liar':'')+'</div>'+
   '<div class="hm-step"><button type="button" data-ldq="-1">−</button><b>'+ui.q+' ×</b><button type="button" data-ldq="1">+</button></div>'+
   '<div class="hm-faces">'+[2,3,4,5,6].map(f=>'<button type="button" data-ldf="'+f+'" class="'+(ui.f===f?'on':'')+'"'+(okFace(f)?'':' disabled')+'>'+FACE[f]+'</button>').join("")+'</div>'+
   '<div class="hp-row"><button class="btn small" data-ld="bid" type="button"'+(ui.f?'':' disabled')+'>Bid '+ui.q+' × '+(ui.f?FACE[ui.f]:'?')+'</button>'+(b?'<button class="btn small" data-ld="call" type="button" style="background:#e84057;color:#fff">🤥 Liar!</button>':'')+'</div>';
 }else h+='<p class="hm-note">Waiting for '+esc(nameOf(turnId))+'…</p>';
 h+='<div class="hp-row">'+(mineIn||!s?'':'<span class="hm-note">👀 Watching. Join for the next game.</span>')+'<button class="btn secondary small" data-ld="end" type="button">End game</button>'+closeBtn+'</div>';
 return h;
}

/* ======================= 🕵️‍♂️ Codenames (champions) ======================= */
const cn=()=>hub().cn||{};
const cnS=()=>parse(cn().s,null);
function cnSave(s,extra){API.update(Object.assign({"hub/cn/s":JSON.stringify(s),"hub/cn/ts":API.TS},extra||{}));}
const cnTeamOf=id=>(cn().p||{})[id];
const TEAM={red:"🟥 Red",blue:"🟦 Blue"};
function cnStart(){
 const p=cn().p||{},sm=cn().sm||{},red=Object.keys(p).filter(id=>p[id]==="red"),blue=Object.keys(p).filter(id=>p[id]==="blue");
 if(red.length<2||blue.length<2||!red.includes(sm.red)||!blue.includes(sm.blue)){API.toast("Each team needs 2+ players and a spymaster.");return;}
 const first=Math.random()<.5?"red":"blue",other=first==="red"?"blue":"red";
 const grid=shuffle(champs()).slice(0,25).map(c=>c.id);
 const key=shuffle([].concat(Array(9).fill(first[0]),Array(8).fill(other[0]),Array(7).fill("n"),["a"]));
 cnSave({grid,key,rev:Array(25).fill(0),turn:first,phase:"clue",clue:null,left:0,teams:Object.assign({},p),sm:{red:sm.red,blue:sm.blue},log:[]});
 post("started Codenames 🕵️‍♂️");
}
const cnLeft=(s,t)=>s.key.filter((k,i)=>k===t[0]&&!s.rev[i]).length;
function cnClue(w,n){
 const s=cnS();if(!s||s.phase!=="clue"||s.sm[s.turn]!==me())return;
 w=String(w||"").trim().split(/\s+/)[0];if(!w)return;
 s.clue={w,n};s.left=n===0?99:n+1;s.phase="guess";s.log.push(TEAM[s.turn]+" clue: "+w+" "+n);cnSave(s);
}
function cnGuess(i){
 const s=cnS();if(!s||s.phase!=="guess"||s.rev[i]||s.teams[me()]!==s.turn||s.sm[s.turn]===me())return;
 s.rev[i]=1;const k=s.key[i],c=champ(s.grid[i]),other=s.turn==="red"?"blue":"red";
 s.log.push(nameOf(me())+" picked "+(c?c.name:s.grid[i])+": "+(k==="a"?"💀 the assassin":k==="n"?"a bystander":k===s.turn[0]?"✅ their team":"❌ the other team"));
 if(k==="a"){s.phase="done";s.w=other;}
 else if(!cnLeft(s,"red")){s.phase="done";s.w="red";}
 else if(!cnLeft(s,"blue")){s.phase="done";s.w="blue";}
 else if(k!==s.turn[0]){s.turn=other;s.phase="clue";s.clue=null;}
 else{s.left--;if(s.left<=0){s.turn=other;s.phase="clue";s.clue=null;}}
 const u={};if(s.phase==="done"){Object.keys(s.teams).filter(id=>s.teams[id]===s.w).forEach(id=>addScore(u,id,"cn"));post("finished Codenames: "+TEAM[s.w]+" wins 🕵️‍♂️");}
 cnSave(s,u);
}
function cnPass(){const s=cnS();if(!s||s.phase!=="guess"||s.teams[me()]!==s.turn)return;s.turn=s.turn==="red"?"blue":"red";s.phase="clue";s.clue=null;s.log.push(nameOf(me())+" ended the guessing");cnSave(s);}
function cnHtml(){
 const s=cnS(),p=cn().p||{},sm=cn().sm||{},mine=p[me()];
 let h=kick("🕵️‍♂️ Codenames · champions · 4+ players");
 const teamBox=(t,live)=>{const ids=Object.keys(live?s.teams:p).filter(id=>(live?s.teams:p)[id]===t),spy=live?s.sm[t]:sm[t];
  return '<div class="cn-team '+t+'"><h4>'+TEAM[t]+(live?' · '+cnLeft(s,t)+' left':'')+'</h4>'+ids.map(id=>'<div>'+(id===spy?'🕶️ ':'')+esc(nameOf(id))+'</div>').join("")+(ids.length?'':'<div style="opacity:.6">nobody yet</div>')+'</div>';};
 if(!s||s.phase==="done"){
  h+='<h2>'+(s&&s.w?'🏆 '+TEAM[s.w]+' team wins!':'Codenames')+'</h2>';
  if(!s)h+='<ol class="hp-how"><li>Two teams. Each has a 🕶️ <b>spymaster</b> who can see which of the 25 champions belong to their team.</li><li>The spymaster gives a <b>one-word clue and a number</b>, like "Ice 2" for Anivia and Lissandra. No champion names!</li><li>Their team taps champions. A wrong color ends the turn. Tap the 💀 assassin and you lose.</li><li>First team to find all of theirs wins.</li></ol>';
  h+='<div class="cn-teams">'+teamBox("red")+teamBox("blue")+'</div>'+
   '<div class="hp-row"><button class="btn small" data-cn="red" type="button">Join 🟥</button><button class="btn small" data-cn="blue" type="button">Join 🟦</button>'+(mine?'<button class="btn secondary small" data-cn="spy" type="button">🕶️ Be '+TEAM[mine]+' spymaster</button><button class="btn secondary small" data-cn="leave" type="button">Leave</button>':'')+'</div>'+
   '<div class="hp-row"><button class="btn small" data-cn="start" type="button">▶ Start</button>'+closeBtn+'</div><p class="hm-note">Each team needs 2+ players and a spymaster.</p>';
  if(s&&s.w)h+='<div class="cn-grid">'+cnGrid(s,true)+'</div>';
  return h;
 }
 const myT=s.teams[me()],spy=s.sm[myT]===me();
 h+='<div class="cn-teams">'+teamBox("red",1)+teamBox("blue",1)+'</div>';
 h+='<div class="hm-big">'+TEAM[s.turn]+"'s turn: "+(s.phase==="clue"?'waiting for 🕶️ '+esc(nameOf(s.sm[s.turn]))+'\'s clue':'guessing')+'</div>';
 if(s.clue)h+='<div class="cn-clue">"'+esc(s.clue.w)+'" '+s.clue.n+(s.clue.n?' <small style="color:#9fb0c4">('+s.left+' guess'+(s.left===1?'':'es')+' left)</small>':'')+'</div>';
 if(spy&&s.phase==="clue"&&s.turn===myT)h+='<div class="hp-row"><input id="cnW" placeholder="One-word clue" maxlength="24"><input id="cnN" type="number" min="0" max="9" value="1" style="max-width:70px;min-width:60px"><button class="btn small" data-cn="clue" type="button">Give clue</button></div>';
 h+='<div class="cn-grid">'+cnGrid(s,spy)+'</div>';
 const canGuess=s.phase==="guess"&&myT===s.turn&&!spy;
 h+='<p class="hm-note">'+(spy?'🕶️ You\'re the spymaster: colors show only for you. ':'')+(canGuess?'Tap a champion to guess.':'')+'</p>';
 h+='<div class="hp-row">'+(canGuess?'<button class="btn secondary small" data-cn="pass" type="button">End guessing</button>':'')+'<button class="btn secondary small" data-cn="end" type="button">End game</button>'+closeBtn+'</div>';
 h+='<div class="hp-log">'+s.log.slice(-6).reverse().map(esc).join("<br>")+'</div>';
 return h;
}
function cnGrid(s,showKey){
 return s.grid.map((id,i)=>{const c=champ(id),rev=s.rev[i];return '<button type="button" class="cn-c'+((rev||showKey)?' k-'+s.key[i]:'')+(rev?' rev':'')+'" data-cng="'+i+'"><img src="'+esc(champImg(c))+'" alt=""><span>'+esc(c?c.name:id)+'</span></button>';}).join("");
}

/* ======================= 🎴 Color Clash (Uno-style) ======================= */
const uno=()=>hub().uno||{};
const unoS=()=>parse(uno().s,null);
const unoPlayers=()=>Object.keys(uno().p||{});
function unoSave(s,extra){API.update(Object.assign({"hub/uno/s":JSON.stringify(s),"hub/uno/ts":API.TS},extra||{}));}
const COLORS={r:"Red",g:"Green",b:"Blue",y:"Yellow"};
function unoDeck(){const d=[];for(const c of "rgby"){d.push(c+"0");for(let n=1;n<=9;n++)d.push(c+n,c+n);for(const x of "SR+")d.push(c+x,c+x);}for(let i=0;i<4;i++)d.push("w","w4");return shuffle(d);}
const unoVal=c=>c[0]==="w"?c:c.slice(1);
const unoLabel=c=>c==="w"?"🌈":c==="w4"?"+4":({S:"⊘",R:"⇄","+":"+2"}[c.slice(1)]||c.slice(1));
const unoCard=(c,attrs,sm)=>'<button type="button" class="uno-card uno-'+c[0]+(sm?' sm':'')+'" '+(attrs||'')+'>'+unoLabel(c)+'</button>';
function unoStart(){
 const ps=shuffle(unoPlayers().filter(id=>online().includes(id)));if(ps.length<2){API.toast("Color Clash needs at least 2 players.");return;}
 const deck=unoDeck(),hands={};ps.forEach(id=>hands[id]=deck.splice(0,7));
 let i=deck.findIndex(c=>/^[rgby][0-9]$/.test(c));const top=deck.splice(i,1)[0];
 unoSave({order:ps,hands,deck,disc:[],top,color:top[0],turn:0,dir:1,drew:false,log:"Game on!"});
 post("started Color Clash 🎴");
}
const unoOk=(s,c)=>c[0]==="w"||c[0]===s.color||unoVal(c)===unoVal(s.top);
const unoStep=(s,n)=>{const L=s.order.length;return ((s.turn+s.dir*(n||1))%L+L)%L;};
function unoDraw(s,id,n){for(let i=0;i<n;i++){if(!s.deck.length){s.deck=shuffle(s.disc);s.disc=[];}if(!s.deck.length)break;s.hands[id].push(s.deck.pop());}}
function unoPlay(idx,col){
 const s=unoS();if(!s||s.w||s.order[s.turn]!==me())return;
 const hand=s.hands[me()],c=hand[idx];if(!c||!unoOk(s,c))return;
 if(c[0]==="w"&&!COLORS[col])return;
 hand.splice(idx,1);s.disc.push(s.top);s.top=c;s.color=c[0]==="w"?col:c[0];s.drew=false;
 let log=nameOf(me())+" played "+(c[0]==="w"?(c==="w4"?"+4 wild":"a wild")+" → "+COLORS[s.color]:COLORS[c[0]]+" "+unoLabel(c));
 if(!hand.length){s.w=me();s.log=log+" and won! 🏆";const u={};addScore(u,me(),"uno");unoSave(s,u);post("won Color Clash 🎴");return;}
 const v=unoVal(c),L=s.order.length;
 if(v==="R"){s.dir*=-1;if(L===2)s.turn=unoStep(s,2);else s.turn=unoStep(s,1);}
 else if(v==="S"){const sk=s.order[unoStep(s,1)];log+=" ("+nameOf(sk)+" skipped)";s.turn=unoStep(s,2);}
 else if(v==="+"||v==="w4"){const n=v==="+"?2:4,vic=s.order[unoStep(s,1)];unoDraw(s,vic,n);log+=" ("+nameOf(vic)+" draws "+n+")";s.turn=unoStep(s,2);}
 else s.turn=unoStep(s,1);
 if(hand.length===1)log+=" · UNO-ish! 1 card left";
 s.log=log;unoSave(s);
}
function unoDrawMe(){const s=unoS();if(!s||s.w||s.order[s.turn]!==me()||s.drew)return;unoDraw(s,me(),1);s.drew=true;s.log=nameOf(me())+" drew a card";unoSave(s);}
function unoPass(){const s=unoS();if(!s||s.w||s.order[s.turn]!==me()||!s.drew)return;s.drew=false;s.turn=unoStep(s,1);s.log=nameOf(me())+" passed";unoSave(s);}
function unoHtml(){
 const s=unoS(),ps=unoPlayers(),joined=ps.includes(me());
 let h=kick("🎴 Color Clash · Uno-style · 2–6 players");
 if(!s||s.w){
  h+='<h2>'+(s&&s.w?'🏆 '+esc(nameOf(s.w))+' wins!':'Color Clash')+'</h2>'+(s&&s.w?'<p class="hm-note">'+esc(s.log)+'</p>':'')+
   '<ol class="hp-how"><li>Match the top card by <b>color or number/symbol</b>. 🌈 wilds go on anything and you pick the color.</li><li>⊘ skips the next player, ⇄ reverses, +2 and +4 make the next player draw and lose their turn.</li><li>Can\'t play? Draw one. Still can\'t? Pass. First to empty their hand wins.</li></ol>'+
   lobbyList(ps)+'<div class="hp-row">'+(joined?'<button class="btn small" data-uno="start" type="button"'+(ps.length<2?' disabled':'')+'>▶ Start'+(ps.length<2?' (need 2)':'')+'</button><button class="btn secondary small" data-uno="leave" type="button">Leave</button>':'<button class="btn small" data-uno="join" type="button">✋ Join</button>')+closeBtn+'</div>';
  return h;
 }
 const turnId=s.order[s.turn],myTurn=turnId===me(),hand=s.hands[me()];
 h+=s.order.map(id=>'<div class="hm-pl'+(id===turnId?' turn':'')+'"><b>'+esc(nameOf(id))+'</b><small>'+s.hands[id].length+' card'+(s.hands[id].length===1?' · UNO!':'s')+(id===turnId?' · their turn':'')+'</small></div>').join("");
 h+='<div class="uno-mid"><div class="uno-back" data-uno="draw" title="Draw">'+(myTurn&&!s.drew?'Draw':s.deck.length)+'</div>'+unoCard(s.top==="w"||s.top==="w4"?s.color+unoLabel(s.top).replace("🌈","★"):s.top,'disabled style="opacity:1"')+'<div class="hm-note">Color:<br><b style="color:#fff">'+COLORS[s.color]+'</b></div></div>';
 h+='<p class="hm-note">'+esc(s.log)+'</p>';
 if(hand){
  if(myTurn)h+='<div class="hm-big" style="padding:6px">🎯 Your turn'+(s.drew?': play a card or pass':'')+'</div>';
  if(ui.wild!=null)h+='<p class="hm-note">Pick a color for your wild:</p><div class="uno-col">'+Object.keys(COLORS).map(c=>'<button type="button" class="uno-'+c+'" data-unocol="'+c+'">'+COLORS[c]+'</button>').join("")+'</div>';
  h+='<div class="uno-hand">'+hand.map((c,i)=>unoCard(c,'data-unop="'+i+'"'+(myTurn&&unoOk(s,c)?'':' disabled'))).join("")+'</div>';
  if(myTurn&&s.drew)h+='<div class="hp-row"><button class="btn secondary small" data-uno="pass" type="button">Pass</button></div>';
 }else h+='<p class="hm-note">👀 Watching. Join for the next game.</p>';
 h+='<div class="hp-row"><button class="btn secondary small" data-uno="end" type="button">End game</button>'+closeBtn+'</div>';
 return h;
}

/* ======================= ⚓ Sea Battle (1v1 tables) ======================= */
const N=8,FLEET=[4,3,3,2];
const bss=()=>Object.entries(hub().bs||{}).filter(([,t])=>t&&t.p&&now()-(t.ts||0)<OLD_MS);
const bsT=k=>(hub().bs||{})[k]||{};
function bsPlace(){
 for(let tries=0;tries<200;tries++){
  const used=new Set(),ships=[];let ok=true;
  for(const L of FLEET){let placed=false;
   for(let t=0;t<100&&!placed;t++){const hz=Math.random()<.5,r=Math.floor(Math.random()*(hz?N:N-L+1)),c=Math.floor(Math.random()*(hz?N-L+1:N));
    const cells=Array.from({length:L},(_,i)=>hz?r*N+c+i:(r+i)*N+c);
    if(cells.some(x=>used.has(x)))continue;cells.forEach(x=>used.add(x));ships.push(cells);placed=true;}
   if(!placed){ok=false;break;}}
  if(ok)return ships;
 }
 return [];
}
const bsShips=(t,id)=>parse((t.ships||{})[id],null);
const bsShots=(t,id)=>parse((t.shots||{})[id],[]);
const bsSunk=(ships,shots)=>ships.filter(sh=>sh.every(x=>shots.includes(x)));
function bsNew(){
 const mine=bss().find(([,t])=>t.p[0]===me()&&!t.p[1]);if(mine)return open({g:"bs",k:mine[0]});
 const k=API.key();API.write("hub/bs/"+k,{p:[me()],ts:API.TS,ships:{[me()]:JSON.stringify(bsPlace())}});
 post("opened a Sea Battle table ⚓. Come play!");open({g:"bs",k});
}
function bsJoin(k){const t=bsT(k);if(!t.p||t.p[1]||t.p[0]===me())return open({g:"bs",k});
 API.update({["hub/bs/"+k+"/p"]:[t.p[0],me()],["hub/bs/"+k+"/ships/"+me()]:JSON.stringify(bsPlace()),["hub/bs/"+k+"/ts"]:API.TS});open({g:"bs",k});}
function bsFire(k,cell){
 const t=bsT(k);if(!t.p||!t.p[1]||t.w||t.turn!==me()||!(t.ready||{})[t.p[0]]||!(t.ready||{})[t.p[1]])return;
 const opp=t.p.find(x=>x!==me()),shots=bsShots(t,me());if(shots.includes(cell))return;shots.push(cell);
 const ships=bsShips(t,opp)||[],hit=ships.some(sh=>sh.includes(cell));
 const u={["hub/bs/"+k+"/shots/"+me()]:JSON.stringify(shots),["hub/bs/"+k+"/turn"]:opp,["hub/bs/"+k+"/ts"]:API.TS,["hub/bs/"+k+"/last"]:{by:me(),c:cell,hit}};
 if(bsSunk(ships,shots).length===ships.length){u["hub/bs/"+k+"/w"]=me();addScore(u,me(),"bs");post("sank "+nameOf(opp)+"'s whole fleet in Sea Battle ⚓");}
 API.update(u);
}
function bsGrid(ships,shots,clickable,showShips){
 const sunk=bsSunk(ships||[],shots).flat();
 let h='<div class="bs-grid">';
 for(let i=0;i<N*N;i++){
  const ship=(ships||[]).some(sh=>sh.includes(i)),shot=shots.includes(i);
  const cls=shot?(ship?(sunk.includes(i)?' sunk':' hit'):' miss'):(showShips&&ship?' ship':'');
  h+='<button type="button" class="bs-c'+cls+'"'+(clickable&&!shot?' data-bsf="'+i+'"':' disabled')+'>'+(shot?(ship?'💥':'•'):'')+'</button>';
 }
 return h+'</div>';
}
function bsHtml(k){
 const t=bsT(k),p=t.p||[];if(!p.length)return kick("⚓ Sea Battle")+'<h2>Table closed</h2><div class="hp-row">'+closeBtn+'</div>';
 const inIt=p.includes(me()),opp=inIt?p.find(x=>x!==me()):p[1],my=inIt?me():p[0];
 const R=t.ready||{},both=p[1]&&R[p[0]]&&R[p[1]];
 let h=kick("⚓ Sea Battle · "+esc(nameOf(p[0]))+" vs "+(p[1]?esc(nameOf(p[1])):"—"));
 if(t.w)h+='<div class="hm-win">🏆 '+esc(nameOf(t.w))+' sank the whole fleet!</div>';
 if(!p[1]){h+='<h2>Waiting for an opponent…</h2><p class="hm-note">Your ships are placed. Shuffle them while you wait.</p>';}
 else if(!both){h+='<h2>Place your ships</h2><p class="hm-note">Fleet: 4, 3, 3 and 2 squares. Shuffle until you like it, then tap Ready.</p>'+
  '<p class="hm-note">'+p.map(id=>esc(nameOf(id))+(R[id]?' ✅ ready':' ⏳ placing')).join(" · ")+'</p>';}
 else if(!t.w)h+='<div class="hm-big" style="padding:6px">'+(t.turn===me()?'🎯 Your shot: tap their waters':'Waiting for '+esc(nameOf(t.turn))+'\'s shot…')+'</div>';
 if(t.last&&both)h+='<p class="hm-note">'+esc(nameOf(t.last.by))+' fired: '+(t.last.hit?'💥 hit!':'• miss')+'</p>';
 const myShips=bsShips(t,my)||[],oppShips=opp?bsShips(t,opp)||[]:[];
 h+='<div class="bs-wrap">';
 if(both){h+='<div><div class="bs-h">'+(inIt?'Their waters':esc(nameOf(opp))+'\'s waters')+' · sunk '+bsSunk(oppShips,bsShots(t,my)).length+'/'+FLEET.length+'</div>'+bsGrid(oppShips,bsShots(t,my),inIt&&t.turn===me()&&!t.w,!!t.w)+'</div>';}
 h+='<div><div class="bs-h">'+(inIt?'Your fleet':esc(nameOf(my))+'\'s fleet')+'</div>'+bsGrid(myShips,opp?bsShots(t,opp):[],false,inIt||!!t.w)+'</div></div>';
 h+='<div class="hp-row">';
 if(inIt&&!both&&!R[me()])h+='<button class="btn secondary small" data-bs="shuffle" type="button">🔀 Shuffle ships</button>'+(p[1]?'<button class="btn small" data-bs="ready" type="button">✅ Ready</button>':'');
 if(!inIt&&!p[1])h+='<button class="btn small" data-bs="join" type="button">Join</button>';
 if(inIt&&!t.w)h+='<button class="btn secondary small" data-bs="quit" type="button">'+(p[1]?'Give up':'Close table')+'</button>';
 h+=closeBtn+'</div>';
 return h;
}

/* ======================= ✊ Rock Paper Scissors (1v1, first to 3) ======================= */
const RPS={r:"🪨",p:"📄",s:"✂️"},BEATS={r:"s",p:"r",s:"p"},FIRST=3;
const rpss=()=>Object.entries(hub().rps||{}).filter(([,t])=>t&&t.p&&now()-(t.ts||0)<OLD_MS);
const rpsT=k=>(hub().rps||{})[k]||{};
function rpsNew(){const mine=rpss().find(([,t])=>t.p[0]===me()&&!t.p[1]);if(mine)return open({g:"rps",k:mine[0]});
 const k=API.key();API.write("hub/rps/"+k,{p:[me()],ts:API.TS});post("wants a Rock Paper Scissors match ✊. First to 3!");open({g:"rps",k});}
function rpsJoin(k){const t=rpsT(k);if(!t.p||t.p[1]||t.p[0]===me())return open({g:"rps",k});API.update({["hub/rps/"+k+"/p"]:[t.p[0],me()],["hub/rps/"+k+"/ts"]:API.TS});open({g:"rps",k});}
function rpsPick(k,x){const t=rpsT(k);if(!t.p||!t.p[1]||t.w||!t.p.includes(me())||(t.pick||{})[me()])return;API.write("hub/rps/"+k+"/pick/"+me(),x);rpsResolve(k);}
/* Both picked: one page settles the throw (the first player's, or the other one if they're away). */
function rpsResolve(k){
 const t=rpsT(k),p=t.p||[],pk=t.pick||{};if(!p[1]||t.w||!pk[p[0]]||!pk[p[1]])return;
 const boss=online().includes(p[0])?p[0]:p[1];if(boss!==me())return;
 const a=pk[p[0]],b=pk[p[1]],win=a===b?null:BEATS[a]===b?p[0]:p[1],sc=Object.assign({},t.sc||{});if(win)sc[win]=(sc[win]||0)+1;
 const u={["hub/rps/"+k+"/pick"]:null,["hub/rps/"+k+"/sc"]:sc,["hub/rps/"+k+"/last"]:{a,b,win:win||"",n:((t.last||{}).n||0)+1},["hub/rps/"+k+"/ts"]:API.TS};
 if(win&&sc[win]>=FIRST){u["hub/rps/"+k+"/w"]=win;addScore(u,win,"rps");const lo=p.find(x=>x!==win);post("refereed Rock Paper Scissors: "+nameOf(win)+" beat "+nameOf(lo)+" "+sc[win]+"–"+(sc[lo]||0)+" ✊");}
 API.update(u);
}
function rpsHtml(k){
 const t=rpsT(k),p=t.p||[];if(!p.length)return kick("✊ Rock Paper Scissors")+'<h2>Table closed</h2><div class="hp-row">'+closeBtn+'</div>';
 const inIt=p.includes(me()),sc=t.sc||{},pk=t.pick||{};
 let h=kick("✊ Rock Paper Scissors · first to "+FIRST);
 h+='<h2>'+esc(nameOf(p[0]))+' <span class="rps-sc">'+(sc[p[0]]||0)+'–'+(sc[p[1]]||0)+'</span> '+(p[1]?esc(nameOf(p[1])):'—')+'</h2>';
 if(t.w)h+='<div class="hm-win">🏆 '+esc(nameOf(t.w))+' wins!</div>';
 if(t.last)h+='<div class="rps-last">'+RPS[t.last.a]+' vs '+RPS[t.last.b]+'</div><p class="hm-note">'+(t.last.win?esc(nameOf(t.last.win))+' takes the point':'Tie! Go again')+'</p>';
 if(!p[1])h+='<p class="hm-note">Waiting for someone to join…</p>';
 else if(!t.w){
  if(inIt){const mine=pk[me()];h+='<p class="hm-note">'+(mine?'Locked in '+RPS[mine]+'. Waiting for '+esc(nameOf(p.find(x=>x!==me())))+'…':'Pick one. Your opponent can\'t see it until you both pick.')+'</p>'+
   '<div class="rps-picks">'+Object.keys(RPS).map(x=>'<button type="button" data-rpsp="'+x+'" class="'+(mine===x?'on':'')+'"'+(mine?' disabled':'')+'>'+RPS[x]+'</button>').join("")+'</div>';}
  else h+='<p class="hm-note">'+p.map(id=>esc(nameOf(id))+(pk[id]?' ✅':' 🤔')).join(" · ")+'</p>';
 }
 h+='<div class="hp-row">'+(!inIt&&!p[1]?'<button class="btn small" data-rps="join" type="button">Join</button>':'')+(inIt&&t.w&&p[1]?'<button class="btn small" data-rps="again" type="button">🔁 Rematch</button>':'')+(inIt&&!t.w?'<button class="btn secondary small" data-rps="quit" type="button">'+(p[1]?'Give up':'Close table')+'</button>':'')+closeBtn+'</div>';
 return h;
}

/* ======================= ⚡ Ability Rush ======================= */
const ab=()=>hub().ab||{};
const AB_TOTAL=10,AB_MS=15000,AB_REVEAL=5000;
const detail={};
const champDetail=id=>detail[id]||(detail[id]=fetch(ddragonRoot+riotAssets.version+"/data/en_US/champion/"+id+".json").then(r=>r.json()).then(j=>j.data[id]));
const KEYS=["Passive","Q","W","E","R"];
const strip=(t,names)=>{let s=String(t||"").replace(/<br\s*\/?>/gi," ").replace(/<[^>]+>/g,"").replace(/\{\{[^}]*\}\}/g,"?").replace(/\s+/g," ").trim();for(const n of names)if(n)s=s.split(n).join("___");return s.length>260?s.slice(0,257)+"…":s;};
async function abQ(){
 const cs=shuffle(champs()).slice(0,4),d=await champDetail(cs[0].id),ki=Math.floor(Math.random()*5);
 const sp=ki===0?d.passive:d.spells[ki-1],img=ddragonRoot+riotAssets.version+"/img/"+(ki===0?"passive/":"spell/")+sp.image.full;
 const opts=shuffle(cs.map((c,i)=>({label:c.name,img:champImg(c),ok:i===0})));
 const type=Math.floor(Math.random()*4);
 let q;
 if(type===0)q={text:"Whose ability is this?",img,opts};
 else if(type===1)q={text:"Which of "+cs[0].name+"'s abilities is "+sp.name+"?",img,opts:KEYS.map((k,i)=>({label:k,ok:i===ki}))};
 else if(type===2)q={text:"Whose ability does this?",desc:strip(sp.description,[cs[0].name,d.name,sp.name]),opts};
 else q={text:"Whose ability is called "+sp.name+"?",opts};
 q.correct=q.opts.findIndex(o=>o.ok);q.opts.forEach(o=>delete o.ok);q.note=cs[0].name+" "+KEYS[ki]+": "+sp.name;
 return q;
}
let abMaking=false;
async function abNext(){
 if(abMaking)return;abMaking=true;
 try{const s=ab(),n=(s.n||0)+1;
  if(n>AB_TOTAL){const sc=s.score||{},best=Math.max(0,...Object.values(sc)),u={"hub/ab/phase":"done","hub/ab/ts":API.TS};
   const w=Object.keys(sc).filter(id=>sc[id]===best&&best>0);w.forEach(id=>addScore(u,id,"ab"));API.update(u);if(w.length)post("won Ability Rush ⚡: "+w.map(nameOf).join(" & "));return;}
  const q=await abQ();API.update({"hub/ab/phase":"q","hub/ab/n":n,"hub/ab/q":q,"hub/ab/ans":null,"hub/ab/start":API.TS,"hub/ab/ts":API.TS});
 }catch(e){}finally{abMaking=false;}
}
function abStart(){if(!ready())return;API.update({"hub/ab/host":me(),"hub/ab/n":0,"hub/ab/score":null,"hub/ab/phase":"q","hub/ab/q":null});post("started Ability Rush ⚡. Jump in!");setTimeout(abNext,300);}
function abAnswer(i){const s=ab();if(s.phase!=="q"||!s.q||(s.ans||{})[me()]||!(s.p||{})[me()])return;API.write("hub/ab/ans/"+me(),{a:i,ms:Math.max(0,now()-(s.start||now()))});}
function abHost(){
 const s=ab();if(!API.room()||s.host!==me()||!s.phase||s.phase==="done")return;
 const ps=Object.keys(s.p||{}).filter(id=>online().includes(id));
 if(s.phase==="q"&&s.q){const ans=s.ans||{};
  if((ps.length&&ps.every(id=>ans[id]))||now()-(s.start||0)>AB_MS+1000){
   const sc=Object.assign({},s.score||{});for(const id in ans)if(ans[id].a===s.q.correct)sc[id]=(sc[id]||0)+100+Math.round(50*Math.max(0,1-ans[id].ms/AB_MS));
   API.update({"hub/ab/phase":"reveal","hub/ab/score":sc,"hub/ab/ts":API.TS});}
 }else if(s.phase==="reveal"&&now()-(s.ts||0)>AB_REVEAL)abNext();
}
function abHtml(){
 const s=ab(),ps=Object.keys(s.p||{}),joined=ps.includes(me()),phase=s.phase||"lobby",sc=s.score||{};
 let h=kick("⚡ Ability Rush · "+AB_TOTAL+" questions · from Riot's data");
 const board='<div class="hp-score">'+ps.slice().sort((a,b)=>(sc[b]||0)-(sc[a]||0)).map(id=>'<span>'+esc(nameOf(id))+' <b>'+(sc[id]||0)+'</b></span>').join(" · ")+'</div>';
 if(phase==="lobby"||phase==="done"){
  h+='<h2>'+(phase==="done"?'🏆 Ability Rush results':'Ability Rush')+'</h2>'+(phase==="done"?board:'<p class="mg-sub">Whose ability is this icon? Which key is it? Whose ability does this description? Faster right answers score more.</p>')+
   lobbyList(ps)+'<div class="hp-row">'+(joined?'<button class="btn small" data-ab="start" type="button">▶ '+(phase==="done"?'New game':'Start')+'</button><button class="btn secondary small" data-ab="leave" type="button">Leave</button>':'<button class="btn small" data-ab="join" type="button">✋ Join</button>')+closeBtn+'</div>';
  return h;
 }
 const q=s.q;if(!q)return h+'<h2>Getting a question…</h2>';
 const ans=s.ans||{},mine=ans[me()],rev=phase==="reveal";
 h+='<div class="hp-q">Q'+s.n+'/'+AB_TOTAL+': '+esc(q.text)+'</div>'+(rev?'<p class="hm-note">'+esc(q.note)+'</p>':'<span class="hp-timer" data-until="'+((s.start||now())+AB_MS)+'"></span>');
 if(q.img)h+='<img class="ab-img" src="'+esc(q.img)+'" alt="">';
 if(q.desc)h+='<div class="ab-desc">'+esc(q.desc)+'</div>';
 h+='<div class="hp-opts">'+q.opts.map((o,i)=>{let cls="hp-opt";if(rev)cls+=i===q.correct?" right":(mine&&mine.a===i?" wrong":"");else if(mine&&mine.a===i)cls+=" pick";
  const who=rev?Object.keys(ans).filter(id=>ans[id].a===i).map(nameOf).join(", "):"";
  return '<button type="button" class="'+cls+'" data-aba="'+i+'"'+((mine||rev||!joined)?' disabled':'')+'>'+(o.img?'<img src="'+esc(o.img)+'" alt="">':'')+esc(o.label)+(who?'<small>'+esc(who)+'</small>':'')+'</button>';}).join("")+'</div>';
 h+=board+'<p class="hm-note">'+(joined?'':'👀 Join between games to play. ')+Object.keys(ans).length+' answered.</p>';
 h+='<div class="hp-row">'+(joined&&s.host&&!online().includes(s.host)?'<button class="btn secondary small" data-ab="host" type="button">Take over (host left)</button>':'')+closeBtn+'</div>';
 return h;
}

/* ---------- Clicks ---------- */
document.addEventListener("click",e=>{
 const t=e.target.closest("[data-more],[data-morejoin],[data-x],[data-ld],[data-ldq],[data-ldf],[data-cn],[data-cng],[data-uno],[data-unop],[data-unocol],[data-bs],[data-bsf],[data-rps],[data-rpsp],[data-ab],[data-aba]");if(!t)return;
 if(t.dataset.more){
  if(!API.room()){API.toast("Join a room first to play with friends.");return;}
  const g=t.dataset.more;
  if((g==="cn"||g==="ab")&&!ready()){API.toast("Champion list is still loading. Try again in a second.");return;}
  if(g==="bsnew")return bsNew();if(g==="rpsnew")return rpsNew();
  return open(t.dataset.k?{g,k:t.dataset.k}:{g});
 }
 if(t.dataset.morejoin){const [g,k]=t.dataset.morejoin.split(":");return g==="bs"?bsJoin(k):rpsJoin(k);}
 if(!box||!box.contains(t))return;
 if(t.hasAttribute("data-x")){close();return;}
 const k=view&&view.k;
 const a=t.dataset.ld;
 if(a==="join")API.write("hub/ld/p/"+me(),API.TS);
 if(a==="leave")API.remove("hub/ld/p/"+me());
 if(a==="start"){ui={};ldStart();}
 if(a==="bid"&&ui.f){ldBid(ui.q,ui.f);ui={};}
 if(a==="call")ldCall();
 if(a==="next")ldNext();
 if(a==="end"&&confirm("End this game for everyone?"))API.update({"hub/ld/s":null});
 if(t.dataset.ldq){const s=ldS();ui.q=Math.max(s&&s.bid?s.bid.q:1,Math.min(s?ldTotal(s):30,(ui.q||1)+(+t.dataset.ldq)));render();}
 if(t.dataset.ldf){ui.f=+t.dataset.ldf;render();}
 const c=t.dataset.cn;
 if(c==="red"||c==="blue"){const u={["hub/cn/p/"+me()]:c};const sm=cn().sm||{};for(const x of ["red","blue"])if(sm[x]===me())u["hub/cn/sm/"+x]=null;API.update(u);}
 if(c==="leave"){const u={["hub/cn/p/"+me()]:null};const sm=cn().sm||{};for(const x of ["red","blue"])if(sm[x]===me())u["hub/cn/sm/"+x]=null;API.update(u);}
 if(c==="spy"){const tm=cnTeamOf(me());if(tm)API.write("hub/cn/sm/"+tm,me());}
 if(c==="start")cnStart();
 if(c==="clue"){const w=(box.querySelector("#cnW")||{}).value,n=Math.max(0,Math.min(9,parseInt((box.querySelector("#cnN")||{}).value,10)||0));cnClue(w,n);}
 if(c==="pass")cnPass();
 if(c==="end"&&confirm("End this game for everyone?"))API.update({"hub/cn/s":null});
 if(t.dataset.cng!=null)cnGuess(+t.dataset.cng);
 const u=t.dataset.uno;
 if(u==="join")API.write("hub/uno/p/"+me(),API.TS);
 if(u==="leave")API.remove("hub/uno/p/"+me());
 if(u==="start"){ui={};unoStart();}
 if(u==="draw")unoDrawMe();
 if(u==="pass")unoPass();
 if(u==="end"&&confirm("End this game for everyone?"))API.update({"hub/uno/s":null});
 if(t.dataset.unop!=null){const s=unoS(),i=+t.dataset.unop,cd=s&&s.hands[me()]&&s.hands[me()][i];if(cd&&cd[0]==="w"){ui.wild=i;render();}else{ui={};unoPlay(i);}}
 if(t.dataset.unocol&&ui.wild!=null){const i=ui.wild;ui={};unoPlay(i,t.dataset.unocol);}
 const b=t.dataset.bs;
 if(b==="shuffle")API.write("hub/bs/"+k+"/ships/"+me(),JSON.stringify(bsPlace()));
 if(b==="ready"){const tb=bsT(k),first=tb.p&&tb.p[Math.floor(Math.random()*2)];const up={["hub/bs/"+k+"/ready/"+me()]:true};if(!tb.turn)up["hub/bs/"+k+"/turn"]=first;API.update(up);}
 if(b==="join")bsJoin(k);
 if(b==="quit"){const tb=bsT(k);if(tb.p&&tb.p[1]){const opp=tb.p.find(x=>x!==me()),up={["hub/bs/"+k+"/w"]:opp};addScore(up,opp,"bs");API.update(up);}else{API.remove("hub/bs/"+k);close();}}
 if(t.dataset.bsf!=null)bsFire(k,+t.dataset.bsf);
 const r=t.dataset.rps;
 if(r==="join")rpsJoin(k);
 if(r==="again")API.update({["hub/rps/"+k+"/w"]:null,["hub/rps/"+k+"/sc"]:null,["hub/rps/"+k+"/last"]:null,["hub/rps/"+k+"/pick"]:null,["hub/rps/"+k+"/ts"]:API.TS});
 if(r==="quit"){const tr=rpsT(k);if(tr.p&&tr.p[1]){const opp=tr.p.find(x=>x!==me()),up={["hub/rps/"+k+"/w"]:opp};addScore(up,opp,"rps");API.update(up);}else{API.remove("hub/rps/"+k);close();}}
 if(t.dataset.rpsp)rpsPick(k,t.dataset.rpsp);
 const ag=t.dataset.ab;
 if(ag==="join")API.write("hub/ab/p/"+me(),true);
 if(ag==="leave")API.remove("hub/ab/p/"+me());
 if(ag==="start")abStart();
 if(ag==="host")API.write("hub/ab/host",me());
 if(t.dataset.aba!=null)abAnswer(+t.dataset.aba);
});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&box&&box.contains(e.target)&&e.target.id==="cnW"){const b=box.querySelector('[data-cn="clue"]');if(b)b.click();}});

/* ---------- Hub cards ---------- */
const an=id=>window.hubAwayName?window.hubAwayName(id):esc(nameOf(id));
function lobbyCard(g,title,desc,players,live,status){
 return '<div class="hub-card"><h3>'+title+'</h3><p>'+desc+'</p><div class="hub-row"><span>'+(status||(players.length?players.map(an).join(", "):'Nobody yet'))+'</span><button class="btn small" data-more="'+g+'" type="button">'+(live?'Open':'Open')+'</button></div></div>';
}
function tablesCard(g,title,desc,list,newLabel){
 let h='<div class="hub-card"><h3>'+title+'</h3><p>'+desc+'</p>';
 list.forEach(([k,t])=>{const p=t.p,status=t.w?'🏆 '+esc(nameOf(t.w))+' won':p[1]?'playing':'waiting for a player';
  const b=p.includes(me())?'<button class="btn small" data-more="'+g+'" data-k="'+k+'" type="button">Play</button>':!p[1]?'<button class="btn small" data-morejoin="'+g+':'+k+'" type="button">Join</button>':'<button class="btn secondary small" data-more="'+g+'" data-k="'+k+'" type="button">👀 Watch</button>';
  h+='<div class="hub-row"><span>'+an(p[0])+' vs '+(p[1]?an(p[1]):'—')+'<br><small>'+status+'</small></span>'+b+'</div>';});
 return h+'<button class="btn secondary small" data-more="'+newLabel+'" type="button">+ New table</button></div>';
}
function cardsHtml(){
 const L=ldS(),C=cnS(),U=unoS(),A=ab();
 const live=(s,w)=>s&&!w;
 return lobbyCard("ld","🎲 Liar's Dice","Bluff about the dice everyone is hiding. Call Liar! to catch them. 2–6 players.",ldPlayers(),0,live(L,L&&L.phase==="done")?'Round '+L.round+' · '+ldAlive(L).length+' left':null)+
  lobbyCard("cn","🕵️‍♂️ Codenames","Two teams, 25 champions, one-word clues from your spymaster. 4+ players.",Object.keys(cn().p||{}),0,live(C,C&&C.phase==="done")?'Game in progress':null)+
  lobbyCard("uno","🎴 Color Clash","Uno-style: match colors or numbers, skip, reverse, +2, +4 wilds. 2–6 players.",unoPlayers(),0,live(U,U&&U.w)?'Game in progress · '+U.order.length+' players':null)+
  lobbyCard("ab","⚡ Ability Rush","Whose ability icon is this? Which key? Everyone answers at once. 10 questions.",Object.keys(A.p||{}),0,A.phase&&A.phase!=="lobby"&&A.phase!=="done"?'Question '+(A.n||0)+'/'+AB_TOTAL:null)+
  tablesCard("bs","⚓ Sea Battle","Battleship-style: hide 4 ships, take turns firing. Sink them all to win.",bss(),"bsnew")+
  tablesCard("rps","✊ Rock Paper Scissors","Quick 1v1, first to 3. Settle an argument.",rpss(),"rpsnew");
}

/* ---------- Your-turn pings (when that game isn't open) ---------- */
const pinged={};
function ping(key,msg){if(pinged[key])return;pinged[key]=1;API.toast(msg,5000);}
function pings(){
 const cur=window.hubMoreView&&window.hubMoreView();
 const L=ldS();if(L&&L.phase==="bid"&&L.order[L.turn]===me()&&cur!=="ld")ping("ld"+L.round+":"+JSON.stringify(L.bid),"🎲 Your turn in Liar's Dice.");
 const U=unoS();if(U&&!U.w&&U.order[U.turn]===me()&&cur!=="uno")ping("uno"+U.log+U.deck.length,"🎴 Your turn in Color Clash.");
 const C=cnS();if(C&&C.phase==="clue"&&C.sm[C.turn]===me()&&cur!=="cn")ping("cn"+C.log.length,"🕵️‍♂️ Give your team a clue in Codenames.");
 for(const [k,t] of bss())if(!t.w&&t.turn===me()&&cur!=="bs:"+k&&(t.ready||{})[t.p[0]]&&(t.ready||{})[t.p[1]])ping("bs"+k+JSON.stringify(t.last||{}),"⚓ Your shot in Sea Battle.");
 for(const [k,t] of rpss())if(!t.w&&t.p[1]&&t.p.includes(me())&&!(t.pick||{})[me()]&&cur!=="rps:"+k)ping("rps"+k+((t.last||{}).n||0),"✊ Your throw in Rock Paper Scissors.");
}

/* Who's-doing-what lines for hub.js. */
function activities(id,at,btn,nm){
 const out=[];
 const L=ldS();if(L&&L.phase!=="done"&&L.order.includes(id))out.push({here:at("ld"),t:LABELS.ld,s:L.order[L.turn]===id?'bidding':'',b:btn('data-more="ld"','Open',1)});
 const C=cnS();if(C&&C.phase!=="done"&&C.teams[id])out.push({here:at("cn"),t:LABELS.cn+' ('+TEAM[C.teams[id]]+')',s:'',b:btn('data-more="cn"','Open',1)});
 const U=unoS();if(U&&!U.w&&U.hands[id])out.push({here:at("uno"),t:LABELS.uno,s:U.order[U.turn]===id?'their turn':'',b:btn('data-more="uno"','Open',1)});
 const A=ab();if((A.p||{})[id]&&A.phase&&A.phase!=="lobby"&&A.phase!=="done")out.push({here:at("ab"),t:LABELS.ab,s:'question '+(A.n||0),b:btn('data-more="ab"','👀 Watch',1)});
 for(const [k,t] of bss())if(!t.w&&t.p.includes(id)){const o=t.p.find(x=>x!==id);out.push({here:at("bs:"+k),t:LABELS.bs+(o?' vs '+nm(o):''),s:!o?'waiting for an opponent':'',b:t.p.includes(me())?btn('data-more="bs" data-k="'+k+'"','Play'):!t.p[1]?btn('data-morejoin="bs:'+k+'"','Join'):btn('data-more="bs" data-k="'+k+'"','👀 Watch',1)});}
 for(const [k,t] of rpss())if(!t.w&&t.p.includes(id)){const o=t.p.find(x=>x!==id);out.push({here:at("rps:"+k),t:LABELS.rps+(o?' vs '+nm(o):''),s:!o?'waiting for an opponent':'',b:t.p.includes(me())?btn('data-more="rps" data-k="'+k+'"','Play'):!t.p[1]?btn('data-morejoin="rps:'+k+'"','Join'):btn('data-more="rps" data-k="'+k+'"','👀 Watch',1)});}
 return out;
}

API.onChange(()=>{abHost();for(const [k] of rpss())rpsResolve(k);render();pings();});
setInterval(()=>{abHost();if(view)render();},1000);
window.hubMore={cardsHtml,open,close,activities,labels:LABELS,_ld:ldS,_uno:unoS,_cn:cnS};
if(window.hubRedraw)window.hubRedraw();
})();
