(function(){
/* 🎚 Main wheel preset picker (top-left of the wheel). Chaos / Balanced / Picks / Custom, see WHEEL_MODES in index.html.
   Each player picks their own; it's saved on their phone and only changes their own wheel.
   Custom opens an editor where you set every slice's weight yourself (0 removes the slice). */
const area=document.querySelector(".built-wheel-area");if(!area||typeof WHEEL_MODES==="undefined")return;
const st=document.createElement("style");st.textContent=`.mode-pick{margin:0 auto 10px;max-width:520px;padding:8px 10px;border:1px solid #8e7547;border-radius:12px;background:#0b1421;text-align:center}
.mode-pick .wm-k{font:900 .68rem system-ui;letter-spacing:.14em;text-transform:uppercase;color:#0ac8b9}
.wm-seg{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:6px 0 4px}
.wm-seg button{padding:7px 11px;border-radius:99px;border:1px solid #45566d;background:#101c2c;color:#c9c2b0;font:800 .85rem system-ui;cursor:pointer}
.wm-seg button.on{border-color:#ffe08a;background:#3a2f12;color:#ffe08a;box-shadow:0 0 10px #ffd25a55}
.mode-pick .wm-or{font:700 .7rem system-ui;color:#7f8aa0;margin:6px 0 4px;text-transform:uppercase;letter-spacing:.12em}
.mode-pick [data-ownpick]{width:100%}
.mode-pick .wm-d{font:600 .78rem system-ui;color:#c9c2b0}.mode-pick .wm-d b{color:#ffe08a}
.built-wheel-area.role-wait{aspect-ratio:auto;height:52px;margin-bottom:0}
.built-wheel-area.role-wait #activeWheelCanvas,.built-wheel-area.role-wait .built-wheel-pointer,.built-wheel-area.role-wait .win-glow{display:none}
.wm-rows{display:grid;gap:8px;margin:6px 0 12px;text-align:left}
.wm-row{display:grid;grid-template-columns:1fr 64px 46px;gap:8px;align-items:center}
.wm-row label{font-weight:700;font-size:.9rem}
.wm-row input[type=range]{grid-column:1/-1;width:100%;accent-color:#c8aa6e;margin:0}
.wm-row input[type=number]{width:100%;padding:5px;border-radius:6px;border:1px solid #8e7547;background:#0b1421;color:#f0e6d2;font-weight:800;text-align:center}
.wm-row b{color:#f1d99a;text-align:right;font-size:.85rem}
.wm-presets{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-bottom:6px}`;document.head.appendChild(st);
/* A clear row above the wheel (it used to be a small button on top of the wheel, easy to miss). */
const box=document.createElement("div");box.className="mode-pick";area.insertAdjacentElement("beforebegin",box);
const total=w=>Object.values(w).reduce((a,b)=>a+(+b||0),0);
const pct=k=>{const w=WHEEL_MODES[k].w;return Math.round(w.ownChoice/total(w)*100);};
let open=false;
const DESC={chaos:"Anything goes: lots of jackpots, rules and weird picks.",balanced:"A bit of everything.",picks:"More of your own and your friends' picks.",mains:"Spins your top champs instead of the Main Wheel.",custom:"Your own odds. Tap Custom again to change them."};
function draw(){
 const m=wheelMode();
 const h='<div class="wm-k">🎚 Which wheel?</div><div class="wm-seg">'+Object.keys(WHEEL_MODES).map(k=>'<button type="button" data-m="'+k+'" class="'+(k===m?'on':'')+'">'+WHEEL_MODES[k].name+'</button>').join("")+'</div>'+
  '<div class="wm-d">Using <b>'+WHEEL_MODES[m].name+'</b>: '+(DESC[m]||"")+(WHEEL_MODES[m].mains||m==="custom"?'':' Your choice '+pct(m)+'%.')+'</div>'+
  '<div class="wm-or">or</div><button type="button" class="btn secondary small" data-ownpick>🎨 Pick your own fun build (free, no spin)</button>';
 if(box._h!==h){box._h=h;box.innerHTML=h;}
}
/* Only on the Main Wheel, when you can still change it. */
/* Shown before you've spun anything: on the Main Wheel, and with 🎯 Mains also while picking your role
   or on your Mains wheel before spinning, so you can always switch back. */
function canChange(){
 if(typeof currentStage==="undefined"||busy)return false;
 if(window.srGamble&&window.srGamble.lockedFor&&window.srGamble.lockedFor(currentPlayer))return false;
 if(currentStage==="main"&&!currentWheelKind)return true;
 if(currentStage==="role"&&pendingKind==="top")return true;
 return currentWheelKind==="top"&&!spinButton.classList.contains("hidden")&&!spinButton.disabled;
}
setInterval(()=>{box.classList.toggle("hidden",!canChange());},400);
function redrawWheel(){
 if(currentStage==="main"&&!currentWheelKind&&!busy){currentEntries=normalizeEntries(getMainEntries());drawWheel();}
}
function setMode(k){
 try{localStorage.setItem("srWheelMode:"+currentPlayer,k);}catch(x){}draw();
 /* Switching to or from 🎯 Mains changes what the first step is, so start over at the Main Wheel. */
 if(!busy&&(currentStage==="main"||(currentStage==="role"&&pendingKind==="top")||(currentWheelKind==="top"&&k!=="mains")))goMain();else redrawWheel();
}

/* ---- Custom editor ---- */
function editor(){
 const L=playerChoiceLabels(),rows=[["fun","Fun wheel"],["choiceRules","Rules Wheel"],["low","The low wheel"],["ownChoice",L.own],["choice",L.full],["choiceAlt",L.half],["jackpot","Jackpot wheel"]];
 let w=Object.assign({},WHEEL_MODES.custom.w);
 const ov=document.createElement("div");ov.className="mg-overlay";
 ov.innerHTML='<div class="mg-card"><div class="mg-kicker">Main Wheel odds</div><h2>🛠️ Custom</h2><p class="mg-sub">Set a weight for each slice. 0 takes it off the wheel. Only your wheel changes.</p>'+
  '<div class="wm-presets">Start from: '+["chaos","balanced","picks"].map(k=>'<button type="button" class="btn secondary small" data-from="'+k+'">'+WHEEL_MODES[k].name+'</button>').join("")+'</div>'+
  '<div class="wm-rows">'+rows.map(([id,name])=>'<div class="wm-row"><label for="wm_'+id+'">'+name+'</label><input type="number" id="wm_'+id+'" data-n="'+id+'" min="0" max="100" step="0.1" inputmode="decimal"><b data-p="'+id+'"></b><input type="range" data-r="'+id+'" min="0" max="10" step="0.1"></div>').join("")+'</div>'+
  '<div class="mg-row"><button class="btn" type="button" data-save>Use these odds</button><button class="btn secondary" type="button" data-x>Cancel</button></div></div>';
 document.body.appendChild(ov);
 const q=s=>ov.querySelector(s);
 const sync=skip=>{
  const t=total(w);
  rows.forEach(([id])=>{
   if(skip!=="n"+id)q('[data-n="'+id+'"]').value=w[id];
   if(skip!=="r"+id)q('[data-r="'+id+'"]').value=Math.min(10,w[id]);
   q('[data-p="'+id+'"]').textContent=t?(Math.round(w[id]/t*1000)/10)+"%":"–";
  });
  q("[data-save]").disabled=!t;
 };
 ov.addEventListener("input",e=>{
  const n=e.target.dataset.n,r=e.target.dataset.r,id=n||r;if(!id)return;
  w[id]=Math.max(0,Math.min(100,Number(e.target.value)||0));sync((n?"n":"r")+id);
 });
 ov.addEventListener("click",e=>{
  const f=e.target.closest("[data-from]");if(f){w=Object.assign({},WHEEL_MODES[f.dataset.from].w);sync();return;}
  if(e.target.closest("[data-x]")||e.target===ov){ov.remove();return;}
  if(e.target.closest("[data-save]")){try{localStorage.setItem("srWheelCustom:"+currentPlayer,JSON.stringify(w));}catch(x){}ov.remove();setMode("custom");}
 });
 sync();
}

box.addEventListener("click",e=>{
 if(e.target.closest("[data-ownpick]")){if(!busy&&window.srPickBuild)window.srPickBuild();return;}
 const b=e.target.closest("[data-m]");if(!b||busy)return;
 const k=b.dataset.m;
 if(k==="custom"){editor();return;}
 setMode(k);
});
draw();redrawWheel();
/* Switching who is playing shows that player's own preset. */
const sel=document.getElementById("playerSelect");if(sel)sel.addEventListener("change",()=>setTimeout(()=>{draw();redrawWheel();},0));
})();
