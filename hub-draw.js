(function(){
/* 🎨 Drawing games for the Pregame Hub (with a finger-friendly drawing pad):
   📞 Telephone (Gartic Phone-style, 3+): write → draw → describe → draw… then watch every chain fall apart.
   🎭 Draw & Fake (Drawful-style, 3+): draw a weird prompt, everyone writes fake titles, find the real one.
   Drawings are saved as small JPEGs. One page (whoever started, or anyone who takes over) runs the clock.
   Stored at rooms/<CODE>/hub/{gt,df}: lobby (p), state (s, a JSON string), and each player's entries on their own keys. */
const API=window.squadAPI;if(!API)return;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const hub=()=>(API.room()&&API.state().hub)||{};
const online=()=>API.room()?API.online():[];
const now=()=>API.now();
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const post=t=>{if(window.squadPost)window.squadPost(t,"🎮 Hub");};
const addScore=(u,id,g)=>{u["hub/score/"+id+"/"+g]=(((hub().score||{})[id]||{})[g]||0)+1;};
const parse=(v,d)=>{try{return v?JSON.parse(v):d;}catch(e){return d;}};
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\b(a|an|the)\b/g,"").replace(/\s+/g," ").trim();
const runner=(host,ids)=>online().includes(host)?host:(ids.filter(id=>online().includes(id)).sort()[0]);
const LABELS={gt:"📞 Telephone",df:"🎭 Draw & Fake"};
window.HUB_MORE_LABELS=Object.assign(window.HUB_MORE_LABELS||{},LABELS);

/* Weird things to draw (used by Draw & Fake, and as "give me an idea" in Telephone). */
const PROMPTS=["A cat filing its taxes","Grandma's secret fight club","The world's saddest birthday party","A shark at a job interview","Sleepwalking into a wedding","A haunted vending machine","Dinner with a ghost who hates you","A snowman on vacation in Florida","The last slice of pizza on Earth","A dog who just got promoted","Breaking up over text in person","Too many bees","A very confident potato","The moon's day off","A cowboy riding a shrimp","Getting stuck in a revolving door forever","A wizard who forgot his password","Spaghetti tornado","A toaster with anxiety","Two pigeons on a first date","An octopus doing everyone's homework","The gym on January 2nd","A dragon afraid of the dark","A pirate who gets seasick","Elevator small talk with a bear","Hide and seek champion of the world","A frog in a business suit","The tooth fairy's tax audit","A cactus that wants a hug","A burrito that knows too much","Running late to your own funeral","A ghost trying to use a smartphone","A horse at a drive-thru","When the WiFi goes out","An alien seeing a cat for the first time","A banana in witness protection","Grandpa's first video game","A vampire at the beach","The world's worst superhero","A goldfish planning an escape","A robot learning to dance","A sandwich that's too tall","Someone who stepped on a Lego","A cloud that rains spaghetti","A crab stuck in traffic","A chicken crossing the road (for real this time)","Professional nap champion","A bear stealing a picnic","A sock's journey through the dryer","Monday morning","A sloth delivering mail","The fridge at 3 a.m.","A lighthouse that's afraid of the ocean","An awkward hug","A raccoon running a restaurant","A unicorn with a mortgage","A penguin in the desert","Accidentally waving at a stranger","A mime stuck in a real box","A king who's bad at chess","Taking a selfie with a tornado","A duck in charge of a bank","A cat knocking over everything","A grumpy sun","A tiny house for a giant","The ice cream truck from hell","A detective who is a dog","Losing your phone while holding it","A spider who is great at knitting","A volcano with hiccups","A skeleton at the doctor","Pizza delivery to the moon","A cow that can fly but won't","The world's longest hot dog","A worm with a mustache","Getting caught singing in the car","A knight scared of horses","A baby running a meeting","A snail in a race car","A mushroom having a party","A dentist for sharks","Too many people in one canoe","A clown at a funeral","A tree that wants to be a boat","The bravest hamster","A bad first day at school","An astronaut who forgot something","A cheese that's going places","A wolf in grandma's pajamas","An angry teapot","Two left feet","Raining cats and dogs (literally)","A camel in a snowstorm","A lion at the barber","A fish riding a bicycle","The world's sleepiest guard dog","A tornado in a teacup","A villain's evil lair, but cozy"];

const css=document.createElement("style");css.textContent=`
.hd-mod{width:min(100%,640px)}
.hd-pad{margin:8px auto;max-width:480px}
.hd-pad canvas{display:block;width:100%;aspect-ratio:4/3;background:#fff;border-radius:12px;border:3px solid #8e7547;touch-action:none}
.hd-tools{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin-top:6px}
.hd-tools button{min-width:34px;height:34px;border-radius:9px;border:2px solid #45566d;background:#101c2c;color:#f0e6d2;font:800 .85rem system-ui;cursor:pointer;padding:0 6px}
.hd-tools button.on{border-color:#ffe08a;box-shadow:0 0 8px #ffe08a}
.hd-tools .sw{width:30px;min-width:30px;height:30px;border-radius:50%}
.hd-img{display:block;width:100%;max-width:480px;margin:8px auto;border-radius:12px;border:3px solid #8e7547;background:#fff}
.hd-text{font:900 1.2rem Georgia,serif;color:#ffe08a;margin:8px 0;padding:10px;border-radius:12px;background:#0b1421}
.hd-phase{font:900 1.1rem system-ui;color:#f0e6d2;margin:6px 0}
.hd-note{font:600 .82rem system-ui;color:#9fb0c4;margin:6px 0}
.hd-chain{display:grid;gap:8px;margin:8px 0;text-align:left}
.hd-step{padding:8px;border-radius:12px;background:#0b1421;border:1px solid #22344b}
.hd-step small{display:block;color:#9fb0c4;font:700 .74rem system-ui;margin-bottom:4px}
.hd-step .hd-img{margin:0;max-width:100%}
.hd-step b{font:800 1.05rem Georgia,serif;color:#f1d99a}
.hd-step.new{animation:hdIn .4s ease}
@keyframes hdIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.hd-opts{display:grid;gap:6px;margin:8px 0}
.hd-opts button{padding:10px;border-radius:12px;border:2px solid #45566d;background:#101c2c;color:#f0e6d2;font:800 .95rem system-ui;text-align:left;cursor:pointer}
.hd-opts button.on{border-color:#0ac8b9;box-shadow:0 0 10px #0ac8b9}
.hd-opts button:disabled{opacity:.5;cursor:default}
.hd-opts button.real{border-color:#4fd18b;background:#173a28}
.hd-opts small{display:block;color:#c9c2b0;font-weight:600;margin-top:2px}
.hd-win{font:900 1.3rem system-ui;color:#ffe08a;margin:8px 0}
`;document.head.appendChild(css);

/* ---------- ✏️ Drawing pad (one, reused) ---------- */
const COLORS=["#111111","#e84057","#ff9f1c","#ffd23f","#2e9e4f","#2f6fd6","#8e44ad","#8b5a2b","#f7b2c4","#ffffff"];
const SIZES=[[3,"•"],[7,"●"],[16,"⬤"]];
const pad=(function(){
 const el=document.createElement("div");el.className="hd-pad";
 el.innerHTML='<canvas width="480" height="360"></canvas><div class="hd-tools">'+COLORS.map(c=>'<button type="button" class="sw" data-pc="'+c+'" style="background:'+c+'" aria-label="color"></button>').join("")+
  SIZES.map(([w,l])=>'<button type="button" data-ps="'+w+'">'+l+'</button>').join("")+'<button type="button" data-pt="undo">↩ Undo</button><button type="button" data-pt="clear">🗑</button></div>';
 const cv=el.querySelector("canvas"),cx=cv.getContext("2d");
 let strokes=[],cur=null,color="#111111",size=7,key=null;
 const seg=(s)=>{cx.strokeStyle=s.c;cx.lineWidth=s.w;cx.lineCap="round";cx.lineJoin="round";cx.beginPath();s.p.forEach((pt,i)=>i?cx.lineTo(pt[0],pt[1]):cx.moveTo(pt[0],pt[1]));if(s.p.length===1)cx.lineTo(s.p[0][0]+.1,s.p[0][1]+.1);cx.stroke();};
 const redraw=()=>{cx.fillStyle="#fff";cx.fillRect(0,0,480,360);strokes.forEach(seg);};
 const tools=()=>{el.querySelectorAll("[data-pc]").forEach(b=>b.classList.toggle("on",b.dataset.pc===color));el.querySelectorAll("[data-ps]").forEach(b=>b.classList.toggle("on",+b.dataset.ps===size));};
 const pt=e=>{const r=cv.getBoundingClientRect();return [Math.round((e.clientX-r.left)*480/r.width),Math.round((e.clientY-r.top)*360/r.height)];};
 cv.addEventListener("pointerdown",e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);cur={c:color,w:color==="#ffffff"?Math.max(size,16):size,p:[pt(e)]};strokes.push(cur);seg(cur);});
 cv.addEventListener("pointermove",e=>{if(!cur)return;const p=pt(e),l=cur.p[cur.p.length-1];if(Math.abs(p[0]-l[0])+Math.abs(p[1]-l[1])<2)return;cur.p.push(p);
  cx.strokeStyle=cur.c;cx.lineWidth=cur.w;cx.lineCap="round";cx.beginPath();cx.moveTo(l[0],l[1]);cx.lineTo(p[0],p[1]);cx.stroke();});
 const up=()=>{cur=null;};cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
 el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.pc){color=b.dataset.pc;tools();}if(b.dataset.ps){size=+b.dataset.ps;if(color==="#ffffff")color="#111111";tools();}
  if(b.dataset.pt==="undo"){strokes.pop();redraw();}if(b.dataset.pt==="clear"&&strokes.length&&confirm("Clear your drawing?")){strokes=[];redraw();}});
 redraw();tools();
 return {el,use(k){if(k!==key){key=k;strokes=[];redraw();}},data:()=>cv.toDataURL("image/jpeg",.6),empty:()=>!strokes.length};
})();

