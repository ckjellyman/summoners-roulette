(function(){
/* 🎚 Main wheel preset picker (top-left of the wheel). Chaos / Balanced / Picks / Custom, see WHEEL_MODES in index.html.
   Each player picks their own; it's saved on their phone and only changes their own wheel.
   Custom opens an editor where you set every slice's weight yourself (0 removes the slice). */
const area=document.querySelector(".built-wheel-area");if(!area||typeof WHEEL_MODES==="undefined")return;
const st=document.createElement("style");st.textContent=`.mode-pick{position:absolute;top:4px;left:4px;z-index:3}.mode-pick .snd-menu{left:0;right:auto;gap:5px;padding:8px}
.mode-pick .snd-btn{font-size:1rem;padding:8px 14px;border-color:#8e7547}
.mode-pick .snd-menu button{font-size:1.02rem;padding:9px 12px}
.mode-pick small{display:block;font-weight:600;color:#a09b8c;font-size:.8rem;margin-top:1px}
.built-wheel-area.role-wait{aspect-ratio:auto;height:52px;margin-bottom:0}
.built-wheel-area.role-wait #activeWheelCanvas,.built-wheel-area.role-wait .built-wheel-pointer{display:none}
.wm-rows{display:grid;gap:8px;margin:6px 0 12px;text-align:left}
.wm-row{display:grid;grid-template-columns:1fr 64px 46px;gap:8px;align-items:center}
.wm-row label{font-weight:700;font-size:.9rem}
.wm-row input[type=range]{grid-column:1/-1;width:100%;accent-color:#c8aa6e;margin:0}
.wm-row input[type=number]{width:100%;padding:5px;border-radius:6px;border:1px solid #8e7547;background:#0b1421;color:#f0e6d2;font-weight:800;text-align:center}
.wm-row b{color:#f1d99a;text-align:right;font-size:.85rem}
.wm-presets{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-bottom:6px}`;document.head.appendChild(st);
const box=document.createElement("div");box.className="mode-pick";area.appendChild(box);
const total=w=>Object.values(w).reduce((a,b)=>a+(+b||0),0);
const pct=k=>{const w=WHEEL_MODES[k].w;return Math.round(w.ownChoice/total(w)*100);};
let open=false;
function draw(){
 const m=wheelMode();
 box.innerHTML='<button class="snd-btn" type="button" aria-label="Wheel odds">'+WHEEL_MODES[m].name+'</button>'+
  (open?'<div class="snd-menu">'+Object.keys(WHEEL_MODES).map(k=>'<button type="button" data-m="'+k+'" class="'+(k===m?'on':'')+'">'+WHEEL_MODES[k].name+'<small>'+(k==="custom"?'Set your own odds':WHEEL_MODES[k].mains?'Spin your top champs':'Your choice '+pct(k)+'%')+'</small></button>').join("")+'</div>':'');
}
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
 e.stopPropagation();
 const b=e.target.closest("[data-m]");
 if(!b){open=!open;draw();return;}
 const k=b.dataset.m;open=false;
 if(k==="custom"){draw();editor();return;}
 setMode(k);
});
document.addEventListener("click",e=>{if(open&&!box.contains(e.target)){open=false;draw();}});
draw();redrawWheel();
/* Switching who is playing shows that player's own preset. */
const sel=document.getElementById("playerSelect");if(sel)sel.addEventListener("change",()=>setTimeout(()=>{draw();redrawWheel();},0));
})();
