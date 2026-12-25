/* ================= おだいを つくる ================= */
const rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
const SIZE_K={s:.25,m:.34,l:.46}, REACH={near:[.45,.68],normal:[.55,.88],far:[.75,.95]};
const targR=F=>clamp(F.T*SIZE_K[S.size], MIN*.035, MIN*.13);
const PR=()=>MIN*.036;
const sdir=(F,s)=>s==='R'?F.dir:-F.dir, shX=(F,s)=>(s==='R'?F.RS:F.LS).x;
const other=s=>s==='R'?'L':'R';
function slots(kind){
  const out=[], add=(set,k)=>{ if(set==='R'||set==='L') out.push({p:set+k,s:set,k}); else if(set==='one') out.push({p:k,s:pick(['R','L']),k}); else if(set==='both') out.push({p:S.lr?'R'+k:k,s:'R',k},{p:S.lr?'L'+k:k,s:'L',k}); };
  if(kind!=='F') add(S.hand,'H'); if(kind!=='H') add(S.foot,'F'); return out;
}
// 手の きまった場所
function handPos(F,s,name){
  const d=sdir(F,s), sx=shX(F,s), A=F.arm;
  switch(name){
    case 'ue': return {x:sx+d*.1*A, y:F.sy-.98*A};
    case 'naname': return {x:sx+d*.7*A, y:F.sy-.7*A};
    case 'yoko': return {x:sx+d*1.0*A, y:F.sy+.02*A};
    case 'kata': return {x:sx, y:F.sy};
    case 'atama': return {x:F.cx+d*.3*F.T, y:F.noseY-.32*F.T};
    case 'koshi': return {x:F.cx+d*.6*F.sw, y:F.hy-.08*F.T};
    case 'hiza': return {x:F.cx+d*.3*F.sw, y:F.hy+.5*F.leg};
    case 'yuka': return {x:F.cx+d*.6*F.sw, y:F.floor-.06*F.leg};
  }
  return {x:sx+d*A,y:F.sy};
}
function crossPos(F,s,name){
  const o=other(s), d=sdir(F,o); if(name==='yoko') name='kata';
  if(name==='naname'||name==='ue') return {x:F.cx+d*.15*F.sw,y:F.sy-.8*F.arm};
  if(name==='atama') return {x:F.cx+d*.3*F.T,y:F.noseY-.3*F.T};
  if(name==='koshi') return {x:F.cx+d*.15*F.sw,y:F.hy-.25*F.T};
  return handPos(F,o,name);
}
function footPos(F,s,name,r){
  const d=sdir(F,s), Lg=F.leg, fx=F.cx+d*.22*F.sw;
  if(name==='fumidasu') return {x:F.cx+d*.7*Lg,y:F.floor-.03*Lg};
  if(name==='hiraku') return {x:fx+d*Math.max(.24*Lg,1.9*(r||0)),y:F.floor-.03*Lg};
  return {x:fx,y:F.floor-.2*Lg};
}
const mirrorP=(F,p)=>({x:2*F.cx-p.x,y:p.y});
function clampZ(pl,p,r){ const z=zoneOf(pl), top=HUDH+BANH+r; return {x:clamp(p.x,z.xa+r+6,z.xb-r-6), y:clamp(p.y,top,H-r-6)}; }
const farFrom=(p,L,d)=>L.every(q=>d2(p,q)>=d);
function randHand(pl,F,s,o){
  const A=F.arm, rg=REACH[S.reach], d=sdir(F,s), sx=shX(F,s), sy=F.sy, r=o.r, cur=pl.pts[s+'H'];
  for(let k=0;k<60;k++){
    let p;
    if(o.cross){ const a=rnd(-80,35)*Math.PI/180, dd=A*rnd(.55,.9); p={x:sx-d*Math.abs(Math.cos(a))*dd,y:sy+Math.sin(a)*dd}; if((p.x-F.cx)*d>-.2*F.sw) continue; }
    else{ const a=rnd(-100,o.low?80:45)*Math.PI/180, dd=A*rnd(rg[0],rg[1]); p={x:sx+d*Math.cos(a)*dd,y:sy+Math.sin(a)*dd}; if(o.low&&a>45*Math.PI/180) p.y=Math.min(F.floor-.06*F.leg, sy+Math.sin(a)*(dd+.45*F.leg)); }
    p=clampZ(pl,p,r);
    if(d2(p,{x:sx,y:sy}) > ((o.low&&p.y>F.hy) ? A*.95+.5*F.leg : A*1.02)) continue;
    if(!farFrom(p,o.avoid,r*2.3) || (cur.seen && d2(p,cur)<r*2.2)) continue;
    return p;
  }
  return clampZ(pl,handPos(F,s,'yoko'),r);
}
function randFoot(pl,F,s,o){
  const Lg=F.leg, d=sdir(F,s), r=o.r, hip={x:F.cx+d*.27*F.sw,y:F.hy}, cur=pl.pts[s+'F'], fx=F.cx+d*.22*F.sw;
  for(let k=0;k<50;k++){
    let p; if(o.lift) p={x:F.cx+d*rnd(.08,.55)*Lg,y:F.floor-rnd(.12,.25+REACH[S.reach][1]*.3)*Lg}; else{ const lo=Math.max(.18*Lg,1.9*r); p={x:fx+d*rnd(lo,Math.max(.4*Lg,lo*1.3)),y:F.floor-rnd(0,.04)*Lg}; }
    p=clampZ(pl,p,r);
    if(o.lift && (d2(p,hip)>Lg*.97 || (cur.seen&&d2(p,cur)<r*1.8))) continue;
    if(!farFrom(p,o.avoid,r*2.2)) continue; return p;
  }
  return clampZ(pl,footPos(F,s,o.lift?'':'hiraku',r),r);
}
function travelDest(pl,F,r){
  const z=zoneOf(pl), m=r*1.6+F.sw*.4, minD=Math.max(F.sw*2.2,MIN*.22), maxD=Math.max(minD*1.25,Math.min((z.xb-z.xa)*.4,F.sw*4.5));
  const l=F.cx-minD-(z.xa+m), rr=(z.xb-m)-(F.cx+minD), o=[]; if(l>=0) o.push(-1); if(rr>=0) o.push(1); if(!o.length) return null;
  const g=o.length===2?(Math.random()<l/((l+rr)||1)?-1:1):o[0]; return {x:F.cx+g*rnd(minD,Math.min(maxD,(g<0?l:rr)+minD)),g};
}

