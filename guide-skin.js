(function(){
const F="Oswald,'Arial Narrow',Impact,sans-serif";
const css=`
.guide-card{width:min(96vw,580px)!important;border-radius:12px;border:1px solid #8c7648}
.gs-wrap{position:relative;isolation:isolate;background:#0a0f1a center top/cover no-repeat}
.gs-wrap:before{content:"";position:absolute;inset:0;z-index:0;background:linear-gradient(180deg,rgba(3,8,16,.3),rgba(3,8,16,.62) 40%,rgba(3,8,16,.84))}
.gs-inner{position:relative;z-index:1;padding:28px 16px 18px;display:grid;gap:12px;justify-items:center}
.gs-title{margin:0;font:700 clamp(1.8rem,6vw,2.6rem)/1.05 ${F};color:#d9b86a;text-align:center;text-shadow:0 3px 14px #000}
.gs-patch{color:#f0e6d2;font-size:.85rem;margin-top:-6px;text-shadow:0 2px 8px #000}
.gs-panel{width:fit-content;max-width:100%;min-width:min(100%,220px);padding:10px 14px 12px;border:1px solid rgba(200,170,110,.4);border-radius:12px;background:rgba(5,9,16,.62);backdrop-filter:blur(2px)}
.gs-panel h4{margin:0 0 8px;text-align:center;font:700 1rem ${F};letter-spacing:.06em;text-transform:uppercase;color:#cdb98a}
.gs-row{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;align-items:flex-start}
.gs-item{width:78px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:.66rem;color:#dbe4ef}
.gs-item img,.gs-ph{width:66px;height:66px;object-fit:cover;border:2px solid #b8955a;background:#0a0f1a}
.gs-ph{display:grid;place-items:center;font-size:.6rem;padding:3px;overflow-wrap:anywhere;color:#f1d99a}
.gs-or{align-self:center;color:#c8aa6e;font-style:normal;font-size:.75rem}
.gs-runes{display:flex;flex-wrap:wrap;gap:14px 24px;justify-content:center;text-align:left}
.gs-rg h5{margin:0 0 6px;color:#c8aa6e;font-size:.72rem;letter-spacing:.1em;text-transform:uppercase}
.gs-rune{display:flex;align-items:center;gap:8px;margin:5px 0;font-size:.8rem;color:#f0e6d2}
.gs-ri{width:30px;height:30px;flex:0 0 30px;border-radius:50%;background:#101c2c;border:1px solid #8c7648;display:grid;place-items:center;overflow:hidden}
.gs-ri img{width:100%;height:100%;object-fit:contain}
.gs-rune.big{font-weight:700}
.gs-rune.big .gs-ri{width:44px;height:44px;flex-basis:44px;border:2px solid #c8aa6e}
.gs-two{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;width:100%}
.gs-skills{display:flex;align-items:center;justify-content:center;gap:6px}
.gs-sk{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:.8rem;color:#f4d27d}
.gs-sk img,.gs-sk .gs-ph{width:50px;height:50px;border:2px solid #b8955a}
.gs-ar{color:#c8aa6e;font-style:normal}
.gs-notes{margin:0;padding-left:18px;font-size:.82rem;color:#e5ebf3;max-width:270px}
.gs-notes li{margin:3px 0}
`;
const st=document.createElement("style");st.textContent=css;document.head.appendChild(st);
const lk=document.createElement("link");lk.rel="stylesheet";lk.href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&display=swap";document.head.appendChild(lk);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const SHARD_ICONS={"adaptive force":"StatModsAdaptiveForceIcon.png","attack speed":"StatModsAttackSpeedIcon.png","ability haste":"StatModsCDRScalingIcon.png","move speed":"StatModsMovementSpeedIcon.png","movement speed":"StatModsMovementSpeedIcon.png","health scaling":"StatModsHealthScalingIcon.png","health":"StatModsHealthPlusIcon.png","tenacity and slow resist":"StatModsTenacityIcon.png","armor":"StatModsArmorIcon.png","magic resist":"StatModsMagicResIcon.png"};
function tile(name){
 const a=itemAsset(name);
 return '<div class="gs-item">'+(a?'<img src="'+a.url+'" alt="'+esc(name)+'" title="'+esc(name)+'">':'<b class="gs-ph">'+esc(name)+'</b>')+'<span>'+esc(name)+'</span></div>';
}
function itemPanel(title,list){
 if(!list||!list.length)return "";
 return '<section class="gs-panel"><h4>'+title+'</h4><div class="gs-row">'+list.map(x=>String(x).split(" OR ").map(tile).join('<i class="gs-or">or</i>')).join("")+'</div></section>';
}
function runeRow(name,big){
 const a=runeAsset(name);
 return '<div class="gs-rune'+(big?' big':'')+'"><span class="gs-ri">'+(a?'<img src="'+a.url+'" alt="">':'')+'</span><span>'+esc(name)+'</span></div>';
}
function shardRow(name){
 const f=SHARD_ICONS[String(name).toLowerCase()];
 return '<div class="gs-rune"><span class="gs-ri">'+(f?'<img src="https://ddragon.leagueoflegends.com/cdn/img/perk-images/StatMods/'+f+'" alt="" onerror="this.remove()">':'')+'</span><span>'+esc(name)+'</span></div>';
}
function runeGroup(title,rows){return rows?'<div class="gs-rg"><h5>'+esc(title)+'</h5>'+rows+'</div>':"";}
function runePanel(d){
 const r=d[10]||{};
 const prim=r.primary||(d[2]?[d[2]]:[]);
 const sec=r.secondary||d[9]||[];
 const pTree=prim[0]&&runeAsset(prim[0])?runeAsset(prim[0]).tree:"Primary";
 const sTree=d[7]||(sec[0]&&runeAsset(sec[0])?runeAsset(sec[0]).tree:"");
 const secRows=sec.length?sec.map(n=>runeRow(n)).join(""):(d[7]?runeRow(d[7]):"");
 const shards=r.shards||[];
 return '<section class="gs-panel"><h4>Runes</h4><div class="gs-runes">'+
  runeGroup(pTree,prim.map((n,i)=>runeRow(n,i===0)).join(""))+
  runeGroup("Secondary"+(sTree?" · "+sTree:""),secRows)+
  (shards.length?runeGroup("Shards",shards.map(shardRow).join("")):"")+
  '</div></section>';
}
async function skillPanel(d){
 const order=String(d[3]||"").match(/[QWER]/gi)||[];
 if(!order.length)return "";
 const sp=await championSpellAssets(d[1]);
 return '<section class="gs-panel"><h4>Skill order</h4><div class="gs-skills">'+order.map((l,i)=>{
  const s=sp["QWER".indexOf(l.toUpperCase())];
  return (i?'<i class="gs-ar">→</i>':'')+'<div class="gs-sk">'+(s?'<img src="'+s.url+'" alt="'+esc(s.name)+'">':'<b class="gs-ph">'+l.toUpperCase()+'</b>')+'<span>'+l.toUpperCase()+'</span></div>';
 }).join("")+'</div></section>';
}
function notesPanel(d){
 const t=typeof d[8]==="string"?d[8].trim():"";
 if(t.length<4)return "";
 const lines=t.split(/\n+|\.\s+/).map(x=>x.replace(/\.$/,"").trim()).filter(Boolean);
 return '<section class="gs-panel"><h4>Build notes</h4><ul class="gs-notes">'+lines.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ul></section>';
}
function patchLabel(){
 const v=String(riotAssets.version||"").split(".");
 return v.length>1&&!isNaN(v[0])?(Number(v[0])+10)+"."+v[1]:String(riotAssets.version||"");
}
window.renderBuildCard=async function(d){
 const splash=championSplashAsset(d[1]);
 const lane=roleNames[activeGuideLane]||"";
 const skills=await skillPanel(d),notes=notesPanel(d);
 return '<div class="gs-wrap"'+(splash?' style="background-image:url('+splash+')"':'')+'><div class="gs-inner">'+
  '<h3 class="gs-title">'+esc(d[0])+'</h3><div class="gs-patch">Patch '+esc(patchLabel())+(lane?' · '+esc(lane):'')+'</div>'+
  itemPanel("Start items",d[6]?[d[6]]:[])+itemPanel("Core items",d[4])+itemPanel("Situational items",d[5])+runePanel(d)+
  (skills||notes?'<div class="gs-two">'+skills+notes+'</div>':'')+
  '</div></div>';
};
})();