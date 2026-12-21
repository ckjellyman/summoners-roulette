/* Rules for the Pregame Hub's games. Pure functions, no page code, so they're easy to test.
   Every game state is plain JSON so it can live in the room in Firebase. */
(function(root){
"use strict";

/* ================= Chess =================
   Board: 64 squares, index = row*8+col, row 0 is Black's back rank. Pieces "wK","bP"..., "" empty.
   State: {b, t:"w"|"b", c:castling "KQkq", ep:en-passant target square or -1}
   A move is {f,to,p?} (p = promotion piece, default queen). */
const chess={};
const START="rnbqkbnr".split("");
chess.init=function(){
 const b=Array(64).fill("");
 for(let c=0;c<8;c++){b[c]="b"+START[c].toUpperCase();b[8+c]="bP";b[48+c]="wP";b[56+c]="w"+START[c].toUpperCase();}
 return {b,t:"w",c:"KQkq",ep:-1};
};
const RC=i=>[i>>3,i&7],IDX=(r,c)=>r*8+c,IN=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],KG=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const ROOK=[[1,0],[-1,0],[0,1],[0,-1]],BISH=[[1,1],[1,-1],[-1,1],[-1,-1]];
function attacked(b,sq,by){
 const [r,c]=RC(sq);
 const pr=by==="w"?r+1:r-1;
 for(const dc of [-1,1])if(IN(pr,c+dc)&&b[IDX(pr,c+dc)]===by+"P")return true;
 for(const [dr,dc] of KN)if(IN(r+dr,c+dc)&&b[IDX(r+dr,c+dc)]===by+"N")return true;
 for(const [dr,dc] of KG)if(IN(r+dr,c+dc)&&b[IDX(r+dr,c+dc)]===by+"K")return true;
 for(const [dirs,ps] of [[ROOK,"RQ"],[BISH,"BQ"]])for(const [dr,dc] of dirs){
  let rr=r+dr,cc=c+dc;
  while(IN(rr,cc)){const p=b[IDX(rr,cc)];if(p){if(p[0]===by&&ps.includes(p[1]))return true;break;}rr+=dr;cc+=dc;}
 }
 return false;
}
chess.inCheck=function(s,color){const k=s.b.indexOf((color||s.t)+"K");return k>=0&&attacked(s.b,k,(color||s.t)==="w"?"b":"w");};
function pseudo(s){
 const b=s.b,me=s.t,op=me==="w"?"b":"w",out=[];
 for(let i=0;i<64;i++){
  const p=b[i];if(!p||p[0]!==me)continue;const [r,c]=RC(i),k=p[1];
  if(k==="P"){
   const d=me==="w"?-1:1,start=me==="w"?6:1,last=me==="w"?0:7;
   const add=(to)=>{if((to>>3)===last)out.push({f:i,to,p:"Q"});else out.push({f:i,to});};
   if(IN(r+d,c)&&!b[IDX(r+d,c)]){add(IDX(r+d,c));if(r===start&&!b[IDX(r+2*d,c)])out.push({f:i,to:IDX(r+2*d,c)});}
   for(const dc of [-1,1]){if(!IN(r+d,c+dc))continue;const t=IDX(r+d,c+dc);if((b[t]&&b[t][0]===op)||t===s.ep)add(t);}
  }else if(k==="N"||k==="K"){
   for(const [dr,dc] of (k==="N"?KN:KG)){if(!IN(r+dr,c+dc))continue;const t=IDX(r+dr,c+dc);if(!b[t]||b[t][0]===op)out.push({f:i,to:t});}
   if(k==="K"){
    const row=me==="w"?7:0;
    if(i===IDX(row,4)&&!attacked(b,i,op)){
     if(s.c.includes(me==="w"?"K":"k")&&!b[IDX(row,5)]&&!b[IDX(row,6)]&&b[IDX(row,7)]===me+"R"&&!attacked(b,IDX(row,5),op))out.push({f:i,to:IDX(row,6),castle:true});
     if(s.c.includes(me==="w"?"Q":"q")&&!b[IDX(row,3)]&&!b[IDX(row,2)]&&!b[IDX(row,1)]&&b[IDX(row,0)]===me+"R"&&!attacked(b,IDX(row,3),op))out.push({f:i,to:IDX(row,2),castle:true});
    }
   }
  }else{
   const dirs=k==="R"?ROOK:k==="B"?BISH:ROOK.concat(BISH);
   for(const [dr,dc] of dirs){let rr=r+dr,cc=c+dc;
    while(IN(rr,cc)){const t=IDX(rr,cc);if(b[t]){if(b[t][0]===op)out.push({f:i,to:t});break;}out.push({f:i,to:t});rr+=dr;cc+=dc;}}
  }
 }
 return out;
}
chess.apply=function(s,m){
 const b=s.b.slice(),p=b[m.f],me=s.t,[fr,fc]=RC(m.f),[tr,tc]=RC(m.to);
 let c=s.c,ep=-1;
 if(p[1]==="P"&&m.to===s.ep&&!b[m.to])b[IDX(fr,tc)]="";
 b[m.to]=p;b[m.f]="";
 if(p[1]==="P"&&(tr===0||tr===7))b[m.to]=me+(m.p||"Q");
 if(p[1]==="P"&&Math.abs(tr-fr)===2)ep=IDX((fr+tr)/2,fc);
 if(p[1]==="K"&&Math.abs(tc-fc)===2){const row=tr;if(tc===6){b[IDX(row,5)]=b[IDX(row,7)];b[IDX(row,7)]="";}else{b[IDX(row,3)]=b[IDX(row,0)];b[IDX(row,0)]="";}}
 if(p[1]==="K")c=c.replace(me==="w"?/[KQ]/g:/[kq]/g,"");
 const lose=(sq,chars)=>{if(m.f===sq||m.to===sq)c=c.replace(chars,"");};
 lose(63,"K");lose(56,"Q");lose(7,"k");lose(0,"q");
 return {b,t:me==="w"?"b":"w",c,ep};
};
chess.moves=function(s){return pseudo(s).filter(m=>!chess.inCheck(Object.assign(chess.apply(s,m),{t:s.t})));};
/* null while playing, else "w" or "b" (winner) or "draw" */
chess.result=function(s){
 if(chess.moves(s).length===0)return chess.inCheck(s)?(s.t==="w"?"b":"w"):"draw";
 const left=s.b.filter(Boolean);
 if(left.length===2)return "draw";
 if(left.length===3&&left.some(p=>p[1]==="B"||p[1]==="N"))return "draw";
 return null;
};

/* ================= Checkers =================
   Board: 64 squares, pieces only on dark squares ((r+c) odd). "r"/"b" men, "R"/"B" kings.
   Red starts at the bottom and moves first. Captures are forced unless the table was made with
   forced jumps off (s.free = true). A piece that captured keeps jumping (s.chain = its square)
   until it can't (or, with free jumps, until its player ends the turn). Reaching the far row
   crowns and ends the turn. */
const checkers={};
checkers.init=function(o){
 const b=Array(64).fill("");
 for(let r=0;r<8;r++)for(let c=0;c<8;c++)if((r+c)%2===1){if(r<3)b[IDX(r,c)]="b";if(r>4)b[IDX(r,c)]="r";}
 const s={b,t:"r",chain:-1};if(o&&o.fj===false)s.free=true;return s;
};
const ckKeep=(s,n)=>{if(s.free)n.free=true;return n;};
function ckDirs(p){if(p==="r")return [[-1,-1],[-1,1]];if(p==="b")return [[1,-1],[1,1]];return [[1,1],[1,-1],[-1,1],[-1,-1]];}
function ckPiece(s,i){
 const b=s.b,p=b[i],[r,c]=RC(i),me=s.t,steps=[],jumps=[];
 for(const [dr,dc] of ckDirs(p)){
  if(IN(r+dr,c+dc)&&!b[IDX(r+dr,c+dc)])steps.push({f:i,to:IDX(r+dr,c+dc)});
  if(IN(r+2*dr,c+2*dc)){const mid=b[IDX(r+dr,c+dc)];if(mid&&mid.toLowerCase()!==me&&!b[IDX(r+2*dr,c+2*dc)])jumps.push({f:i,to:IDX(r+2*dr,c+2*dc),x:IDX(r+dr,c+dc)});}
 }
 return {steps,jumps};
}
checkers.moves=function(s){
 if(s.chain>=0)return ckPiece(s,s.chain).jumps;
 let steps=[],jumps=[];
 s.b.forEach((p,i)=>{if(p&&p.toLowerCase()===s.t){const m=ckPiece(s,i);steps=steps.concat(m.steps);jumps=jumps.concat(m.jumps);}});
 if(s.free)return jumps.concat(steps);
 return jumps.length?jumps:steps;
};
/* Free jumps only: stop a multi-jump early. */
checkers.endTurn=function(s){return ckKeep(s,{b:s.b.slice(),t:s.t==="r"?"b":"r",chain:-1});};
checkers.apply=function(s,m){
 const b=s.b.slice();let p=b[m.f];b[m.to]=p;b[m.f]="";
 const row=m.to>>3;let crowned=false;
 if(p==="r"&&row===0){b[m.to]="R";crowned=true;}
 if(p==="b"&&row===7){b[m.to]="B";crowned=true;}
 if(m.x!=null){
  b[m.x]="";
  const next=ckKeep(s,{b,t:s.t,chain:m.to});
  if(!crowned&&ckPiece(next,m.to).jumps.length)return next;
 }
 return ckKeep(s,{b,t:s.t==="r"?"b":"r",chain:-1});
};
checkers.result=function(s){return checkers.moves(s).length?null:(s.t==="r"?"b":"r");};

/* ================= Connect 4 (7 wide, 6 tall) ================= */
const c4={};
c4.init=function(){return {b:Array(42).fill(""),t:"r"};};
c4.moves=function(s){const out=[];for(let c=0;c<7;c++)if(!s.b[c])out.push({col:c});return out;};
c4.apply=function(s,m){
 const b=s.b.slice();
 for(let r=5;r>=0;r--)if(!b[r*7+m.col]){b[r*7+m.col]=s.t;return {b,t:s.t==="r"?"y":"r",last:r*7+m.col};}
 return s;
};
c4.result=function(s){
 const b=s.b,at=(r,c)=>r>=0&&r<6&&c>=0&&c<7?b[r*7+c]:"";
 for(let r=0;r<6;r++)for(let c=0;c<7;c++){const v=at(r,c);if(!v)continue;
  for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]])if(at(r+dr,c+dc)===v&&at(r+2*dr,c+2*dc)===v&&at(r+3*dr,c+3*dc)===v)return v;}
 return b.every(Boolean)?"draw":null;
};