/* おだいの 中身（check）：
   t … まとに さわる　 j … うごきの はんてい　 m … 形くらべ */
const mkT=(o,p,r,name)=>({c:'t',part:o.p,k:o.k,s:o.s,x:p.x,y:p.y,r,name:name||'',cov:false,lit:0,q:0});
const mkJ=(id,part,run,o)=>Object.assign({c:'j',id,part,run,cov:false,lit:0,q:0},o||{});
const jLift=(slot,lv)=>mkJ('lift',slot.p,(B,k,h)=>J_.lift(B,slot.p[0]==='F'?null:slot.s,lv,k,h),{s:slot.s,lv,name:POS_JP[lv]});
const jSquat=(D)=>mkJ('squat','F',(B,k,h)=>J_.squat(B,D,k,h),{D});
const jStand=(D)=>mkJ('stand','F',B=>J_.stand(B,D));
function mkTask(tg,keep,title,o){ return Object.assign({tg,keep,title,kind:S.mode,hold:0,gap:0,age:0,state:'in',outT:0,away:0,lastSec:0,hintT:0,hint:'',ok:false,pose:null},o||{}); }
const squatPose=()=>mkPose({...KINPOSE.sq(Math.min(.5,D_()*2.3)),R:{...KINPOSE.sq().R},L:{...KINPOSE.sq().L}});
const cyc=(a,b,T)=>t=>{ const u=(t%T)/T, e=x=>x*x*(3-2*x); return lerpPose(a,b,u<.3?e(u/.3):u<.62?1:u<.9?1-e((u-.62)/.28):0); };

