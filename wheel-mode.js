(function(){
/* 🎚 Main wheel preset picker (top-left of the wheel). Chaos / Balanced / Picks, see WHEEL_MODES in index.html.
   Each player picks their own; it's saved on their phone and only changes their own wheel. */
const area=document.querySelector(".built-wheel-area");if(!area||typeof WHEEL_MODES==="undefined")return;
const st=document.createElement("style");st.textContent=`.mode-pick{position:absolute;top:6px;left:6px;z-index:3}.mode-pick .snd-menu{left:0;right:auto}
.mode-pick small{display:block;font-weight:600;color:#a09b8c;font-size:.7rem}`;document.head.appendChild(st);
const box=document.createElement("div");box.className="mode-pick";area.appendChild(box);
const pct=k=>{const w=WHEEL_MODES[k].w,t=Object.values(w).reduce((a,b)=>a+b,0);return Math.round(w.ownChoice/t*100);};
let open=false;
function draw(){
 const m=wheelMode();
 box.innerHTML='<button class="snd-btn" type="button" aria-label="Wheel odds">'+WHEEL_MODES[m].name+'</button>'+
  (open?'<div class="snd-menu">'+Object.keys(WHEEL_MODES).map(k=>'<button type="button" data-m="'+k+'" class="'+(k===m?'on':'')+'">'+WHEEL_MODES[k].name+'<small>Your choice '+pct(k)+'%</small></button>').join("")+'</div>':'');
}
function redrawWheel(){
 if(currentStage==="main"&&!currentWheelKind&&!busy){currentEntries=normalizeEntries(getMainEntries());drawWheel();}
}
box.addEventListener("click",e=>{
 e.stopPropagation();
 const b=e.target.closest("[data-m]");
 if(!b){open=!open;draw();return;}
 const k=b.dataset.m;open=false;
 try{localStorage.setItem("srWheelMode:"+currentPlayer,k);}catch(x){}
 draw();redrawWheel();
});
document.addEventListener("click",e=>{if(open&&!box.contains(e.target)){open=false;draw();}});
draw();redrawWheel();
/* Switching who is playing shows that player's own preset. */
const sel=document.getElementById("playerSelect");if(sel)sel.addEventListener("change",()=>setTimeout(()=>{draw();redrawWheel();},0));
})();
