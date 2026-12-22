(function(){
/* 🗡️ Group games for the Pregame Hub:
   🐺 Mafia, League edition (4+): hidden Noxian assassins, a healer and an investigator; night and day rounds.
   ⚡ Flash Duel (2+): tap the instant FLASH! appears. Too early and you're out for the round.
   📏 Champion Spectrum (2+): one person gets a secret spot on a scale and names a champion; everyone guesses the spot.
   One page (whoever started, or anyone who takes over) runs the clock and moves each game on.
   Stored at rooms/<CODE>/hub/{mf,fd,sp}: lobby (p), state (s, a JSON string) and per-player
   actions/votes/taps/guesses on their own keys so nobody overwrites anybody. */
const API=window.squadAPI;if(!API)return;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const hub=()=>(API.room()&&API.state().hub)||{};
const online=()=>API.room()?API.online():[];
const now=()=>API.now();
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const champs=()=>Object.values((typeof riotAssets!=="undefined"&&riotAssets.champions)||{});
const post=t=>{if(window.squadPost)window.squadPost(t,"🎮 Hub");};
const addScore=(u,id,g)=>{u["hub/score/"+id+"/"+g]=(((hub().score||{})[id]||{})[g]||0)+1;};
const parse=(v,d)=>{try{return v?JSON.parse(v):d;}catch(e){return d;}};
const LABELS={mf:"🐺 Mafia",fd:"⚡ Flash Duel",sp:"📏 Champion Spectrum"};
window.HUB_MORE_LABELS=Object.assign(window.HUB_MORE_LABELS||{},LABELS);

const css=document.createElement("style");css.textContent=`
.hs-mod{width:min(100%,640px)}
.hs-role{margin:8px 0;padding:12px;border-radius:14px;border:3px solid;text-align:center}
.hs-role b{display:block;font:900 1.3rem system-ui;margin-bottom:4px}
.hs-role small{display:block;color:#e9e3d3;font:600 .86rem system-ui}
.hs-role.maf{border-color:#e84057;background:linear-gradient(160deg,#4a0f1c,#1a0810)}.hs-role.maf b{color:#ff6b81}
.hs-role.doc{border-color:#4fd18b;background:linear-gradient(160deg,#103a26,#08180f)}.hs-role.doc b{color:#6dffaf}
.hs-role.det{border-color:#f1d99a;background:linear-gradient(160deg,#3a2f12,#171006)}.hs-role.det b{color:#ffe08a}
.hs-role.vil{border-color:#3a8dff;background:linear-gradient(160deg,#0d2340,#081120)}.hs-role.vil b{color:#8fc0ff}
.hs-role.hid{border-color:#45566d;background:#0b1421}.hs-role.hid b,.hs-role.hid small{display:none}
.hs-phase{font:900 1.15rem system-ui;color:#f0e6d2;margin:6px 0}
.hs-pick{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;margin:8px 0}
.hs-pick button{padding:10px 6px;border-radius:12px;border:2px solid #45566d;background:#101c2c;color:#f0e6d2;font:800 .9rem system-ui;cursor:pointer}
.hs-pick button.on{border-color:#0ac8b9;box-shadow:0 0 10px #0ac8b9}
.hs-pick button small{display:block;font-weight:600;color:#9fb0c4}
.hs-pick button:disabled{opacity:.45;cursor:default}
.hs-dead{opacity:.45;text-decoration:line-through}
.hs-news{padding:10px;border-radius:12px;background:#12324a;border:2px solid #0ac8b9;font:700 .95rem system-ui;color:#e9f3ff;margin:8px 0}
.hs-note{font:600 .82rem system-ui;color:#9fb0c4;margin:6px 0}
.hs-win{font:900 1.3rem system-ui;color:#ffe08a;margin:8px 0}
/* Flash duel */
.fd-pad{display:grid;place-items:center;width:100%;height:46vh;max-height:340px;border-radius:18px;border:3px solid #45566d;background:#0b1421;color:#9fb0c4;font:900 1.6rem system-ui;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.fd-pad.go{background:#ffe08a;border-color:#fff;color:#1a1206;font-size:3rem;box-shadow:0 0 40px #ffe08a}
.fd-pad.fake{background:#3a1c4a;border-color:#b06bff;color:#e6c8ff;font-size:2.2rem}
.fd-pad.done{cursor:default}
/* Spectrum */
.sp-scale{display:flex;justify-content:space-between;gap:10px;font:900 .95rem system-ui;color:#f0e6d2;margin:8px 2px 2px}
.sp-scale span:last-child{text-align:right}
.sp-bar{position:relative;height:46px;border-radius:12px;background:linear-gradient(90deg,#2f6fd6,#8e7547,#d8343f);margin:4px 0 40px}
.sp-mark{position:absolute;top:-6px;bottom:-6px;width:4px;margin-left:-2px;background:#fff;border-radius:2px}
.sp-mark span{position:absolute;top:100%;left:50%;transform:translateX(-50%);font:800 .68rem system-ui;color:#fff;white-space:nowrap;margin-top:2px}
.sp-target{position:absolute;top:0;bottom:0;margin-left:-5%;width:10%;background:#ffe08acc;border:2px solid #fff;border-radius:6px}
.sp-target::after{content:"🎯";position:absolute;top:-24px;left:50%;transform:translateX(-50%)}
.sp-range{width:100%;accent-color:#ffe08a;height:36px}
.sp-clue{font:900 1.4rem Georgia,serif;color:#ffe08a;margin:6px 0}
`;document.head.appendChild(css);

/* ---------- Modal ---------- */
let ov=null,box=null,view=null,lastH="",ui={};
function close(){if(ov){ov.remove();ov=null;}view=null;lastH="";}
function open(v){
 if(!ov){ov=document.createElement("div");ov.className="mg-overlay";box=document.createElement("div");box.className="mg-card hs-mod";ov.appendChild(box);document.body.appendChild(ov);
  ov.addEventListener("click",e=>{if(e.target===ov)close();});}
 view=v;lastH="";ui={};render();
}
window.hubSocialView=()=>ov&&view?view.g:null;
function render(){
 if(!view||!box)return;
 const h=({mf:mfHtml,fd:fdHtml,sp:spHtml}[view.g]||(()=>""))();
 if(h===lastH){tick();return;}
 const keep={};box.querySelectorAll("input").forEach(i=>{if(i.id)keep[i.id]=i.value;});
 const focus=document.activeElement&&box.contains(document.activeElement)?document.activeElement.id:null;
 const y=box.scrollTop;lastH=h;box.innerHTML=h;
 box.querySelectorAll("input").forEach(i=>{if(i.id&&keep[i.id]!=null&&i.type!=="range")i.value=keep[i.id];});
 if(focus&&box.querySelector("#"+focus))box.querySelector("#"+focus).focus({preventScroll:true});
 box.scrollTop=y;tick();
}
function tick(){if(box)box.querySelectorAll("[data-until]").forEach(el=>{const s=Math.max(0,Math.ceil((+el.dataset.until-now())/1000));el.textContent=s>=60?Math.floor(s/60)+":"+String(s%60).padStart(2,"0"):s+"s";});}
const closeBtn='<button class="btn secondary small" data-x type="button">Close</button>';
const kick=t=>'<div class="mg-kicker">'+t+'</div>';
const lobbyList=ids=>'<div class="hp-players">'+ids.map(id=>'<span class="hp-pl'+(online().includes(id)?'':' out')+'">'+esc(nameOf(id))+'</span>').join("")+'</div>';
const timer=until=>'<span class="hp-timer" data-until="'+until+'"></span>';
/* The page that runs a game: its host while they're online, otherwise the first player online. */
const runner=(host,ids)=>online().includes(host)?host:(ids.filter(id=>online().includes(id)).sort()[0]);

/* ======================= 🐺 Mafia, League edition ======================= */
const ROLES={
 maf:{n:"🗡️ Noxian Assassin",tip:"You're on the Mafia. Each night, pick someone to take out with your fellow assassins. By day, blend in."},
 doc:{n:"💚 Soraka",tip:"Each night, pick one person to heal. If the assassins go for them, they survive. You can heal yourself."},
 det:{n:"🔎 Caitlyn",tip:"Each night, investigate one person. You'll find out if they're an assassin. Use it wisely by day."},
 vil:{n:"🛡️ Demacian",tip:"Just a regular villager. Find the assassins by day and vote them out."}};
const CLS={maf:"maf",doc:"doc",det:"det",vil:"vil"};
const NIGHT_MS=60000,DAY_MS=180000;
const DEATHS=["was found ganked in the river","got executed by a Noxian blade","took a Death Mark to the face","was dragged into the brush and never came out","got one-shot from fog of war"];
const mf=()=>hub().mf||{};
const mfS=()=>parse(mf().s,null);
const mfLobby=()=>Object.keys(mf().p||{});
function mfSave(s,extra){API.update(Object.assign({"hub/mf/s":JSON.stringify(s),"hub/mf/ts":API.TS},extra||{}));}
const alive=s=>Object.keys(s.alive).filter(id=>s.alive[id]);
const mafAlive=s=>alive(s).filter(id=>s.roles[id]==="maf");
function mfStart(){
 const ps=shuffle(mfLobby().filter(id=>online().includes(id)));
 if(ps.length<4){API.toast("Mafia needs at least 4 players.");return;}
 const m=ps.length>=10?3:ps.length>=7?2:1,roles={};
 ps.forEach((id,i)=>roles[id]=i<m?"maf":(i===m?"det":(i===m+1&&ps.length>=5?"doc":"vil")));
 const al={};ps.forEach(id=>al[id]=1);
 mfSave({phase:"night",n:1,roles,alive:al,host:me(),until:now()+NIGHT_MS,log:["🌙 Night 1 falls on the Rift."],seen:{},news:""},{"hub/mf/act":null,"hub/mf/vote":null});
 post("started Mafia 🐺 ("+ps.length+" players). Check your role!");
}
function mfWin(s){const m=mafAlive(s).length,o=alive(s).length-m;if(!m)return "town";if(m>=o)return "maf";return null;}
function mfFinish(s,w,u){s.phase="done";s.w=w;Object.keys(s.roles).filter(id=>(s.roles[id]==="maf")===(w==="maf")).forEach(id=>addScore(u,id,"mf"));
 post(w==="maf"?"🐺 Mafia: the Noxian assassins win!":"🐺 Mafia: Demacia wins! The assassins were caught");}
function mfNightDone(s,act){return alive(s).every(id=>s.roles[id]==="vil"||act[id]);}
function mfResolveNight(s){
 const act=mf().act||{},u={"hub/mf/act":null,"hub/mf/vote":null};
 const votes={};mafAlive(s).forEach(id=>{const t=act[id];if(t&&s.alive[t])votes[t]=(votes[t]||0)+1;});
 const top=Object.entries(votes).sort((a,b)=>b[1]-a[1]);const target=top.length?top[0][0]:null;
 const saved=alive(s).filter(id=>s.roles[id]==="doc").map(id=>act[id]);
 alive(s).filter(id=>s.roles[id]==="det").forEach(id=>{const t=act[id];if(t){s.seen[id]=s.seen[id]||{};s.seen[id][t]=s.roles[t]==="maf"?1:0;}});
 let news;
 if(!target)news="🌅 The night was quiet. Nobody died.";
 else if(saved.includes(target))news="🌅 The assassins struck, but 💚 Soraka healed "+nameOf(target)+" in time!";
 else{s.alive[target]=0;news="🌅 "+nameOf(target)+" "+DEATHS[Math.floor(Math.random()*DEATHS.length)]+". They were "+ROLES[s.roles[target]].n+".";}
 s.news=news;s.log.push(news);
 const w=mfWin(s);if(w){mfFinish(s,w,u);mfSave(s,u);return;}
 s.phase="day";s.until=now()+DAY_MS;s.log.push("☀️ Day "+s.n+": discuss and vote.");mfSave(s,u);
}
function mfResolveDay(s){
 const vote=mf().vote||{},u={"hub/mf/act":null,"hub/mf/vote":null},tally={};
 alive(s).forEach(id=>{const v=vote[id];if(v)tally[v]=(tally[v]||0)+1;});
 const top=Object.entries(tally).sort((a,b)=>b[1]-a[1]);let news;
 if(!top.length||top[0][0]==="skip"||(top[1]&&top[1][1]===top[0][1]))news="⚖️ No majority. Nobody was voted out.";
 else{const t=top[0][0];s.alive[t]=0;news="⚖️ The town voted out "+nameOf(t)+" ("+top[0][1]+" votes). They were "+ROLES[s.roles[t]].n+".";}
 s.news=news;s.log.push(news);
 const w=mfWin(s);if(w){mfFinish(s,w,u);mfSave(s,u);return;}
 s.phase="night";s.n++;s.until=now()+NIGHT_MS;s.log.push("🌙 Night "+s.n+" falls.");mfSave(s,u);
}
function mfHost(){
 const s=mfS();if(!s||s.phase==="done"||runner(s.host,Object.keys(s.roles))!==me())return;
 if(s.phase==="night"&&(mfNightDone(s,mf().act||{})||now()>s.until))mfResolveNight(s);
 else if(s.phase==="day"){const v=mf().vote||{};if(alive(s).every(id=>v[id])||now()>s.until)mfResolveDay(s);}
}
function mfHtml(){
 const s=mfS(),ps=mfLobby(),joined=ps.includes(me());
 let h=kick("🐺 Mafia · League edition · 4+ players");
 if(!s||s.phase==="done"){
  if(s&&s.w)h+='<div class="hs-win">'+(s.w==="maf"?'🗡️ The Noxian assassins win!':'🛡️ Demacia wins!')+'</div><p class="hs-note">'+Object.keys(s.roles).map(id=>esc(nameOf(id))+': '+ROLES[s.roles[id]].n).join(" · ")+'</p>';
  else h+='<h2>Mafia</h2>';
  h+='<ol class="hp-how"><li>Everyone gets a secret role: 🗡️ <b>Noxian Assassins</b> (the Mafia), 💚 <b>Soraka</b> (heals one person a night), 🔎 <b>Caitlyn</b> (checks one person a night) and 🛡️ <b>Demacians</b>.</li><li>🌙 <b>Night</b>: the assassins pick a victim, Soraka heals, Caitlyn investigates.</li><li>☀️ <b>Day</b>: find out who died, argue in voice, then vote someone out (or skip).</li><li>Demacia wins when every assassin is gone. The assassins win when they match the rest.</li></ol>'+
   lobbyList(ps)+'<div class="hp-row">'+(joined?'<button class="btn small" data-mf="start" type="button"'+(ps.length<4?' disabled':'')+'>▶ Start'+(ps.length<4?' (need 4)':'')+'</button><button class="btn secondary small" data-mf="leave" type="button">Leave</button>':'<button class="btn small" data-mf="join" type="button">✋ Join</button>')+closeBtn+'</div>';
  return h;
 }
 const role=s.roles[me()],live=!!s.alive[me()],act=mf().act||{},vote=mf().vote||{};
 if(role){const R=ROLES[role];h+='<div class="hs-role '+CLS[role]+(ui.hide?' hid':'')+'"><b>'+R.n+'</b><small>'+R.tip+'</small>'+
  (role==="maf"&&mafAlive(s).length>1?'<small>Your team: '+Object.keys(s.roles).filter(id=>s.roles[id]==="maf").map(nameOf).join(", ")+'</small>':'')+
  '<div class="hp-row"><button class="btn secondary small" data-mf="hide" type="button">'+(ui.hide?'👁 Show my role':'🙈 Hide my role')+'</button></div></div>';}
 if(!live&&role)h+='<p class="hs-note">💀 You\'re out. Watch quietly, no spoilers!</p>';
 if(s.news)h+='<div class="hs-news">'+esc(s.news)+'</div>';
 h+='<div class="hs-phase">'+(s.phase==="night"?'🌙 Night '+s.n:'☀️ Day '+s.n)+' · '+timer(s.until)+'</div>';
 const targets=alive(s);
 if(s.phase==="night"){
  const doers=alive(s).filter(id=>s.roles[id]!=="vil");
  if(live&&role!=="vil"){
   const q=role==="maf"?"Who do you take out?":role==="doc"?"Who do you heal?":"Who do you investigate?";
   const opts=role==="maf"?targets.filter(id=>s.roles[id]!=="maf"):role==="det"?targets.filter(id=>id!==me()):targets;
   const mates=role==="maf"?mafAlive(s).filter(id=>id!==me()&&act[id]).map(id=>nameOf(id)+' → '+nameOf(act[id])):[];
   h+='<p class="hs-note">'+q+(mates.length?' · Team: '+esc(mates.join(", ")):'')+'</p><div class="hs-pick">'+opts.map(id=>'<button type="button" data-mfa="'+id+'" class="'+(act[me()]===id?'on':'')+'">'+esc(nameOf(id))+(role==="det"&&(s.seen[me()]||{})[id]!=null?'<small>'+((s.seen[me()][id])?'🗡️ assassin':'✅ not an assassin')+'</small>':'')+'</button>').join("")+'</div>';
  }else h+='<p class="hs-note">😴 The town sleeps… waiting for the night roles ('+doers.filter(id=>act[id]).length+'/'+doers.length+' done).</p>';
 }else{
  const voted=targets.filter(id=>vote[id]).length;
  if(role==="det"&&Object.keys(s.seen[me()]||{}).length)h+='<p class="hs-note">🔎 Your findings: '+Object.entries(s.seen[me()]).map(([id,v])=>esc(nameOf(id))+(v?' 🗡️ assassin':' ✅ clean')).join(" · ")+'</p>';
  if(live){h+='<p class="hs-note">Talk it out, then vote. '+voted+'/'+targets.length+' voted.</p><div class="hs-pick">'+targets.filter(id=>id!==me()).map(id=>{const n=targets.filter(x=>vote[x]===id).length;return '<button type="button" data-mfv="'+id+'" class="'+(vote[me()]===id?'on':'')+'">'+esc(nameOf(id))+'<small>'+(n?n+' vote'+(n>1?'s':''):'&nbsp;')+'</small></button>';}).join("")+
   '<button type="button" data-mfv="skip" class="'+(vote[me()]==="skip"?'on':'')+'">⏭ Skip<small>'+(targets.filter(x=>vote[x]==="skip").length||'&nbsp;')+'</small></button></div>';}
  else h+='<p class="hs-note">'+voted+'/'+targets.length+' voted.</p>';
 }
 h+='<p class="hs-note">Alive: '+Object.keys(s.roles).map(id=>'<span class="'+(s.alive[id]?'':'hs-dead')+'">'+esc(nameOf(id))+'</span>').join(" · ")+'</p>';
 h+='<div class="hp-log">'+s.log.slice(-5).reverse().map(esc).join("<br>")+'</div>';
 h+='<div class="hp-row"><button class="btn secondary small" data-mf="end" type="button">End game</button>'+closeBtn+'</div>';
 return h;
}

/* ======================= ⚡ Flash Duel ======================= */
const FD_ROUNDS=5,FD_WAIT=[1800,5500],FD_AFTER=2500;
const FAKES=["GHOST!","FLASK!","FLAME!","FLESH!","SMASH!"];
const fd=()=>hub().fd||{};
const fdS=()=>parse(fd().s,null);
function fdSave(s,extra){API.update(Object.assign({"hub/fd/s":JSON.stringify(s),"hub/fd/ts":API.TS},extra||{}));}
function fdStart(){
 const ps=Object.keys(fd().p||{}).filter(id=>online().includes(id));if(ps.length<2){API.toast("Flash Duel needs at least 2 players.");return;}
 fdSave({ps,host:me(),r:0,score:{},phase:"wait",next:now()+1500},{"hub/fd/tap":null});
 post("started a Flash Duel ⚡. Fastest fingers win!");
}
function fdRound(s){
 s.r++;const wait=FD_WAIT[0]+Math.random()*(FD_WAIT[1]-FD_WAIT[0]);s.at=now()+wait;
 s.fake=Math.random()<.4?{at:now()+wait*(.35+Math.random()*.4),w:FAKES[Math.floor(Math.random()*FAKES.length)]}:null;
 s.phase="go";s.res=null;fdSave(s,{"hub/fd/tap":null});
}
function fdTap(){
 const s=fdS();if(!s||s.phase!=="go"||!s.ps.includes(me())||(fd().tap||{})[me()]!=null)return;
 API.write("hub/fd/tap/"+me(),Math.round(now()-s.at));
}
function fdHost(){
 const s=fdS();if(!s||s.phase==="done"||runner(s.host,s.ps)!==me())return;
 if(s.phase==="wait"&&now()>=s.next)return fdRound(s);
 if(s.phase==="go"){
  const tap=fd().tap||{},all=s.ps.filter(id=>online().includes(id)).every(id=>tap[id]!=null);
  if(now()>s.at+FD_AFTER||(all&&now()>s.at)){
   const ok=Object.entries(tap).filter(([,ms])=>ms>=0).sort((a,b)=>a[1]-b[1]);
   const w=ok.length?ok[0][0]:null;if(w)s.score[w]=(s.score[w]||0)+1;
   s.res={w,tap};s.phase=s.r>=FD_ROUNDS?"done":"wait";s.next=now()+3000;
   const u={};
   if(s.phase==="done"){const best=Math.max(0,...Object.values(s.score));s.w=Object.keys(s.score).filter(id=>s.score[id]===best&&best>0);s.w.forEach(id=>addScore(u,id,"fd"));
    if(s.w.length)post("⚡ Flash Duel: "+s.w.map(nameOf).join(" & ")+" had the fastest Flash ("+best+"/"+FD_ROUNDS+")");}
   fdSave(s,u);
  }
 }
}
function fdHtml(){
 const s=fdS(),ps=Object.keys(fd().p||{}),joined=ps.includes(me());
 let h=kick("⚡ Flash Duel · "+FD_ROUNDS+" rounds · 2+ players");
 const board=s?'<div class="hp-score">'+s.ps.slice().sort((a,b)=>(s.score[b]||0)-(s.score[a]||0)).map(id=>'<span>'+esc(nameOf(id))+' <b>'+(s.score[id]||0)+'</b></span>').join(" · ")+'</div>':'';
 if(!s||s.phase==="done"){
  h+='<h2>'+(s&&s.w&&s.w.length?'🏆 '+s.w.map(id=>esc(nameOf(id))).join(" & ")+' wins!':'Flash Duel')+'</h2>'+board+
   '<p class="mg-sub">Wait for <b>FLASH!</b> and tap the pad as fast as you can. Tap too early (or on a fake like GHOST!) and you lose the round.</p>'+
   lobbyList(ps)+'<div class="hp-row">'+(joined?'<button class="btn small" data-fd="start" type="button"'+(ps.length<2?' disabled':'')+'>▶ Start'+(ps.length<2?' (need 2)':'')+'</button><button class="btn secondary small" data-fd="leave" type="button">Leave</button>':'<button class="btn small" data-fd="join" type="button">✋ Join</button>')+closeBtn+'</div>';
  return h;
 }
 const tap=fd().tap||{},mine=tap[me()],t=now();
 let pad,cls="";
 if(s.phase==="wait"){pad=s.res?(s.res.w?'🏆 '+esc(nameOf(s.res.w))+' ('+s.res.tap[s.res.w]+' ms)':'Nobody got it!'):'Get ready…';cls=" done";}
 else if(mine!=null){pad=mine<0?'❌ Too early!':'✅ '+mine+' ms';cls=" done";}
 else if(t>=s.at){pad='FLASH!';cls=" go";}
 else if(s.fake&&t>=s.fake.at&&t<s.fake.at+700){pad=esc(s.fake.w);cls=" fake";}
 else pad='Wait for it…';
 h+='<div class="hs-phase">Round '+s.r+'/'+FD_ROUNDS+'</div>';
 h+=s.ps.includes(me())?'<button type="button" class="fd-pad'+cls+'" data-fdtap>'+pad+'</button>':'<div class="fd-pad done">'+pad+'</div>';
 if(s.phase==="wait"&&s.res)h+='<p class="hs-note">'+s.ps.map(id=>{const v=s.res.tap[id];return esc(nameOf(id))+': '+(v==null?'–':v<0?'too early':v+' ms');}).join(" · ")+'</p>';
 h+=board+'<div class="hp-row">'+closeBtn+'</div>';
 return h;
}

/* ======================= 📏 Champion Spectrum ======================= */
const SCALES=[["Useless","Broken"],["Easy to play","Hard to play"],["Chill to lane against","Miserable to lane against"],["Would lose a bar fight","Would win a bar fight"],
 ["Healthy for the game","Should be deleted"],["Never banned","Always banned"],["Hero","Villain"],["Kid-friendly","Terrifying"],["Bad roommate","Great roommate"],
 ["Quiet","Never shuts up"],["Weak early","Strong early"],["Poor","Rich"],["Bad at parties","Life of the party"],["Smells awful","Smells amazing"],
 ["Not attractive","Very attractive"],["Boring kit","Fun kit"],["Support energy","Top lane energy"],["Old","Young"],["Bad lore","Great lore"],["Tiny","Huge"],
 ["Smart","Not smart"],["Would cry at a movie","Has never cried"],["Bronze player's main","Challenger player's main"],["Bad skins","Great skins"],
 ["Good dad","Terrible dad"],["Introvert","Extrovert"],["Ugly ult","Gorgeous ult"],["Would pay their taxes","Tax fraud"]];
const SP_MS=60000;
const sp=()=>hub().sp||{};
const spS=()=>parse(sp().s,null);
function spSave(s,extra){API.update(Object.assign({"hub/sp/s":JSON.stringify(s),"hub/sp/ts":API.TS},extra||{}));}
function spStart(){
 const ps=shuffle(Object.keys(sp().p||{}).filter(id=>online().includes(id)));if(ps.length<2){API.toast("Champion Spectrum needs at least 2 players.");return;}
 const s={ps,host:me(),total:ps.length<3?4:ps.length,r:0,score:{},used:[]};spNext(s);
 post("started Champion Spectrum 📏");
}
function spNext(s){
 if(s.r>=s.total){s.phase="done";const best=Math.max(0,...Object.values(s.score));s.w=Object.keys(s.score).filter(id=>s.score[id]===best&&best>0);
  const u={};s.w.forEach(id=>addScore(u,id,"sp"));if(s.w.length)post("📏 Champion Spectrum: "+s.w.map(nameOf).join(" & ")+" read minds best ("+best+" pts)");spSave(s,u);return;}
 let i;do{i=Math.floor(Math.random()*SCALES.length);}while(s.used.includes(i)&&s.used.length<SCALES.length);s.used.push(i);
 s.giver=s.ps[s.r%s.ps.length];s.r++;s.scale=i;s.target=5+Math.floor(Math.random()*91);s.clue=null;s.phase="clue";s.until=0;s.res=null;
 spSave(s,{"hub/sp/g":null});
}
const spPts=d=>d<=5?4:d<=10?3:d<=18?2:d<=28?1:0;
function spReveal(s){
 const g=sp().g||{},pts={};let sum=0,n=0;
 for(const id of s.ps){if(id===s.giver||g[id]==null)continue;const p=spPts(Math.abs(g[id]-s.target));pts[id]=p;s.score[id]=(s.score[id]||0)+p;sum+=p;n++;}
 const gp=n?Math.round(sum/n):0;pts[s.giver]=gp;s.score[s.giver]=(s.score[s.giver]||0)+gp;
 s.res={g,pts};s.phase="reveal";s.until=now()+7000;spSave(s);
}
function spHost(){
 const s=spS();if(!s||s.phase==="done"||runner(s.host,s.ps)!==me())return;
 if(s.phase==="guess"){const g=sp().g||{};if(s.ps.filter(id=>id!==s.giver&&online().includes(id)).every(id=>g[id]!=null)||now()>s.until)spReveal(s);}
 else if(s.phase==="reveal"&&now()>s.until)spNext(s);
 else if(s.phase==="clue"&&!online().includes(s.giver))spNext(s);
}
function spHtml(){
 const s=spS(),ps=Object.keys(sp().p||{}),joined=ps.includes(me());
 let h=kick("📏 Champion Spectrum · 2+ players");
 const board=s?'<div class="hp-score">'+s.ps.slice().sort((a,b)=>(s.score[b]||0)-(s.score[a]||0)).map(id=>'<span>'+esc(nameOf(id))+' <b>'+(s.score[id]||0)+'</b></span>').join(" · ")+'</div>':'';
 if(!s||s.phase==="done"){
  h+='<h2>'+(s&&s.w&&s.w.length?'🏆 '+s.w.map(id=>esc(nameOf(id))).join(" & ")+' wins!':'Champion Spectrum')+'</h2>'+board+
   '<ol class="hp-how"><li>Each round, one person secretly sees a 🎯 spot on a scale, like <b>Useless ↔ Broken</b>.</li><li>They name a champion that sits right at that spot.</li><li>Everyone else slides to where they think the 🎯 is. Closer = more points (4 max), and the clue giver gets the average.</li></ol>'+
   lobbyList(ps)+'<div class="hp-row">'+(joined?'<button class="btn small" data-sp="start" type="button"'+(ps.length<2?' disabled':'')+'>▶ Start'+(ps.length<2?' (need 2)':'')+'</button><button class="btn secondary small" data-sp="leave" type="button">Leave</button>':'<button class="btn small" data-sp="join" type="button">✋ Join</button>')+closeBtn+'</div>';
  return h;
 }
 const [L,R]=SCALES[s.scale],giver=s.giver===me(),g=sp().g||{},inIt=s.ps.includes(me());
 h+='<div class="hs-phase">Round '+s.r+'/'+s.total+' · 🗣️ '+esc(nameOf(s.giver))+(s.phase==="guess"?' · '+timer(s.until):'')+'</div>';
 h+='<div class="sp-scale"><span>⬅️ '+esc(L)+'</span><span>'+esc(R)+' ➡️</span></div>';
 /* Names under the bar alternate between two rows so close guesses don't overlap. */
 const marks=(show)=>s.ps.filter(id=>id!==s.giver&&show[id]!=null).sort((x,y)=>show[x]-show[y]).map((id,i)=>'<div class="sp-mark" style="left:'+show[id]+'%"><span style="margin-top:'+(i%2?18:2)+'px">'+esc(nameOf(id))+'</span></div>').join("");
 if(s.phase==="clue"){
  if(giver){h+='<div class="sp-bar"><div class="sp-target" style="left:'+s.target+'%"></div></div>'+
   '<p class="hs-note">Only you see the 🎯. Name a champion that sits right there.</p>'+
   '<div class="hp-row"><input id="spClue" list="spChamps" placeholder="Champion" maxlength="30"><datalist id="spChamps">'+champs().map(c=>'<option value="'+esc(c.name)+'">').join("")+'</datalist><button class="btn small" data-sp="clue" type="button">Give clue</button></div>';}
  else h+='<div class="sp-bar"></div><p class="hs-note">Waiting for '+esc(nameOf(s.giver))+' to name a champion…</p>';
 }else if(s.phase==="guess"){
  h+='<div class="sp-clue">"'+esc(s.clue)+'"</div>';
  if(giver)h+='<div class="sp-bar"><div class="sp-target" style="left:'+s.target+'%"></div></div><p class="hs-note">They\'re guessing… '+s.ps.filter(id=>id!==s.giver&&g[id]!=null).length+'/'+(s.ps.length-1)+' locked.</p>';
  else if(inIt){const mine=g[me()];if(ui.v==null)ui.v=50;
   h+='<div class="sp-bar">'+(mine!=null?'<div class="sp-mark" style="left:'+mine+'%"><span>you</span></div>':'<div class="sp-mark" style="left:'+ui.v+'%" id="spMine"></div>')+'</div>'+
    (mine!=null?'<p class="hs-note">🔒 Locked. Waiting for the others…</p>':'<input type="range" class="sp-range" id="spRange" min="0" max="100" value="'+ui.v+'"><div class="hp-row"><button class="btn small" data-sp="lock" type="button">🔒 Lock guess</button></div>');}
  else h+='<div class="sp-bar"></div>';
 }else{
  h+='<div class="sp-clue">"'+esc(s.clue)+'"</div><div class="sp-bar"><div class="sp-target" style="left:'+s.target+'%"></div>'+marks(s.res.g)+'</div>'+
   '<p class="hs-note">'+Object.entries(s.res.pts).map(([id,p])=>esc(nameOf(id))+' +'+p+(id===s.giver?' (clue)':'')).join(" · ")+'</p>';
 }
 h+=board+'<div class="hp-row"><button class="btn secondary small" data-sp="end" type="button">End game</button>'+closeBtn+'</div>';
 return h;
}

/* ---------- Clicks ---------- */
document.addEventListener("click",e=>{
 const t=e.target.closest("[data-social],[data-x],[data-mf],[data-mfa],[data-mfv],[data-fd],[data-fdtap],[data-sp]");if(!t)return;
 if(t.dataset.social){if(!API.room()){API.toast("Join a room first to play with friends.");return;}return open({g:t.dataset.social});}
 if(!box||!box.contains(t))return;
 if(t.hasAttribute("data-x")){close();return;}
 const m=t.dataset.mf;
 if(m==="join")API.write("hub/mf/p/"+me(),API.TS);
 if(m==="leave")API.remove("hub/mf/p/"+me());
 if(m==="start")mfStart();
 if(m==="hide"){ui.hide=!ui.hide;render();}
 if(m==="end"&&confirm("End this game for everyone?"))API.update({"hub/mf/s":null,"hub/mf/act":null,"hub/mf/vote":null});
 if(t.dataset.mfa){const s=mfS();if(s&&s.phase==="night"&&s.alive[me()])API.write("hub/mf/act/"+me(),t.dataset.mfa);}
 if(t.dataset.mfv){const s=mfS();if(s&&s.phase==="day"&&s.alive[me()])API.write("hub/mf/vote/"+me(),t.dataset.mfv);}
 const f=t.dataset.fd;
 if(f==="join")API.write("hub/fd/p/"+me(),API.TS);
 if(f==="leave")API.remove("hub/fd/p/"+me());
 if(f==="start")fdStart();
 const p=t.dataset.sp;
 if(p==="join")API.write("hub/sp/p/"+me(),API.TS);
 if(p==="leave")API.remove("hub/sp/p/"+me());
 if(p==="start"){ui={};spStart();}
 if(p==="clue"){const v=String((box.querySelector("#spClue")||{}).value||"").trim(),s=spS();if(v&&s&&s.giver===me()&&s.phase==="clue"){s.clue=v.slice(0,30);s.phase="guess";s.until=now()+SP_MS;spSave(s);}}
 if(p==="lock"){const s=spS();if(s&&s.phase==="guess"){API.write("hub/sp/g/"+me(),Math.round(ui.v==null?50:ui.v));ui.v=null;}}
 if(p==="end"&&confirm("End this game for everyone?"))API.update({"hub/sp/s":null,"hub/sp/g":null});
});
/* Flash Duel: react on touch-down, not on click, so a tap counts the instant it lands. */
document.addEventListener("pointerdown",e=>{if(e.target.closest("[data-fdtap]")&&box&&box.contains(e.target)){e.preventDefault();fdTap();}},{passive:false});
document.addEventListener("input",e=>{if(e.target.id==="spRange"){ui.v=+e.target.value;const m=box&&box.querySelector("#spMine");if(m)m.style.left=ui.v+"%";}});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&box&&box.contains(e.target)&&e.target.id==="spClue"){const b=box.querySelector('[data-sp="clue"]');if(b)b.click();}});

