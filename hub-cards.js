(function(){
/* 🃏 Blackjack and ♠️ poker tables for the Pregame Hub, played with 🪙 hub coins (hub/coins/<id>).
   Coins are just for fun and have nothing to do with real gold. Everyone starts with 1000 and
   can take a free refill when they're broke (the leaderboard shows how many refills you took).
   Blackjack (hub/bj): everyone plays their own hand against the dealer at the same time.
     At the deal every seat gets its own run of cards, so two people hitting at once never clash.
     Win pays 2x, blackjack 2.5x, push returns your bet. Each player pays and collects their own coins.
   Poker (hub/pk): Texas Hold'em, blinds 5/10. Sit down with up to 200 coins as chips; leaving
     turns your chips back into coins. To keep it simple there are no side pots: nobody can put in
     more in a hand than the shortest stack at the table had when the hand started.
   Cards are in the room's data, so no peeking with dev tools. */
const API=window.squadAPI,HG=window.HubGames,C=HG.cards;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nameOf=id=>(typeof playerNames!=="undefined"&&playerNames[id])||id;
const START=1000,REFILL=500;
/* Your coins. Your own writes are kept locally for a few seconds so two quick changes don't read a stale value. */
let cache=null,lastW=0;
const coinsOf=id=>{const c=(hub().coins||{})[id];return c&&c.v!=null?c.v:START;};
const gold=()=>cache!=null&&Date.now()-lastW<5000?cache:coinsOf(me());
function addCoins(n,why){
 const v=Math.max(0,Math.round(gold()+n));cache=v;lastW=Date.now();
 API.write("hub/coins/"+me()+"/v",v);
 if(why)API.toast("🪙 "+(n>0?"+":"")+n+" coins · "+esc(why));
}
function refill(){
 if(gold()>=BB*2)return;
 const r=((hub().coins||{})[me()]||{}).refills||0;
 API.write("hub/coins/"+me()+"/refills",r+1);addCoins(REFILL-gold(),"Free refill");
 if(window.squadPost)window.squadPost("went broke at the hub tables and took a refill 🪙","🎮 Hub");
}
const split=s=>s?String(s).split(",").filter(Boolean):[];
const IDLE_MS=60000;

const css=`
.mg-card.hc-mod{width:min(100%,600px)}
.hc-cards{display:flex;gap:5px;flex-wrap:wrap;align-items:center;min-height:56px}
.hc-c{width:38px;height:54px;border-radius:6px;background:#f4efe2;color:#111;display:grid;place-items:center;font:800 .95rem system-ui;box-shadow:0 2px 6px #0008}
.hc-c.red{color:#c0262d}.hc-c.back{background:repeating-linear-gradient(45deg,#1b3557,#1b3557 5px,#24497a 5px,#24497a 10px);color:transparent}
.hc-felt{background:radial-gradient(ellipse at center,#1f6b3a,#0d3a1f);border:3px solid #8e7547;border-radius:16px;padding:12px;margin:10px 0}
.hc-seat{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 8px;margin-top:6px;border-radius:10px;background:#0006}
.hc-seat.me{outline:2px solid #e4c77f}.hc-seat.turn{outline:2px solid #0ac8b9;box-shadow:0 0 12px #0ac8b966}
.hc-seat b{color:#f0e6d2}.hc-seat small{color:#c9c2b0}
.hc-res{font:800 .85rem system-ui}.hc-res.w{color:#4fd18b}.hc-res.l{color:#ff7a7a}.hc-res.p{color:#c9c2b0}
.hc-dealer{display:flex;justify-content:space-between;align-items:center;gap:8px}
.hc-pot{font:800 1rem system-ui;color:#ffd56a;text-align:center;margin:4px 0}
.hc-act{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:8px}
.hc-act input{width:80px;padding:6px;border-radius:8px;border:1px solid #8e7547;background:#0b1421;color:#f0e6d2;font-weight:800}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

const hub=()=>(API.room()&&API.state().hub)||{};
const online=()=>API.room()?API.online():[];
function cardHtml(c,hidden){return hidden?'<span class="hc-c back">?</span>':'<span class="hc-c'+(C.red(c)?' red':'')+'">'+C.label(c)+'</span>';}
const cardsRow=(cs,hideFrom)=>'<div class="hc-cards">'+cs.map((c,i)=>cardHtml(c,hideFrom!=null&&i>=hideFrom)).join("")+'</div>';

let ov=null,box=null,which=null,lastH="";
function openModal(w){
 if(!ov){ov=document.createElement("div");ov.className="mg-overlay";box=document.createElement("div");box.className="mg-card hc-mod";ov.appendChild(box);document.body.appendChild(ov);
  ov.addEventListener("click",e=>{if(e.target===ov)close();});}
 which=w;lastH="";render();
}
function close(){if(ov){ov.remove();ov=null;}which=null;lastH="";}
window.hubCardsView=()=>ov&&which?which:null;
function render(){
 if(!which||!box)return;
 const h=which==="bj"?bjHtml():pkHtml();
 if(h===lastH)return;
 /* keep typed amounts */
 const keep={};box.querySelectorAll("input").forEach(i=>{if(i.id)keep[i.id]=i.value;});
 const y=box.scrollTop;lastH=h;box.innerHTML=h;box.scrollTop=y;
 box.querySelectorAll("input").forEach(i=>{if(i.id&&keep[i.id]!=null)i.value=keep[i.id];});
}

/* ======================= Blackjack ======================= */
const bj=()=>hub().bj||{};
const bjSeats=()=>Object.entries(bj().seats||{}).filter(([id,s])=>s);
const bjMeta=()=>bj().meta||{};
const inHand=s=>s&&s.cards&&split(s.cards).length>0;
function bjHtml(){
 const m=bjMeta(),seats=bjSeats(),mine=(bj().seats||{})[me()];
 const phase=m.phase||"bet",dealer=split(m.dealer);
 let h='<div class="mg-kicker">🃏 Blackjack · win 2x, blackjack 2.5x · dealer stands on 17</div><h2>Blackjack table</h2>';
 h+='<div class="hc-felt"><div class="hc-dealer"><b style="color:#f0e6d2">Dealer'+(phase==="done"?' · '+C.bj(dealer):'')+'</b>'+(dealer.length?cardsRow(dealer,phase==="play"?1:null):'<small style="color:#c9c2b0">Waiting for the deal</small>')+'</div>';
 if(!seats.length)h+='<p style="color:#c9c2b0">Nobody is sitting yet.</p>';
 seats.sort((a,b)=>a[0].localeCompare(b[0])).forEach(([id,s])=>{
  const cs=split(s.cards),v=cs.length?C.bj(cs):0;
  let note=s.bet?'Bet '+s.bet:'No bet yet';
  if(cs.length)note=(s.bet||0)+' coins · '+(v>21?'Bust':C.isBlackjack(cs)?'Blackjack!':v)+(phase==="play"&&!s.stood?' · playing…':'');
  if(s.res)note+=' <span class="hc-res '+(s.res[0]==="+"?"w":s.res==="Push"?"p":"l")+'">'+esc(s.res)+'</span>';
  h+='<div class="hc-seat'+(id===me()?' me':'')+'"><div><b>'+esc(nameOf(id))+'</b><br><small>'+note+'</small></div>'+(cs.length?cardsRow(cs):'')+'</div>';
 });
 h+='</div>';
 const busyHand=phase==="play";
 h+='<div class="hc-act">';
 if(!mine)h+='<button class="btn small" data-bj="sit" type="button">🪑 Sit down</button>';
 else if(busyHand&&inHand(mine)&&!mine.stood){
  const cs=split(mine.cards);
  h+='<button class="btn small" data-bj="hit" type="button">Hit</button><button class="btn small" data-bj="stand" type="button">Stand</button>'+
   (cs.length===2&&gold()>=mine.bet?'<button class="btn secondary small" data-bj="double" type="button">Double ('+mine.bet+')</button>':'');
 }else if(!busyHand){
  h+='<label style="color:#c9c2b0">Bet <input type="number" id="bjBet" min="10" max="100" step="10" value="'+(mine.bet||20)+'"> 💰</label>'+
   '<button class="btn secondary small" data-bj="bet" type="button">Set bet</button>';
  const ready=seats.filter(([,s])=>s.bet>0);
  if(ready.length)h+='<button class="btn small" data-bj="deal" type="button">🂠 Deal ('+ready.length+' in)</button>';
  h+='<button class="btn secondary small" data-bj="leave" type="button">Leave</button>';
 }else h+='<small style="color:#c9c2b0">Waiting for everyone to finish…</small>';
 if(busyHand&&API.now()-(m.ts||0)>IDLE_MS&&seats.some(([,s])=>inHand(s)&&!s.stood))h+='<button class="btn secondary small" data-bj="idle" type="button">⏩ Stand for slow players</button>';
 h+='<button class="btn secondary small" data-x type="button">Close</button></div><p class="mg-sub">Your coins: <b>🪙 '+gold()+'</b>. Bets 10–100. Just for fun: real gold isn\'t touched.'+refillBtn()+'</p>';
 return h;
}
function bjAct(a){
 const m=bjMeta(),mine=(bj().seats||{})[me()],P="hub/bj/seats/"+me();
 if(a==="sit"){API.write(P,{bet:Math.min(20,gold())});if(window.hubStopWaiting)window.hubStopWaiting();return;}
 if(!mine)return;
 if(a==="leave"){if(m.phase!=="play"||!inHand(mine))API.remove(P);return;}
 if(a==="bet"){const v=Math.max(10,Math.min(100,Math.round(Number((box.querySelector("#bjBet")||{}).value)||0)));if(v>gold()){API.toast("Not enough coins");return;}
  API.update({[P+"/bet"]:v,[P+"/res"]:null,[P+"/cards"]:null});return;}
 if(a==="deal"){
  if(m.phase==="play")return;
  const deck=C.deck(),u={"hub/bj/meta":{n:(m.n||0)+1,phase:"play",ts:API.TS}};
  const take=n=>deck.splice(0,n).join(",");
  bjSeats().sort((x,y)=>x[0].localeCompare(y[0])).forEach(([id,s])=>{
   if(!(s.bet>0)){u["hub/bj/seats/"+id+"/cards"]=null;return;}
   const cs=take(2);
   Object.assign(u,{["hub/bj/seats/"+id+"/cards"]:cs,["hub/bj/seats/"+id+"/slice"]:take(9),["hub/bj/seats/"+id+"/stood"]:C.isBlackjack(split(cs)),
    ["hub/bj/seats/"+id+"/res"]:null,["hub/bj/seats/"+id+"/charged"]:false,["hub/bj/seats/"+id+"/paid"]:false,["hub/bj/seats/"+id+"/n"]:(m.n||0)+1});
  });
  u["hub/bj/meta"].dealer=take(2);u["hub/bj/meta"].dslice=take(10);
  API.update(u);if(window.wheelChime)window.wheelChime();return;
 }
 if(m.phase!=="play"||!inHand(mine)||mine.stood)return;
 const cs=split(mine.cards),sl=split(mine.slice);
 if(a==="hit"||a==="double"){
  if(a==="double"){if(cs.length!==2||gold()<mine.bet)return;addCoins(-mine.bet,"Blackjack: double down");}
  cs.push(sl.shift());const v=C.bj(cs);
  API.update({[P+"/cards"]:cs.join(","),[P+"/slice"]:sl.join(","),[P+"/stood"]:a==="double"||v>=21,...(a==="double"?{[P+"/bet"]:mine.bet*2,[P+"/doubled"]:true}:{})});
  if(window.wheelClick)window.wheelClick(.5);return;
 }
 if(a==="stand")API.write(P+"/stood",true);
 if(a==="idle")bjSeats().forEach(([id,s])=>{if(inHand(s)&&!s.stood)API.write("hub/bj/seats/"+id+"/stood",true);});
}
/* Each hand is charged and paid once per browser. The flag in the room can lag behind a fast update. */
function once(tag){
 const k="srBj:"+API.room()+":"+tag;
 try{if(localStorage.getItem(k))return false;localStorage.setItem(k,"1");}catch(e){if(once.mem[k])return false;once.mem[k]=1;}
 return true;
}
once.mem={};
/* Runs on every page: charge your bet, play the dealer once everyone's done, collect your winnings. */
function bjTick(){
 if(!API.room())return;
 const m=bjMeta(),mine=(bj().seats||{})[me()],P="hub/bj/seats/"+me();
 if(m.phase==="play"&&inHand(mine)&&mine.charged===false&&mine.n===m.n&&once(m.n+":"+(m.dealer||"")+":c")){
  API.write(P+"/charged",true);addCoins(-(mine.doubled?mine.bet/2:mine.bet),"Blackjack bet");
 }
 const players=bjSeats().filter(([,s])=>inHand(s)&&s.n===m.n);
 if(m.phase==="play"&&players.length&&players.every(([,s])=>s.stood)){
  /* The dealer draws from their own run of cards, so every page gets the same result. */
  const d=split(m.dealer),sl=split(m.dslice);
  const anyLive=players.some(([,s])=>C.bj(split(s.cards))<=21);
  while(anyLive&&C.bj(d)<17&&sl.length)d.push(sl.shift());
  API.update({"hub/bj/meta/dealer":d.join(","),"hub/bj/meta/dslice":sl.join(","),"hub/bj/meta/phase":"done","hub/bj/meta/ts":API.TS});
 }
 if(m.phase==="done"&&inHand(mine)&&mine.n===m.n&&!mine.paid&&once(m.n+":"+split(m.dealer).slice(0,2).join(",")+":p")){
  const cs=split(mine.cards),v=C.bj(cs),d=split(m.dealer),dv=C.bj(d),bet=mine.bet||0;
  let back=0,res;
  if(v>21)res="Bust −"+bet;
  else if(C.isBlackjack(cs)&&!C.isBlackjack(d)){back=Math.round(bet*2.5);res="+"+(back-bet)+" Blackjack!";}
  else if(C.isBlackjack(d)&&!C.isBlackjack(cs))res="Dealer blackjack −"+bet;
  else if(dv>21||v>dv){back=bet*2;res="+"+bet;}
  else if(v===dv){back=bet;res="Push";}
  else res="−"+bet;
  API.update({[P+"/paid"]:true,[P+"/res"]:res,...(mine.doubled?{[P+"/bet"]:bet/2,[P+"/doubled"]:null}:{})});
  if(back)addCoins(back,"Blackjack: "+res);else API.toast("🃏 Blackjack: "+esc(res));
 }
}

/* ======================= Poker (Texas Hold'em) ======================= */
const SB=5,BB=10,BUYIN=200;
const pk=()=>hub().pk||{};
const pkSeats=()=>Object.entries(pk().seats||{}).filter(([,s])=>s&&s.chips!=null).sort((a,b)=>(a[1].at||0)-(b[1].at||0));
const hand=()=>{try{return pk().g?JSON.parse(pk().g):null;}catch(e){return null;}};
const live=g=>g&&g.street!=="show";
const active=g=>g.order.filter(id=>!g.folded[id]);
function nextFrom(g,id,pred){const o=g.order;let i=o.indexOf(id);for(let k=0;k<o.length;k++){i=(i+1)%o.length;if(pred(o[i]))return o[i];}return null;}
const canAct=g=>id=>!g.folded[id]&&g.contrib[id]<g.cap;
function pkDeal(){
 const seats=pkSeats().filter(([,s])=>s.chips>=BB);
 if(seats.length<2){API.toast("Need 2 players with at least "+BB+" chips");return;}
 const prev=hand(),order=seats.map(([id])=>id),deck=C.deck();
 const dealer=prev&&prev.order?nextFrom({order},prev.dealer||order[0],()=>true)||order[0]:order[0];
 const stacks={};seats.forEach(([id,s])=>stacks[id]=s.chips);
 const cap=Math.min(...order.map(id=>stacks[id]));
 const g={n:((prev&&prev.n)||0)+1,order,dealer,stacks,hole:{},board:"",deck:"",pot:0,bets:{},contrib:{},folded:{},acted:{},cap,street:"pre",turn:null,ts:Date.now(),result:null};
 order.forEach(id=>{g.hole[id]=deck.splice(0,2).join(",");g.bets[id]=0;g.contrib[id]=0;});
 g.deck=deck.join(",");
 /* Blinds. Heads-up the dealer is the small blind. */
 const sb=order.length===2?dealer:nextFrom(g,dealer,()=>true),bb=nextFrom(g,sb,()=>true);
 const post=(id,amt)=>{amt=Math.min(amt,g.cap-g.contrib[id]);g.bets[id]+=amt;g.contrib[id]+=amt;g.stacks[id]-=amt;g.pot+=amt;};
 post(sb,SB);post(bb,BB);g.bb=bb;
 g.turn=nextFrom(g,bb,canAct(g));
 pkSave(g);
 if(window.squadPost)window.squadPost("dealt poker hand #"+g.n,"♠️ Poker");
}
function pkSave(g){g.ts=Date.now();API.write("hub/pk/g",JSON.stringify(g));}
const toCall=(g,id)=>Math.max(...g.order.map(x=>g.bets[x]))-g.bets[id];
function pkAct(a,amt){
 const g=hand();if(!g||!live(g)||g.turn!==me())return;
 const id=me(),call=Math.min(toCall(g,id),g.cap-g.contrib[id]);
 const put=n=>{n=Math.max(0,Math.min(n,g.cap-g.contrib[id],g.stacks[id]));g.bets[id]+=n;g.contrib[id]+=n;g.stacks[id]-=n;g.pot+=n;return n;};
 if(a==="fold")g.folded[id]=true;
 else if(a==="call")put(call);
 else if(a==="raise"){
  const n=put(call+Math.max(BB,amt||BB));
  if(n>call)g.order.forEach(x=>{if(x!==id)g.acted[x]=false;});
 }
 g.acted[id]=true;
 pkAdvance(g);
}
function pkAdvance(g){
 const alive=active(g);
 if(alive.length===1){pkWin(g,[alive[0]],"Everyone else folded");return;}
 const top=Math.max(...g.order.map(x=>g.bets[x]));
 const done=alive.every(id=>g.contrib[id]>=g.cap||(g.acted[id]&&g.bets[id]===top));
 if(!done){g.turn=nextFrom(g,g.turn,id=>canAct(g)(id)&&!(g.acted[id]&&g.bets[id]===top))||nextFrom(g,g.turn,canAct(g));pkSave(g);return;}
 /* Next street. If nobody can bet any more, deal everything out. */
 const deck=split(g.deck),board=split(g.board);
 const deal=n=>{board.push(...deck.splice(0,n));};
 const nextStreet=()=>{
  if(g.street==="pre"){deal(3);g.street="flop";}
  else if(g.street==="flop"){deal(1);g.street="turn";}
  else if(g.street==="turn"){deal(1);g.street="river";}
  else g.street="show";
 };
 nextStreet();
 const canBet=alive.filter(id=>g.contrib[id]<g.cap);
 while(g.street!=="show"&&canBet.length<2)nextStreet();
 g.board=board.join(",");g.deck=deck.join(",");
 if(g.street==="show"){pkShowdown(g);return;}
 g.order.forEach(x=>{g.bets[x]=0;g.acted[x]=false;});
 g.turn=nextFrom(g,g.dealer,canAct(g));
 pkSave(g);
}
function pkShowdown(g){
 const board=split(g.board),alive=active(g);
 let best=null,winners=[];
 alive.forEach(id=>{const s=C.best(split(g.hole[id]).concat(board));const c=best?C.cmp(s,best):1;if(c>0){best=s;winners=[id];}else if(c===0)winners.push(id);});
 pkWin(g,winners,C.handName(best),true);
}
function pkWin(g,winners,why,show){
 const share=Math.floor(g.pot/winners.length);let rem=g.pot-share*winners.length;
 winners.forEach(id=>{g.stacks[id]+=share+(rem>0?1:0);rem--;});
 g.result={winners,why,pot:g.pot,show:!!show};g.pot=0;g.street="show";g.turn=null;
 pkSave(g);
 /* Chips go back onto the seats so people can leave or play the next hand. */
 const u={};g.order.forEach(id=>{if((pk().seats||{})[id])u["hub/pk/seats/"+id+"/chips"]=g.stacks[id];});API.update(u);
 if(window.squadPost)window.squadPost(winners.map(nameOf).join(" & ")+" won "+g.result.pot+" chips ("+why+")","♠️ Poker");
}
function pkSit(){
 const n=Math.min(BUYIN,gold());if(n<BB){API.toast("You need at least "+BB+" coins");return;}
 addCoins(-n,"Poker buy-in");API.write("hub/pk/seats/"+me(),{chips:n,at:API.TS});
 if(window.hubStopWaiting)window.hubStopWaiting();
}
function pkLeave(){
 const s=(pk().seats||{})[me()],g=hand();if(!s)return;
 if(g&&live(g)&&g.order.includes(me())&&!g.folded[me()]){API.toast("Fold or finish the hand first");return;}
 const chips=g&&live(g)&&g.order.includes(me())?g.stacks[me()]:s.chips;
 API.remove("hub/pk/seats/"+me());
 if(chips)addCoins(chips,"Cashed out of poker");
}
function pkHtml(){
 const g=hand(),seats=pkSeats(),mine=(pk().seats||{})[me()];
 let h='<div class="mg-kicker">♠️ Texas Hold\'em · blinds '+SB+'/'+BB+' · buy in with up to '+BUYIN+' coins</div><h2>Poker table</h2><div class="hc-felt">';
 if(g){
  const showAll=g.street==="show"&&g.result&&g.result.show;
  h+='<div class="hc-pot">Pot '+g.pot+(g.street!=="show"?' · '+g.street.replace("pre","pre-flop"):'')+'</div>'+cardsRow(split(g.board))+
   '<div style="color:#c9c2b0;font-size:.75rem;text-align:center">Max anyone can put in this hand: '+g.cap+'</div>';
  g.order.forEach(id=>{
   const hole=split(g.hole[id]),mineH=id===me(),reveal=mineH||(showAll&&!g.folded[id]);
   let note=(g.folded[id]?'Folded':'Stack '+g.stacks[id]+(g.bets[id]?' · bet '+g.bets[id]:''))+(id===g.dealer?' · 🔘':'');
   if(g.result&&g.result.winners.includes(id))note+=' <span class="hc-res w">🏆 '+esc(g.result.why)+'</span>';
   h+='<div class="hc-seat'+(mineH?' me':'')+(g.turn===id?' turn':'')+'"><div><b>'+esc(nameOf(id))+'</b><br><small>'+note+'</small></div>'+(g.folded[id]?'':cardsRow(hole,reveal?null:0))+'</div>';
  });
 }
 const out=seats.filter(([id])=>!g||!g.order.includes(id));
 if(out.length)h+='<p style="color:#c9c2b0;margin:8px 0 0">Seated for next hand: '+out.map(([id,s])=>esc(nameOf(id))+' ('+s.chips+')').join(", ")+'</p>';
 if(!g&&!seats.length)h+='<p style="color:#c9c2b0">Nobody is sitting yet.</p>';
 h+='</div><div class="hc-act">';
 if(!mine)h+='<button class="btn small" data-pk="sit" type="button">🪑 Sit down ('+Math.min(BUYIN,gold())+' coins)</button>';
 if(g&&live(g)&&g.turn===me()){
  const call=Math.min(toCall(g,me()),g.cap-g.contrib[me()]);
  h+='<button class="btn secondary small" data-pk="fold" type="button">Fold</button>'+
   '<button class="btn small" data-pk="call" type="button">'+(call?'Call '+call:'Check')+'</button>'+
   (g.contrib[me()]+call<g.cap?'<label style="color:#c9c2b0">Raise <input type="number" id="pkRaise" min="'+BB+'" step="5" value="'+(BB*2)+'"></label><button class="btn small" data-pk="raise" type="button">Raise</button>'+
   '<button class="btn secondary small" data-pk="allin" type="button">All in ('+(g.cap-g.contrib[me()])+')</button>':'');
 }else if(g&&live(g)){
  h+='<small style="color:#c9c2b0">'+esc(nameOf(g.turn))+'\'s turn…</small>';
  if(Date.now()-(g.ts||0)>IDLE_MS&&g.turn!==me()&&mine)h+='<button class="btn secondary small" data-pk="idle" type="button">⏩ Fold for '+esc(nameOf(g.turn))+' (idle)</button>';
 }else if(mine){
  h+='<button class="btn small" data-pk="deal" type="button">🂠 Deal '+(g?'next ':'')+'hand</button><button class="btn secondary small" data-pk="leave" type="button">Cash out ('+mine.chips+')</button>';
 }
 h+='<button class="btn secondary small" data-x type="button">Close</button></div><p class="mg-sub">Your coins: <b>🪙 '+gold()+'</b>. Leaving the table turns your chips back into coins. Real gold isn\'t touched.'+refillBtn()+'</p>';
 return h;
}

document.addEventListener("click",e=>{
 if(!box||!box.contains(e.target))return;
 const t=e.target.closest("button");if(!t||t.disabled)return;
 if(t.hasAttribute("data-x")){close();return;}
 if(t.hasAttribute("data-refill")){refill();lastH="";render();return;}
 if(t.dataset.bj)bjAct(t.dataset.bj);
 const a=t.dataset.pk;
 if(a==="sit")pkSit();
 if(a==="leave")pkLeave();
 if(a==="deal")pkDeal();
 if(a==="fold"||a==="call")pkAct(a);
 if(a==="raise")pkAct("raise",Math.round(Number((box.querySelector("#pkRaise")||{}).value)||BB));
 if(a==="allin")pkAct("raise",1e9);
 if(a==="idle"){const g=hand();if(g&&live(g)&&Date.now()-g.ts>IDLE_MS){g.folded[g.turn]=true;g.acted[g.turn]=true;pkAdvance(g);}}
});

/* Your-turn ping for poker. */
let pinged="";
function pkPing(){const g=hand();if(g&&live(g)&&g.turn===me()&&which!=="pk"){const k=g.n+":"+g.street+":"+g.ts;if(pinged!==k){pinged=k;API.toast('♠️ Your turn at the poker table. <a href="#pregameHub" style="color:#0ac8b9">Open the hub</a>',5000);}}}

const refillBtn=()=>gold()<BB*2?' <button class="btn small" data-refill type="button">🪙 Broke? Take '+REFILL+'</button>':'';
function cardsHtml(){
 const b=bjSeats(),m=bjMeta(),g=hand(),p=pkSeats();
 return '<div class="hub-card"><h3>🃏 Blackjack</h3><p>Everyone plays their own hand against the dealer. Bets 10–100 coins.</p>'+
  '<div class="hub-row"><span>'+(b.length?b.map(([id])=>window.hubAwayName?window.hubAwayName(id):esc(nameOf(id))).join(", "):'Empty table')+'<br><small>'+(m.phase==="play"?'Hand in progress':'Between hands')+'</small></span><button class="btn small" data-cards="bj" type="button">Open table</button></div></div>'+
  '<div class="hub-card"><h3>♠️ Poker</h3><p>Texas Hold\'em with hub coins. Blinds '+SB+'/'+BB+'.</p>'+
  '<div class="hub-row"><span>'+(p.length?p.map(([id,s])=>(window.hubAwayName?window.hubAwayName(id):esc(nameOf(id)))+' ('+s.chips+')').join(", "):'Empty table')+'<br><small>'+(g&&live(g)?'Hand #'+g.n+' in progress':'Between hands')+'</small></span><button class="btn small" data-cards="pk" type="button">Open table</button></div></div>';
}

API.onChange(()=>{bjTick();render();pkPing();});
setInterval(()=>{if(which)render();},5000);
window.hubCards={coinsOf,START,cardsHtml,open:openModal,close,_pk:{hand,pkAct,pkDeal}};
if(window.hubRedraw)window.hubRedraw();
})();
