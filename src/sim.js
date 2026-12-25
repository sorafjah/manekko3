/* ================= カメラなしの ためし（?demo）。お手本の人が じぶんで うごく ================= */
let simP=null, simCx=.5, simHook=null, simT0=0;
const simSc=()=>L.dh*.40, simFloor=()=>L.oy+L.dh*.93;
function simPoses(now){
  if(now-simT0<30) return null; simT0=now; if(!simP) simP=[KINPOSE.stand(),KINPOSE.stand()]; const out=[];
  for(let i=0;i<S.players;i++){
    const pl=players.find(p=>p.i===i)||players[i]; let want=KINPOSE.stand(), cx=two()?(i?.72:.28):simCx;
    if(phase==='register'&&pl&&!pl.active&&players.findIndex(p=>!p.active)>=i) want=mkPose({h:HAND.ue});
    if(phase==='record') want=[mkPose({h:HAND.yoko}),KINPOSE.sq(.4),mkPose({h:HAND.naname}),KINPOSE.momo('R')][senseiPoses.length%4];
    if(phase==='record'&&!recCd) want=KINPOSE.stand();
    const t=pl&&pl.task;
    if(phase==='play'&&t&&t.state!=='out'&&t.age>.35){ want=simHook?simHook(t,want):simSolve(pl,t,cx); if(t.travel&&!simHook){ const f=t.tg.filter(c=>c.k==='F'); if(f.length){ const x=(f.reduce((a,c)=>a+c.x,0)/f.length-L.ox)/L.dw; cx=x; if(!two()) simCx+=(x-simCx)*.15; } } }
    simP[i]=lerpPose(simP[i],want,.28); pl&&(pl.simCx=pl.simCx==null?cx:pl.simCx+(cx-pl.simCx)*.12);
    out.push(simLm(simP[i],pl&&pl.simCx!=null?pl.simCx:cx));
  }
  return out;
}
function simLm(p,cx){
  const J=buildFig(p), s=simSc(), x0=L.ox+cx*L.dw, lm=[];
  for(let i=0;i<33;i++){ const q=J[i], sx=x0+q[0]*s, sy=simFloor()-q[1]*s, u=(sx-L.ox)/L.dw; lm.push({x:S.mirror?1-u:1-(1-u),y:(sy-L.oy)/L.dh,z:0,visibility:.98}); }
  if(!S.mirror) return lm; return lm;
}
function simSolve(pl,t,cx){
  if(t.lm){ const Sh=senseiShape(t.lm); const o={drop:Sh.depth*.95,back:0}; for(const s of ['R','L']){ o[s]={h:[Sh.h[s].x*(s==='R'?1:-1),-Sh.h[s].y,.05],ed:[Sh.e[s].x*(s==='R'?1:-1)*3,-Sh.e[s].y*3,0],f:[Math.abs(Sh.f[s].x)*LEG+.09,Sh.up[s]>.08?Sh.up[s]*LEG:0,0]}; } return mkPose(o); }
  let p=t.simPose?t.simPose():t.pose?t.pose(1.2):KINPOSE.stand(); const T=t.tg.filter(c=>c.c==='t'); if(!T.length) return p;
  p=mkPose({...p}); const s=simSc(), px=pl.simCx==null?cx:pl.simCx, x0=L.ox+px*L.dw, fl=simFloor(), used={};
  const rel=c=>({x:(c.x-x0)/s,y:(fl-c.y)/s});
  T.filter(c=>c.k==='F').forEach(c=>{ const q=rel(c), z=c.part.length===2?c.part[0]:c.s; if(t.travel) return; const g=z==='R'?1:-1; p[z]={...p[z],f:[q.x*g,Math.max(0,q.y-.06),0]}; if(Math.abs(q.x)>.4){ p.x=q.x*.45; p.drop=Math.max(p.drop,.12); } });
  T.filter(c=>c.k==='H').forEach(c=>{ const q=rel(c), z=c.part.length===2?c.part[0]:c.s; used[z]=q; });
  for(let n=0;n<9;n++){ const J=buildFig(p); let far=0; for(const z in used){ const g=z==='R'?1:-1, sh=J[z==='R'?12:11], dx=used[z].x-sh[0], dy=used[z].y-sh[1], l=Math.hypot(dx,dy), k=Math.max(.05,(l-.09)/l); p[z]={...p[z],h:[g*dx*k/ARM,dy*k/ARM,.03]}; if(l*k>ARM*1.0&&dy<-.3) far=1; } if(!far) break; p.drop=Math.min(.6,p.drop+.09); p.lean+=5; p.back+=.012; }
  return p;
}
