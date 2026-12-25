/* ================= お手本の人（立体の骨組み） =================
   ポーズは「腰の下がり・足の場所・手の場所」で書く。ひざとひじは計算で決まる。
   画面のお手本、かべの穴、カメラなしのためし、テストの4つで同じ骨組みを使う。
   x：その人の右がプラス（かがみの画面では右）　y：上がプラス　z：カメラの方がプラス　単位はメートル */
const DIM = { thigh:.40, shin:.40, hip:.09, T:.50, sh:.17, ua:.27, fa:.25, hand:.08, ank:.07 };
const LEG = DIM.thigh + DIM.shin, ARM = DIM.ua + DIM.fa;
const v3 = {
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  len:a=>Math.hypot(a[0],a[1],a[2]), norm:a=>{ const l=Math.hypot(a[0],a[1],a[2])||1; return [a[0]/l,a[1]/l,a[2]/l]; }
};
function ik(A, B, l1, l2, pole){
  let d = v3.sub(B,A), L = v3.len(d);
  const max = (l1+l2)*.9995;
  if(L > max){ d = v3.mul(d, max/L); L = max; B = v3.add(A,d); }
  const u = v3.norm(d), a = (l1*l1 - l2*l2 + L*L)/(2*L), h = Math.sqrt(Math.max(0, l1*l1 - a*a));
  const pp = v3.norm(v3.sub(pole, v3.mul(u, v3.dot(pole,u))));
  return { mid: v3.add(v3.add(A, v3.mul(u,a)), v3.mul(pp,h)), end: B };
}
// 手：かたから見た場所（外がプラス）。1 = うでの長さ
const HAND = {
  down:[.16,-.97,.05], ue:[.12,.97,.06], naname:[.68,.68,.06], yoko:[.97,.02,.06], kata:[.12,.02,.24], atama:[-.05,.62,.1],
  koshi:[.12,-.86,.1], mae:[-.12,-.05,.92], mune:[-.2,-.3,.5], hiza:[.0,-.9,.35]
};
const FOOT0 = .11;
function mkPose(o){
  o = o||{};
  const side = s=>{ const q = o[s]||{}; return {
    f: q.f || o.f || [FOOT0,0,0], h: q.h || o.h || HAND.down, kd: q.kd || o.kd || [.35,0,1], ed: q.ed || o.ed || [.6,-.5,-.5] }; };
  return { x:o.x||0, drop:o.drop||0, back:o.back||0, lean:o.lean||0, side:o.side||0, nod:o.nod||0, up:o.up||0, R:side('R'), L:side('L') };
}
function lerpPose(a, b, t){
  const n = (p,q)=>p+(q-p)*t, w = (p,q)=>p.map((v,i)=>n(v,q[i])), s = (p,q)=>({f:w(p.f,q.f),h:w(p.h,q.h),kd:w(p.kd,q.kd),ed:w(p.ed,q.ed)});
  return { x:n(a.x,b.x), drop:n(a.drop,b.drop), back:n(a.back,b.back), lean:n(a.lean,b.lean), side:n(a.side,b.side), nod:n(a.nod,b.nod), up:n(a.up,b.up), R:s(a.R,b.R), L:s(a.L,b.L) };
}
const flipPose = p=> ({...p, x:-p.x, side:-p.side, R:p.L, L:p.R});
// ポーズ → 33点（MediaPipe と同じ番号）
function buildFig(p){
  const J = [], rad = Math.PI/180;
  const hc = [p.x, LEG + DIM.ank - p.drop*LEG + p.up, -p.back];
  const ln = p.lean*rad, sd = p.side*rad;
  const u = [Math.sin(sd)*Math.cos(ln), Math.cos(sd)*Math.cos(ln), Math.sin(ln)], rt = [Math.cos(sd), -Math.sin(sd), 0];
  const sc = v3.add(hc, v3.mul(u, DIM.T));
  const nd = (p.lean*.55 + p.nod)*rad;
  const hu = v3.norm([u[0], Math.cos(nd), Math.sin(nd)]), hf = [0, -Math.sin(nd), Math.cos(nd)];
  const head = v3.add(sc, v3.mul(hu, .235)), nose = v3.add(head, v3.add(v3.mul(hf,.1), v3.mul(hu,-.015)));
  J[0] = nose; J.head = head; J.neck = sc;
  [[1,.02],[2,.03],[3,.04],[8,.075],[10,.02]].forEach(([i,x])=>{ const y = i===8?0:i===10?-.05:.03, z = i===8?0:.09; J[i] = v3.add(head, [x, y, z]); });
  [[4,.02],[5,.03],[6,.04],[7,.075],[9,.02]].forEach(([i,x])=>{ const y = i===7?0:i===9?-.05:.03, z = i===7?0:.09; J[i] = v3.add(head, [-x, y, z]); });
  for(const [s,g] of [['R',1],['L',-1]]){
    const q = p[s], R = s==='R', id = (a,b)=> R ? a : b;
    const sh = v3.add(sc, v3.mul(rt, g*DIM.sh)), hp = v3.add(hc, [g*DIM.hip,0,0]);
    const ht = v3.add(sh, [g*q.h[0]*ARM, q.h[1]*ARM, q.h[2]*ARM]);
    const a = ik(sh, ht, DIM.ua, DIM.fa, [g*q.ed[0], q.ed[1], q.ed[2]]);
    const at = [p.x*0 + g*q.f[0], q.f[1] + DIM.ank + p.up, q.f[2]];
    const l = ik(hp, at, DIM.thigh, DIM.shin, [g*q.kd[0], q.kd[1], q.kd[2]]);
    J[id(12,11)] = sh; J[id(14,13)] = a.mid; J[id(16,15)] = a.end;
    const hd = v3.norm(v3.sub(a.end, a.mid));
    J[id(20,19)] = v3.add(a.end, v3.add(v3.mul(hd,.08),[g*-.015,0,0])); J[id(18,17)] = v3.add(a.end, v3.add(v3.mul(hd,.07),[g*.02,0,0])); J[id(22,21)] = v3.add(a.end, v3.mul(hd,.04));
    J[id(24,23)] = hp; J[id(26,25)] = l.mid; J[id(28,27)] = l.end;
    J[id(30,29)] = v3.add(l.end, [0,-.05,-.04]); J[id(32,31)] = v3.add(l.end, [g*.03,-.05,.13]);
  }
  J.floor = 0;
  return J;
}
// 運動の かたち（s は うごかす側）
const KINPOSE = {
  stand: ()=> mkPose(),
  narrow: ()=> mkPose({f:[.07,0,0]}),
  sq: d=> mkPose({drop:d||.36, back:.17, lean:28, h:HAND.mae, f:[.17,0,0], kd:[.3,0,1], ed:[.3,-1,0]}),
  sqUp: ()=> mkPose({f:[.17,0,0]}),
  wsq: d=> mkPose({drop:d||.36, back:.06, lean:10, h:HAND.mune, f:[.34,0,0], kd:[1,0,.55], ed:[1,-.4,0]}),
  wsqUp: ()=> mkPose({drop:.045, h:HAND.mune, f:[.34,0,0], ed:[1,-.4,0]}),
  momo: s=> mkPose({h:HAND.koshi, ed:[1,0,-.3], side:s==='R'?-3:3, [s]:{f:[.12,.42,.2], h:HAND.koshi, ed:[1,0,-.3], kd:[.12,0,1]}}),
  sukoshi: s=> mkPose({side:s==='R'?-3:3, [s]:{f:[.13,.16,.06], kd:[.1,0,1]}}),
  yokoage: s=> mkPose({h:HAND.koshi, ed:[1,0,-.3], side:s==='R'?-8:8, [s]:{f:[.52,.17,0], h:HAND.koshi, ed:[1,0,-.3]}}),
  banzai0: ()=> mkPose({h:HAND.kata, ed:[.9,-.9,0]}),
  banzai1: ()=> mkPose({h:HAND.ue}),
  lunge: s=> mkPose({x:s==='R'?.2:-.2, drop:.30, back:.08, lean:14, h:HAND.mune, ed:[1,-.4,0], [s]:{f:[.46,0,0], kd:[.55,0,.9], h:HAND.mune, ed:[1,-.4,0]}, [s==='R'?'L':'R']:{f:[.42,0,0], h:HAND.mune, ed:[1,-.4,0]}}),
  jack0: ()=> mkPose({f:[.07,0,0]}),
  jack1: ()=> mkPose({drop:.06, f:[.34,0,0], h:[.45,.86,.06]}),
  hiji: s=> { const o = s==='R'?'L':'R'; return mkPose({lean:16, side:s==='R'?6:-6, [s]:{f:[.05,.46,.2], kd:[-.15,0,1], h:[.35,.45,.1], ed:[1,.2,0]}, [o]:{h:[-.42,-.12,.55], ed:[-.6,-1,.6]}}); },
  bow: ()=> mkPose({lean:72, back:.16, h:[.05,-.95,.1]}),
  nod: ()=> mkPose({nod:50})
};