/* ================= Move lists =================
   Tables keep every move so a takeback can rebuild the board. A move is stored compactly:
   chess [f,to,p?], checkers [f,to] or "e" (end a free multi-jump), connect 4 the column number. */
function replay(eng,o,list){
 const S=[eng.init(o)];
 for(const x of list){
  const s=S[S.length-1];let n=null;
  if(x==="e"&&eng.endTurn)n=eng.endTurn(s);
  else if(typeof x==="number"){const m=eng.moves(s).find(m=>m.col===x);if(m)n=eng.apply(s,m);}
  else if(Array.isArray(x)){const m=eng.moves(s).find(m=>m.f===x[0]&&m.to===x[1]);if(m)n=eng.apply(s,x[2]?Object.assign({},m,{p:x[2]}):m);}
  if(!n)break;S.push(n);
 }
 return S;
}
/* How far back a takeback for `color` goes: to just before that color's last turn started.
   Returns the number of moves to keep, or -1 if that color hasn't moved yet. */
function undoTo(S,color){
 for(let j=S.length-2;j>=0;j--){const s=S[j];if(s.t===color&&!(s.chain>=0))return j;}
 return -1;
}
const games={replay,undoTo};

/* ================= Cards ================= */
const cards={};
const RANKS="23456789TJQKA",SUITS="shdc";
cards.deck=function(rand){
 const d=[];for(const r of RANKS)for(const s of SUITS)d.push(r+s);
 rand=rand||Math.random;
 for(let i=d.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[d[i],d[j]]=[d[j],d[i]];}
 return d;
};
cards.label=c=>(c[0]==="T"?"10":c[0])+({s:"♠",h:"♥",d:"♦",c:"♣"})[c[1]];
cards.red=c=>c[1]==="h"||c[1]==="d";
/* Blackjack hand value: aces count 11 unless that busts. */
cards.bj=function(hand){
 let v=0,aces=0;
 for(const c of hand){const r=c[0];if(r==="A"){v+=11;aces++;}else if("TJQK".includes(r))v+=10;else v+=Number(r);}
 while(v>21&&aces){v-=10;aces--;}
 return v;
};
cards.isBlackjack=h=>h.length===2&&cards.bj(h)===21;
/* Poker: score the best 5-card hand out of 5-7 cards. Higher array compares higher. */
const HAND_NAMES=["High card","Pair","Two pair","Three of a kind","Straight","Flush","Full house","Four of a kind","Straight flush"];
function score5(cs){
 const v=cs.map(c=>RANKS.indexOf(c[0])+2).sort((a,b)=>b-a),suits=cs.map(c=>c[1]);
 const flush=suits.every(x=>x===suits[0]);
 let uniq=[...new Set(v)],straight=0;
 if(uniq.length===5){if(v[0]-v[4]===4)straight=v[0];else if(v.join()==="14,5,4,3,2")straight=5;}
 const counts={};v.forEach(x=>counts[x]=(counts[x]||0)+1);
 const groups=Object.entries(counts).map(([k,n])=>[n,Number(k)]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
 const kick=groups.map(g=>g[1]);
 if(straight&&flush)return [8,straight];
 if(groups[0][0]===4)return [7].concat(kick);
 if(groups[0][0]===3&&groups[1][0]===2)return [6].concat(kick);
 if(flush)return [5].concat(v);
 if(straight)return [4,straight];
 if(groups[0][0]===3)return [3].concat(kick);
 if(groups[0][0]===2&&groups[1][0]===2)return [2].concat(kick);
 if(groups[0][0]===2)return [1].concat(kick);
 return [0].concat(v);
}
const cmp=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]||0)-(b[i]||0);if(d)return d;}return 0;};
cards.cmp=cmp;
cards.best=function(cs){
 let best=null;
 const n=cs.length;
 for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){
  const five=cs.filter((_,i)=>i!==a&&i!==b);
  if(five.length!==5)continue;
  const s=score5(five);if(!best||cmp(s,best)>0)best=s;
 }
 if(n===5)best=score5(cs);
 if(n===6){for(let a=0;a<6;a++){const s=score5(cs.filter((_,i)=>i!==a));if(!best||cmp(s,best)>0)best=s;}}
 return best;
};
cards.handName=s=>HAND_NAMES[s[0]];

root.HubGames={chess,checkers,c4,cards,games};
})(typeof window!=="undefined"?window:globalThis);