/* ---------- Modal ---------- */
let ov=null,box=null,view=null,lastH="",ui={};
function close(){if(ov){ov.remove();ov=null;}view=null;lastH="";}
function open(v){
 if(!ov){ov=document.createElement("div");ov.className="mg-overlay";box=document.createElement("div");box.className="mg-card hd-mod";ov.appendChild(box);document.body.appendChild(ov);
  ov.addEventListener("click",e=>{if(e.target===ov)close();});}
 view=v;lastH="";ui={};render();
}
window.hubDrawView=()=>ov&&view?view.g:null;
function render(){
 if(!view||!box)return;
 const h=(view.g==="gt"?gtHtml:dfHtml)();
 if(h===lastH){tick();return;}
 const fe=document.activeElement;if(fe&&box.contains(fe)&&fe.tagName==="INPUT"&&fe.id&&h.includes('id="'+fe.id+'"')){tick();return;}
 const keep={};box.querySelectorAll("input,textarea").forEach(i=>{if(i.id)keep[i.id]=i.value;});
 const focus=document.activeElement&&box.contains(document.activeElement)?document.activeElement.id:null;
 const y=box.scrollTop;lastH=h;box.innerHTML=h;
 box.querySelectorAll("input,textarea").forEach(i=>{if(i.id&&keep[i.id]!=null)i.value=keep[i.id];});
 const slot=box.querySelector("#hdPadSlot");if(slot)slot.appendChild(pad.el);
 if(focus&&box.querySelector("#"+focus))box.querySelector("#"+focus).focus({preventScroll:true});
 box.scrollTop=y;tick();
}
function tick(){if(box)box.querySelectorAll("[data-until]").forEach(el=>{el.textContent=Math.max(0,Math.ceil((+el.dataset.until-now())/1000))+"s";});}
const closeBtn='<button class="btn secondary small" data-x type="button">Close</button>';
const kick=t=>'<div class="mg-kicker">'+t+'</div>';
const timer=u=>'<span class="hp-timer" data-until="'+u+'"></span>';
const lobbyList=ids=>'<div class="hp-players">'+ids.map(id=>'<span class="hp-pl'+(online().includes(id)?'':' out')+'">'+esc(nameOf(id))+'</span>').join("")+'</div>';
const lobbyRow=(g,ps,min)=>{const j=ps.includes(me());return '<div class="hp-row">'+(j?'<button class="btn small" data-'+g+'="start" type="button"'+(ps.length<min?' disabled':'')+'>▶ Start'+(ps.length<min?' (need '+min+')':'')+'</button><button class="btn secondary small" data-'+g+'="leave" type="button">Leave</button>':'<button class="btn small" data-'+g+'="join" type="button">✋ Join</button>')+closeBtn+'</div>';};
const img=src=>src?'<img class="hd-img" src="'+esc(src)+'" alt="drawing">':'<div class="hd-note">(no drawing)</div>';

