(function(){
/* 🔤 Word & bluff games for the Pregame Hub:
   🕵️ Spyfall (3+): everyone knows the location except the spy. Ask questions, find the spy, or (as the spy) guess where you are.
   💣 Bomb Party (2+, like JKLM): type a word containing the letters on the bomb before it blows up. Use every letter for a bonus life.
   🤝 Just One (3+, team game): give one-word clues to the guesser; matching clues cancel out.
   Bomb Party checks words against words.txt (about 275,000 English words, from the MIT-licensed
   an-array-of-english-words package), loaded only when someone opens it.
   Stored at rooms/<CODE>/hub/{sf,bp,jo}: lobby (p), state (s, a JSON string), and per-player votes/clues on their own keys. */
const API=window.squadAPI;if(!API)return;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const hub=()=>(API.room()&&API.state().hub)||{};
const online=()=>API.room()?API.online():[];
const now=()=>API.now();
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const post=t=>{if(window.squadPost)window.squadPost(t,"🎮 Hub");};
const addScore=(u,id,g)=>{u["hub/score/"+id+"/"+g]=(((hub().score||{})[id]||{})[g]||0)+1;};
const parse=(v,d)=>{try{return v?JSON.parse(v):d;}catch(e){return d;}};
const runner=(host,ids)=>online().includes(host)?host:(ids.filter(id=>online().includes(id)).sort()[0]);
const LABELS={sf:"🕵️ Spyfall",bp:"💣 Bomb Party",jo:"🤝 Just One"};
window.HUB_MORE_LABELS=Object.assign(window.HUB_MORE_LABELS||{},LABELS);

const css=document.createElement("style");css.textContent=`
.hw-mod{width:min(100%,640px)}
.hw-phase{font:900 1.1rem system-ui;color:#f0e6d2;margin:6px 0}
.hw-note{font:600 .82rem system-ui;color:#9fb0c4;margin:6px 0}
.hw-win{font:900 1.3rem system-ui;color:#ffe08a;margin:8px 0}
.hw-card{margin:8px 0;padding:12px;border-radius:14px;border:3px solid #3a8dff;background:linear-gradient(160deg,#0d2340,#081120);text-align:center}
.hw-card.spy{border-color:#e84057;background:linear-gradient(160deg,#4a0f1c,#1a0810)}
.hw-card b{display:block;font:900 1.35rem system-ui;color:#f0e6d2}
.hw-card small{display:block;color:#c9c2b0;font:700 .88rem system-ui;margin-top:3px}
.hw-card.hid{border-color:#45566d;background:#0b1421}.hw-card.hid b,.hw-card.hid small{display:none}
.hw-locs{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:4px;margin:8px 0}
.hw-locs button{padding:7px 5px;border-radius:9px;border:1px solid #45566d;background:#101c2c;color:#c9c2b0;font:700 .74rem system-ui;cursor:pointer}
.hw-locs button.x{opacity:.35;text-decoration:line-through}
.hw-pick{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px;margin:8px 0}
.hw-pick button{padding:10px 6px;border-radius:12px;border:2px solid #45566d;background:#101c2c;color:#f0e6d2;font:800 .9rem system-ui;cursor:pointer}
.hw-pick button.on{border-color:#0ac8b9;box-shadow:0 0 10px #0ac8b9}
.hw-pick button:disabled{opacity:.45}
.hw-acc{padding:10px;border-radius:12px;background:#2a0d14;border:2px solid #e84057;color:#fff;font:800 .95rem system-ui;margin:8px 0}
/* Bomb */
.bp-bomb{position:relative;width:150px;height:150px;margin:6px auto;border-radius:50%;background:radial-gradient(circle at 35% 35%,#4a5568,#111);display:grid;place-items:center;box-shadow:0 6px 20px #000}
.bp-bomb::before{content:"";position:absolute;top:-16px;right:26px;width:8px;height:28px;background:#b9ad92;border-radius:4px;transform:rotate(30deg)}
.bp-bomb b{font:900 2.2rem system-ui;color:#ffe08a;letter-spacing:.06em;text-transform:uppercase}
.bp-bomb.tick{animation:bpTick 1s infinite}.bp-bomb.fast{animation:bpTick .45s infinite}
.bp-bomb.boom{background:radial-gradient(circle,#ffe08a,#ff6b2c 45%,#5a1220);animation:none}
@keyframes bpTick{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
.bp-pl{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 8px;border-radius:10px;background:#0b1421;margin:4px 0;text-align:left}
.bp-pl.turn{outline:2px solid #ffe08a}.bp-pl.out{opacity:.4}
.bp-pl b{color:#f0e6d2}.bp-pl small{color:#9fb0c4;font:700 .8rem system-ui}
.bp-ty{font:800 1.1rem ui-monospace,monospace;color:#e9f3ff;min-height:1.4em;text-transform:lowercase}
.bp-ty i{color:#ffe08a;font-style:normal}
.bp-in{width:100%;max-width:320px;padding:12px;border-radius:12px;border:2px solid #ffe08a;background:#0b1421;color:#fff;font:800 1.2rem system-ui;text-align:center;text-transform:lowercase}
.bp-in.bad{animation:bpShake .3s;border-color:#e84057}
@keyframes bpShake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.bp-abc{display:flex;flex-wrap:wrap;gap:2px;justify-content:center;margin:6px 0}
.bp-abc span{width:20px;height:22px;border-radius:5px;background:#101c2c;color:#45566d;font:800 .72rem system-ui;display:grid;place-items:center;text-transform:uppercase}
.bp-abc span.on{background:#2a2212;color:#ffe08a}
/* Just One */
.jo-word{font:900 1.6rem Georgia,serif;color:#ffe08a;margin:8px 0}
.jo-clues{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0}
.jo-clues span{padding:8px 12px;border-radius:10px;background:#f0e6d2;color:#1a1206;font:900 1rem system-ui}
.jo-clues span.x{background:#2a0d14;color:#ff8a8a;text-decoration:line-through}
.jo-clues small{display:block;font:700 .66rem system-ui;color:#6f5a3a}
.jo-score{font:900 1rem system-ui;color:#4fd18b}
`;document.head.appendChild(css);

/* ---------- Modal ---------- */
let ov=null,box=null,dyn=null,stat=null,foot=null,view=null,lastH="",ui={};
function close(){if(ov){ov.remove();ov=null;}view=null;lastH="";}
/* Bomb Party's typing box lives outside the part that redraws, so the phone keyboard never closes mid-word. */
const bpBox=document.createElement("div");bpBox.innerHTML='<div class="hp-row"><input id="bpIn" class="bp-in" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="30"></div><p class="hw-note" id="bpMsg">Press Enter to send</p>';
const bpIn=bpBox.querySelector("input"),bpMsg=bpBox.querySelector("#bpMsg");
function open(v){
 if(!ov){ov=document.createElement("div");ov.className="mg-overlay";box=document.createElement("div");box.className="mg-card hw-mod";
  dyn=document.createElement("div");stat=document.createElement("div");foot=document.createElement("div");box.append(dyn,stat,foot);ov.appendChild(box);document.body.appendChild(ov);
  ov.addEventListener("click",e=>{if(e.target===ov)close();});}
 view=v;lastH="";ui={};if(v.g==="bp")loadDict();render();
}
window.hubWordsView=()=>ov&&view?view.g:null;
function render(){
 if(!view||!box)return;
 const h=({sf:sfHtml,bp:bpHtml,jo:joHtml}[view.g])();
 /* Bomb Party input: shown only on your turn. */
 const S=view.g==="bp"?bpS():null,myTurn=!!(S&&S.phase==="play"&&S.turn===me());
 if(myTurn&&bpBox.parentNode!==stat){stat.appendChild(bpBox);bpIn.value="";bpMsg.textContent="Press Enter to send";}
 if(!myTurn&&bpBox.parentNode)bpBox.remove();
 if(myTurn){bpIn.placeholder="Word with "+S.prompt.toUpperCase();}
 if(h===lastH){tick();return;}
 /* Typing in a box that's still there after the update? Hold the update so the keyboard stays open. */
 const fe=document.activeElement;if(fe&&dyn.contains(fe)&&fe.tagName==="INPUT"&&fe.id&&h.includes('id="'+fe.id+'"')){tick();return;}
 const keep={};dyn.querySelectorAll("input").forEach(i=>{if(i.id)keep[i.id]=i.value;});
 const parts=h.split("<!--foot-->");
 const y=box.scrollTop;lastH=h;dyn.innerHTML=parts[0];foot.innerHTML=parts[1]||"";
 dyn.querySelectorAll("input").forEach(i=>{if(i.id&&keep[i.id]!=null)i.value=keep[i.id];});
 box.scrollTop=y;tick();
}
function tick(){if(box)box.querySelectorAll("[data-until]").forEach(el=>{const s=Math.max(0,Math.ceil((+el.dataset.until-now())/1000));el.textContent=s>=60?Math.floor(s/60)+":"+String(s%60).padStart(2,"0"):s+"s";});}
const closeBtn='<button class="btn secondary small" data-x type="button">Close</button>';
const kick=t=>'<div class="mg-kicker">'+t+'</div>';
const timer=u=>'<span class="hp-timer" data-until="'+u+'"></span>';
const lobbyList=ids=>'<div class="hp-players">'+ids.map(id=>'<span class="hp-pl'+(online().includes(id)?'':' out')+'">'+esc(nameOf(id))+'</span>').join("")+'</div>';
const lobbyRow=(g,ps,min)=>{const j=ps.includes(me());return '<div class="hp-row">'+(j?'<button class="btn small" data-'+g+'="start" type="button"'+(ps.length<min?' disabled':'')+'>▶ Start'+(ps.length<min?' (need '+min+')':'')+'</button><button class="btn secondary small" data-'+g+'="leave" type="button">Leave</button>':'<button class="btn small" data-'+g+'="join" type="button">✋ Join</button>')+closeBtn+'</div>';};
const board=s=>s?'<div class="hp-score">'+s.ps.slice().sort((a,b)=>((s.score||{})[b]||0)-((s.score||{})[a]||0)).map(id=>'<span>'+esc(nameOf(id))+' <b>'+((s.score||{})[id]||0)+'</b></span>').join(" · ")+'</div>':'';

/* ======================= 🕵️ Spyfall ======================= */
const LOCS=[["✈️ Airplane","Pilot","Flight attendant","Middle-seat passenger","Air marshal","Parent with a crying baby"],["🏥 Hospital","Surgeon","Nurse","Patient","Visitor","Janitor"],
 ["🎰 Casino","Dealer","High roller","Bouncer","Card counter","Cocktail server"],["🎬 Movie theater","Ticket taker","Popcorn seller","Couple on a date","Projectionist","Person on their phone"],
 ["🏖️ Beach","Lifeguard","Surfer","Sunburned tourist","Ice cream seller","Seagull feeder"],["🏫 High school","Teacher","Principal","Student","Lunch lady","Substitute teacher"],
 ["🏴‍☠️ Pirate ship","Captain","Cook","Prisoner","Parrot keeper","Deckhand"],["🚀 Space station","Commander","Engineer","Scientist","Space tourist","Alien in disguise"],
 ["🏦 Bank","Teller","Manager","Robber","Customer","Security guard"],["🍽️ Fancy restaurant","Chef","Waiter","Food critic","Dishwasher","Couple getting engaged"],
 ["🛒 Supermarket","Cashier","Shopper","Stock clerk","Manager","Kid in the cart"],["🦁 Zoo","Zookeeper","Tourist","Vet","Lost kid","Gift shop worker"],
 ["🚓 Police station","Detective","Officer","Suspect","Lawyer","Reporter"],["💒 Wedding","Bride","Groom","Best man","DJ","Uninvited guest"],
 ["🏋️ Gym","Personal trainer","Bodybuilder","First-timer","Front desk","Mirror selfie guy"],["👻 Haunted house","Ghost","Ghost hunter","Scared teenager","Tour guide","Caretaker"],
 ["🌊 Submarine","Captain","Sonar operator","Cook","Engineer","Stowaway"],["⛷️ Ski resort","Ski instructor","Snowboarder","Injured skier","Bartender","Lift operator"],
 ["🎪 Circus","Clown","Acrobat","Lion tamer","Ringmaster","Magician"],["🎸 Rock concert","Lead singer","Drummer","Roadie","Superfan","Security"],
 ["🚆 Train","Conductor","Passenger","Ticket inspector","Snack cart attendant","Guy asleep on your shoulder"],["🪖 Military base","General","Soldier","Cook","Medic","Spy (a different one)"],
 ["🏨 Hotel","Receptionist","Bellhop","Housekeeper","Guest","Room service"],["🎢 Theme park","Ride operator","Screaming kid","Mascot","Tired parent","Cotton candy seller"],
 ["📚 Library","Librarian","Student cramming","Author","Someone asleep","Loud talker"],["🚜 Farm","Farmer","Farmhand","Vet","Tractor driver","City cousin visiting"],
 ["⚖️ Courtroom","Judge","Lawyer","Defendant","Juror","Witness"],["💈 Barbershop","Barber","Customer","Local gossip","Kid with gum in hair","Shampoo person"],
 ["🎓 Graduation","Graduate","Proud parent","Dean","Speaker","Person who barely passed"],["🏟️ Football stadium","Quarterback","Referee","Hot dog seller","Mascot","Fan with face paint"],
 ["🐉 Baron pit (Summoner's Rift)","Jungler","ADC","Support","Baron Nashor","Shaco about to steal it"],["🍄 Bandle City","Yordle mayor","Teemo","Tristana","Visiting giant","Mushroom farmer"],
 ["⚓ Bilgewater docks","Gangplank","Miss Fortune","Fisherman","Smuggler","Sea monster"],["⚙️ Piltover academy","Professor","Inventor","Enforcer","Student","Zaunite sneaking in"]];
const SF_MS=8*60000,FINAL_MS=60000;
const sf=()=>hub().sf||{};
const sfS=()=>parse(sf().s,null);
function sfSave(s,extra){API.update(Object.assign({"hub/sf/s":JSON.stringify(s),"hub/sf/ts":API.TS},extra||{}));}
function sfStart(){
 const ps=shuffle(Object.keys(sf().p||{}).filter(id=>online().includes(id)));if(ps.length<3){API.toast("Spyfall needs at least 3 players.");return;}
 const loc=Math.floor(Math.random()*LOCS.length),spy=pick(ps),roles={},rs=shuffle(LOCS[loc].slice(1));
 ps.filter(id=>id!==spy).forEach((id,i)=>roles[id]=rs[i%rs.length]);
 sfSave({id:API.key(),ps,host:me(),loc,spy,roles,first:pick(ps),until:now()+SF_MS,phase:"play",acc:null,used:{}},{"hub/sf/av":null,"hub/sf/fv":null});
 post("started Spyfall 🕵️. One of you is the spy…");
}
function sfEnd(s,w,how){
 s.phase="done";s.w=w;s.how=how;const u={};
 if(w==="spy")addScore(u,s.spy,"sf");else s.ps.filter(id=>id!==s.spy).forEach(id=>addScore(u,id,"sf"));
 post("🕵️ Spyfall: "+(w==="spy"?nameOf(s.spy)+" the spy wins!":"the spy ("+nameOf(s.spy)+") was caught!"));sfSave(s,u);
}
function sfHost(){
 const s=sfS();if(!s||s.phase==="done"||runner(s.host,s.ps)!==me())return;
 if(s.phase==="play"&&s.acc){
  const av=sf().av||{},voters=s.ps.filter(id=>id!==s.acc.on&&online().includes(id));
  if(voters.some(id=>av[id]===false)){s.acc=null;return sfSave(s,{"hub/sf/av":null});}
  if(voters.every(id=>av[id]===true))return sfEnd(s,s.acc.on===s.spy?"town":"spy",s.acc.on===s.spy?"The group voted out the spy.":"The group voted out "+nameOf(s.acc.on)+", who wasn't the spy!");
 }
 if(s.phase==="play"&&now()>s.until){s.phase="final";s.until=now()+FINAL_MS;s.acc=null;return sfSave(s,{"hub/sf/av":null,"hub/sf/fv":null});}
 if(s.phase==="final"){
  const fv=sf().fv||{},voters=s.ps.filter(id=>online().includes(id));
  if(voters.every(id=>fv[id])||now()>s.until){const t={};Object.values(fv).forEach(v=>t[v]=(t[v]||0)+1);const top=Object.entries(t).sort((a,b)=>b[1]-a[1]);
   const caught=top.length&&top[0][0]===s.spy&&!(top[1]&&top[1][1]===top[0][1]);
   sfEnd(s,caught?"town":"spy",caught?"Time ran out, but the final vote caught the spy.":"Time ran out and the spy slipped away.");}
 }
}
function sfHtml(){
 const s=sfS(),ps=Object.keys(sf().p||{});
 let h=kick("🕵️ Spyfall · 3+ players · talk in voice");
 if(!s||s.phase==="done"){
  if(s&&s.w)h+='<div class="hw-win">'+(s.w==="spy"?'🕵️ '+esc(nameOf(s.spy))+' the spy wins!':'🎉 The spy was caught!')+'</div><p class="hw-note">'+esc(s.how||"")+' The spy was <b>'+esc(nameOf(s.spy))+'</b>. Location: <b>'+esc(LOCS[s.loc][0])+'</b>.</p>';
  else h+='<h2>Spyfall</h2>';
  h+='<ol class="hp-how"><li>Everyone gets the same <b>location</b> and a role, except one secret <b>🕵️ spy</b> who gets nothing.</li><li>Take turns asking each other questions out loud ("How often do you come here?"). Answers should prove you know the place without giving it away.</li><li>Think someone is the spy? <b>Accuse</b> them. If everyone else agrees, they\'re revealed.</li><li>The spy wins by guessing the location, by not getting caught before time runs out (8 min), or if the group accuses the wrong person.</li></ol>'+lobbyList(ps)+lobbyRow("sf",ps,3);
  return h;
 }
 const inIt=s.ps.includes(me()),spy=s.spy===me(),L=LOCS[s.loc];
 if(inIt)h+='<div class="hw-card'+(spy?' spy':'')+(ui.hide?' hid':'')+'"><b>'+(spy?'🕵️ You are the SPY':esc(L[0]))+'</b><small>'+(spy?'Figure out the location from the questions. Blend in.':'Your role: '+esc(s.roles[me()]))+'</small>'+
  '<div class="hp-row"><button class="btn secondary small" data-sf="hide" type="button">'+(ui.hide?'👁 Show':'🙈 Hide')+'</button></div></div>';
 h+='<div class="hw-phase">'+(s.phase==="final"?'⏰ Time\'s up! Final vote · ':'⏳ ')+timer(s.until)+'</div>';
 if(s.phase==="play")h+='<p class="hw-note">🎤 '+esc(nameOf(s.first))+' asks the first question. Then whoever answered asks next.</p>';
 if(s.phase==="play"&&s.acc){const av=sf().av||{};
  h+='<div class="hw-acc">⚠️ '+esc(nameOf(s.acc.by))+' accuses <b>'+esc(nameOf(s.acc.on))+'</b>! Everyone else has to agree.<br><small>'+s.ps.filter(id=>id!==s.acc.on).map(id=>esc(nameOf(id))+(av[id]===true?' ✅':av[id]===false?' ❌':' …')).join(" · ")+'</small></div>';
  if(inIt&&me()!==s.acc.on&&av[me()]==null)h+='<div class="hp-row"><button class="btn small" data-sfav="1" type="button">✅ Agree</button><button class="btn secondary small" data-sfav="0" type="button">❌ Not sure</button></div>';
 }else if(s.phase==="play"&&inIt){
  if(!(s.used||{})[me()])h+='<p class="hw-note">Accuse someone (once per game):</p><div class="hw-pick">'+s.ps.filter(id=>id!==me()).map(id=>'<button type="button" data-sfacc="'+id+'">'+esc(nameOf(id))+'</button>').join("")+'</div>';
  else h+='<p class="hw-note">You\'ve used your accusation.</p>';
 }
 if(s.phase==="final"&&inIt){const fv=sf().fv||{};h+='<p class="hw-note">Who is the spy? Majority wins.</p><div class="hw-pick">'+s.ps.filter(id=>id!==me()).map(id=>'<button type="button" data-sffv="'+id+'" class="'+(fv[me()]===id?'on':'')+'">'+esc(nameOf(id))+'</button>').join("")+'</div>';}
 h+='<p class="hw-note">'+(spy?'🕵️ Know where you are? Tap it to guess (one shot, ends the game):':'All possible locations (tap to cross off):')+'</p><div class="hw-locs">'+LOCS.map((l,i)=>'<button type="button" data-sfloc="'+i+'" class="'+((ui.x||{})[i]?'x':'')+'">'+esc(l[0])+'</button>').join("")+'</div>';
 h+='<div class="hp-row"><button class="btn secondary small" data-sf="end" type="button">End game</button>'+closeBtn+'</div>';
 return h;
}

/* ======================= 💣 Bomb Party ======================= */
const BP={"e":["ab","abl","ac","ad","ag","ai","al","ali","all","am","an","and","ant","ap","ar","ari","as","ast","at","ate","ati","ato","au","av","ba","be","bi","bl","ble","bo","br","bu","ca","cal","cat","ce","ch","che","chi","ci","ck","cl","co","con","cr","ct","cti","cu","da","de","der","di","dis","do","dr","ds","ea","ec","ect","ed","ee","ef","eg","ei","el","ell","em","en","ene","ent","eo","ep","er","era","ere","eri","ers","es","ess","est","et","ex","fa","fe","ff","fi","fl","fo","fu","ga","ge","gi","gl","go","gr","gra","gs","gu","ha","he","her","hi","ho","hy","ia","ib","ic","ica","id","ie","ier","ies","if","ig","il","ili","ill","im","in","ina","ine","ing","ins","int","io","ion","ip","ir","is","ise","ish","ism","ist","it","ite","iti","iv","ive","iz","ize","ke","ki","ks","la","lat","le","les","li","lin","lis","lit","ll","lly","lo","log","ls","lt","lu","ly","ma","man","mat","mb","me","men","met","mi","min","mis","mm","mo","mp","ms","mu","na","nc","nce","nd","nde","ne","nes","ng","ngs","ni","nis","nn","no","ns","nt","nte","nti","oa","ob","oc","od","og","oi","ol","olo","om","ome","on","ona","one","oni","ons","oo","op","or","ori","os","ot","ou","ous","out","ov","ove","ow","pa","pe","per","ph","pi","pl","po","pp","pr","pre","pro","ps","pt","pu","qu","ra","ran","rat","rc","rd","re","rea","red","res","ri","ric","rie","rin","ris","rm","rn","ro","rr","rs","rt","ru","ry","sa","sc","se","ses","sh","si","sin","sl","sm","so","sp","ss","sse","st","sta","ste","sti","str","sts","su","ta","te","ted","ter","tes","th","the","ti","tic","tie","tin","tio","tis","tiv","to","tor","tr","tra","tri","tro","ts","tt","tu","ty","ua","ub","uc","ue","ui","ul","um","un","up","ur","us","ut","va","ve","ver","vi","wa","we","wi","wo","ys","ze"],"m":["abi","abo","acc","ace","ach","aci","ack","act","ade","adi","ae","af","aff","age","agg","agi","ah","ail","ain","air","ak","ake","ala","ale","alo","als","alt","ama","amb","ame","ami","amm","amo","amp","ana","anc","ane","ang","ani","ank","ann","ano","ans","ape","aph","apo","app","ara","arb","arc","ard","are","arg","ark","arm","aro","arr","ars","art","ary","ase","ash","asi","ass","ata","ath","atr","att","atu","aut","ave","avi","aw","ax","ay","az","bac","bal","ban","bar","bas","bat","bb","bed","bel","ber","bes","bil","bin","bio","bit","bla","bli","bly","bra","bre","bri","bro","bs","bul","bur","can","cap","car","cas","cc","cel","cen","cep","cer","ces","cha","cho","chr","cia","cie","cin","cis","cit","cke","cki","cks","cla","cle","cli","clo","col","com","cop","cor","cos","cou","cra","cre","cri","cro","cs","cte","cto","cul","cur","cy","dal","dd","dec","ded","def","del","dem","den","des","dg","dge","dia","dic","die","din","dio","dit","dl","dle","dn","dne","dom","dra","dri","dro","du","duc","dy","ead","eal","ean","ear","eas","eat","eb","eca","ech","eci","eco","ede","edi","edn","eed","een","eer","ees","ega","eh","ein","ela","ele","eli","elo","els","ely","ema","emb","eme","emi","emo","emp","ena","enc","end","eni","eno","ens","eph","epi","ept","eq","equ","erb","erc","erf","erg","erl","erm","ern","ero","erp","err","ert","erv","ery","esc","ese","esi","eta","ete","eth","eti","eto","etr","ets","ett","eu","eur","ev","eve","evi","ew","exp","ext","ey","fer","ffe","ffi","fic","fie","fin","fla","fle","flo","for","fr","fra","ft","ful","fy","gal","gan","gar","gat","ged","gen","ger","ges","gg","gge","gh","ght","gic","gie","gin","gis","gle","gly","gn","gne","gon","gre","gro","gy","hal","han","har","hea","hed","hee","hel","hem","hen","hes","het","hic","hie","hil","hin","hip","his","hl","hm","hn","hol","hom","hon","hoo","hor","hot","hou","hr","hro","hs","ht","hu","hyd","hyp","ial","ian","ias","iat","ibl","ice","ich","ici","ick","ico","icr","ics","ict","icu","ida","ide","idi","ids","ied","ien","ifi","igh","ign","ik","ike","ila","ile","ily","ima","ime","imi","imm","imp","inc","ind","inf","ini","ink","ino","iol","iou","ips","ire","iri","isa","isc","isi","iso","isp","iss","ita","ith","ito","itt","itu","ity","iu","ium","iva","ivi","iza","izi","ja","je","jo","ju","ka","ked","ker","kie","kin","kl","kn","ko","lab","lac","lam","lan","lar","las","lc","ld","lea","lec","led","leg","lem","len","ler","let","lf","lia","lic","lie","lig","lik","lim","lio","liz","lk","lla","lle","lli","llo","lls","lm","ln","lne","loc","lon","lop","lor","los","lot","lou","low","lp","lti","lum","lus","lut","lv","mac","mal","mar","mas","med","mel","mer","mes","mic","mie","mil","mit","mme","mon","mor","mot","mou","mpa","mpe","mpl","mpo","mul","my","nal","nan","nar","nas","nat","nb","nch","nci","nco","nda","ndi","ndo","nds","ned","ner","net","nf","nge","ngi","ngl","nh","nia","nic","nie","nin","nit","niz","nk","nl","nm","nne","nni","nol","nom","non","nor","nos","not","nou","np","nr","nse","nsi","nst","nta","nth","nto","ntr","nts","nu","nv","ny","obi","oca","och","ock","ode","odi","oe","of","oge","ogi","ogr","ogy","oid","oin","ok","ola","old","ole","oli","oll","oly","oma","omi","omm","omo","omp","onc","ond","ong","ono","ont","ood","ook","oon","oot","opa","ope","oph","opi","opo","ora","ord","ore","ork","orm","orn","oro","orp","orr","ors","ort","ory","osc","ose","osi","osp","oss","ost","ota","ote","oth","oti","oto","ott","oun","our","owe","own","ox","oy","pal","pan","par","pas","pat","pec","ped","pen","pes","pet","pha","phe","phi","pho","phy","pic","pie","pin","pis","pit","pla","ple","pli","plo","pol","pon","por","pos","pot","ppe","ppi","pra","pri","pti","pul","py","qua","que","qui","rab","rac","rad","rag","rai","ral","ram","rap","ras","rb","rch","rdi","rds","rec","ree","ref","reg","rei","rel","rem","ren","rep","rer","ret","rev","rf","rg","rge","rh","ria","rid","rif","rig","ril","rim","rio","rip","rit","riz","rk","rl","rma","rme","rmi","rne","rni","roc","rog","rol","rom","ron","roo","rop","ros","rot","rou","row","rp","rra","rre","rri","rse","rte","rth","rti","rum","rus","rv","sal","san","sat","sca","sce","sch","sci","sco","scr","sec","sed","sel","sem","sen","ser","sha","she","shi","sho","sil","sio","sis","sit","siv","sk","ski","sly","sma","sms","sn","sne","sol","som","son","sor","spa","spe","spi","spo","sq","squ","ssi","sto","sub","sup","sur","sw","sy","syn","tab","tac","tai","tal","tan","tar","tas","tat","tc","tch","tee","tel","tem","ten","tha","thi","tho","thr","tia","tif","til","tim","tit","tiz","tl","tle","toc","tol","tom","ton","top","tos","tre","tru","tte","tti","tur","tw","ual","uck","uct","ud","uf","uff","ug","ugh","ula","ule","uli","ull","ult","umb","ump","ums","una","unc","und","ung","uni","uns","unt","uo","upe","ura","ure","uri","urs","use","ush","usi","usl","usn","ust","ute","uti","uto","uts","utt","val","vat","vel","ven","ves","vin","vis","vit","vo","war","wh","win","wn","wor","wr","ws","xe","xi","xp","xt","ya","yc","yd","ye","yi","yin","yl","ym","yn","yo","yp","ype","yr","yt","za","zat","zed","zer","zes","zi","zin","zo","zz"],"h":["aba","abb","abe","abr","abs","abu","aca","aco","acr","acu","ada","add","adm","ado","adr","ads","adv","aem","aer","aes","aft","aga","agn","ago","agr","agu","ahs","aid","ais","ait","aki","alc","ald","alg","alk","alm","aln","alp","alu","aly","ams","anu","apa","api","apl","aps","apt","aqu","arl","arn","arp","asa","asc","ask","asm","aso","asp","atc","ats","auc","aud","aug","aul","aun","aur","aus","ava","avo","awa","axi","aye","ays","aze","azi","azo","bab","bag","bbe","bbi","bbl","bea","bec","beg","ben","bet","bia","bic","bie","bir","bis","blo","blu","boa","bol","bon","boo","bor","bos","bot","bou","bow","box","bru","bst","buc","bun","bus","but","cab","cac","cad","cam","cau","cca","cce","cci","cco","ccu","cea","ced","cem","ceo","cet","chl","chn","chs","chu","chy","cid","cif","cil","cio","cip","cir","ciz","cka","ckl","clu","coa","coc","cod","coe","cog","coi","coo","cot","cov","cow","cru","cry","cta","ctr","cts","ctu","cum","cup","cus","cut","cyc","cyt","dab","dac","dam","dan","dar","das","dat","dde","ddi","ddl","dea","deb","dee","deo","dep","det","dev","dif","dig","dil","dim","dip","div","diz","dli","dly","doc","dog","dol","don","doo","dop","dor","dos","dou","dow","dre","dru","dul","dur","dus","dys","eab","eac","eak","eam","eap","eau","eav","eba","ebe","ebo","ebr","ebu","ece","eck","ecl","ecr","ecu","eda","edd","edg","edl","edo","edr","eds","edu","eek","eel","eem","eep","eet","efa","efe","eff","efi","efl","efo","efr","efu","ege","egi","ego","egr","egu","ehe","eho","eig","eis","eld","elt","elu","emu","eng","enn","enu","eol","eon","eop","eor","eot","eou","epa","epe","epl","epo","epr","eps","epu","erd","erh","eru","erw","esa","esh","eso","esp","esu","eud","eum","eut","eva","evo","ewa","ewe","ewi","ewo","ews","exa","exc","exe","exi","exo","exu","eye","eys","fac","fal","fan","far","fas","fat","fea","fec","fed","fel","fen","fes","fet","ffl","ffs","fib","fil","fir","fis","fit","fli","flu","fol","foo","fou","fre","fri","fro","fte","fun","fur","fus","fyi","gam","gas","gea","gel","gem","geo","get","ggi","ggl","ghe","gia","gil","gio","git","gla","gli","glo","glu","gma","gna","gni","gno","gol","goo","gor","gos","got","gou","gri","gru","gua","gue","gui","gul","gur","hab","hac","had","hae","hag","hai","ham","hap","has","hat","hau","haw","hec","hei","heo","hia","hid","him","hio","hir","hit","hiz","hle","hlo","hly","hme","hne","hob","hoc","hod","hog","hop","hos","how","hra","hre","hri","hte","hth","hti","hts","hum","hun","hur","hus","hyl","hym","hys","hyt","iab","iac","iar","ibb","ibe","ibi","ibr","ibu","icl","idd","ido","iel","iet","iev","ife","iff","ifo","ift","ify","iga","ige","igg","igi","igo","igr","igu","ild","ilo","ils","ilt","imb","imo","inh","inn","inu","inv","iog","iom","iop","ior","ios","iot","ipa","ipe","iph","ipi","ipl","ipo","ipp","ipt","iqu","ira","irc","ird","irl","iro","irr","irs","irt","isl","itc","itr","its","ivo","izz","jac","jec","kab","kar","kee","kel","ken","kes","ket","key","kil","kis","kle","kli","kno","lad","lae","lag","lai","lap","lau","lav","lay","lde","ldi","lds","leb","lee","lei","leo","lep","leu","lev","lex","ley","lib","lid","lif","lip","liv","llu","lme","loa","lob","lod","loi","lom","loo","lph","lte","ltr","ltu","lub","luc","lue","lun","lur","lve","lyc","lyp","lys","lyt","mad","mag","mai","mak","mba","mbe","mbi","mbl","mbo","mbr","mbu","mea","meg","mia","mid","mir","miz","mma","mmi","mmo","mmu","mni","moc","mod","mog","mol","moo","mop","mos","mph","mpi","mpr","mps","mpt","mpu","mun","mur","mus","mut","nab","nac","nad","nag","nai","nam","nap","nca","ncl","ncr","nct","ncu","ncy","ndl","ndr","ndu","nea","nec","nee","neg","nel","nem","nen","neo","nep","neu","new","nex","ney","nfa","nfe","nfi","nfl","nfo","nfu","nga","ngn","ngo","ngr","ngu","nha","nid","nif","nig","nil","nim","nio","niu","nke","nki","nks","nle","nli","nme","nna","nno","nob","noc","nod","nog","noi","nop","now","npr","nqu","nre","nsa","nsc","nsh","nso","nsp","nsu","ntl","ntu","nuc","nul","num","nur","nut","nve","nvi","nym","oac","oad","oar","oat","oba","obb","obe","obl","obo","obs","occ","oce","oci","oco","ocr","oct","ocu","ocy","oda","odd","odo","ods","odu","ody","oen","oes","off","ofi","oga","ogg","ogl","ogn","ogo","ogu","oic","oil","ois","oke","oki","ols","olu","olv","omb","oms","omy","onf","onn","onv","ony","oof","ool","oom","oop","oor","oos","opl","opp","opr","ops","opt","opu","opy","oqu","orb","orc","org","osa","osh","osm","oso","otr","ots","oty","ouc","oug","oul","oup","ova","ovi","owi","owl","ows","oxi","oxy","pac","pad","pag","pai","pap","pea","pee","pel","phr","phs","pia","pid","pig","pil","pir","plu","poc","pod","poi","poo","pop","pou","ppl","ppo","ppr","pse","psi","psy","pta","pte","pto","pun","pur","pus","put","pyr","rae","raf","rar","rau","rav","raw","ray","rba","rbe","rbi","rbo","rbu","rca","rce","rci","rco","rcu","rda","rde","rdo","reb","reh","reo","rew","rfe","rfu","rga","rgi","rgo","rhe","rho","rib","riu","riv","rke","rki","rks","rla","rle","rli","rlo","rly","rmo","rms","rna","rns","roa","rob","rod","rof","roi","ror","rov","rpe","rph","rpo","rpr","rrh","rro","rry","rsa","rsh","rsi","rso","rst","rta","rts","rtu","rub","ruc","rud","rul","run","rup","rut","rva","rve","rvi","rwo","ryo","sab","sac","sad","sag","sai","sam","sap","sar","sau","scl","scu","sea","see","sei","sep","set","sex","shl","shn","shr","sia","sib","sic","sid","sie","sif","sig","sim","ske","sla","sle","sli","slo","slu","sme","smi","smo","sna","sno","soc","sop","sou","sph","spl","spr","spu","ssa","ssl","ssn","sso","ssu","sth","stl","stu","sty","sua","suc","sul","sum","sun","sus","swa","swe","swi","swo","syc","syl","sym","tag","tam","tap","tax","tea","tec","teg","teo","tet","tfu","ths","thu","thy","tib","tid","tig","tip","tir","tli","tly","tme","tne","tog","toi","too","tot","tou","tow","tox","try","tta","ttl","tto","tua","tub","tud","tul","tum","tun","tus","tut","twa","twi","tyl","typ","uad","uan","uar","uat","uba","ubb","ube","ubi","ubl","ubs","uce","uch","uci","uda","udd","ude","udg","udi","uen","uer","ues","uet","uga","ugg","uid","uil","uin","uis","uit","uln","ulo","ulp","uls","uma","ume","umi","umm","unb","une","unf","unh","unk","unl","unm","unn","uno","unp","unr","unw","uou","upl","upp","ups","upt","urb","urc","urg","url","urn","uro","urr","urt","usa","usc","uss","uta","utc","uth","utr","vag","van","var","vas","ved","vet","via","vic","vid","vie","vil","vir","voc","vol","vor","vul","wal","wan","was","wat","way","wea","wed","wee","wel","wer","whe","whi","wil","wis","wit","wom","woo","wri","xes","xin","xpe","xte","xtr","yan","ych","ycl","yco","ydr","yed","yer","yla","yle","yli","yll","ylo","yma","yme","ymp","yna","yne","yph","ypo","yri","yro","yse","ysi","yst","yte","yth","yti","yto","zie","zon","zoo","zzl"]};
const ABC="abcdefghijklmnoprstuvwy";/* every letter but q, x and z */
let DICT=null,dictP=null;
function loadDict(){if(!dictP)dictP=fetch("words.txt").then(r=>r.text()).then(t=>{DICT=new Set(t.split("\n"));render();}).catch(()=>{dictP=null;});return dictP;}
const bp=()=>hub().bp||{};
const bpS=()=>parse(bp().s,null);
function bpSave(s,extra){API.update(Object.assign({"hub/bp/s":JSON.stringify(s),"hub/bp/ts":API.TS},extra||{}));}
const bpPrompt=n=>n<6?pick(BP.e):n<16?pick(Math.random()<.5?BP.e:BP.m):pick(Math.random()<.5?BP.m:BP.h);
const bpFuse=()=>now()+7000+Math.random()*9000;
const bpAlive=s=>s.ps.filter(id=>s.lives[id]>0);
function bpNextTurn(s){const N=s.ps.length;let i=s.ps.indexOf(s.turn);for(let j=0;j<N;j++){i=(i+1)%N;if(s.lives[s.ps[i]]>0){s.turn=s.ps[i];return;}}}
function bpStart(){
 const ps=shuffle(Object.keys(bp().p||{}).filter(id=>online().includes(id)));if(ps.length<2){API.toast("Bomb Party needs at least 2 players.");return;}
 const lives={},used={};ps.forEach(id=>{lives[id]=2;used[id]="";});
 bpSave({id:API.key(),ps,host:me(),lives,used,turn:ps[0],prompt:bpPrompt(0),fuse:bpFuse()+3000,n:0,words:[],phase:"play",last:null},{"hub/bp/ty":null});
 post("lit the fuse on Bomb Party 💣");
}
function bpSubmit(){
 const s=bpS(),inp=bpIn;if(!s||s.phase!=="play"||s.turn!==me())return;
 const w=inp.value.toLowerCase().trim();if(!w)return;
 const bad=m=>{inp.classList.remove("bad");void inp.offsetWidth;inp.classList.add("bad");bpMsg.textContent=m;};
 if(!/^[a-z]+$/.test(w))return bad("Letters only");
 if(!w.includes(s.prompt))return bad("Needs \""+s.prompt.toUpperCase()+"\"");
 if(!DICT)return bad("Dictionary still loading…");
 if(!DICT.has(w))return bad("Not in the dictionary");
 if(s.words.includes(w))return bad("Already used");
 let u=new Set((s.used[me()]||"").split(""));for(const c of w)if(ABC.includes(c))u.add(c);
 let bonus=false;if(ABC.split("").every(c=>u.has(c))){u=new Set();if(s.lives[me()]<3){s.lives[me()]++;bonus=true;}}
 s.used[me()]=[...u].join("");s.words.push(w);s.last={by:me(),w,bonus};s.n++;
 bpNextTurn(s);s.prompt=bpPrompt(s.n);s.fuse=bpFuse();inp.value="";bpMsg.textContent="Press Enter to send";inp.blur();
 bpSave(s,{"hub/bp/ty":null});
}
function bpHost(){
 const s=bpS();if(!s||s.phase!=="play"||runner(s.host,s.ps)!==me()||now()<s.fuse)return;
 const v=s.turn;s.lives[v]--;s.boom={id:v,at:now(),p:s.prompt};
 if(!online().includes(v))s.lives[v]=Math.min(s.lives[v],0);
 const al=bpAlive(s);
 if(al.length<2){s.phase="done";s.w=al[0]||v;const u={};addScore(u,s.w,"bp");post("💣 Bomb Party: "+nameOf(s.w)+" is the last one standing");return bpSave(s,u);}
 bpNextTurn(s);s.prompt=bpPrompt(s.n);s.fuse=bpFuse()+1500;bpSave(s,{"hub/bp/ty":null});
}
let tyT=0;
function bpType(v){const s=bpS();if(!s||s.turn!==me())return;const t=Date.now();if(t-tyT<150)return;tyT=t;API.write("hub/bp/ty",{by:me(),t:String(v).toLowerCase().slice(0,30)});}
function bpHtml(){
 const s=bpS(),ps=Object.keys(bp().p||{});
 let h=kick("💣 Bomb Party · 2+ players · "+(DICT?DICT.size.toLocaleString()+" words":"loading dictionary…"));
 if(!s||s.phase==="done"){
  h+='<h2>'+(s&&s.w?'🏆 '+esc(nameOf(s.w))+' survives!':'Bomb Party')+'</h2>'+
   '<ol class="hp-how"><li>On your turn, type any word that contains the letters on the bomb (like <b>ING</b> → "sing").</li><li>Valid word = the bomb passes on. If it blows up on you, you lose a ❤️.</li><li>Use every letter of the alphabet (except Q, X, Z) across your words for a bonus ❤️.</li><li>No repeats. Last one standing wins.</li></ol>'+
   (s&&s.words.length?'<p class="hw-note">'+s.words.length+' words played. Longest: <b>'+esc(s.words.slice().sort((a,b)=>b.length-a.length)[0])+'</b></p>':'')+lobbyList(ps)+lobbyRow("bp",ps,2);
  return h;
 }
 const t=now(),left=s.fuse-t,boom=s.boom&&t-s.boom.at<1500,ty=bp().ty;
 h+='<div class="bp-bomb '+(boom?'boom':left<3000?'fast':'tick')+'"><b>'+(boom?'💥':esc(s.prompt))+'</b></div>';
 if(boom)h+='<p class="hw-note">💥 It blew up on <b>'+esc(nameOf(s.boom.id))+'</b>!</p>';
 else if(s.last)h+='<p class="hw-note">'+esc(nameOf(s.last.by))+' played <b>'+esc(s.last.w)+'</b>'+(s.last.bonus?' and earned a bonus ❤️!':'')+'</p>';
 h+=s.ps.map(id=>'<div class="bp-pl'+(id===s.turn?' turn':'')+(s.lives[id]<=0?' out':'')+'"><b>'+(id===s.turn?'💣 ':'')+esc(nameOf(id))+'</b><span class="bp-ty">'+(id===s.turn&&ty&&ty.by===id&&id!==me()?esc(ty.t).replace(esc(s.prompt),'<i>'+esc(s.prompt)+'</i>'):'')+'</span><small>'+(s.lives[id]>0?'❤️'.repeat(s.lives[id]):'💀')+'</small></div>').join("");
 if(s.turn!==me())h+='<p class="hw-note">'+esc(nameOf(s.turn))+'\'s turn…</p>';
 else h+='<p class="hw-note" style="color:#ffe08a">💣 Your turn! Type below.</p>';
 if(s.ps.includes(me())){const u=s.used[me()]||"";h+='<div class="bp-abc">'+ABC.split("").map(c=>'<span class="'+(u.includes(c)?'on':'')+'">'+c+'</span>').join("")+'</div>';}
  h+='<!--foot--><div class="hp-row"><button class="btn secondary small" data-bp="end" type="button">End game</button>'+closeBtn+'</div>';
 return h;
}

/* ======================= 🤝 Just One ======================= */
const JO_WORDS=["pizza","moon","dragon","castle","guitar","ocean","robot","volcano","coffee","ghost","pirate","rainbow","snow","jungle","rocket","doctor","banana","camera","desert","zombie","wizard","bridge","candle","circus","diamond","eagle","forest","garden","hammer","island","jacket","kitten","ladder","magnet","ninja","orange","penguin","queen","river","shark","tiger","umbrella","vampire","window","yogurt","anchor","balloon","cactus","dinosaur","elephant","feather","giraffe","honey","igloo","jellyfish","kangaroo","lemon","mirror","necklace","octopus","pillow","rabbit","sandwich","tornado","unicorn","violin","whale","airport","basket","cheese","dolphin","engine","fireworks","glasses","hospital","internet","jeans","keyboard","lighthouse","mountain","newspaper","owl","parachute","quarter","rose","skeleton","telescope","tractor","waterfall","beach","bicycle","bread","butterfly","chocolate","clock","cloud","cookie","crown","dentist","egg","farm","fish","flower","football","fridge","hat","helicopter","horse","ice","key","king","knife","lamp","lion","mail","map","mask","milk","monkey","mouse","music","nest","nurse","paint","panda","party","pencil","piano","plane","planet","police","popcorn","prison","rain","ring","road","rock","sauce","school","shoe","sky","smoke","soap","soup","spider","star","storm","sugar","sun","sword","taxi","tea","teeth","tent","toilet","train","tree","trumpet","turtle","vacation","wallet","wedding","wheel","wind","wine","winter","wolf","zoo","baby","beard","bed","bee","blood","bomb","book","bottle","box","brain","bubble","bus","cake","car","card","cat","chair","church","cow","dance","dog","door","dream","drum","duck","ear","earth","fire","flag","fog","gold","grass","gym","hair","heart","hole","hotel","jail","juice","kiss","leaf","letter","lightning","magic","marriage","medal","money","mud","nose","paper","pig","pool","queue","radio","salt","sand","sheep","ship","shower","sleep","snake","sock","spoon","stamp","steak","tail","thunder","ticket","tire","tooth","towel","toy","truck","vase","volleyball","water","web","witch","worm"];
const JO_TOTAL=13,JO_CLUE=70000,JO_GUESS=60000,JO_REVEAL=9000;
const jo=()=>hub().jo||{};
const joS=()=>parse(jo().s,null);
function joSave(s,extra){API.update(Object.assign({"hub/jo/s":JSON.stringify(s),"hub/jo/ts":API.TS},extra||{}));}
const stem=w=>{w=String(w||"").toLowerCase().replace(/[^a-z]/g,"");return w.length>3?w.replace(/(es|s)$/,""):w;};
function joStart(){
 const ps=shuffle(Object.keys(jo().p||{}).filter(id=>online().includes(id)));if(ps.length<3){API.toast("Just One needs at least 3 players.");return;}
 const s={id:API.key(),ps,host:me(),deck:shuffle(JO_WORDS).slice(0,JO_TOTAL),n:0,score:0,used:0,log:[]};joRound(s);
 post("started Just One 🤝. Team game!");
}
function joRound(s){
 if(s.used>=JO_TOTAL){s.phase="done";const u={};if(s.score>=8)s.ps.forEach(id=>addScore(u,id,"jo"));post("🤝 Just One: the team got "+s.score+"/"+JO_TOTAL);return joSave(s,u);}
 s.word=s.deck[s.used];s.used++;s.guesser=s.ps[s.n%s.ps.length];s.n++;s.phase="clue";s.until=now()+JO_CLUE;s.clues=null;s.guess=null;s.result=null;
 joSave(s,{"hub/jo/c":null});
}
function joHost(){
 const s=joS();if(!s||s.phase==="done"||runner(s.host,s.ps)!==me())return;
 if(s.phase==="clue"){
  const c=jo().c||{},givers=s.ps.filter(id=>id!==s.guesser&&online().includes(id));
  if(!(givers.every(id=>c[id])||now()>s.until+2000))return;
  const W=stem(s.word),cnt={};for(const id in c)cnt[stem(c[id])]=(cnt[stem(c[id])]||0)+1;
  s.clues={};for(const id in c){const k=stem(c[id]);s.clues[id]={t:c[id],ok:!!k&&cnt[k]===1&&!k.includes(W)&&!(k.length>3&&W.includes(k))};}
  s.phase="guess";s.until=now()+JO_GUESS;return joSave(s);
 }
 if(s.phase==="guess"&&now()>s.until+2000)joResolve(s,null);
 if(s.phase==="reveal"&&now()>s.until)joRound(s);
}
function joResolve(s,g){
 if(s.phase!=="guess")return;
 s.guess=g;const right=g&&stem(g)===stem(s.word);
 s.result=right?"right":g?"wrong":"pass";
 if(right)s.score++;else if(g&&s.used<JO_TOTAL)s.used++;/* a wrong guess also throws away the next card */
 s.log.push((right?"✅ ":g?"❌ ":"⏭ ")+s.word);
 s.phase="reveal";s.until=now()+JO_REVEAL;joSave(s);
}
function joHtml(){
 const s=joS(),ps=Object.keys(jo().p||{});
 let h=kick("🤝 Just One · team game · 3+ players");
 if(!s||s.phase==="done"){
  if(s&&s.phase==="done")h+='<div class="hw-win">Team score: '+s.score+' / '+JO_TOTAL+'</div><p class="hw-note">'+(s.score>=13?'Perfect! Mind readers.':s.score>=11?'Amazing teamwork!':s.score>=9?'Really good!':s.score>=7?'Not bad at all.':s.score>=4?'Room to improve…':'Did anyone try?')+'</p><p class="hw-note">'+esc(s.log.join(" · "))+'</p>';
  else h+='<h2>Just One</h2>';
  h+='<ol class="hp-how"><li>One person guesses. Everyone else sees the secret word and writes a <b>one-word clue</b>.</li><li>Clues that match each other <b>cancel out</b> (and so do clues that use the word). So be original!</li><li>The guesser gets one try. A wrong guess also costs the next card. '+JO_TOTAL+' cards, everyone scores together.</li></ol>'+lobbyList(ps)+lobbyRow("jo",ps,3);
  return h;
 }
 const inIt=s.ps.includes(me()),guesser=s.guesser===me(),c=jo().c||{};
 h+='<div class="hw-phase">Card '+s.used+'/'+JO_TOTAL+' · <span class="jo-score">✅ '+s.score+'</span> · 🤔 '+esc(nameOf(s.guesser))+' guesses'+(s.phase!=="reveal"?' · '+timer(s.until):'')+'</div>';
 if(s.phase==="clue"){
  const givers=s.ps.filter(id=>id!==s.guesser),done=givers.filter(id=>c[id]).length;
  if(guesser||!inIt)h+='<p class="hw-note">'+(guesser?'🙈 You\'re guessing. ':'')+'Everyone is writing clues… '+done+'/'+givers.length+'</p>';
  else{h+='<p class="hw-note">The word is</p><div class="jo-word">'+esc(s.word)+'</div>';
   h+=c[me()]?'<p class="hw-note">✅ Your clue: <b>'+esc(c[me()])+'</b>. Waiting for the others ('+done+'/'+givers.length+')…</p>':'<div class="hp-row"><input id="joClue" maxlength="24" placeholder="One-word clue" autocomplete="off"><button class="btn small" data-jo="clue" type="button">Send</button></div><p class="hw-note">'+done+'/'+givers.length+' clues in</p>';}
 }else{
  const cl=s.clues||{},show=(id)=>{const x=cl[id];return '<span class="'+(x.ok?'':'x')+'">'+esc(x.t)+'<small>'+esc(nameOf(id))+'</small></span>';};
  const okOnly=Object.keys(cl).filter(id=>cl[id].ok);
  if(s.phase==="guess"){
   if(guesser){h+='<p class="hw-note">Your clues'+(okOnly.length<Object.keys(cl).length?' ('+(Object.keys(cl).length-okOnly.length)+' cancelled)':'')+':</p><div class="jo-clues">'+(okOnly.length?okOnly.map(id=>'<span>'+esc(cl[id].t)+'<small>'+esc(nameOf(id))+'</small></span>').join(""):'<span class="x">All clues cancelled 😬</span>')+'</div>'+
    '<div class="hp-row"><input id="joGuess" maxlength="30" placeholder="Your guess" autocomplete="off"><button class="btn small" data-jo="guess" type="button">Guess</button><button class="btn secondary small" data-jo="pass" type="button">Pass</button></div>';}
   else h+='<div class="jo-word">'+(inIt?esc(s.word):'???')+'</div><div class="jo-clues">'+Object.keys(cl).map(show).join("")+'</div><p class="hw-note">Crossed-out clues were cancelled. Waiting for '+esc(nameOf(s.guesser))+'…</p>';
  }else{
   h+='<div class="jo-word">'+esc(s.word)+'</div><div class="hw-win" style="font-size:1.05rem">'+(s.result==="right"?'✅ '+esc(nameOf(s.guesser))+' got it!':s.result==="wrong"?'❌ '+esc(nameOf(s.guesser))+' guessed "'+esc(s.guess)+'" (and the next card is lost)':'⏭ Passed')+'</div>'+
    '<div class="jo-clues">'+Object.keys(cl).map(show).join("")+'</div>';
   if(s.result==="wrong"&&inIt&&!guesser)h+='<div class="hp-row"><button class="btn secondary small" data-jo="count" type="button">👍 Close enough, count it</button></div>';
  }
 }
 h+='<div class="hp-row"><button class="btn secondary small" data-jo="end" type="button">End game</button>'+closeBtn+'</div>';
 return h;
}

/* ---------- Clicks ---------- */
document.addEventListener("click",e=>{
 const t=e.target.closest("[data-words],[data-x],[data-sf],[data-sfav],[data-sfacc],[data-sffv],[data-sfloc],[data-bp],[data-jo]");if(!t)return;
 if(t.dataset.words){if(!API.room()){API.toast("Join a room first to play with friends.");return;}return open({g:t.dataset.words});}
 if(!box||!box.contains(t))return;
 if(t.hasAttribute("data-x")){close();return;}
 for(const g of ["sf","bp","jo"]){const a=t.dataset[g];if(a==="join")API.write("hub/"+g+"/p/"+me(),API.TS);if(a==="leave")API.remove("hub/"+g+"/p/"+me());
  if(a==="end"&&confirm("End this game for everyone?"))API.update({["hub/"+g+"/s"]:null});}
 const f=t.dataset.sf;
 if(f==="start"){ui={};sfStart();}
 if(f==="hide"){ui.hide=!ui.hide;render();}
 if(t.dataset.sfacc){const s=sfS();if(s&&s.phase==="play"&&!s.acc&&!(s.used||{})[me()]){s.acc={by:me(),on:t.dataset.sfacc};s.used=Object.assign({},s.used,{[me()]:1});sfSave(s,{"hub/sf/av":{[me()]:true}});}}
 if(t.dataset.sfav)API.write("hub/sf/av/"+me(),t.dataset.sfav==="1");
 if(t.dataset.sffv)API.write("hub/sf/fv/"+me(),t.dataset.sffv);
 if(t.dataset.sfloc){const s=sfS(),i=+t.dataset.sfloc;
  if(s&&s.phase!=="done"&&s.spy===me()){if(confirm("Guess "+LOCS[i][0]+"? One shot, and it ends the game.")){if(i===s.loc)sfEnd(s,"spy","The spy figured out the location.");else sfEnd(s,"town","The spy guessed "+LOCS[i][0]+". Wrong!");}}
  else{ui.x=ui.x||{};ui.x[i]=!ui.x[i];render();}}
 const b=t.dataset.bp;
 if(b==="start")bpStart();
 const j=t.dataset.jo;
 if(j==="start")joStart();
 if(j==="clue"){const v=String((box.querySelector("#joClue")||{}).value||"").trim().split(/\s+/)[0];if(v)API.write("hub/jo/c/"+me(),v.slice(0,24));}
 if(j==="guess"){const v=String((box.querySelector("#joGuess")||{}).value||"").trim();const s=joS();if(v&&s&&s.guesser===me())joResolve(s,v);}
 if(j==="pass"){const s=joS();if(s&&s.guesser===me())joResolve(s,null);}
 if(j==="count"){const s=joS();if(s&&s.phase==="reveal"&&s.result==="wrong"){s.result="right";s.score++;s.used=Math.max(0,s.used-1);s.log[s.log.length-1]="✅ "+s.word;joSave(s);}}
});
document.addEventListener("keydown",e=>{if(e.key!=="Enter"||!box||!box.contains(e.target))return;const id=e.target.id;
 if(id==="bpIn"){e.preventDefault();bpSubmit();}
 if(id==="joClue")box.querySelector('[data-jo="clue"]').click();
 if(id==="joGuess")box.querySelector('[data-jo="guess"]').click();});
document.addEventListener("input",e=>{if(e.target.id==="bpIn")bpType(e.target.value);});

/* ---------- Hub cards ---------- */
const an=id=>window.hubAwayName?window.hubAwayName(id):esc(nameOf(id));
const card=(g,title,desc,ps,status)=>'<div class="hub-card"><h3>'+title+'</h3><p>'+desc+'</p><div class="hub-row"><span>'+(status||(ps.length?ps.map(an).join(", "):'Nobody yet'))+'</span><button class="btn small" data-words="'+g+'" type="button">Open</button></div></div>';
function cardsHtml(){
 const S=sfS(),B=bpS(),J=joS();
 return card("sf","🕵️ Spyfall","Everyone knows the location except the spy. Ask questions in voice, catch the spy. 3+ players.",Object.keys(sf().p||{}),S&&S.phase!=="done"?'Game in progress':null)+
  card("bp","💣 Bomb Party","Type a word with the letters on the bomb before it explodes. Like JKLM. 2+ players.",Object.keys(bp().p||{}),B&&B.phase!=="done"?bpAlive(B).length+' still alive':null)+
  card("jo","🤝 Just One","Team game: one-word clues for the guesser, but matching clues cancel out. 3+ players.",Object.keys(jo().p||{}),J&&J.phase!=="done"?'Card '+J.used+'/'+JO_TOTAL+' · ✅ '+J.score:null);
}
function activities(id,at,btn){
 const out=[];
 const S=sfS();if(S&&S.phase!=="done"&&S.ps.includes(id))out.push({here:at("sf"),t:LABELS.sf,s:'',b:btn('data-words="sf"','Open',1)});
 const B=bpS();if(B&&B.phase!=="done"&&B.ps.includes(id))out.push({here:at("bp"),t:LABELS.bp,s:B.lives[id]>0?(B.turn===id?'holding the bomb':'❤️'.repeat(B.lives[id])):'out',b:btn('data-words="bp"','Open',1)});
 const J=joS();if(J&&J.phase!=="done"&&J.ps.includes(id))out.push({here:at("jo"),t:LABELS.jo,s:J.guesser===id?'guessing':'',b:btn('data-words="jo"','Open',1)});
 return out;
}
const pinged={};
function pings(){
 const cur=window.hubWordsView&&window.hubWordsView();
 const B=bpS();if(B&&B.phase==="play"&&B.turn===me()&&cur!=="bp"){const k="bp"+B.n+B.prompt;if(!pinged[k]){pinged[k]=1;API.toast("💣 The bomb is on you in Bomb Party!",4000);}}
 const J=joS();if(J&&J.ps.includes(me())&&cur!=="jo"){const k="jo"+J.id+J.n+J.phase;
  if((J.phase==="clue"&&J.guesser!==me()&&!(jo().c||{})[me()])||(J.phase==="guess"&&J.guesser===me())){if(!pinged[k]){pinged[k]=1;API.toast(J.phase==="clue"?"🤝 Write your clue in Just One.":"🤝 Your turn to guess in Just One.",5000);}}}
 const S=sfS();if(S&&S.phase!=="done"&&S.ps.includes(me())&&cur!=="sf"){const k="sf"+S.id+(S.acc?S.acc.on:"")+S.phase;if((S.acc&&S.acc.on!==me()&&(sf().av||{})[me()]==null)||S.phase==="final"){if(!pinged[k]){pinged[k]=1;API.toast("🕵️ Vote needed in Spyfall.",5000);}}}
}
let lastBp="";
API.onChange(()=>{sfHost();bpHost();joHost();
 /* Bomb Party: keep focus in the box when it becomes your turn. */
 const B=bpS(),k=B?B.turn+B.n+(B.boom?B.boom.at:""):"";render();if(B&&view&&view.g==="bp"&&B.turn===me()&&k!==lastBp)bpIn.focus();lastBp=k;
 pings();});
setInterval(()=>{bpHost();if(view&&view.g==="bp")render();},200);
setInterval(()=>{sfHost();joHost();if(view&&view.g!=="bp")render();},1000);
window.hubWords={cardsHtml,open,close,activities,_sf:sfS,_bp:bpS,_jo:joS,_dict:()=>DICT,_submit:bpSubmit};
if(window.hubRedraw)window.hubRedraw();
})();
