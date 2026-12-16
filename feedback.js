(function(){
/* Feedback: "How did that game feel?" on a 1-10 face scale pops up by itself at the end of each
   game (once your K/D/A is in). The 💬 Feedback button by your gold is just for written feedback. It's sent to the site owner (feedback/<push> in Firebase, which
   only the owner can read in the Firebase console) and gives you something back:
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

/* 😃 The face rating pops up by itself at the end of each game (once your K/D/A is in). */
window.openRating=function(){
 let rating=0;const paid=paidThisSession();
 const c=modal('<div class="mg-kicker">🏁 Game over</div><h2>How did that game feel?</h2>'+
  '<p class="mg-sub">1 is furious, 10 is the best night ever.'+(paid?'':' <b class="gb-gold">+'+REWARD+' gold</b> for answering (once a session).')+'</p>'+
  '<div class="fb-faces">'+FACES.map((f,i)=>'<button type="button" data-r="'+(i+1)+'" title="'+(i+1)+'/10">'+f+'<small>'+(i+1)+'</small></button>').join("")+'</div>'+
  '<div class="mg-row"><button class="btn" id="fbSend" type="button" disabled>Send</button><button class="btn secondary" id="fbX" type="button">Skip</button></div>');
 c.querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>{rating=+b.dataset.r;c.querySelectorAll("[data-r]").forEach(x=>x.classList.toggle("on",x===b));c.querySelector("#fbSend").disabled=false;});
 c.querySelector("#fbX").onclick=close;
 c.querySelector("#fbSend").onclick=()=>{if(rating)send(rating,"");};
};
/* 💬 Feedback button: just ideas, bugs and complaints. */
window.openFeedback=function(){
 const c=modal('<div class="mg-kicker">Feedback</div><h2>Got something to say?</h2>'+
  '<p class="mg-sub">Ideas, bugs, things that felt off. It goes straight to the site owner.</p>'+
  '<textarea class="fb-text" id="fbText" maxlength="600" placeholder="Ideas, bugs, complaints about Adam…"></textarea>'+
  '<div class="mg-row"><button class="btn" id="fbSend" type="button">Send</button><button class="btn secondary" id="fbX" type="button">Not now</button></div>');
 c.querySelector("#fbX").onclick=close;
 c.querySelector("#fbSend").onclick=()=>{const t=c.querySelector("#fbText").value.trim();if(!t)return;post(null,t);
  modal('<div class="mg-kicker">Feedback</div><h2>Thanks! 💌</h2><p class="mg-sub">Got it.</p><button class="btn" id="fbDone" type="button">Back to the wheel</button>');box.querySelector("#fbDone").onclick=close;};
};
function post(rating,text){
 const r=(API.state().round)||{};
 fetch(DB+"/feedback.json",{method:"POST",body:JSON.stringify({by:playerNames[me()]||me(),rating,text:text.slice(0,600),room:API.room()||"solo",game:r.n||0,ts:{".sv":"timestamp"}})}).catch(()=>{});
}
/* Pop the rating once per game, after your K/D/A is in and nothing else is open. */
const ratedKey=n=>"srRated:"+(API.room()||"solo")+":"+me()+":"+n;
function maybeRate(){
 if(!G||!G.round)return;
 const r=G.round();
 if(r.phase!=="done"||!(r.kda||{})[me()])return;
 try{if(localStorage.getItem(ratedKey(r.n)))return;}catch(e){return;}
 if(document.querySelector(".mg-overlay")||(document.getElementById("buildGuidePopup")&&!document.getElementById("buildGuidePopup").classList.contains("hidden")))return;
 try{localStorage.setItem(ratedKey(r.n),"1");}catch(e){}
 window.openRating();
}
API.onChange(()=>setTimeout(maybeRate,1500));
setInterval(maybeRate,4000);

function send(rating,text){
 post(rating,text);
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
 }else if(rating<=9){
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