/* ======================= 📞 Telephone ======================= */
const GT_MS={write:50000,draw:100000,desc:45000};
const gt=()=>hub().gt||{};
const gtS=()=>parse(gt().s,null);
function gtSave(s,extra){API.update(Object.assign({"hub/gt/s":JSON.stringify(s),"hub/gt/ts":API.TS},extra||{}));}
const gtKind=k=>k===0?"write":k%2?"draw":"desc";
const gtE=(c,k)=>(gt().e||{})[c+"_"+k];
const gtChainOf=(s,id,k)=>{const i=s.ps.indexOf(id),N=s.ps.length;return ((i-k)%N+N)%N;};
function gtStart(){
 const ps=shuffle(Object.keys(gt().p||{}).filter(id=>online().includes(id)));if(ps.length<3){API.toast("Telephone needs at least 3 players.");return;}
 gtSave({id:API.key(),ps,host:me(),k:0,phase:"play",until:now()+GT_MS.write},{"hub/gt/e":null});
 post("started Telephone 📞. Write something weird!");
}
function gtSubmit(auto){
 const s=gtS();if(!s||s.phase!=="play"||!s.ps.includes(me()))return;
 const c=gtChainOf(s,me(),s.k);if(gtE(c,s.k))return;
 const kind=gtKind(s.k);let v;
 if(kind==="draw"){if(!auto&&pad.empty()){API.toast("Draw something first!");return;}v={t:"img",v:pad.data()};}
 else{const t=String((box&&box.querySelector("#gtText")||{}).value||ui.text||"").trim();if(!t&&!auto){API.toast("Write something first!");return;}v={t:"text",v:t.slice(0,140)||"(ran out of time 😅)"};}
 ui.text="";API.write("hub/gt/e/"+c+"_"+s.k,Object.assign({by:me()},v));
}
function gtHost(){
 const s=gtS();if(!s||s.phase!=="play"||runner(s.host,s.ps)!==me())return;
 const N=s.ps.length,all=Array.from({length:N},(_,c)=>gtE(c,s.k)).every(Boolean);
 if(!all&&now()<s.until+4000)return;
 const u={};for(let c=0;c<N;c++)if(!gtE(c,s.k))u["hub/gt/e/"+c+"_"+s.k]={by:s.ps[(c+s.k)%N],t:"text",v:"(skipped)"};
 if(s.k+1>=N){s.phase="show";s.show={c:0,k:0};}else{s.k++;s.until=now()+GT_MS[gtKind(s.k)];}
 gtSave(s,u);
}
function gtHtml(){
 const s=gtS(),ps=Object.keys(gt().p||{});
 let h=kick("📞 Telephone · 3+ players");
 if(!s||s.phase==="done"){
  h+='<h2>'+(s?'That\'s a wrap! 📞':'Telephone')+'</h2><ol class="hp-how"><li>Everyone writes something weird.</li><li>It gets passed on: the next person <b>draws</b> it, the next <b>describes the drawing</b>, the next draws that…</li><li>At the end, watch every chain fall apart one step at a time.</li></ol>'+lobbyList(ps)+lobbyRow("gt",ps,3);
  return h;
 }
 const N=s.ps.length;
 if(s.phase==="show"){
  const {c,k}=s.show,owner=s.ps[c];
  h+='<div class="hd-phase">Chain '+(c+1)+'/'+N+': '+esc(nameOf(owner))+'\'s</div><div class="hd-chain">';
  for(let j=0;j<=k;j++){const e=gtE(c,j)||{};h+='<div class="hd-step'+(j===k?' new':'')+'"><small>'+esc(nameOf(e.by||"?"))+(j===0?' wrote':gtKind(j)==="draw"?' drew':' guessed')+'</small>'+(e.t==="img"?img(e.v):'<b>'+esc(e.v)+'</b>')+'</div>';}
  h+='</div><div class="hp-row">'+(s.ps.includes(me())?'<button class="btn small" data-gt="next" type="button">'+(k+1<N?'Next ▶':c+1<N?'Next chain ▶':'Finish')+'</button>':'')+closeBtn+'</div>';
  return h;
 }
 const kind=gtKind(s.k),inIt=s.ps.includes(me());
 const done=Array.from({length:N},(_,c)=>gtE(c,s.k)).filter(Boolean).length;
 h+='<div class="hd-phase">Step '+(s.k+1)+'/'+N+' · '+timer(s.until)+'</div>';
 if(!inIt)return h+'<p class="hd-note">👀 Watching. '+done+'/'+N+' done.</p><div class="hp-row">'+closeBtn+'</div>';
 const c=gtChainOf(s,me(),s.k),mine=gtE(c,s.k),prev=s.k?gtE(c,s.k-1):null;
 if(mine)return h+'<p class="hd-note">✅ Sent! Waiting for the others ('+done+'/'+N+')…</p><div class="hp-row">'+closeBtn+'</div>';
 if(kind==="write")h+='<p class="hd-note">Write something weird for someone to draw.</p><div class="hp-row"><input id="gtText" maxlength="140" placeholder="A raccoon running a restaurant"><button class="btn secondary small" data-gt="idea" type="button">🎲 Idea</button></div>';
 else if(kind==="draw"){pad.use(s.id+"_"+s.k);h+='<p class="hd-note">Draw this:</p><div class="hd-text">'+esc(prev&&prev.v)+'</div><div id="hdPadSlot"></div>';}
 else h+='<p class="hd-note">What is this a drawing of?</p>'+img(prev&&prev.v)+'<div class="hp-row"><input id="gtText" maxlength="140" placeholder="Describe the drawing"></div>';
 h+='<div class="hp-row"><button class="btn small" data-gt="send" type="button">✅ Done</button>'+closeBtn+'</div><p class="hd-note">'+done+'/'+N+' done</p>';
 return h;
}