function touchTargets(pl,F,sl,how,r){
  const hands=sl.filter(o=>o.k==='H'), feet=sl.filter(o=>o.k==='F'), out=[], Lg=F.leg; let lifted=false, moved=false, dest=null;
  let mv=feet.length?(S.move==='mix'?pick(['stay','step','travel']):S.move):'stay';
  if(mv==='travel'){ dest=travelDest(pl,F,r); if(!dest) mv='step'; }
  const wide=o=>clampZ(pl,{x:F.cx+sdir(F,o.s)*rnd(.5,.8)*Lg,y:F.floor-rnd(0,.03)*Lg},r);
  if(mv==='travel'){ feet.forEach(o=>out.push(mkT(o,clampZ(pl,{x:dest.x+(feet.length===2?sdir(F,o.s)*Math.max(.2*F.sw,r*1.05):0),y:F.floor-.02*Lg},r),r))); out.travel=true; out.arrow=dest.g<0?'←':'→'; moved=true; }
  else if(mv==='step'){
    if(feet.length===2&&how==='same'){ const w=clamp(rnd(.28,.42)*Lg,r*1.1,Lg*.5); feet.forEach(o=>out.push(mkT(o,clampZ(pl,{x:F.cx+sdir(F,o.s)*w,y:F.floor-.02*Lg},r),r))); }
    else if(feet.length===2){ const o=pick(feet); out.push(mkT(o,wide(o),r)); } else feet.forEach(o=>out.push(mkT(o,wide(o),r)));
    out.step=true; moved=true;
  }else if(feet.length===2&&how==='same'){ const p=randFoot(pl,F,feet[0].s,{r,avoid:out}); out.push(mkT(feet[0],p,r)); out.push(mkT(feet[1],clampZ(pl,mirrorP(F,p),r),r)); }
  else if(feet.length){ const li=feet.length===2?(Math.random()<.5?0:1):(Math.random()<.75?0:-1); feet.forEach((o,i)=>{ const lift=i===li; if(lift) lifted=true; out.push(mkT(o,randFoot(pl,F,o.s,{lift,r,avoid:out}),r)); }); }
  const low=S.low&&!(lifted||moved);
  if(hands.length===2&&how==='same'){ const p=randHand(pl,F,hands[0].s,{r,avoid:out,low}); out.push(mkT(hands[0],p,r)); out.push(mkT(hands[1],clampZ(pl,mirrorP(F,p),r),r)); }
  else if(hands.length===2&&how==='cross') hands.forEach(o=>out.push(mkT(o,randHand(pl,F,o.s,{r,avoid:out,cross:true}),r)));
  else hands.forEach((o,i)=>{ let p=randHand(pl,F,o.s,{r,avoid:out,low}); if(i===1&&how==='diff') for(let k=0;k<12&&d2(p,mirrorP(F,out[out.length-1]))<r*2.5;k++) p=randHand(pl,F,o.s,{r,avoid:out,low}); out.push(mkT(o,p,r)); });
  return out;
}
function pickPos(pl,list,key){
  if(S.poseOrder==='seq') return list[(pl[key]++)%list.length];
  let v=pick(list); for(let k=0;k<6&&list.length>1&&v===pl[key+'L'];k++) v=pick(list); return pl[key+'L']=v;
}
// 名前のついた場所 → お手本の 姿
function namedPose(h,ft){
  const low=Object.values(h).some(n=>n==='yuka'), mid=Object.values(h).some(n=>n==='hiza');
  const o={}; for(const s of ['R','L']) o[s]={h:h[s]?(HAND[h[s]]||HAND.down):HAND.down, f:[FOOT0,0,0]};
  if(low){ o.drop=.46; o.back=.14; o.lean=48; for(const s in h) if(h[s]==='yuka') o[s].h=[.1,-.98,.2]; for(const s of ['R','L']) o[s].f=[.16,0,0]; }
  else if(mid){ o.lean=30; o.drop=.1; o.back=.12; }
  if(ft){ const {n,s}=ft, k={sukoshi:KINPOSE.sukoshi,takaku:KINPOSE.momo,yokoage:KINPOSE.yokoage}[n]; if(k){ const q=k(s); o.side=q.side; o[s].f=q[s].f; o[s].kd=q[s].kd; } else if(n==='fumidasu'){ o[s].f=[.5,0,0]; o.drop=.1; o.x=(s==='R'?1:-1)*.12; } else if(n==='hiraku') for(const z of ['R','L']) o[z].f=[.3,0,0]; }
  return mkPose(o);
}
function poseTask(pl,F,sl,how,r){
  const hands=sl.filter(o=>o.k==='H'); let feet=sl.filter(o=>o.k==='F'); const HN=S.poseHand.length?S.poseHand:['ue'], FN=S.poseFoot.length?S.poseFoot:['sukoshi'], out=[];
  let fn=feet.length?pickPos(pl,FN,'fi'):null, dest=null, ft=null; if(fn==='idou'){ dest=travelDest(pl,F,r); if(!dest) fn='fumidasu'; }
  const busy=!!(fn&&(LIFTED[fn]||MOVING[fn])), safe=n=>busy&&LOW_HAND[n]?(HN.find(x=>!LOW_HAND[x])||'koshi'):n;
  if(fn==='idou'){ feet.forEach(o=>out.push(mkT(o,clampZ(pl,{x:dest.x+(feet.length===2?sdir(F,o.s)*Math.max(.2*F.sw,r*1.05):0),y:F.floor-.02*F.leg},r),r,''))); out.travel=true; out.arrow=dest.g<0?'←':'→'; }
  else if(fn){
    if(feet.length===2&&fn!=='hiraku'){ pl.fs=other(pl.fs); feet=[feet.find(x=>x.s===pl.fs)]; }
    ft={n:fn,s:feet[0].s}; feet.forEach(o=>out.push(LIFTED[fn]?jLift(o,fn):mkT(o,clampZ(pl,footPos(F,o.s,fn,r),r),r,POS_JP[fn])));
  }
  const hs={};
  if(hands.length){
    const h1=safe(pickPos(pl,HN,'hi')); let h2=h1;
    if(how==='diff'&&hands.length===2&&HN.length>1) h2=safe(S.poseOrder==='seq'?HN[(HN.indexOf(h1)+1)%HN.length]:pick(HN.filter(x=>x!==h1)));
    hands.forEach((o,i)=>{ const n=i?h2:h1, q=how==='cross'?crossPos(F,o.s,n):handPos(F,o.s,n), t=mkT(o,clampZ(pl,q,r),r,how==='cross'?'はんたい':POS_JP[n]); if(how!=='cross') hs[o.s]=n; t.rel=true; out.push(t); });
  }
  out.title=taskTitle(out,how,fn); out.pose=how==='cross'?null:namedPose(hs,ft); return out;
}
function taskTitle(tg,how,fn){
  const hs=tg.filter(t=>t.k==='H'), parts=[];
  if(hs.length===2&&hs[0].name===hs[1].name) parts.push(how==='cross'?'てを クロス':'りょうてを '+hs[0].name+'に'); else hs.forEach(t=>parts.push(PART_JP[t.part]+'を '+t.name+'に'));
  if(fn){ const f=tg.find(t=>t.k==='F'||t.id==='lift'), n=PART_JP[f.part]; parts.push(fn==='idou'?'あるいて いどう '+tg.arrow:(tg.filter(t=>t.k==='F').length===2?'りょうあし':n)+'を '+POS_JP[fn]); }
  return parts.join('、');
}