/* ---------- Hub cards ---------- */
const an=id=>window.hubAwayName?window.hubAwayName(id):esc(nameOf(id));
const card=(g,title,desc,ps,status)=>'<div class="hub-card"><h3>'+title+'</h3><p>'+desc+'</p><div class="hub-row"><span>'+(status||(ps.length?ps.map(an).join(", "):'Nobody yet'))+'</span><button class="btn small" data-social="'+g+'" type="button">Open</button></div></div>';
function cardsHtml(){
 const M=mfS(),F=fdS(),S=spS();
 return card("mf","🐺 Mafia","League edition: hidden Noxian assassins, Soraka heals, Caitlyn investigates. Argue in voice, vote them out. 4+ players.",mfLobby(),M&&M.phase!=="done"?(M.phase==="night"?'🌙 Night ':'☀️ Day ')+M.n+' · '+alive(M).length+' alive':null)+
  card("fd","⚡ Flash Duel","Tap the instant FLASH! appears. Too early or fooled by a fake and you're out for the round. 2+ players.",Object.keys(fd().p||{}),F&&F.phase!=="done"?'Round '+F.r+'/'+FD_ROUNDS:null)+
  card("sp","📏 Champion Spectrum","Useless ↔ Broken… one person names a champion for a secret spot, everyone guesses where. 2+ players.",Object.keys(sp().p||{}),S&&S.phase!=="done"?'Round '+S.r+'/'+S.total:null);
}
function activities(id,at,btn){
 const out=[];
 const M=mfS();if(M&&M.phase!=="done"&&M.roles[id])out.push({here:at("mf"),t:LABELS.mf,s:M.alive[id]?(M.phase==="night"?'night '+M.n:'day '+M.n):'out',b:btn('data-social="mf"','Open',1)});
 const F=fdS();if(F&&F.phase!=="done"&&F.ps.includes(id))out.push({here:at("fd"),t:LABELS.fd,s:'round '+F.r,b:btn('data-social="fd"','👀 Watch',1)});
 const S=spS();if(S&&S.phase!=="done"&&S.ps.includes(id))out.push({here:at("sp"),t:LABELS.sp,s:S.giver===id?'giving the clue':'',b:btn('data-social="sp"','Open',1)});
 return out;
}
/* Pings when your part is due and the game isn't open. */
const pinged={};
function pings(){
 const cur=window.hubSocialView&&window.hubSocialView();
 const M=mfS();if(M&&M.phase!=="done"&&M.alive[me()]&&cur!=="mf"){
  const k="mf"+M.phase+M.n;if(!pinged[k]&&(M.phase==="day"||M.roles[me()]!=="vil")){pinged[k]=1;API.toast(M.phase==="night"?"🐺 Night "+M.n+": make your move in Mafia.":"🐺 Day "+M.n+" in Mafia: time to vote.",5000);}}
 const S=spS();if(S&&S.phase==="clue"&&S.giver===me()&&cur!=="sp"){const k="sp"+S.r;if(!pinged[k]){pinged[k]=1;API.toast("📏 Your turn to give a clue in Champion Spectrum.",5000);}}
}
API.onChange(()=>{mfHost();fdHost();spHost();render();pings();});
/* Flash Duel needs a fast clock; the others are fine once a second. */
setInterval(()=>{fdHost();if(view&&view.g==="fd")render();},60);
setInterval(()=>{mfHost();spHost();if(view&&view.g!=="fd")render();},1000);
window.hubSocial={cardsHtml,open,close,activities,_mf:mfS,_fd:fdS,_sp:spS};
if(window.hubRedraw)window.hubRedraw();
})();
