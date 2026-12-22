(function(){
/* 🏆 Achievements: little cards you unlock by playing. Each player has their own, saved on their phone
   (localStorage srAch:<player>). Open them from ⚙️ Settings → 🏆 Achievements.
   Unlocks come from the Riot match once it's pulled at 🏁 Game over, and from things you do on the site.
   When you unlock one, you get a toast and the room sees it in the activity feed. */
const API=window.squadAPI,G=window.srGamble;if(!API||!G)return;
const me=()=>currentPlayer;
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* [id, emoji, name, how to get it, group, secret] */
const LIST=[
 ["spin","🎡","First Spin","Spin the wheel for the first time.","Wheel"],
 ["lock","🔒","Committed","Lock in a pick.","Wheel"],
 ["undo","↶","Second Thoughts","Undo a Lock In.","Wheel"],
 ["reroll5","🎲","Reroll Addict","Use 5 rerolls in one session.","Wheel"],
 ["skip","⏭","Just Here for the Bets","Skip the wheel for a game.","Wheel"],
 ["jackpot","🎰","Jackpot!","Lock in a Jackpot wheel result.","Wheel"],
 ["mains","🎯","Comfort Pick","Lock in a champ from 🎯 Mains.","Wheel"],

 ["win","🏆","First Win","Win a game played through the site.","Games"],
 ["win5","🥉","Regular","Win 5 games.","Games",false,["all",5]],
 ["win10","🥈","Veteran","Win 10 games.","Games",false,["all",10]],
 ["win25","🥇","Legend of the Rift","Win 25 games.","Games",false,["all",25]],
 ["streak3","🔥","Heating Up","Win 3 games in a row in one session.","Games"],
 ["funwin","🎉","Proof of Concept","Win a game on a Fun build.","Games"],
 ["funwin5","🧪","It Actually Works","Win 5 games on Fun builds.","Games",false,["fun",5]],
 ["funwin10","🧙","Off-Meta Master","Win 10 games on Fun builds.","Games",false,["fun",10]],
 ["funloss","🤡","It Was Never Going to Work","Lose on a Fun build with a KDA under 1.","Games"],
 ["rulewin","📜","Rules Lawyer","Win a game while following a Rules wheel rule.","Games"],
 ["rulewin5","⚖️","Rules Expert","Win 5 games on Rules wheel rules.","Games",false,["rule",5]],
 ["rulewin10","👨‍⚖️","Supreme Court","Win 10 games on Rules wheel rules.","Games",false,["rule",10]],
 ["lowwin","🐣","Low Mastery Legend","Win on a Low Mastery pick.","Games"],
 ["lowwin5","🐥","Fast Learner","Win 5 games on Low Mastery picks.","Games",false,["low",5]],
 ["lowwin10","🦅","Main Material","Win 10 games on Low Mastery picks.","Games",false,["low",10]],
 ["mainswin5","🛋️","Comfort Zone","Win 5 games on 🎯 Mains picks.","Games",false,["top",5]],
 ["mainswin10","🎯","One-Trick Energy","Win 10 games on 🎯 Mains picks.","Games",false,["top",10]],
 ["speed","⚡","Speedrun","Win in under 20 minutes.","Games"],
 ["long","🐢","The Long Game","Play a game that goes 40+ minutes.","Games"],

 ["fb","🩸","First Blood","Get first blood.","Plays"],
 ["deathless","😇","Untouchable","Finish a game with 0 deaths.","Plays"],
 ["triple","⚔️","Triple Threat","Get a triple kill.","Plays"],
 ["quadra","🗡️","So Close","Get a quadra kill.","Plays"],
 ["penta","👑","PENTAKILL","Get a pentakill.","Plays"],
 ["kills15","💥","Killing Spree","Get 15+ kills in one game.","Plays"],
 ["assists25","🤝","Team Player","Get 25+ assists in one game.","Plays"],
 ["deaths12","💀","Gray Screen Enjoyer","Die 12+ times in one game.","Plays"],
 ["cs9","🌾","Farmer","Hit 9+ CS per minute.","Plays"],
 ["wards30","👁️","Ward Warden","Place 30+ wards in one game.","Plays"],
 ["pings25","❓","Ping Lord","Ping 25+ times in one game.","Plays"],
 ["omw10","🏃","On My Way","Ping \"on my way\" 10+ times in one game.","Plays"],

 ["rich","💰","High Roller","Have 1,000 gold at once.","Gold"],
 ["broke","🪙","Broke","Hit 0 gold.","Gold"],
 ["mgwin","🕹️","Minigame Winner","Win a minigame.","Gold"],
 ["rumble","⚡","Rumble Champ","Win the Reroll Rumble.","Gold"],

 ["feedback","💬","Heard","Send written feedback.","Other"],
 ["rate","😃","Critic","Rate a game.","Other"],
 ["built","💪","Built Different","Die 15+ times and still win.","Plays",true],
 ["blind","🙈","Blind Faith","Play a 25+ minute game without placing a single ward.","Plays",true],
 ["sabowin","😤","Sabotage Survivor","Win a game after a friend sabotaged you.","Games",true],
 ["mafia1","🔪","Mafia Magnet","Get taken out on night 1 of Mafia three times.","Other",true],
 ["flash","🤍","Flashbanged","Get flashbanged in Super Light mode.","Other",true],
 ["all","🌟","Completionist","Unlock every other achievement.","Other",true]
];
 /* Win counts for the tiered achievements: srAchWins:<player> {all, fun, rule, low, top}. Counted from now on. */
const winKey=()=>"srAchWins:"+me();
function wins(){try{return JSON.parse(localStorage.getItem(winKey())||"{}");}catch(e){return {};}}
function setWins(w){try{localStorage.setItem(winKey(),JSON.stringify(w));}catch(e){}}
const BY=Object.fromEntries(LIST.map(a=>[a[0],a]));
const key=id=>"srAch:"+id;
function mine(id){try{return JSON.parse(localStorage.getItem(key(id||me()))||"{}");}catch(e){return {};}}
function save(o){try{localStorage.setItem(key(me()),JSON.stringify(o));}catch(e){}}
function unlock(id){
 const a=BY[id];if(!a||!me())return;
 const got=mine();if(got[id])return;
 got[id]=Date.now();save(got);
 API.toast('🏆 <b>Achievement unlocked:</b> '+a[1]+' '+esc(a[2]),5000);
 if(window.wheelChime)window.wheelChime();
 if(window.squadPost)window.squadPost("unlocked "+a[1]+" "+a[2],"🏆 Achievement");
 if(id!=="all"&&LIST.every(x=>x[0]==="all"||got[x[0]]))setTimeout(()=>unlock("all"),1200);
}

/* ---- from the Riot match ---- */
const seenKey=()=>"srAchSeen:"+me();
function seen(){try{return JSON.parse(localStorage.getItem(seenKey())||"[]");}catch(e){return [];}}
function checkMatch(){
 const r=G.round();const m=r&&r.match;if(!m||!m.squad)return;
 const p=m.squad[me()];if(!p)return;
 const tag=String(m.matchId||r.n),s=seen();if(s.includes(tag))return;
 try{localStorage.setItem(seenKey(),JSON.stringify(s.concat([tag]).slice(-50)));}catch(e){}
 const lock=(G.myLock&&G.myLock())||{},win=!!m.win,min=(m.seconds||0)/60,kda=((p.k||0)+(p.a||0))/Math.max(1,p.d||0);
 if(win){const w=wins();w.all=(w.all||0)+1;if(["fun","rule","low","top"].includes(lock.kind))w[lock.kind]=(w[lock.kind]||0)+1;setWins(w);
  LIST.forEach(a=>{if(a[6]&&(w[a[6][0]]||0)>=a[6][1])unlock(a[0]);});}
 if(win)unlock("win");
 if(win&&lock.kind==="fun")unlock("funwin");
 if(!win&&lock.kind==="fun"&&kda<1)unlock("funloss");
 if(win&&lock.kind==="rule")unlock("rulewin");
 if(win&&lock.kind==="low")unlock("lowwin");
 if(win&&min&&min<20)unlock("speed");
 if(min>=40)unlock("long");
 if(p.firstBlood)unlock("fb");
 if(p.d===0)unlock("deathless");
 if(p.multi>=3)unlock("triple");
 if(p.multi>=4)unlock("quadra");
 if(p.multi>=5)unlock("penta");
 if(p.k>=15)unlock("kills15");
 if(p.a>=25)unlock("assists25");
 if(p.d>=12)unlock("deaths12");
 if(min&&p.cs!=null&&p.cs/min>=9)unlock("cs9");
 if(p.wards>=30)unlock("wards30");
 if(p.pings>=25)unlock("pings25");
 if(p.omw>=10)unlock("omw10");
 if(win&&p.d>=15)unlock("built");
 if(min>=25&&p.wards===0)unlock("blind");
 if(win){const hits=((API.state().shop||{}).hits)||{};if(Object.values(hits).some(h=>h&&h.to===me()&&h.round===r.n&&h.res==="applied"))unlock("sabowin");}
 /* 3 wins in a row: this game plus the session's earlier games */
 if(win){const games=(G.session&&G.session().games)||{};let n=0;
  for(let k=r.n;k>0;k--){const g=k===r.n?{win}:games[k];if(!g||!g.win)break;n++;}
  if(n>=3)unlock("streak3");}
}

/* ---- from the site ---- */
function checkState(){
 if(!me())return;
 const g=G.goldOf(me());if(g>=1000)unlock("rich");if(g<=0)unlock("broke");
 const rr=(((G.session&&G.session())||{}).rr||{})[me()]||0;if(rr>=5)unlock("reroll5");
 const l=G.lockedFor(me())&&G.myLock&&G.myLock();
 if(l){if(l.kind==="skip")unlock("skip");else unlock("lock");if(l.kind==="jackpot")unlock("jackpot");if(l.kind==="top")unlock("mains");}
 checkMatch();
 checkMafia();
}
/* 🔪 Taken out on night 1: the night 1 news is the second line of the Mafia log. Counted once per game. */
function checkMafia(){
 const mf=((API.state().hub)||{}).mf;if(!mf||!mf.s)return;
 let s;try{s=JSON.parse(mf.s);}catch(e){return;}
 if(!s||!s.roles||!s.roles[me()]||!s.log||!s.log[1])return;
 const nm=(typeof playerNames!=="undefined"&&playerNames[me()])||me();
 if(!s.log[1].startsWith("🌅 "+nm+" "))return;
 const tag=JSON.stringify(s.roles),k="srMafia1:"+me();let seen=[];try{seen=JSON.parse(localStorage.getItem(k)||"[]");}catch(e){}
 if(seen.includes(tag))return;seen=seen.concat([tag]).slice(-20);try{localStorage.setItem(k,JSON.stringify(seen));}catch(e){}
 if(seen.length>=3)unlock("mafia1");
}
API.onChange(()=>setTimeout(checkState,300));setInterval(checkState,5000);setTimeout(checkState,1500);
const spinBtn=document.getElementById("spinActiveWheel");if(spinBtn)spinBtn.addEventListener("click",()=>unlock("spin"));
const cv=document.getElementById("activeWheelCanvas");if(cv)cv.addEventListener("click",()=>unlock("spin"));
/* Minigames: any win counts. */
if(window.openMinigame){const prev=window.openMinigame;window.openMinigame=function(done,...rest){return prev.call(this,function(won){if(won)unlock("mgwin");return done&&done.apply(this,arguments);},...rest);};}

/* ---- the cards (⚙️ Settings → 🏆 Achievements) ---- */
const st=document.createElement("style");st.textContent=`
.ach-card{width:min(100%,720px)!important}
.ach-groups{max-height:65vh;overflow-y:auto;text-align:left;margin-top:8px}
.ach-groups h4{margin:12px 2px 6px;color:#c8aa6e;font:800 .72rem system-ui;letter-spacing:.08em;text-transform:uppercase}
.ach-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}
.ach{border:1px solid #2f4258;border-radius:10px;padding:10px 8px;background:#0f1c2c;text-align:center}
.ach .i{font-size:1.7rem;line-height:1.2}
.ach b{display:block;color:#f0e6d2;font-size:.9rem;margin:3px 0 2px}
.ach small{display:block;color:#a09b8c;font-size:.74rem;line-height:1.3}
.ach.on{border-color:#c8aa6e;background:linear-gradient(180deg,#1d2a3d,#0f1c2c);box-shadow:0 0 12px #c8aa6e33}
.ach.on small.d{color:#c8aa6e;margin-top:4px}
.ach.off{opacity:.55}.ach.off .i{filter:grayscale(1)}
.ach-bar{height:8px;border-radius:99px;background:#1b2a3d;overflow:hidden;margin:6px auto 0;max-width:320px}
.ach-bar i{display:block;height:100%;background:linear-gradient(90deg,#c8aa6e,#f1d99a)}`;
document.head.appendChild(st);
function open(){
 const got=mine(),w=wins(),n=LIST.filter(a=>got[a[0]]).length;
 const groups=[...new Set(LIST.map(a=>a[4]))];
 const day=t=>new Date(t).toLocaleDateString(undefined,{month:"short",day:"numeric"});
 const o=document.createElement("div");o.className="mg-overlay";
 o.innerHTML='<div class="mg-card ach-card"><div class="mg-kicker">🏆 Achievements</div><h2>'+esc(playerNames[me()]||me())+'</h2>'+
  '<p class="mg-sub">'+n+' of '+LIST.length+' unlocked</p><div class="ach-bar"><i style="width:'+Math.round(n/LIST.length*100)+'%"></i></div>'+
  '<div class="ach-groups">'+groups.map(g=>'<h4>'+g+'</h4><div class="ach-grid">'+LIST.filter(a=>a[4]===g).map(a=>{const on=got[a[0]],hide=a[5]&&!on;
   return '<div class="ach '+(on?'on':'off')+'"><div class="i">'+(hide?'❔':a[1])+'</div><b>'+(hide?'Secret':esc(a[2]))+'</b><small>'+(hide?'Keep playing to find out.':esc(a[3]))+'</small>'+(on?'<small class="d">Unlocked '+day(on)+'</small>':a[6]?'<small class="d" style="color:#8f8a7c">'+Math.min(w[a[6][0]]||0,a[6][1])+' / '+a[6][1]+'</small>':'')+'</div>';}).join("")+'</div>').join("")+'</div>'+
  '<div class="mg-row"><button class="btn" data-x type="button">Close</button><button class="btn secondary small" data-reset type="button">↺ Reset</button></div></div>';
 document.body.appendChild(o);
 o.addEventListener("click",e=>{
  if(e.target.closest("[data-reset]")){
   if(!confirm("Reset all of "+(playerNames[me()]||me())+"'s achievements and win counts on this phone? This can't be undone."))return;
   try{localStorage.removeItem(key(me()));localStorage.removeItem(winKey());}catch(x){}
   o.remove();open();API.toast("🏆 Achievements reset. Fresh start!");return;}
  if(e.target===o||e.target.closest("[data-x]"))o.remove();});
}
window.srAch={unlock,open,count:()=>{const g=mine();return [LIST.filter(a=>g[a[0]]).length,LIST.length];}};
})();