/* ----- 形くらべの おだい ----- */
let senseiPoses=(store.get(SENSEI_KEY)||[]); if(!Array.isArray(senseiPoses)) senseiPoses=[];
senseiPoses=senseiPoses.filter(q=>q&&Array.isArray(q.lm)&&q.lm.length===33);
const saveSensei=()=>store.set(SENSEI_KEY,senseiPoses);
function senseiPts(q){ const a=q.asp||16/9, P={}; q.lm.forEach((v,i)=>P[i]={x:(S.mirror?1-v[0]:v[0])*a,y:v[1],v:v[2]}); return P; }
function senseiShape(q){
  const P=senseiPts(q), L=(a,b)=>d2(P[a],P[b]), T=d2(mid2(P[11],P[12]),mid2(P[23],P[24]));
  const arm=Math.max(L(12,14)+L(14,16),L(11,13)+L(13,15),T*.9), shin=Math.max(L(26,28),L(25,27)), th=Math.max(L(24,26),L(23,25));
  const leg=q.leg||Math.max(shin*2.02,th+shin), ank=Math.max(P[27].y,P[28].y), dir=P[12].x>P[11].x?1:-1;
  const feet=[23,24,25,26,27,28].every(i=>P[i].v>.4), k=Math.max(0,(Math.abs(P[27].x-P[28].x)-L(23,24))/2), H0=Math.sqrt(Math.max(leg*leg*.2,leg*leg-k*k));
  const depth=feet?clamp(1-(ank-mid2(P[23],P[24]).y)/H0,0,.7):0;
  const Sx=shapeFromPts(P,leg,arm,dir,depth<.09?0:depth); Sx.feet=feet; return Sx;
}
function pickSensei(pl){ const n=senseiPoses.length; if(!n) return null; if(S.senseiOrder==='rand'||S.mode==='kabe'){ let i=Math.floor(Math.random()*n); if(n>1&&i===pl.siL) i=(i+1)%n; pl.siL=i; return senseiPoses[i]; } return senseiPoses[(pl.si++)%n]; }
const mkM=(Sh,o)=>Object.assign({c:'m',S:Sh,SF:flipShape(Sh),flip:false,parts:{},cov:false,lit:0,q:0},o);
function handSides(){ return S.hand==='R'?['R']:S.hand==='L'?['L']:S.hand==='none'?[]:['R','L']; }
function kabePose(pl){
  const hs=handSides(), legs=S.foot!=='none'&&!pl.B.noLegs, sq=S.kabeSquat&&!pl.B.noLegs&&(pl.kn=(pl.kn||0)+1)%4===3;
  const names=sq?['yoko','naname','ue','koshi']:['ue','naname','yoko','koshi','kata','atama']; let a=pick(names), b=Math.random()<.5?a:pick(names);
  if(!sq && a===pl.kL){ a=names[(names.indexOf(a)+1)%names.length]; } pl.kL=a;
  const h=n=>({h:HAND[n],ed:n==='koshi'?[1,0,-.3]:[.6,-.5,-.5]}), o={R:hs.includes('R')?h(a):{h:HAND.down}, L:hs.includes('L')?h(b):{h:HAND.down}};
  if(sq){ o.drop=.36; o.back=.06; o.lean=8; o.R.f=o.L.f=[.24,0,0]; o.R.kd=o.L.kd=[.8,0,.7]; }
  else if(legs){ const z=Math.random(), s=S.foot==='R'?'R':S.foot==='L'?'L':pick(['R','L']); if(z<.4){ const q=(z<.2?KINPOSE.momo:KINPOSE.yokoage)(s); o[s].f=q[s].f; o[s].kd=q[s].kd; o.side=q.side; } else if(z<.7) o.R.f=o.L.f=[.3,0,0]; }
  return mkPose(o);
}