/* ----- お手本の人を かく（平らな色だけの絵） ----- */
const FIGC = { skin:'#F2B98C', skinD:'#E0A074', hair:'#3B2F2F', shirt:'#FFFFFF', shirtD:'#D5E3EC', pants:'#2D5FA8', shoe:'#26384D', ok:'#1FA85A' };
function drawFig(c, pose, cx, floorY, sc, o){
  o = o||{};
  const J = buildFig(pose), yaw = (o.yaw||0)*Math.PI/180, cy = Math.cos(yaw), sy = Math.sin(yaw), m = o.mir===-1 ? -1 : 1;
  const P = q=>{ const x = q[0]*cy + q[2]*sy, z = -q[0]*sy + q[2]*cy; return {x:cx + m*x*sc, y:floorY - (q[1] - z*.13)*sc, z}; };
  const col = Object.assign({}, FIGC, o.col||{}), hl = o.hl||{};
  const cap = (a,b,w,color)=>{ c.strokeStyle = color; c.lineWidth = w*sc; c.lineCap='round'; c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(b.x,b.y); c.stroke(); };
  c.save(); c.lineJoin='round';
  if(o.shadow!==false){ c.fillStyle='rgba(38,56,77,.16)'; const a=P(J[27]), b=P(J[28]); c.beginPath(); c.ellipse((a.x+b.x)/2, floorY+.01*sc, Math.abs(a.x-b.x)/2+.17*sc, .045*sc, 0, 0, Math.PI*2); c.fill(); }
  const parts = [];
  for(const [s,ix] of [['R',[12,14,16,20,24,26,28,30,32]],['L',[11,13,15,19,23,25,27,29,31]]]){
    const [sh,el,wr,ix2,hp,kn,an,he,to] = ix.map(i=>P(J[i]));
    const lg = hl['leg'+s] || hl.leg, am = hl['arm'+s] || hl.arm;
    parts.push({ z:(kn.z+an.z)/2 - .05, f:()=>{
      cap(kn, an, .092, lg || col.skin); cap(hp, kn, .135, lg || col.pants);
      const tx = to.x-an.x, ty = to.y-an.y, k = Math.hypot(tx,ty);
      cap({x:an.x,y:an.y+.035*sc}, k<.05*sc ? {x:an.x,y:an.y+.05*sc} : {x:an.x+tx*.8, y:an.y+.03*sc+Math.max(0,ty)*.35}, .085, (o['shoe'+s]) || col.shoe);
      if(hl['knee'+s] || hl.knee){ c.fillStyle = hl['knee'+s] || hl.knee; c.beginPath(); c.arc(kn.x,kn.y,.075*sc,0,Math.PI*2); c.fill(); }
    }});
    parts.push({ z:(el.z+wr.z)/2 + .06, f:()=>{
      cap(el, wr, .072, am || col.skin); cap(sh, el, .1, am || col.shirtD);
      c.fillStyle = o['hand'+s] || col.skin; c.beginPath(); c.arc((wr.x+ix2.x)/2,(wr.y+ix2.y)/2, .056*sc, 0, Math.PI*2); c.fill();
    }});
  }
  const sR=P(J[12]), sL=P(J[11]), hR=P(J[24]), hL=P(J[23]), hd=P(J.head), nk=P(J.neck), ns=P(J[0]);
  parts.push({ z:(nk.z+hR.z+hL.z)/3 , f:()=>{
    cap(nk, {x:(nk.x+hd.x)/2,y:(nk.y+hd.y)/2}, .085, col.skinD);
    c.fillStyle = c.strokeStyle = col.pants; c.lineWidth=.11*sc; c.beginPath(); c.moveTo(hR.x,hR.y); c.lineTo(hL.x,hL.y); c.stroke();
    c.fillStyle = c.strokeStyle = col.shirt; c.lineWidth=.12*sc;
    const up=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}); const w1=up(hR,sR,.16), w2=up(hL,sL,.16);
    c.beginPath(); c.moveTo(sR.x,sR.y); c.lineTo(sL.x,sL.y); c.lineTo(w2.x,w2.y); c.lineTo(w1.x,w1.y); c.closePath(); c.fill(); c.stroke();
    if(hl.belt) cap(up(hR,sR,.02), up(hL,sL,.02), .075, hl.belt);
  }});
  parts.push({ z:hd.z+.02, f:()=>{
    const r=.125*sc, fx=(ns.x-hd.x), fy=(ns.y-hd.y);
    c.fillStyle=col.hair; c.beginPath(); c.arc(hd.x, hd.y-.012*sc, r*1.06, 0, Math.PI*2); c.fill();
    c.save(); c.beginPath(); c.arc(hd.x,hd.y,r,0,Math.PI*2); c.clip();
    c.fillStyle=col.skin; c.beginPath(); c.ellipse(hd.x+fx*.45, hd.y+fy*.45+.035*sc, r*.92, r*.9, 0, 0, Math.PI*2); c.fill(); c.restore();
    c.fillStyle='#3A2B2B'; const ex=hd.x+fx*.9, ey=hd.y+fy*.75+.012*sc;
    [-1,1].forEach(g=>{ c.beginPath(); c.arc(ex+g*.04*sc, ey, .0125*sc, 0, Math.PI*2); c.fill(); });
    c.strokeStyle='#3A2B2B'; c.lineWidth=.012*sc; c.beginPath(); c.arc(ex, ey+.028*sc, .028*sc, .25*Math.PI, .75*Math.PI); c.stroke();
  }});
  parts.sort((a,b)=>a.z-b.z).forEach(q=>q.f());
  c.restore();
  return i=>P(J[i]);
}