/* ======================= 🎭 Draw & Fake ======================= */
const DF_MS={draw:100000,fake:50000,vote:30000,reveal:9000};
const df=()=>hub().df||{};
const dfS=()=>parse(df().s,null);
function dfSave(s,extra){API.update(Object.assign({"hub/df/s":JSON.stringify(s),"hub/df/ts":API.TS},extra||{}));}
function dfStart(){
 const ps=Object.keys(df().p||{}).filter(id=>online().includes(id));if(ps.length<3){API.toast("Draw & Fake needs at least 3 players.");return;}
 const pr=shuffle(PROMPTS),prompts={};ps.forEach((id,i)=>prompts[id]=pr[i]);
 dfSave({id:API.key(),ps,host:me(),prompts,phase:"draw",until:now()+DF_MS.draw,score:{}},{"hub/df/img":null,"hub/df/fake":null,"hub/df/vote":null});
 post("started Draw & Fake 🎭. Get drawing!");
}
const dfArtist=s=>s.order[s.i];
function dfHost(){
 const s=dfS();if(!s||s.phase==="done"||runner(s.host,s.ps)!==me())return;
 const imgs=df().img||{},fakes=df().fake||{},votes=df().vote||{},on=s.ps.filter(id=>online().includes(id));
 if(s.phase==="draw"){
  if(!(on.every(id=>imgs[id])||now()>s.until+4000))return;
  s.order=shuffle(s.ps.filter(id=>imgs[id]));if(!s.order.length){s.phase="done";return dfSave(s);}
  s.i=0;s.phase="fake";s.until=now()+DF_MS.fake;return dfSave(s,{"hub/df/fake":null,"hub/df/vote":null});
 }
 const art=dfArtist(s),others=s.ps.filter(id=>id!==art);
 if(s.phase==="fake"){
  if(!(others.filter(id=>online().includes(id)).every(id=>fakes[id])||now()>s.until+3000))return;
  const real=s.prompts[art],groups={};
  for(const id of others){const f=String(fakes[id]||"").trim();if(!f)continue;const k=norm(f);if(k===norm(real))continue;(groups[k]=groups[k]||{t:f,by:[]}).by.push(id);}
  s.opts=shuffle([{t:real,real:1,by:[]}].concat(Object.values(groups)));s.phase="vote";s.until=now()+DF_MS.vote;return dfSave(s,{"hub/df/vote":null});
 }
 if(s.phase==="vote"){
  const voters=others.filter(id=>online().includes(id));
  if(!(voters.every(id=>votes[id]!=null)||now()>s.until+2000))return;
  const pts={};const add=(id,n)=>{pts[id]=(pts[id]||0)+n;s.score[id]=(s.score[id]||0)+n;};
  for(const id of others){const v=votes[id];if(v==null||!s.opts[v])continue;const o=s.opts[v];if(o.real){add(id,2);add(art,1);}else o.by.forEach(b=>{if(b!==id)add(b,1);});}
  s.pts=pts;s.votes=votes;s.phase="reveal";s.until=now()+DF_MS.reveal;return dfSave(s);
 }
 if(s.phase==="reveal"&&now()>s.until){
  s.i++;s.opts=null;s.pts=null;s.votes=null;
  if(s.i>=s.order.length){s.phase="done";const best=Math.max(0,...Object.values(s.score));s.w=Object.keys(s.score).filter(id=>s.score[id]===best&&best>0);
   const u={};s.w.forEach(id=>addScore(u,id,"df"));if(s.w.length)post("🎭 Draw & Fake: "+s.w.map(nameOf).join(" & ")+" wins with "+best+" points");return dfSave(s,u);}
  s.phase="fake";s.until=now()+DF_MS.fake;dfSave(s,{"hub/df/fake":null,"hub/df/vote":null});
 }
}
function dfHtml(){
 const s=dfS(),ps=Object.keys(df().p||{});
 let h=kick("🎭 Draw & Fake · 3+ players");
 const board=s?'<div class="hp-score">'+s.ps.slice().sort((a,b)=>(s.score[b]||0)-(s.score[a]||0)).map(id=>'<span>'+esc(nameOf(id))+' <b>'+(s.score[id]||0)+'</b></span>').join(" · ")+'</div>':'';
 if(!s||s.phase==="done"){
  h+='<h2>'+(s&&s.w&&s.w.length?'🏆 '+s.w.map(id=>esc(nameOf(id))).join(" & ")+' wins!':'Draw & Fake')+'</h2>'+board+
   '<ol class="hp-how"><li>Everyone gets a secret weird prompt and draws it.</li><li>For each drawing, everyone else writes a <b>fake title</b>.</li><li>Then everyone picks which title is real. Right guess: +2 (and +1 to the artist). Fool someone with your fake: +1 each.</li></ol>'+lobbyList(ps)+lobbyRow("df",ps,3);
  return h;
 }
 const inIt=s.ps.includes(me()),imgs=df().img||{};
 if(s.phase==="draw"){
  const done=s.ps.filter(id=>imgs[id]).length;
  h+='<div class="hd-phase">✏️ Draw · '+timer(s.until)+'</div>';
  if(!inIt)return h+'<p class="hd-note">👀 Watching. '+done+'/'+s.ps.length+' done.</p><div class="hp-row">'+closeBtn+'</div>';
  if(imgs[me()])return h+'<p class="hd-note">✅ Sent! Waiting for the others ('+done+'/'+s.ps.length+')…</p><div class="hp-row">'+closeBtn+'</div>';
  pad.use(s.id+"_df");
  return h+'<p class="hd-note">Your secret prompt (don\'t say it out loud!):</p><div class="hd-text">'+esc(s.prompts[me()])+'</div><div id="hdPadSlot"></div><div class="hp-row"><button class="btn small" data-df="send" type="button">✅ Done</button>'+closeBtn+'</div>';
 }
 const art=dfArtist(s),mineArt=art===me(),fakes=df().fake||{},votes=df().vote||{};
 h+='<div class="hd-phase">Drawing '+(s.i+1)+'/'+s.order.length+' · by '+esc(nameOf(art))+(s.phase!=="reveal"?' · '+timer(s.until):'')+'</div>'+img(imgs[art]);
 if(s.phase==="fake"){
  if(mineArt)h+='<p class="hd-note">That\'s yours! Sit tight while everyone writes fake titles…</p>';
  else if(!inIt)h+='<p class="hd-note">👀 Everyone\'s writing fake titles…</p>';
  else if(fakes[me()])h+='<p class="hd-note">✅ Fake sent: <b>'+esc(fakes[me()])+'</b>. Waiting for the others…</p>';
  else h+='<p class="hd-note">Write a <b>fake title</b> that sounds like the real prompt.</p><div class="hp-row"><input id="dfFake" maxlength="80" placeholder="Your fake title"><button class="btn small" data-df="fake" type="button">Send</button></div>';
 }else if(s.phase==="vote"){
  const can=inIt&&!mineArt&&votes[me()]==null;
  h+='<p class="hd-note">'+(mineArt?'Everyone\'s guessing which one is real…':can?'Which one is the real prompt?':'Waiting for votes…')+'</p><div class="hd-opts">'+
   s.opts.map((o,i)=>'<button type="button" data-dfv="'+i+'" class="'+(votes[me()]===i?'on':'')+'"'+(!can||o.by.includes(me())?' disabled':'')+'>'+esc(o.t)+(o.by.includes(me())?'<small>(yours)</small>':'')+'</button>').join("")+'</div>';
 }else{
  const V=s.votes||{};
  h+='<div class="hd-opts">'+s.opts.map((o,i)=>{const who=Object.keys(V).filter(id=>V[id]===i).map(nameOf);
   return '<button type="button" disabled class="'+(o.real?'real':'')+'" style="opacity:1">'+(o.real?'✅ ':'')+esc(o.t)+'<small>'+(o.real?'The real one':'Fake by '+o.by.map(nameOf).join(" & "))+(who.length?' · picked by '+esc(who.join(", ")):'')+'</small></button>';}).join("")+'</div>'+
   '<p class="hd-note">'+Object.entries(s.pts||{}).map(([id,p])=>esc(nameOf(id))+' +'+p).join(" · ")+'</p>';
 }
 return h+board+'<div class="hp-row">'+closeBtn+'</div>';
}