/* ----- 筋トレ ----- */
const KINX={
  sq:{steps:()=>[{j:()=>jSquat(D_()),cue:'down',t:'しゃがむよ',keep:1},{j:()=>jStand(D_()),cue:'up',t:'たつよ'}],a:()=>KINPOSE.sq(Math.min(.48,D_()*2.3)),b:KINPOSE.sqUp},
  wsq:{pre:()=>mkJ('wide','F',(B,k)=>J_.wide(B,.52,k)),steps:()=>[{j:()=>{const q=jSquat(D_()),f=q.run;q.run=(B,k,h)=>{const r=f(B,k,h),w=J_.wide(B,.42,k);return r.hint==='feet'||w.q>=1?r:{ok:false,q:Math.min(r.q,.6),hint:'wide'};};return q;},cue:'down',t:'しゃがむよ',keep:1},{j:()=>jStand(D_()),cue:'up',t:'たつよ'}],a:()=>KINPOSE.wsq(Math.min(.48,D_()*2.1+.045)),b:KINPOSE.wsqUp},
  momo:{side:1,steps:s=>[{j:()=>jLift(s,'takaku'),t:'ひざを たかく',keep:1},{j:()=>mkJ('down','F',B=>J_.stand(B,.3)),t:'おろすよ'}],a:s=>KINPOSE.momo(s),b:KINPOSE.stand},
  yokoage:{side:1,steps:s=>[{j:()=>jLift(s,'yokoage'),t:'よこに あげる',keep:1},{j:()=>mkJ('down','F',B=>J_.stand(B,.3)),t:'おろすよ'}],a:s=>KINPOSE.yokoage(s),b:KINPOSE.stand},
  banzai:{steps:()=>[{j:()=>mkJ('kata','H',B=>J_.armShoulder(B)),t:'てを かたに'},{j:()=>mkJ('ue','H',(B,k,h)=>J_.armUp(B,k,h)),t:'バンザイ',keep:1}],a:KINPOSE.banzai1,b:KINPOSE.banzai0},
  lunge:{side:1,steps:s=>[{j:()=>mkJ('lunge',s.p,(B,k,h)=>J_.lunge(B,s.p==='F'?null:s.s,D_(),k,h),{s:s.s}),t:'よこに ふみだして しゃがむ',keep:1},{j:()=>mkJ('back','F',B=>{const m=B.m; if(!m.legs) return {ok:false,q:0,hint:'feet'}; const w=m.w/B.base.leg; return {ok:w<.42&&m.depth<.1,q:clamp(1-(w-.3)/.5,0,1),hint:''};}),t:'もどるよ'}],a:s=>KINPOSE.lunge(s),b:KINPOSE.stand},
  jack:{steps:()=>[{j:()=>mkJ('jack1','F',(B,k)=>J_.jack(B,1,k)),t:'てと あしを ひらく（パー）'},{j:()=>mkJ('jack0','F',(B,k)=>J_.jack(B,0,k)),t:'とじる（グー）'}],a:KINPOSE.jack1,b:KINPOSE.jack0},
  hiji:{side:1,steps:s=>[{j:()=>mkJ('hiji',s.p,(B,k,h)=>J_.hiji(B,s.p==='F'?null:s.s,k,h),{s:s.s}),t:'ひじと ひざを ちかづける',keep:1},{j:()=>mkJ('down','F',B=>J_.stand(B,.3)),t:'もどるよ'}],a:s=>KINPOSE.hiji(s),b:KINPOSE.stand}
};
const kinList=pl=>{ let m=S.kinMenu.length?S.kinMenu:['sq']; if(pl.B.noLegs) m=m.filter(k=>k==='banzai'); return m.length?m:['banzai']; };
function kinTask(pl){
  const k=pl.kin, L=kinList(pl); if(k.phase==='done') return null;
  const ex=L[k.ei], X=KINX[ex], nm=KIN_JP[ex], solo=players.length===1, sl={p:S.lr?k.side+'F':'F',s:k.side};
  const anim=cyc(X.b(k.side),X.a(k.side),2.6);
  if(k.phase==='rest'){ if(solo) say('rest',1); return mkTask([],0,'やすみ',{kind:'kin',rest:true,dur:S.kinRest,info:'つぎは '+nm}); }
  if(k.phase==='intro'){
    if(solo&&k.set===1) say(ex); if(X.pre&&solo) setTimeout(()=>say('wide',1),300);
    return mkTask(X.pre?[X.pre()]:[],.4,X.pre?nm+'：あしを ひらいてね':nm,{kind:'kin',intro:true,dur:2.6,pose:X.pre?()=>X.b():anim});
  }
  const st=X.steps(sl)[k.step], side=X.side&&S.lr?PART_JP[sl.p]+'　':'';
  if(solo&&st.cue) say(st.cue,1);
  const stepPose=k.step===(ex==='banzai'?1:0)?X.a(k.side):X.b(k.side);
  return mkTask([st.j()],st.keep?S.kinKeep:0,side+st.t,{kind:'kin',ex,anim,pose:st.keep?anim:()=>stepPose,simPose:()=>stepPose,main:!!st.keep});
}
function kinAdvance(pl,task){
  const k=pl.kin, L=kinList(pl); if(task.rest){ k.phase='intro'; return ''; } if(k.phase==='intro'){ k.phase='go'; k.step=0; return ''; }
  const ex=L[k.ei]; if(k.step<1){ k.step++; return 'mid'; }
  k.step=0; k.rep++; pl.score++; pl.tally[ex]=(pl.tally[ex]||0)+1; k.side=other(k.side); k.show=k.rep;
  if(players.length===1) say('n'+k.rep);
  if(k.rep>=S.kinReps){ k.rep=0; k.side='R'; k.set++; if(k.set>S.kinSets){ k.set=1; k.ei++; if(k.ei>=L.length){ k.phase='done'; return 'rep'; } } k.phase=S.kinRest>0?'rest':'intro'; }
  return 'rep';
}

