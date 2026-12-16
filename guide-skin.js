(function(){
/* Fun build infographic: full splash art, gold title, stacked item panels, and a
   runes / skill order / build notes footer panel. Overrides renderBuildCard in index.html. */
const HEAD="Oswald,'Arial Narrow',Impact,sans-serif";
const TITLE="Cinzel,'Trajan Pro',Georgia,serif";
const css=`
.guide-card{width:min(96vw,780px)!important;border-radius:14px;border:1px solid #8c7648}
.gs-wrap{position:relative;isolation:isolate;background:#0a0f1a;overflow:hidden}
.gs-bg{position:absolute;inset:0;z-index:-1;width:100%;height:100%;object-fit:cover;object-position:65% top}
.gs-wrap:before{content:"";position:absolute;inset:0;z-index:0;background:
 radial-gradient(ellipse at 50% 30%,rgba(6,6,14,.15),rgba(6,6,14,.55) 70%),
 linear-gradient(180deg,rgba(6,6,14,.25),rgba(6,6,14,.45) 45%,rgba(6,6,14,.8))}
.gs-inner{position:relative;z-index:1;padding:34px 18px 22px;display:grid;gap:16px;justify-items:center}
.gs-head{text-align:center;margin-bottom:4px}
.gs-title{margin:0;font:700 clamp(2rem,7vw,3.4rem)/1.05 ${TITLE};text-align:center;
 background:linear-gradient(180deg,#fbe7b0 0%,#e2bd6b 45%,#b98a3e 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
 filter:drop-shadow(0 3px 6px rgba(0,0,0,.9)) drop-shadow(0 0 18px rgba(0,0,0,.6))}
.gs-panel{width:fit-content;max-width:100%;padding:12px 22px 18px;border:1.5px solid #b8955a;border-radius:12px;
 background:linear-gradient(180deg,rgba(14,12,20,.7),rgba(8,8,14,.64));box-shadow:inset 0 0 0 1px rgba(255,220,150,.08),0 10px 28px rgba(0,0,0,.55)}
.gs-panel h4,.gs-col h4{margin:0 0 12px;text-align:center;font:700 clamp(1.15rem,3.4vw,1.55rem)/1 ${HEAD};letter-spacing:.07em;text-transform:uppercase;
 background:linear-gradient(180deg,#f7e2a6,#cfa453);-webkit-background-clip:text;background-clip:text;color:transparent}
.gs-row{display:flex;flex-wrap:wrap;justify-content:center;gap:16px;align-items:center}
.gs-tile{width:86px;height:86px;border:2px solid #c9a25b;background:#0a0f1a;box-shadow:0 0 0 1px #000,0 4px 12px rgba(0,0,0,.6);display:block}
.gs-tile img{width:100%;height:100%;object-fit:cover;display:block}
.gs-ph{display:grid;place-items:center;text-align:center;font:600 .68rem/1.15 system-ui,sans-serif;padding:4px;overflow-wrap:anywhere;color:#f1d99a;
 background:radial-gradient(circle at 50% 35%,#2a2240,#0c0a16)}
.gs-or{color:#e0c27f;font:700 .85rem ${HEAD};letter-spacing:.08em;text-transform:uppercase}
.gs-group{display:flex;align-items:center;gap:8px}
.gs-bottom{width:100%;display:grid;grid-template-columns:repeat(var(--cols,3),minmax(0,1fr));padding:16px 6px 20px}
.gs-bottom[style*="--cols:2"]{grid-template-columns:minmax(0,.8fr) minmax(0,1.6fr)}
.gs-runes{width:100%}
.gs-rp{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:14px 30px}
.gs-rblock{display:flex;flex-direction:column;align-items:center;gap:8px}
.gs-rblock+.gs-rblock{border-left:1px solid rgba(200,165,95,.45);padding-left:30px}
.gs-tree{display:flex;align-items:center;gap:6px;color:#e9d29a;font:600 .82rem ${HEAD};letter-spacing:.08em;text-transform:uppercase}
.gs-tree img{width:22px;height:22px}
.gs-rrow{display:flex;align-items:center;gap:12px}
.gs-runes .gs-key img{width:64px;height:64px}
.gs-runes .gs-key{font-size:.82rem;max-width:92px}
.gs-runes .gs-minis{margin-top:0;flex-wrap:nowrap}
.gs-rn{display:flex;flex-direction:column;align-items:center;gap:4px;width:64px;text-align:center;color:#d9ceb4;font-size:.64rem;line-height:1.1}
.gs-runes .gs-minis{align-items:flex-start;gap:4px}
.gs-runes .gs-rrow{align-items:flex-start}
.gs-shards{gap:8px;margin-top:4px}
.gs-shard{display:flex;flex-direction:column;align-items:center;gap:3px;color:#cfc3a6;font-size:.66rem;width:54px;text-align:center}
.gs-shard img{width:28px;height:28px;border-radius:50%;background:#120c06;border:1.5px solid #b08a4c;padding:3px}
.gs-col{padding:0 16px;display:flex;flex-direction:column;align-items:center}
.gs-col+.gs-col{border-left:1px solid rgba(200,165,95,.45)}
.gs-key{display:flex;flex-direction:column;align-items:center;gap:6px;color:#f0e6d2;font-size:.95rem;text-align:center}
.gs-key img{width:86px;height:86px;object-fit:contain;filter:drop-shadow(0 0 12px rgba(255,190,80,.55))}
.gs-key .gs-noimg{width:70px;height:70px;border-radius:50%;border:2px solid #c9a25b;display:grid;place-items:center;color:#f1d99a;font-size:1.6rem}
.gs-minis{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:12px}
.gs-mini{width:42px;height:42px;border-radius:50%;border:1.5px solid #b08a4c;background:radial-gradient(circle,#3a2a14,#120c06);display:grid;place-items:center;overflow:hidden}
.gs-mini img{width:82%;height:82%;object-fit:contain}
.gs-mini span{font-size:.55rem;color:#f1d99a;text-align:center;line-height:1}
.gs-sec{margin-top:8px;color:#bfb39a;font-size:.78rem;letter-spacing:.04em;text-align:center}
.gs-skills{display:flex;align-items:flex-start;justify-content:center;gap:8px;margin-top:6px}
.gs-sk{display:flex;flex-direction:column;align-items:center;gap:8px;color:#f0e6d2;font:500 1.35rem ${HEAD}}
.gs-sk .gs-tile{width:58px;height:58px}
.gs-sk .gs-ph{font-size:1.2rem}
.gs-ar{color:#f0e6d2;font-style:normal;font-size:1.3rem;margin-top:64px}
.gs-notes{margin:0;padding-left:18px;font-size:.92rem;line-height:1.35;color:#eef1f6;text-align:left}
.gs-notes li{margin:5px 0}
.gs-notes b{color:#f1d99a}
.gs-rr{padding-left:14px;margin:3px 0 0;font-size:.86rem;color:#c9d2de}.gs-rr li{margin:2px 0}.gs-rr b{color:#9fd8e0}
@media(max-width:640px){
 .gs-inner{padding:26px 10px 16px;gap:12px}
 .gs-panel{padding:10px 12px 14px}
 .gs-row{gap:10px}
 .gs-tile{width:62px;height:62px}
 .gs-rblock+.gs-rblock{border-left:0;padding-left:0}
 .gs-rp{flex-direction:column;align-items:center}
 .gs-bottom,.gs-bottom[style*="--cols:2"]{grid-template-columns:1fr;gap:18px;padding:14px 10px}
 .gs-col{padding:0}
 .gs-col+.gs-col{border-left:0;border-top:1px solid rgba(200,165,95,.45);padding-top:14px}
 .gs-key img{width:70px;height:70px}
 .gs-sk .gs-tile{width:52px;height:52px}
 .gs-ar{margin-top:16px}
}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
const lk=document.createElement("link");lk.rel="stylesheet";lk.href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700&family=Oswald:wght@500;700&display=swap";document.head.appendChild(lk);

const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const STARTERS=/^(doran's|tear|cull|dark seal|world atlas|long sword|amplifying tome|scorchclaw|mosstomper|gustwalker)/i;

function tile(name){
 const a=itemAsset(name);
 return a?'<span class="gs-tile" title="'+esc(name)+'"><img src="'+a.url+'" alt="'+esc(name)+'"></span>'
         :'<span class="gs-tile gs-ph" title="'+esc(name)+'">'+esc(name)+'</span>';
}
function itemPanel(title,list){
 if(!list||!list.length)return "";
 return '<section class="gs-panel"><h4>'+title+'</h4><div class="gs-row">'+list.map(x=>{
  const parts=String(x).split(" OR ");
  return parts.length>1?'<span class="gs-group">'+parts.map(tile).join('<i class="gs-or">or</i>')+'</span>':tile(parts[0]);
 }).join("")+'</div></section>';
}
function startItems(d){
 const own=String(d[6]||"").trim();
 const pick=own||(window.SR_BUILDS.starters||{})[d[0]]||"";
 if(Array.isArray(pick))return pick.filter(Boolean);
 const s=String(pick).trim();
 if(!s)return [];
 /* A real starter item gets a Health Potion beside it, like the in-game shop's recommended start. */
 return STARTERS.test(s)?[s,"Health Potion"]:[s];
}
function mini(name){
 const a=runeAsset(name);
 return '<span class="gs-mini" title="'+esc(name)+'">'+(a?'<img src="'+a.url+'" alt="'+esc(name)+'">':'<span>'+esc(name)+'</span>')+'</span>';
}
/* Stat shard icons (Data Dragon has no shard list, so map our names to Riot's icon files). */
const SHARD_ICONS={"adaptive force":"AdaptiveForceIcon","attack speed":"AttackSpeedIcon","ability haste":"CDRScalingIcon",
 "move speed":"MovementSpeedIcon","health scaling":"HealthScalingIcon","health":"HealthPlusIcon","tenacity and slow resist":"TenacityIcon"};
const SHARD_LABEL={"adaptive force":"Adaptive","attack speed":"Att. speed","ability haste":"Haste","move speed":"Move speed",
 "health scaling":"Scaling HP","health":"Health","tenacity and slow resist":"Tenacity"};
function shard(n){
 const f=SHARD_ICONS[n];
 return '<span class="gs-shard" title="'+esc(n)+'">'+(f?'<img src="https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/StatMods'+f+'.png" alt="">':'')+'<small>'+esc(SHARD_LABEL[n]||n)+'</small></span>';
}
function runePage(d){
 return (window.SR_BUILDS.runes||{})[d[0]]||d[10]||null;
}
function namedMini(n){return '<span class="gs-rn">'+mini(n)+'<small>'+esc(n)+'</small></span>';}
function runePanel(d){
 const r=runePage(d);
 const prim=(r&&r.primary)||(d[2]?[d[2]]:[]);
 const key=prim[0];if(!key)return "";
 const ka=runeAsset(key);
 const sec=(r&&r.secondary)||d[9]||[];
 const pTree=ka?ka.tree:"";
 const sTree=(sec[0]&&runeAsset(sec[0])?runeAsset(sec[0]).tree:"")||d[7]||"";
 const tree=(name,label)=>{const a=name?runeAsset(name):null;return '<div class="gs-tree">'+(a?'<img src="'+a.url+'" alt="">':'')+esc(label)+'</div>';};
 return '<section class="gs-panel gs-runes"><h4>Runes</h4><div class="gs-rp">'+
  '<div class="gs-rblock">'+tree(pTree,pTree||"Primary")+'<div class="gs-rrow">'+
   '<span class="gs-key">'+(ka?'<img src="'+ka.url+'" alt="">':'<span class="gs-noimg">✦</span>')+'<span>'+esc(key)+'</span></span>'+
   (prim.length>1?'<span class="gs-minis">'+prim.slice(1).map(namedMini).join("")+'</span>':'')+'</div></div>'+
  '<div class="gs-rblock">'+
   (sec.length||sTree?tree(sTree,sTree||"Secondary")+'<div class="gs-rrow"><span class="gs-minis">'+sec.map(namedMini).join("")+'</span></div>':'')+
   (r&&r.shards?'<div class="gs-rrow gs-shards">'+r.shards.map(shard).join("")+'</div>':'')+
  '</div>'+
 '</div></section>';
}
async function skillCol(d){
 const order=String(d[3]||"").match(/[QWER]/gi)||[];
 if(!order.length)return "";
 const sp=await championSpellAssets(d[1]);
 return '<div class="gs-col"><h4>Skill order</h4><div class="gs-skills">'+order.map((l,i)=>{
  const L=l.toUpperCase(),s=sp["QWER".indexOf(L)];
  return (i?'<i class="gs-ar">→</i>':'')+'<div class="gs-sk">'+(s?'<span class="gs-tile"><img src="'+s.url+'" alt="'+esc(s.name)+'"></span>':'<span class="gs-tile gs-ph">'+L+'</span>')+'<span>'+L+'</span></div>';
 }).join("")+'</div>'+(/max/i.test(d[3])&&order.length===1?'<div class="gs-sec">'+esc(d[3])+'</div>':'')+'</div>';
}
function notesCol(d){
 const t=typeof d[8]==="string"?d[8].trim():"";
 let lines=t.length>3?t.split(t.includes("\n")?/\n+/:/\n+|\.\s+/).map(x=>x.replace(/\.$/,"").trim()).filter(Boolean):[];
 const kt=KEYSTONE_TIPS[d[2]];
 /* Generic keystone reminder unless the build's own tips already talk about it. */
 const kn=String(d[2]).toLowerCase(),abbr={"press the attack":"pta","hail of blades":"hob"}[kn];
 if(kt&&!lines.some(x=>{const l=x.toLowerCase();return l.includes(kn)||(abbr&&new RegExp('\\b'+abbr+'\\b').test(l));}))lines.push(d[2]+": "+kt);
 const rr=runeReminders(d);if(rr)lines.push(rr);
 if(!lines.length)return "";
 return '<div class="gs-col"><h4>Build notes</h4><ul class="gs-notes">'+lines.map(x=>{
  if(x.startsWith("Rune reminders: "))return '<li><b>Rune reminders:</b><ul class="gs-rr">'+x.slice(16).split(" · ").map(y=>{const i=y.indexOf(" — ");return '<li><b>'+esc(y.slice(0,i))+'</b> '+esc(y.slice(i+3))+'</li>';}).join("")+'</ul></li>';
  const m=x.match(/^(How it works|Strong when|Weak when|Tip|[A-Z][\w' ]{2,24}):\s+(.*)$/);
  return '<li>'+(m?'<b>'+esc(m[1])+':</b> '+esc(m[2]):esc(x))+'</li>';
 }).join("")+'</ul></div>';
}
/* One-line reminder of what each keystone wants you to do, added to every build's notes. */
const KEYSTONE_TIPS={
 "Electrocute":"hit a champion with 3 separate attacks or abilities within 3 seconds for a burst of extra damage. Plan your combo around it",
 "Press the Attack":"3 auto attacks in a row on a champion makes them take extra damage, so commit to the trade once it procs",
 "Lethal Tempo":"attack speed stacks up as you hit champions. It's made for longer fights, not quick pokes",
 "Conqueror":"stacks up during long fights and heals you at full stacks. Stay in the fight",
 "Fleet Footwork":"your energized auto heals you and gives a burst of move speed. Use it to win trades and escape",
 "Dark Harvest":"finishing off low-health champions gives permanent bonus damage. Go for low targets",
 "Hail of Blades":"your first 3 auto attacks on a champion are super fast. Open the fight with them",
 "Arcane Comet":"hitting a champion with an ability calls a comet. Poke with your longest-range skill",
 "Summon Aery":"damaging enemies or shielding allies sends Aery. Poke often in lane",
 "Deathfire Touch":"your ability damage burns enemies over time. Keep hitting abilities on them",
 "Stormraider's Surge":"dealing a big chunk of a champion's health quickly gives a burst of move speed. Use it to chase or escape",
 "Grasp of the Undying":"every few seconds in combat your next auto deals extra damage, heals you and gives permanent health. Keep auto trading",
 "Aftershock":"after you stun or knock up a champion you get extra tanky, then it explodes for damage. Engage first",
 "Guardian":"stay close to an ally. When one of you takes a burst of damage, you both get shielded",
 "First Strike":"hitting a champion first in a trade gives bonus damage and gold. Start the fight",
 "Unsealed Spellbook":"you can swap your summoner spells during the game. Change them to suit the fight",
 "Glacial Augment":"slowing a champion with your items or attacks drops slowing ice. Kite them"
};
/* Short reminders for runes you have to play around (stacks, cooldowns, conditions).
   Only the ones in the build's rune page are shown, as one "Rune reminders" line. */
const RUNE_TIPS={
 "Manaflow Band":"hit a champion with a spell every 15s for permanent mana",
 "Bone Plating":"blocks damage from the next 3 hits after you take a hit, then has a long cooldown. Trade when it's up, back off when it's used",
 "Gathering Storm":"free AP/AD every 10 minutes, so you get stronger the longer the game goes",
 "Scorch":"your first spell hit on a champion every 10s burns them. Poke with it early",
 "Shield Bash":"after you get a shield, your next auto hits harder. Shield, then auto",
 "Sudden Impact":"after a dash, blink or stealth your next hits get bonus penetration. Dash in, then hit",
 "Cheap Shot":"bonus true damage on champions you've slowed or stunned",
 "Demolish":"stand near an enemy tower for 3 seconds and your next auto hits it hard",
 "Overgrowth":"minions and monsters dying near you give permanent health. Stay near the wave",
 "Magical Footwear":"free boots at 12 minutes (sooner with takedowns). Don't buy boots",
 "Biscuit Delivery":"you get biscuits early. Eat them for health and mana",
 "Legend: Haste":"stacks from takedowns and last hits, so last-hit well",
 "Legend: Alacrity":"stacks attack speed from takedowns and last hits, so last-hit well",
 "Legend: Bloodline":"stacks lifesteal from takedowns and last hits, so last-hit well",
 "Treasure Hunter":"bonus gold the first time you get a takedown on each champion. Spread your kills",
 "Ultimate Hunter":"each new champion takedown lowers your ult cooldown for good",
 "Grisly Mementos":"takedowns give permanent stacks, so every kill or assist counts",
 "Triumph":"takedowns heal you and give gold. Stay in fights for the reset",
 "Second Wind":"regen after a champion hurts you. Good against poke",
 "Taste of Blood":"heal when you damage a champion, every 20s",
 "Absolute Focus":"bonus damage while you're above 70% health. Don't take free poke",
 "Font of Life":"slowing or stunning an enemy lets your allies heal by hitting them",
 "Nimbus Cloak":"using a summoner spell gives a burst of move speed",
 "Last Stand":"more damage when you're low. Don't panic and leave at half health",
 "Coup de Grace":"more damage to low-health champions. Save your burst to finish",
 "Cut Down":"more damage to champions with more max health than you",
 "Presence of Mind":"takedowns restore mana",
 "Revitalize":"your heals and shields are stronger, even more on low-health targets",
 "Unflinching":"tenacity and slow resist, more when you're low",
 "Cash Back":"get some gold back when you finish legendary items",
 "Triple Tonic":"free elixirs as you level. Drink them",
 "Approach Velocity":"move faster toward slowed or stunned enemies",
 "Celerity":"bonus move speed, and move speed buffs are stronger",
 "Waterwalking":"move speed and stats in the river. Fight there",
 "Transcendence":"ability haste, and at level 11 takedowns lower your basic cooldowns"
};
function runeReminders(d){
 const r=((window.SR_BUILDS||{}).runes||{})[d[0]];if(!r)return "";
 const list=[...(r.primary||[]).slice(1),...(r.secondary||[])].filter(n=>RUNE_TIPS[n]);
 return list.length?"Rune reminders: "+list.map(n=>n+" — "+RUNE_TIPS[n]).join(" · "):"";
}
/* Background: a random skin's splash art for the champion. Splash images live at an
   unversioned Data Dragon path (cdn/img/champion/splash/<Id>_<skinNum>.jpg). */
const SPLASH="https://ddragon.leagueoflegends.com/cdn/img/champion/splash/";
const skinCache={};
function champFor(name){
 return Object.values(riotAssets.champions||{}).find(x=>normalizeAssetName(x.name)===normalizeAssetName(name));
}
async function randomSplash(name){
 const c=champFor(name);
 if(!c)return null;
 if(!skinCache[c.id]){
  try{
   const j=await fetch(ddragonRoot+riotAssets.version+"/data/en_US/champion/"+c.id+".json").then(r=>r.json());
   skinCache[c.id]=(j.data?.[c.id]?.skins||[]).map(s=>s.num);
  }catch(e){skinCache[c.id]=[0];}
 }
 const nums=skinCache[c.id].length?skinCache[c.id]:[0];
 const n=nums[Math.floor(Math.random()*nums.length)];
 return {url:SPLASH+c.id+"_"+n+".jpg",fallback:SPLASH+c.id+"_0.jpg"};
}
window.renderBuildCard=async function(d){
 const splash=await randomSplash(d[1]);
 const lane=roleNames[activeGuideLane]||"";
 const cols=[await skillCol(d),notesCol(d)].filter(Boolean);
 return '<div class="gs-wrap">'+
  (splash?'<img class="gs-bg" alt="" src="'+splash.url+'" onerror="if(this.src!==\''+splash.fallback+'\')this.src=\''+splash.fallback+'\';else this.remove()">':'')+
  '<div class="gs-inner">'+
  '<header class="gs-head"><h3 class="gs-title">'+esc(d[0])+(lane?' ('+esc(lane)+')':'')+'</h3></header>'+
  itemPanel("Start items",startItems(d))+itemPanel("Core items",d[4])+itemPanel("Situational items",d[5])+runePanel(d)+
  (cols.length?'<section class="gs-panel gs-bottom" style="--cols:'+cols.length+'">'+cols.join("")+'</section>':'')+
  '</div></div>';
};
})();