/* ---------- Clicks ---------- */
document.addEventListener("click",e=>{
 const t=e.target.closest("[data-draw],[data-x],[data-gt],[data-df],[data-dfv]");if(!t)return;
 if(t.dataset.draw){if(!API.room()){API.toast("Join a room first to play with friends.");return;}return open({g:t.dataset.draw});}
 if(!box||!box.contains(t))return;
 if(t.hasAttribute("data-x")){close();return;}
 const g=t.dataset.gt;
 if(g==="join")API.write("hub/gt/p/"+me(),API.TS);
 if(g==="leave")API.remove("hub/gt/p/"+me());
 if(g==="start")gtStart();
 if(g==="idea"){const i=box.querySelector("#gtText");if(i)i.value=PROMPTS[Math.floor(Math.random()*PROMPTS.length)];}
 if(g==="send")gtSubmit(false);
 if(g==="next"){const s=gtS();if(!s||s.phase!=="show")return;const N=s.ps.length;
  if(s.show.k+1<N)s.show.k++;else if(s.show.c+1<N)s.show={c:s.show.c+1,k:0};else{s.phase="done";post("finished a game of Telephone 📞");}gtSave(s);}
 const d=t.dataset.df;
 if(d==="join")API.write("hub/df/p/"+me(),API.TS);
 if(d==="leave")API.remove("hub/df/p/"+me());
 if(d==="start")dfStart();
 if(d==="send"){if(pad.empty()){API.toast("Draw something first!");return;}API.write("hub/df/img/"+me(),pad.data());}
 if(d==="fake"){const s=dfS(),v=String((box.querySelector("#dfFake")||{}).value||"").trim();if(!s||!v)return;
  if(norm(v)===norm(s.prompts[dfArtist(s)])){API.toast("Ha, that's the real one! Write a fake.",4000);return;}API.write("hub/df/fake/"+me(),v.slice(0,80));}
 if(t.dataset.dfv!=null){const s=dfS();if(s&&s.phase==="vote"&&dfArtist(s)!==me())API.write("hub/df/vote/"+me(),+t.dataset.dfv);}
});
document.addEventListener("keydown",e=>{if(e.key!=="Enter"||!box||!box.contains(e.target))return;
 if(e.target.id==="gtText")box.querySelector('[data-gt="send"]').click();if(e.target.id==="dfFake")box.querySelector('[data-df="fake"]').click();});