function makeTask(pl){
  const B=pl.B; if(!B.base||B.cx==null) return null; const F=B.frame(), r=targR(F), noL=B.noLegs;
  if(S.mode==='kintore') return kinTask(pl);
  if(S.mode==='sensei'){ const q=pickSensei(pl); if(!q) return null; const Sh=senseiShape(q); return mkTask([mkM(Sh,{hands:['R','L'],legs:S.senseiPart==='all'&&Sh.feet&&!noL})],S.senseiKeep,'おなじ ポーズを してね',{lm:q,cx:F.cx}); }
  if(S.mode==='kabe'){
    let Sh,o,pose=null; if(S.kabeSrc==='sensei'&&senseiPoses.length){ Sh=senseiShape(pickSensei(pl)); o={hands:['R','L'],legs:S.senseiPart==='all'&&Sh.feet&&!noL}; } else { pose=kabePose(pl); Sh=shapeFromPose(pose); o={hands:handSides(),legs:!noL}; if(!o.hands.length&&!(Sh.depth>=.1||Sh.w>.45||Math.max(Sh.up.R,Sh.up.L)>.08)) o.hands=['R','L']; }
    return mkTask([mkM(Sh,o)],0,Sh.depth>=.1?'しゃがんで くぐるよ':'おなじ かたちに なってね',{dur:KABE_DUR[S.kabeSpeed],outDur:.7,cx:clampZ(pl,{x:F.cx,y:0},F.arm).x,pose:pose?()=>pose:null});
  }
  if(S.mode==='rhythm'){
    const q=S.rhySeq.length?S.rhySeq:['ue'], n=q[pl.hi%q.length], nx=q[(pl.hi+1)%q.length]; pl.hi++; let hs=slots('H'), fs=noL?[]:slots('F'); if(!hs.length&&!fs.length) hs=[{p:'H',s:'R',k:'H'},{p:'H',s:'L',k:'H'}];
    const tg=hs.map(o=>{ const t=mkT(o,clampZ(pl,handPos(F,o.s,n),r),r,''); t.rel=true; return t; }); let ft=null;
    if(fs.length){ pl.fs=other(pl.fs); const o=fs.length===2?fs.find(x=>x.s===pl.fs):fs[0]; tg.push(jLift(o,'sukoshi')); ft={n:'sukoshi',s:o.s}; }
    const h={}; hs.forEach(o=>h[o.s]=n); const p=namedPose(h,ft);
    return mkTask(tg,0,[hs.length?POS_JP[n]:'',ft?'あしぶみ':''].filter(Boolean).join('＋')+(hs.length?'　つぎは '+POS_JP[nx]:''),{pose:()=>p,F});
  }
  if(S.mode==='balance'){
    const fx=S.foot==='R'||S.foot==='L'?S.foot:null; if(!fx) pl.bs=other(pl.bs); const s=fx||pl.bs, part=(fx||S.lr)?s+'F':'F';
    const tg=[jLift({p:part,s},S.balFoot)], h={};
    if(handOn()&&S.balHand!=='none') slots('H').forEach(o=>{ const t=mkT(o,clampZ(pl,handPos(F,o.s,S.balHand),r),r,POS_JP[S.balHand]); t.rel=true; tg.push(t); h[o.s]=S.balHand; });
    const p=namedPose(h,{n:S.balFoot,s}); return mkTask(tg,S.balKeep,PART_JP[part]+'を あげて キープ',{pose:()=>p,F});
  }
  let sl=slots(noL?'H':null); if(!sl.length) sl=[{p:'H',s:pick(['R','L']),k:'H'}];
  const how=sl.length>1?S.how:'one'; if(how==='one') sl=[sl[pl.rot++%sl.length]];
  if(S.mode==='pose'){
    if(S.poseSquat&&!noL&&(++pl.sq%4)===0){ const a=squatPose(); return mkTask([jSquat(D_())],S.keepPose,'しゃがむよ',{pose:cyc(KINPOSE.sqUp(),a,2.8),simPose:()=>a}); }
    const tg=poseTask(pl,F,sl,how,r), p=tg.pose; return mkTask(tg,S.keepPose,tg.title,{pose:p?()=>p:null,travel:!!tg.travel,F});
  }
  const tg=touchTargets(pl,F,sl,how,r);
  return mkTask(tg,S.keepTouch,(tg.length===1?({H:'て',F:'あし'}[tg[0].part]||PART_JP[tg[0].part])+'で ':'ぜんぶ いっしょに ')+(tg.travel?'あるいて タッチ '+tg.arrow:tg.step?'ふみだして タッチ':'タッチ'),{travel:!!tg.travel,F});
}
