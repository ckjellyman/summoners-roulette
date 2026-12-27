(function(){
/* Results from Riot: after a game, the worker's /match gives the finished game. This file turns it
   into what the site needs:
   - fetchMatch(): finds the game the squad just played (it must have started after bets opened)
   - evalSpec():   answers a bet (true / false, or null when Riot can't tell)
   - challenges(): a player's challenges for the game (their locked champion or build, plus every
     rule on their card), each one checked automatically where Riot has the data, else "ask". */
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
const riotIds=()=>(window.srLive&&window.srLive.riotIds)||{};
const proxy=()=>(window.srLive&&window.srLive.proxy)||"";

/* Squad player → their row in the match, by Riot ID (case doesn't matter). */
function squadOf(match){
 const out={},ids=riotIds();
 for(const id in ids){const p=(match.players||[]).find(x=>norm(x.riotId)===norm(ids[id]));if(p)out[id]=p;}
 return out;
}
async function getMatch(riotId){
 /* The minute in the address skips the worker's 5-minute cache, so a game that just ended shows up. */
 const r=await fetch(proxy()+"/match?riotId="+encodeURIComponent(riotId)+"&t="+Math.floor(Date.now()/60000));
 const d=await r.json().catch(()=>({}));
 if(!r.ok||d.error)throw new Error(d.error||("Server said "+r.status));
 return d;
}
/* Try each player in order until one has a game that started after `since`. */
/* used: match IDs already saved for an earlier game this session; those never count again. */
async function fetchMatch(ids,since,used){
 let lastErr=null,old=false;
 for(const id of ids){
  const rid=riotIds()[id];if(!rid)continue;
  try{
   const m=await getMatch(rid);
   /* The game has to have STARTED after `since` (bets opening, or the live game we saw), so a game that
      was already over or underway before everyone locked in never counts as this one. */
   const start=m.end&&m.seconds?m.end-m.seconds*1000:m.end;
   if(since&&start&&start<since){old=true;continue;}
   if(used&&m.matchId&&used.includes(m.matchId)){old=true;continue;}
   m.squad=squadOf(m);
   return m;
  }catch(e){lastErr=e;}
 }
 if(old)throw new Error("Riot doesn't have this game yet. It usually shows up a minute or two after the game ends");
 throw lastErr||new Error("Nobody here has a Riot ID set up");
}

/* ---------- Bets ---------- */
/* spec: {t:"team",f,min} | {t:"team",f,bool} | {t:"short",sec} | {t:"surrender"} | {t:"p",id,f,min} | {t:"p",id,f:"kd"} */
function evalSpec(spec,m){
 if(!spec||!m)return null;
 const T=m.team||{};
 if(spec.t==="team"){
  const v=T[spec.f];if(v==null)return null;
  if(spec.bool)return !!v;
  if(spec.max!=null)return v<=spec.max;
  return v>=spec.min;
 }
 if(spec.t==="short")return m.seconds!=null?m.seconds<spec.sec:null;
 if(spec.t==="surrender")return m.surrender==null?null:!!(m.win&&m.surrender);
 if(spec.t==="p"){
  const p=(m.squad||squadOf(m))[spec.id];if(!p)return null;
  if(spec.f==="kd")return p.k>p.d;
  const v=p[spec.f];if(v==null)return null;
  return v>=spec.min;
 }
 return null;
}

/* ---------- Challenges ---------- */
const FLASH=4,TELEPORT=12,CULL=1083,DARK_SEAL=1082;
function tier2Boots(){
 const items=(typeof riotAssets!=="undefined"&&riotAssets.items)||{},out=[];
 for(const id in items){const it=items[id];if((it.tags||[]).includes("Boots")&&(it.from||[]).includes("1001"))out.push(Number(id));}
 return out.length?out:[3006,3009,3020,3047,3111,3117,3158];
}
/* Rules Riot can check. Anything else is answered by the player. */
const RULE_CHECKS=[
 [/^No Tier 2 boots for 20 minutes/i,p=>{if(!p.buys)return null;const t2=tier2Boots();return !p.buys.some(([id,s])=>t2.includes(id)&&s<1200);}],
 [/^Can't take Flash/i,p=>p.spells?!p.spells.includes(FLASH):null],
 [/^Must take TP/i,p=>p.spells?p.spells.includes(TELEPORT):null],
 [/^Don't ping at all/i,p=>p.pings==null?null:p.pings===0],
 [/^Ping On My Way/i,(p,m)=>p.omw==null||!m.seconds?null:p.omw>=Math.max(1,Math.floor(m.seconds/300))],
 [/^Buy Cull or Dark Seal/i,p=>p.buys?p.buys.some(([id,s])=>(id===CULL||id===DARK_SEAL)&&s>=120):null]
];
const canCheck=rule=>RULE_CHECKS.some(([re])=>re.test(rule));
function checkRule(rule,p,m){
 const c=RULE_CHECKS.find(([re])=>re.test(rule));
 if(!c||!p)return null;
 const v=c[1](p,m);
 return v==null?null:v;
}
/* Which champion does this lock mean? */
function lockChampion(lock){
 if(!lock)return "";
 if(lock.kind==="low"||lock.kind==="top"||lock.kind==="jackpot")return lock.pick;
 if(lock.kind==="fun"){
  const lanes=(window.SR_BUILDS||{}).lanes||{},b=(lanes[lock.role]||{})[lock.pick];
  return b&&b[0]?b[0][1]:"";
 }
 return "";
}
function playedChampion(want,p){
 if(!want||!p||!p.champion)return null;
 const champs=(typeof riotAssets!=="undefined"&&riotAssets.champions)||{};
 const c=Object.values(champs).find(x=>norm(x.id)===norm(p.champion));
 const names=[norm(p.champion)];if(c)names.push(norm(c.id),norm(c.name));
 return names.some(n=>n===norm(want)||n.startsWith(norm(want)));
}
/* The rules on a player's card for this game (rules passed on to a friend don't count). */
const RULE_WHEELS=["Rules Wheel","Double trouble","Duel loss","😈 Forced rule"];
function rulesOf(card,roundN){
 if(!card)return [];
 if(card.round!=null&&card.round!==roundN)return card.lock&&card.lock.kind==="rule"?[card.lock.pick]:[];
 const steps=card.steps||[];
 const given=steps.filter(s=>/^Passed to /.test(s.wheel)).map(s=>s.result);
 const out=[];
 steps.forEach(s=>{if((RULE_WHEELS.includes(s.wheel)||/^Passed from /.test(s.wheel))&&!given.includes(s.result)&&!out.includes(s.result))out.push(s.result);});
 if(!out.length&&card.lock&&card.lock.kind==="rule")out.push(card.lock.pick);
 return out;
}
/* Every challenge for one player: [{key,label,status:"pass"|"fail"|"ask"}] */
function challenges(id,card,roundN,m){
 const p=m&&(m.squad||squadOf(m))[id];
 const out=[],lock=card&&card.lock;
 if(lock&&lock.kind==="skip")return out;
 /* Team wheel: one challenge for the whole team, worth more. */
 if(lock&&lock.kind==="team"){
  const T=window.srTeam,v=T&&p?T.check(lock,p):null;
  out.push({key:"team",label:"Team wheel: "+lock.pick,status:v==null?"ask":v?"pass":"fail",gold:T?T.GOLD:150});
  return out;
 }
 if(lock&&lock.kind!=="rule"){
  const champ=lockChampion(lock);
  const label=lock.kind==="fun"?"Play "+lock.pick+(champ?" ("+champ+")":""):lock.kind==="choice"?"Play what "+lock.pick.replace(/’s Choice|'s Choice/,"")+" picked":"Play "+lock.pick;
  const v=champ?playedChampion(champ,p):null;
  out.push({key:"champ",label,status:v==null?"ask":v?"pass":"fail"});
 }
 rulesOf(card,roundN).forEach((rule,i)=>{
  const v=checkRule(rule,p,m);
  out.push({key:"rule"+i,label:rule,status:v==null?"ask":v?"pass":"fail",auto:canCheck(rule)});
 });
 return out;
}

window.srResults={fetchMatch,evalSpec,challenges,rulesOf,squadOf,checkRule,canCheck};
})();