/* Out of time: send what you have (your drawing so far, or your text). */
function autoSend(){
 const s=gtS();if(s&&s.phase==="play"&&s.ps.includes(me())&&now()>s.until-400&&!gtE(gtChainOf(s,me(),s.k),s.k))gtSubmit(true);
 const d=dfS();if(d&&d.phase==="draw"&&d.ps.includes(me())&&now()>d.until-400&&!(df().img||{})[me()])API.write("hub/df/img/"+me(),pad.data());
}

/* ---------- Hub cards ---------- */
const an=id=>window.hubAwayName?window.hubAwayName(id):esc(nameOf(id));
const card=(g,title,desc,ps,status)=>'<div class="hub-card"><h3>'+title+'</h3><p>'+desc+'</p><div class="hub-row"><span>'+(status||(ps.length?ps.map(an).join(", "):'Nobody yet'))+'</span><button class="btn small" data-draw="'+g+'" type="button">Open</button></div></div>';
function cardsHtml(){
 const G=gtS(),D=dfS();
 return card("gt","📞 Telephone","Gartic Phone-style: write, draw, describe, draw… then watch every chain fall apart. 3+ players.",Object.keys(gt().p||{}),G&&G.phase!=="done"?(G.phase==="show"?'Showing the chains':'Step '+(G.k+1)+'/'+G.ps.length):null)+
  card("df","🎭 Draw & Fake","Drawful-style: draw a weird prompt, everyone writes fake titles, spot the real one. 3+ players.",Object.keys(df().p||{}),D&&D.phase!=="done"?(D.phase==="draw"?'Drawing…':'Drawing '+(D.i+1)+'/'+D.order.length):null);
}
function activities(id,at,btn){
 const out=[];
 const G=gtS();if(G&&G.phase!=="done"&&G.ps.includes(id))out.push({here:at("gt"),t:LABELS.gt,s:G.phase==="show"?'showing the chains':gtKind(G.k)==="draw"?'drawing':'writing',b:btn('data-draw="gt"','Open',1)});
 const D=dfS();if(D&&D.phase!=="done"&&D.ps.includes(id))out.push({here:at("df"),t:LABELS.df,s:D.phase==="draw"?'drawing':D.phase,b:btn('data-draw="df"','Open',1)});
 return out;
}
const pinged={};
function pings(){
 const cur=window.hubDrawView&&window.hubDrawView();
 const G=gtS();if(G&&G.phase==="play"&&G.ps.includes(me())&&cur!=="gt"&&!gtE(gtChainOf(G,me(),G.k),G.k)){const k="gt"+G.id+G.k;if(!pinged[k]){pinged[k]=1;API.toast("📞 Your turn in Telephone ("+(gtKind(G.k)==="draw"?"draw":"write")+").",5000);}}
 const D=dfS();if(D&&D.ps.includes(me())&&cur!=="df"){const k="df"+D.id+D.phase+(D.i||0);
  if((D.phase==="draw"&&!(df().img||{})[me()])||(D.phase==="fake"&&dfArtist(D)!==me()&&!(df().fake||{})[me()])){if(!pinged[k]){pinged[k]=1;API.toast("🎭 Your move in Draw & Fake.",5000);}}}
}
API.onChange(()=>{gtHost();dfHost();render();pings();});
setInterval(()=>{gtHost();dfHost();autoSend();if(view)render();},500);
window.hubDraw={cardsHtml,open,close,activities,_gt:gtS,_df:dfS,_pad:pad};
if(window.hubRedraw)window.hubRedraw();
})();
