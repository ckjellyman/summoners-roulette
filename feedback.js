(function(){
/* Feedback: "How did that game feel?" on a 1-10 face scale pops up by itself at the end of each
   game (once your K/D/A is in). The 💬 Feedback button by your gold is just for written feedback. Written feedback is sent to the site owner (feedback/<push> in Firebase, which
   only the owner can read in the Firebase console). Face ratings stay with the session (session/ratings in the room)
   and show as an average in 📊 Session stats. A rating gives you something back:
     1-2  kittens to cheer you up        3-4  a happy playlist
     5-9  a League compliment            10   bonus gold
     6 or under: sometimes a free solo gamble token
   Every rating pays 100 gold, once per session (per room, or solo until ↻ New Session). */
const DB="https://summoner-s-roulette-default-rtdb.firebaseio.com";
const API=window.squadAPI,G=window.srGamble;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const REWARD=100,TOP_BONUS=50,TOKEN_CHANCE=0.35;
const FACES=["😡","😠","😤","😞","😕","😐","🙂","😊","😁","😄"];
const PLAYLIST="https://open.spotify.com/search/happy%20hits/playlists";
const COMPLIMENTS=[
 "Your CS was so clean the minions filed a thank-you note.",
 "That ult timing? Riot is studying the replay.",
 "You warded like someone who has been facechecked before and swore never again.",
 "Your map awareness is so good you probably saw the gank before the jungler planned it.",
 "Nobody else could have made that build work. Honestly, nobody else would have tried.",
 "You flashed forward with confidence. That's leadership.",
 "Your trading in lane was crisp. The enemy laner is rethinking their life choices.",
 "You died for the team, and the team will remember. Probably.",
 "That teamfight positioning? Textbook. The textbook is about you.",
 "Your last hits under tower were genuinely beautiful.",
 "You took that skirmish like it owed you money.",
 "Even your deaths had good spacing.",
 "You pinged the objective timers like a true shotcaller.",
 "That dodge was so clean the skillshot apologized.",
 "Your mechanics are crisp. Your vibes are crisper.",
 "You never typed in all chat. Truly the strongest player in the lobby.",
 "Your recall timing was perfect. You came back with exactly the right item.",
 "You played the low mastery pick like it was your main. Respect.",
 "That combo was so fast the enemy's camera is still catching up.",
 "You carried the vibes, and the vibes carry games.",
 "Your rotations were so smooth the enemy thought there were two of you.",
 "You stole that camp and they'll never know it was you.",
 "That was the cleanest kite I've seen since the last time you kited.",
 "Win or lose, your build was the most interesting one on the map."
];
const HYPE=["Certified good game. 🏆","That's a highlight-reel game right there.","MVP behavior. Screenshot the scoreboard.","You're on fire. Queue again immediately."];

const css=`
.fb-bar{position:fixed;left:50%;bottom:12px;z-index:1050;width:min(94vw,420px);transform:translateX(-50%);padding:10px 12px 6px;background:linear-gradient(155deg,#17243a,#09111e);border:1px solid #c8aa6e;border-radius:14px;box-shadow:0 10px 30px #000c;color:#f0e6d2;animation:fbUp .3s ease-out}
.fb-bar.out{opacity:0;transform:translate(-50%,20px);transition:.25s}
@keyframes fbUp{from{opacity:0;transform:translate(-50%,30px)}to{opacity:1;transform:translateX(-50%)}}
.fb-guide{margin-top:8px;padding-top:6px;border-top:1px solid #ffffff1a;text-align:center;color:#c9c2b0}.fb-guide .gs-help{margin:4px auto 0}.fb-guide .gs-help>small{display:none}
.fb-bar-top{display:flex;align-items:center;gap:8px;font-size:.92rem}.fb-bar-top b:first-child{flex:0 1 auto}
.fb-bar-x{margin-left:auto;border:none;background:none;color:#a09b8c;font-size:1.4rem;line-height:1;cursor:pointer;padding:0 4px}
.fb-bar .fb-faces{margin:6px 0 4px}.fb-bar .fb-faces button{font-size:1.5rem;padding:4px 0}
.fb-faces{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:8px 0}
.fb-faces button{font-size:1.9rem;padding:6px 0;border-radius:10px;border:1px solid #45566d;background:#101c2c;cursor:pointer;transition:.12s;position:relative}
.fb-faces button small{position:absolute;right:4px;bottom:2px;font:700 .65rem system-ui;color:#a09b8c}
.fb-faces button:hover{transform:translateY(-2px) scale(1.06);border-color:#c8aa6e}
.fb-faces button.on{background:#2a2212;border-color:#e4c77f;box-shadow:0 0 12px #e4c77f66}
.fb-text{width:100%;box-sizing:border-box;min-height:64px;margin:6px 0;padding:8px;border-radius:8px;border:1px solid #8e7547;background:#0b1421;color:#f0e6d2;font:500 .9rem system-ui;resize:vertical}
.fb-kitten{width:100%;max-width:300px;aspect-ratio:1;object-fit:cover;border-radius:12px;border:2px solid #c8aa6e;display:block;margin:8px auto;background:#0b1421}
.fb-quote{font:600 1.05rem Georgia,serif;color:#f1d99a;margin:10px 0;line-height:1.4}
#fbOpen{margin-left:6px}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);

/* Has this player already collected the feedback gold this session? */
const soloKey=()=>"srFbGold_"+me();
function paidThisSession(){
 if(API.room())return !!((API.state().fbGold||{})[me()]);
 try{return !!localStorage.getItem(soloKey());}catch(e){return false;}
}
function markPaid(){
 if(API.room())API.write("fbGold/"+me(),true);
 else try{localStorage.setItem(soloKey(),"1");}catch(e){}
}
document.getElementById("newSession").addEventListener("click",()=>{
 if(!API.room())try{localStorage.removeItem(soloKey());}catch(e){}
});

let ov=null,box=null;
function modal(html){
 if(!ov){ov=document.createElement("div");ov.className="mg-overlay";box=document.createElement("div");box.className="mg-card";ov.appendChild(box);document.body.appendChild(ov);}
 box.innerHTML=html;return box;
}
const close=()=>{if(ov){ov.remove();ov=null;}};

/* 😃 The face rating slides up as a small bar at the end of each game (once your K/D/A is in).
   It doesn't block anything: tap a face to answer, × to skip, or just ignore it. */
let bar=null;
window.openRating=function(){
 if(bar)bar.remove();
 const paid=paidThisSession();
 bar=document.createElement("div");bar.className="fb-bar";
 bar.innerHTML='<div class="fb-bar-top"><b>🏁 How did that game feel?</b>'+(paid?'':' <span class="gb-gold">+'+REWARD+' gold</span>')+'<button type="button" class="fb-bar-x" aria-label="Skip">×</button></div>'+
  '<div class="fb-faces">'+FACES.map((f,i)=>'<button type="button" data-r="'+(i+1)+'" title="'+(i+1)+'/10">'+f+'<small>'+(i+1)+'</small></button>').join("")+'</div>'+guideFlagRow();
 document.body.appendChild(bar);
 const me_=bar,hide=()=>{if(me_.isConnected){me_.classList.add("out");setTimeout(()=>me_.remove(),250);}if(bar===me_)bar=null;};
 bar.querySelector(".fb-bar-x").onclick=hide;
 /* Flagging the guide keeps the bar open (no auto-hide while they type). */
 const fl=bar.querySelector("[data-guidehelp]");if(fl)fl.addEventListener("click",()=>clearTimeout(t));
 bar.querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>{hide();send(+b.dataset.r,"");});
 const t=setTimeout(hide,45000);
};
/* If you played a fun build this game, the bar also offers the guide's 🆘 button. */
function guideFlagRow(){
 const L=G&&G.myLock&&G.myLock(),B=window.SR_BUILDS;
 if(!L||L.kind!=="fun"||!B||!window.srGuideHelpBtn)return "";
 let list=(B.lanes[L.role]||{})[L.pick];
 if(!list)for(const lane of Object.values(B.lanes))if(lane[L.pick]){list=lane[L.pick];break;}
 if(!list||!list.length)return "";
 const d=list.length===1?list[0]:[L.pick,list[0][1]];
 return '<div class="fb-guide"><small>Played <b>'+esc(d[0])+'</b>?</small>'+window.srGuideHelpBtn(d)+'</div>';
}
/* 💬 Feedback button: just ideas, bugs and complaints. */
window.openFeedback=function(){
 const c=modal('<div class="mg-kicker">Feedback</div><h2>Got something to say?</h2>'+
  '<p class="mg-sub">Ideas, bugs, things that felt off. It goes straight to the site owner.</p>'+
  '<textarea class="fb-text" id="fbText" maxlength="600" placeholder="Ideas, bugs, complaints about Adam…"></textarea>'+
  '<div class="mg-row"><button class="btn" id="fbSend" type="button">Send</button><button class="btn secondary" id="fbX" type="button">Not now</button></div>');
 c.querySelector("#fbX").onclick=close;
 c.querySelector("#fbSend").onclick=()=>{const t=c.querySelector("#fbText").value.trim();if(!t)return;
  const b=c.querySelector("#fbSend");b.disabled=true;b.textContent="Sending…";
  post(null,t).then(()=>{close();API.toast("💌 Thanks! Feedback sent.");if(window.srAch)window.srAch.unlock("feedback");},
   err=>{close();API.toast("⚠️ Couldn't send your feedback ("+(err&&err.message||"no connection")+"). It's saved on this phone and will send next time.",7000);});};
};
/* Sends one entry. Anything Firebase doesn't accept is kept on this phone and retried later. */
const QKEY="srFbQueue";
const queue=()=>{try{return JSON.parse(localStorage.getItem(QKEY)||"[]");}catch(e){return [];}};
const setQueue=q=>{try{if(q.length)localStorage.setItem(QKEY,JSON.stringify(q.slice(-20)));else localStorage.removeItem(QKEY);}catch(e){}};
function postEntry(e){
 return fetch(DB+"/feedback.json",{method:"POST",body:JSON.stringify(Object.assign({},e,{ts:{".sv":"timestamp"}}))})
  .then(res=>{if(!res.ok)throw new Error("Firebase said "+res.status);return true;});
}
function post(rating,text){
 const r=(API.state().round)||{};
 const e={by:playerNames[me()]||me(),rating,text:text.slice(0,600),room:API.room()||"solo",game:r.n||0,at:Date.now()};
 return postEntry(e).catch(err=>{setQueue(queue().concat([e]));throw err;});
}
function retryQueue(){
 const q=queue();if(!q.length)return;
 Promise.allSettled(q.map(postEntry)).then(rs=>setQueue(q.filter((e,i)=>rs[i].status!=="fulfilled")));
}
setTimeout(retryQueue,5000);
/* Pop the rating once per game, after your K/D/A is in and nothing else is open. */
const ratedKey=n=>"srRated:"+(API.room()||"solo")+":"+me()+":"+n;
function maybeRate(){
 if(!G||!G.round)return;
 const r=G.round();
 if(r.phase!=="done"||!(r.kda||{})[me()])return;
 try{if(localStorage.getItem(ratedKey(r.n)))return;}catch(e){return;}
 if(bar||document.querySelector(".mg-overlay")||(document.getElementById("buildGuidePopup")&&!document.getElementById("buildGuidePopup").classList.contains("hidden")))return;
 try{localStorage.setItem(ratedKey(r.n),"1");}catch(e){}
 window.openRating();
}
API.onChange(()=>setTimeout(maybeRate,1500));
setInterval(maybeRate,4000);

function send(rating,text){
 /* Game ratings stay with the session (📊 Session stats shows the average); only written feedback goes to Firebase. */
 if(G.saveRating)G.saveRating(rating);
 if(window.srAch)window.srAch.unlock("rate");
 let gold=0;
 if(!paidThisSession()){gold+=REWARD;markPaid();}
 if(rating===10)gold+=TOP_BONUS;
 if(gold)G.addGold(gold,"Thanks for the feedback!");
 const token=rating<=6&&Math.random()<TOKEN_CHANCE&&G.addToken&&G.addToken();
 reward(rating,gold,token);
}
function reward(rating,gold,token){
 const face=FACES[rating-1];let body;
 if(rating<=2){
  body='<h2>'+face+' Rough one. Here, have a kitten.</h2><img class="fb-kitten" alt="A kitten" src="https://cataas.com/cat?width=400&height=400&t='+Date.now()+'" onerror="this.replaceWith(Object.assign(document.createElement(\'div\'),{className:\'fb-quote\',textContent:\'🐱🐱🐱 (the kittens are napping, but they believe in you)\'}))">'+
   '<p class="mg-sub">Next game is a fresh start.</p>';
 }else if(rating<=4){
  body='<h2>'+face+' Shake it off</h2><p class="fb-quote">Put on something happy before the next queue.</p>'+
   '<p><a class="btn secondary" href="'+PLAYLIST+'" target="_blank" rel="noopener">🎵 Happy playlists on Spotify</a></p>';
 }else{
  const msg=rating<=9?face+' Hey, nice game · “'+esc(COMPLIMENTS[Math.floor(Math.random()*COMPLIMENTS.length)])+'”':face+' '+esc(HYPE[Math.floor(Math.random()*HYPE.length)]);
  API.toast(msg+(token?' · 🎲 free gamble token!':''),5000);return;
 }
 if(false){
  body='<h2>'+face+' Hey, nice game</h2><p class="fb-quote">“'+esc(COMPLIMENTS[Math.floor(Math.random()*COMPLIMENTS.length)])+'”</p>';
 }else{
  body='<h2>'+face+' '+esc(HYPE[Math.floor(Math.random()*HYPE.length)])+'</h2><p class="fb-quote">Happiest possible rating gets a bonus: <span class="gb-gold">+'+TOP_BONUS+' gold</span>.</p>';
 }
 modal('<div class="mg-kicker">Thanks for the feedback</div>'+body+
  (gold?'<p><b class="gb-gold">+'+gold+' gold</b></p>':'')+(token?'<p>🎲 <b>Bonus: a free solo gamble token!</b></p>':'')+
  '<button class="btn" id="fbDone" type="button">Back to the wheel</button>');
 box.querySelector("#fbDone").onclick=close;
}

/* 💬 Feedback button next to your gold. */
const gs=document.getElementById("goldStatus");
if(gs){const b=document.createElement("button");b.type="button";b.id="fbOpen";b.className="btn secondary small";b.textContent="💬 Feedback";b.onclick=window.openFeedback;gs.insertAdjacentElement("afterend",b);}
})();
