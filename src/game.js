/* ================= あそぶ人・ゲームの すすみ ================= */
const cv=$('cv'), ctx=cv.getContext('2d'), video=$('vid');
let W=0,H=0,DPR=1,MIN=1,HUDH=70,BANH=60; const L={ox:0,oy:0,dw:1,dh:1};
function resize(){
  W=cv.clientWidth||innerWidth; H=cv.clientHeight||innerHeight; DPR=Math.min(devicePixelRatio||1,2,Math.sqrt(3.4e6/(W*H)));
  cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR); ctx.setTransform(DPR,0,0,DPR,0,0);
  MIN=Math.min(W,H); HUDH=H<=500?52:clamp(MIN*.1,64,92); BANH=clamp(MIN*.095,40,84); layoutVideo();
}
function layoutVideo(){ const w=DEMO?16:video.videoWidth||16, h=DEMO?9:video.videoHeight||9, s=Math.max(W/w,H/h); L.dw=w*s; L.dh=h*s; L.ox=(W-L.dw)/2; L.oy=(H-L.dh)/2; L.r=w/h; }
const toScr=p=>({x:L.ox+(S.mirror?1-p.x:p.x)*L.dw, y:L.oy+p.y*L.dh});
addEventListener('resize',()=>{ if(!$('stage').hidden) resize(); });

const PTS=['RH','LH','RF','LF'];
function makePlayer(i){
  const pts={}; PTS.forEach(id=>pts[id]={id,seen:false,x:0,y:0,a:0,trail:[]});
  return {i,active:false,ready:false,cx:0,cy:0,sw:0,lm:null,lastSeen:0,pts,B:new Body(),armMax:0,score:0,tally:{},color:i?S.colP2:S.colP1,task:null,spawnT:0};
}
let players=[], poses=[], phase='off', regCand=null, regLost=false, calT=0, tapSkip=false, soloT=0;
let cdT=0, cdN=-1, remain=0, started=false, endT=0, rhy={t:0,beat:-1,flash:0,cnt:0}, raf=0, lastNow=0, lastDet=0, particles=[], floats=[];
const REG_TIME=1.2, LOST_MS=1500, two=()=>players.length===2;
function resetPlayers(){ players=[]; for(let i=0;i<S.players;i++) players.push(makePlayer(i)); }
const zoneOf=pl=>!two()?{xa:0,xb:W}:pl.i===0?{xa:0,xb:W/2}:{xa:W/2,xb:W};
const sideName=pl=>pl.i===0?'{左|ひだり}がわ':'{右|みぎ}がわ';
function partColor(pl,part){ if(two()) return pl.color; const lr=part[1]==='H'?handsLR():part[1]==='F'?feetLR():false; return !lr?S.colOne:part[0]==='R'?S.colR:S.colL; }

function bodyOf(lm){
  const a=toScr(lm[11]), b=toScr(lm[12]); let cx=(a.x+b.x)/2, cy=(a.y+b.y)/2; const h=lm[23], g=lm[24];
  if(h.visibility>.5&&g.visibility>.5){ const c=toScr(h), d=toScr(g); cx=(cx+(c.x+d.x)/2)/2; cy=(cy+(c.y+d.y)/2)/2; }
  return {cx,cy,sw:Math.hypot(a.x-b.x,a.y-b.y)};
}
const handsUp=lm=>lm[15].visibility>.5&&lm[16].visibility>.5&&lm[15].y<lm[11].y-.03&&lm[16].y<lm[12].y-.03;
const toPts=lm=>lm.map(q=>{ const p=toScr(q); p.v=q.visibility==null?1:q.visibility; p.inn=q.x>-.02&&q.x<1.02&&q.y>-.04&&q.y<1.0; return p; });
function onDetect(now){
  const dt=clamp((now-(lastDet||now-33))/1000,1/120,.15); lastDet=now;
  const bodies=poses.filter(lm=>lm&&lm.length>=33).map(lm=>({lm,b:bodyOf(lm)})), pairs=[], uP=new Set(), uB=new Set();
  for(const pl of players) if(pl.active) bodies.forEach((o,j)=>{ const lim=Math.max(MIN*.2,pl.sw*1.8), d=Math.hypot(o.b.cx-pl.cx,(o.b.cy-pl.cy)*.6); if(d<lim) pairs.push({pl,j,d}); });
  pairs.sort((a,b)=>a.d-b.d);
  for(const q of pairs){ if(uP.has(q.pl)||uB.has(q.j)) continue; uP.add(q.pl); uB.add(q.j); const pl=q.pl, o=bodies[q.j]; pl.cx+=(o.b.cx-pl.cx)*.6; pl.cy+=(o.b.cy-pl.cy)*.6; pl.sw+=(o.b.sw-pl.sw)*.2; pl.lm=o.lm; pl.lastSeen=now; pl.B.update(toPts(o.lm),dt,now); }
  for(const pl of players) for(const id of PTS){ const pt=pl.pts[id], p=pl.active?(id[1]==='H'?pl.B.hand(id[0]):pl.B.foot(id[0])):null; if(p){ if(!pt.seen){ pt.x=p.x; pt.y=p.y; pt.trail.length=0; } pt.tx=p.x; pt.ty=p.y; pt.seen=true; }else pt.seen=false; }
  if(phase==='register') registerStep(bodies.filter((o,j)=>!uB.has(j)),dt,now);
}
/* ----- 人を おぼえる：① 両手を あげる → ② まっすぐ立って 体を はかる ----- */
function registerStep(free,dt,now){
  const pl=players.find(p=>!p.active||!p.ready); if(!pl) return;
  if(!pl.active){
    // つづきのとき、うつっているのが 1人だけなら、手を あげなくても もどれる
    const auto=regLost&&pl.B.base&&!two()&&free.length===1; soloT=auto?soloT+dt:0;
    let c=null, cd=0; for(const o of free){ if(!handsUp(o.lm)&&soloT<1) continue; const d=regCand?Math.hypot(o.b.cx-regCand.cx,o.b.cy-regCand.cy):0; if(!c||d<cd){ c=o; cd=d; } }
    if(c){ if(regCand&&cd<Math.max(MIN*.2,c.b.sw*1.8)){ regCand.t+=dt; Object.assign(regCand,{cx:c.b.cx,cy:c.b.cy,lm:c.lm}); } else { regCand={cx:c.b.cx,cy:c.b.cy,t:0,lm:c.lm}; pl.armMax=0; pl.B=pl.B.base&&regLost?pl.B:new Body(); }
      pl.B.update(toPts(c.lm),dt,now); const a=pl.B.raw().arm; if(a) pl.armMax=Math.max(pl.armMax,a);
      if(regCand.t>=(soloT>=1?0:REG_TIME)){ Object.assign(pl,{active:true,cx:c.b.cx,cy:c.b.cy,sw:c.b.sw,lm:c.lm,lastSeen:now}); regCand=null; SFX.reg(); if(pl.B.base&&regLost){ pl.ready=true; regNext(); } else { calT=0; tapSkip=false; regMsg(); say('straight'); } } }
    else if(regCand){ regCand.t-=dt*2; if(regCand.t<=0) regCand=null; }
    setBar(regCand?regCand.t/REG_TIME:0); return;
  }
  // はかる
  if(now-pl.lastSeen>LOST_MS){ pl.active=false; regMsg(); return; }
  calT+=dt; const need=needLegs()&&!tapSkip, r=pl.B.sample(need,dt); setBar(r.q);
  const why=r.ok?'':r.why; if(why!==pl.why){ pl.whyT=0; pl.why=why; } else pl.whyT=(pl.whyT||0)+dt;
  if(pl.whyT>1 && pl.shown!==why){ pl.shown=why; if(why==='feet'||why==='body'){ setMsg('すこし うしろに さがってね',why==='feet'?'{足|あし}の さきまで うつると はじまるよ':'{体|からだ}が うつると はじまるよ',{bar:true}); say('back'); } else regMsg(); }
  if(need&&why==='feet'&&calT>8&&!pl.offer){ pl.offer=true; setMsg('すこし うしろに さがってね','{足|あし}を うつさないで あそぶ ときは、{画面|がめん}を タップしてね',{bar:true}); }
  if(r.ok&&r.q>=1){ pl.B.finish(pl.armMax); pl.ready=true; pl.shown=pl.why=null; SFX.reg(); regNext(); }
}
function regNext(){
  if(!players.every(p=>p.active&&p.ready)){ regMsg(); return; }
  if(two()&&!regLost){ players.sort((a,b)=>a.cx-b.cx); players.forEach((p,i)=>{ p.i=i; p.color=i?S.colP2:S.colP1; }); }
  phase='countdown'; cdT=3.99; cdN=-1; setMsg('おぼえたよ！',null); say('ok'); cdT+=.9;
}
const setBar=q=>{ $('msgBar').firstElementChild.style.width=clamp(q,0,1)*100+'%'; };
let msgTimer=0;
function setMsg(a,b,o){
  o=o||{}; clearTimeout(msgTimer); const m=$('msg'); if(a===null){ m.hidden=true; return; } m.hidden=false; m.className=(o.big?'big':'')+(o.word?' word':'')+(o.low?' low':'')+(o.bar?' reg'+(two()?'':' solo'):''); m.style.setProperty('--c',o.color||'#0E8A62');
  $('msgMain').innerHTML=R(a); $('msgSub').innerHTML=R(b||''); $('msgSub').hidden=!b; $('msgBar').hidden=!o.bar; $('msgPic').hidden=!o.pic; if(o.pic) msgPic=o.pic;
  if(o.big){ void m.offsetWidth; m.classList.add('pop'); }
}
let msgPic=null;
function regMsg(){
  const pl=players.find(p=>!p.active||!p.ready); if(!pl) return; setBar(0);
  if(pl.active){ setMsg('まっすぐ {立|た}ってね','{手|て}を おろすと、{体|からだ}の {大|おお}きさを はかるよ',{bar:true,pic:'stand'}); return; }
  if(regLost) setMsg((two()?sideName(pl)+'の {人|ひと}が ':'')+'みえなくなったよ','{両手|りょうて}を あげると つづきから はじまるよ',{bar:true,pic:'hands'});
  else setMsg((two()?(players.some(p=>p.active)?'ふたりめの {人|ひと}、':'ひとりめの {人|ひと}、'):'')+'{両手|りょうて}を あげてね','あげた {人|ひと}を おぼえるよ',{bar:true,pic:'hands'});
}
function enterRegister(lost){ phase='register'; regCand=null; regLost=lost; soloT=0; players.forEach(p=>{ p.offer=false; p.shown=null; }); regMsg(); if(!lost) say('hands'); }
function newGame(){
  remain=S.time; endT=0; rhy={t:0,beat:-1,flash:0,cnt:0}; particles=[]; floats=[]; started=false;
  for(const pl of players) Object.assign(pl,{score:0,tally:{},tries:0,task:null,spawnT:.4,rot:0,hi:0,fi:0,sq:0,si:0,kn:0,fs:'L',bs:'L',tip:null,tipCd:0,kin:{ei:0,set:1,rep:0,step:0,side:'R',phase:'intro',show:0}});
  hudShow(false);
}
function enterPlay(){
  phase='play'; const first=!started; started=true; hudShow(true); setMsg('スタート！',null,{big:true,word:true,color:'#E5487A'}); msgTimer=setTimeout(()=>{ if(phase==='play') setMsg(null); },800); SFX.go();
  if(first){ say('start'); const v={touch:'touch',balance:'balance',sensei:'copy',kabe:'wall',rhythm:'rhythm'}[S.mode]; if(v) say(v,1); }
  for(const pl of players) if(pl.task) Object.assign(pl.task,{hold:0,age:Math.min(pl.task.age,.1),state:'in'});
}
function endGame(){ phase='end'; cancelAnimationFrame(raf); raf=0; sayStop(); SFX.end(); setTimeout(()=>{ if(phase==='end') say('end'); },700); keepAwake(false); setMsg(null); renderResult(); show('result'); }
function skipTask(pl){ const t=pl.task; if(!t) return; if(t.kind==='kin'){ finishTask(pl,t,true); return; } t.state='out'; t.outT=0; t.ok=false; pl.spawnT=.3; }
cv.addEventListener('pointerdown',()=>{
  if(phase==='register'){ const pl=players.find(p=>p.active&&!p.ready); if(pl&&pl.offer){ tapSkip=true; pl.offer=false; regMsg(); } return; }
  if(phase!=='play') return; let any=false; for(const pl of players) if(pl.task&&pl.task.state==='live'){ skipTask(pl); any=true; } if(any) SFX.skip();
});

/* ================= はんてい ================= */
const CAND={RH:['RH'],LH:['LH'],H:['RH','LH'],RF:['RF'],LF:['LF'],F:['RF','LF']};
function covers(pt,t,held){ return pt.seen && Math.hypot(pt.tx-t.x,pt.ty-t.y) < (t.r*(t.k==='H'?1:1.15)+PR()*.4)*(held?1.3:1); }
function judge(pl,task){
  const k=K_(), held=task.hold>0, T=task.tg.filter(t=>t.c==='t'); let all=true, hint='';
  const opts=T.map(t=>CAND[t.part].filter(id=>covers(pl.pts[id],t,held))); T.forEach((t,i)=>{ t.now=opts[i].length>0; });
  const used=new Set(), rec=i=>{ if(i===T.length) return true; for(const id of opts[i]){ if(used.has(id)) continue; used.add(id); if(rec(i+1)) return true; used.delete(id); } return false; };
  if(!rec(0)) all=false;
  for(const c of task.tg){
    let r=null;
    if(c.c==='j'){ r=c.run(pl.B,k,held||c.cov); if(r.s) c.on=r.s; }
    else if(c.c==='m'){ const o={hands:c.hands,legs:c.legs}, a=matchShape(pl.B,c.S,o,k,c.cov||held); r=a; c.flip=false; if(!S.lr&&!a.ok){ const b=matchShape(pl.B,c.SF,{hands:c.hands.length===1?[other(c.hands[0])]:c.hands,legs:c.legs},k,c.cov||held); if(b.ok||b.q>a.q+.12){ r=b; c.flip=true; } } c.parts=r.parts; }
    if(r){ c.now=r.ok; c.q=r.q; if(!r.ok){ all=false; hint=hint||r.hint; } }
    if(c.now&&!c.cov&&task.tg.length>1) SFX.step(); c.cov=c.now;
  }
  task.hintNow=hint; return all;
}
const TIPS={feet:'あしまで うつるように、うしろに さがってね',knee:'ひざを まげて、おしりを さげてね',more:'もう すこし！',floor:'りょうあしを ゆかに つけてね',wide:'あしを もっと ひらいてね',kneeup:'ひざを たかく あげてね',moreup:'もう すこし うえだよ'};
const TIPV={feet:'back',knee:'knee',more:'more',floor:'floor',wide:'wide',kneeup:'kneeup',moreup:'moreup'};
function tips(pl,task,dt){
  pl.tipCd=Math.max(0,pl.tipCd-dt); if(pl.tip&&(pl.tip.t-=dt)<=0) pl.tip=null;
  let h=task.hintNow; const sq=task.tg.find(t=>t.id==='squat'); if(!h&&sq&&!sq.cov&&task.age>3.2&&sq.q<.5) h='knee';   // なかなか しゃがまないとき
  if(h&&h===task.hint) task.hintT+=dt; else { task.hint=h; task.hintT=0; }
  if(h&&task.hintT>(h==='more'||h==='moreup'?1.4:.7)&&(!pl.tip||pl.tip.k!==h)){ pl.tip={k:h,s:TIPS[h],t:2.2}; if(pl.tipCd<=0&&!two()){ say(TIPV[h],1); pl.tipCd=6; } }
  else if(pl.tip&&h===pl.tip.k) pl.tip.t=Math.max(pl.tip.t,.6);
  // ちがう方の 手・足で さわっているとき
  if(!h&&S.lr) for(const t of task.tg) if(t.c==='t'&&!t.cov&&t.part.length===2&&covers(pl.pts[other(t.part[0])+t.part[1]],t)) pl.tip={k:'o',s:PART_JP[t.part]+'で さわってね',t:1};
}
function finishTask(pl,task,skipped){
  task.state='out'; task.outT=0; task.ok=!skipped; pl.tip=null; const c=anchor(pl,task);
  if(task.kind==='kin'){ const r=skipped&&!task.rest&&!task.intro?(kinSkip(pl),''):kinAdvance(pl,task); pl.spawnT=.05; task.outDur=r==='rep'?.3:.12; if(r==='rep'){ SFX.hit(); burst(c.x,c.y,S.players===2?pl.color:S.colOne); addFloat(c.x,c.y-MIN*.08,pl.kin.show+'かい！'); } else if(!task.rest&&!task.intro) SFX.step(); return; }
  pl.score++; pl.spawnT=.5; SFX.hit(); task.tg.forEach(t=>{ if(t.c==='t') burst(t.x,t.y,partColor(pl,t.part)); }); if(!task.tg.some(t=>t.c==='t')) burst(c.x,c.y,two()?pl.color:S.colOne);
  addFloat(c.x,c.y-MIN*.08,task.kind==='kabe'?'くぐれた！':'できた！'); if(!two()&&S.mode!=='rhythm'&&S.mode!=='touch'&&pl.score%3===1) say(pick(['good','great']));
}
// できない ときに 画面を タップ：その 1回は 数えないで つぎへ
function kinSkip(pl){ const s=pl.score, t={...pl.tally}, v=S.voice; pl.kin.step=1; S.voice=false; kinAdvance(pl,{}); S.voice=v; pl.score=s; pl.tally=t; }
function anchor(pl,task){ const T=task.tg.filter(t=>t.c==='t'); if(T.length) return {x:T.reduce((a,t)=>a+t.x,0)/T.length,y:Math.min(...T.map(t=>t.y-t.r))}; const m=pl.B.m; return m.sh?{x:m.sh.x,y:m.sh.y-pl.B.base.T*.8}:{x:pl.cx,y:pl.cy}; }
function updateGame(dt){
  let period=false;
  if(S.mode==='rhythm'){ rhy.t+=dt; const b=Math.floor(rhy.t/RHY_BEAT[S.rhyTempo]); if(b!==rhy.beat){ rhy.beat=b; rhy.cnt=b%8+1; rhy.flash=1; period=b%2===0; SFX.beat(period); } rhy.flash=Math.max(0,rhy.flash-dt*3); }
  for(const pl of players){
    if(!pl.active) continue;
    if(period){ pl.task=makeTask(pl); if(pl.task) pl.tries++; }
    if(pl.task&&pl.task.state==='out'){ pl.task.outT+=dt; if(pl.task.outT>(pl.task.outDur||.4)) pl.task=null; else continue; }
    if(!pl.task){ pl.B.lock=false; if(S.mode==='rhythm') continue; pl.spawnT-=dt; if(pl.spawnT<=0){ pl.task=makeTask(pl); if(!pl.task) pl.spawnT=.2; else if(S.mode!=='kintore') pl.tries++; } continue; }
    const task=pl.task, B=pl.B; task.age+=dt; if(task.state==='in'&&task.age>=.25) task.state='live'; if(task.state!=='live') continue;
    if(!task.tg.length||(task.intro&&task.age<1.2)){ if(!task.tg.length&&task.age>=task.dur) finishTask(pl,task); continue; }
    // 手の まとは 体に ついてくる
    const F=B.frame(); if(task.F) for(const t of task.tg) if(t.c==='t'&&(t.rel||(task.travel&&t.k==='H'))){ if(t.dx==null){ t.dx=t.x-task.F.cx; t.dy=t.y-task.F.sy; } const p=clampZ(pl,{x:F.cx+t.dx,y:F.sy+t.dy},t.r), f=1-Math.exp(-dt*6); t.x+=(p.x-t.x)*f; t.y+=(p.y-t.y)*f; }
    if(S.mode==='touch'&&!task.travel&&Math.abs(F.cx-task.F.cx)>F.sw*1.4){ task.away+=dt; if(task.away>1){ pl.task=null; pl.spawnT=.1; pl.tries--; continue; } } else task.away=0;
    B.lock=task.tg.some(t=>t.c!=='t'&&!/^(stand|down|back|jack0|kata|wide)$/.test(t.id||''));
    const all=judge(pl,task); task.tg.forEach(t=>{ t.lit=clamp(t.lit+(t.cov?dt*8:-dt*5),0,1); });
    if(task.kind==='kabe'){
      const c=task.tg[0]; if(all) c.okT=(c.okT||0)+dt; else c.okT=0;
      if(task.age>=task.dur-.3&&c.okT>=.12) finishTask(pl,task); else if(task.age>task.dur+.45){ task.state='out'; task.outT=0; pl.spawnT=.6; SFX.soft(); addFloat(F.cx,H*.42,'おしい！ つぎも やってみよう'); }
      if(task.hintNow==='feet') tips(pl,task,dt); else pl.tip=null; continue;
    }
    tips(pl,task,dt);
    if(all){ task.gap=0; task.hold+=dt; const n=Math.floor(task.hold); if(task.keep>=1&&n>task.lastSec&&task.hold<task.keep){ task.lastSec=n; SFX.hold(n); } }
    else { task.gap+=dt; if(task.gap>.25) task.hold=Math.max(0,task.hold-dt*(task.keep>=1?1.2:5)); if(task.hold<1) task.lastSec=0; }
    if(task.hold>=Math.max(.12,task.keep)){ finishTask(pl,task); continue; }
    if(S.skip>0&&task.kind!=='kin'&&S.mode!=='rhythm'&&task.age>S.skip&&task.hold<=0) skipTask(pl);
  }
}
function loop(now){
  raf=requestAnimationFrame(loop); let dt=(now-lastNow)/1000; lastNow=now; if(!(dt>0)) dt=1/60; dt=Math.min(dt,1/30);
  if(!DEMO&&video.videoWidth&&Math.abs(L.r-video.videoWidth/video.videoHeight)>.01) layoutVideo();
  const d=detectPoses(now); if(d){ poses=d; onDetect(now); }
  if(phase==='play'||phase==='countdown'){ const q=players.find(p=>p.active&&now-p.lastSeen>LOST_MS); if(q){ q.active=false; q.ready=false; SFX.lost(); enterRegister(true); } }
  for(const pl of players) for(const id of PTS){ const p=pl.pts[id]; if(p.seen&&pl.active){ const f=1-Math.exp(-dt*30); p.x+=(p.tx-p.x)*f; p.y+=(p.ty-p.y)*f; p.a=Math.min(1,p.a+dt*6); p.trail.push({x:p.x,y:p.y,t:now}); }else p.a=Math.max(0,p.a-dt*4); while(p.trail.length&&now-p.trail[0].t>260) p.trail.shift(); }
  if(phase==='countdown'){ cdT-=dt/.75; const n=Math.ceil(cdT-1); if(n!==cdN&&n>=1&&n<=3){ cdN=n; setMsg(String(n),null,{big:true,color:{3:'#F07A18',2:'#2C6BDF',1:'#1FA85A'}[n]}); SFX.tick(); } if(cdT<=1) enterPlay(); }
  if(phase==='play'){ if(S.mode!=='kintore') remain-=dt; updateGame(dt); hudUpdate(); if(S.mode==='kintore'?players.every(p=>p.kin.phase==='done'&&!p.task)&&(endT+=dt)>1.1:remain<=0){ endGame(); return; } }
  if(phase==='record') recordStep(dt,now);
  updateFx(dt); draw(now,dt);
}

/* ----- 先生ポーズを とる ----- */
let recCd=0, recN=-1, recFlash=-1e9, recB=null, recLm=null;
function recordStep(dt,now){
  let best=null, bs=0; for(const lm of poses){ if(!lm||lm.length<33) continue; const b=bodyOf(lm); if(b.sw>bs){ bs=b.sw; best=lm; } } recLm=best;
  if(best&&recB){ recB.update(toPts(best),dt,now); if(!recB.base){ const r=recB.sample(true,dt); if(r.ok&&r.q>=1) recB.finish(0); } }
  if(recCd<=0) return; recCd-=dt; if(recCd>0){ const n=Math.ceil(recCd); if(n!==recN){ recN=n; setMsg(String(n),null,{big:true,color:'#2C6BDF'}); SFX.tick(); } return; }
  recCd=0; const ok=best&&[11,12,23,24,15,16].every(i=>best[i].visibility>.5);
  if(!ok){ setMsg('{体|からだ}が ぜんぶ うつらなかったよ','もういちど「とる」を おしてね',{low:true}); SFX.soft(); return; }
  const asp=L.r, q={lm:best.map(v=>[+v.x.toFixed(4),+v.y.toFixed(4),+(v.visibility==null?1:v.visibility).toFixed(2)]),asp}; if(recB.base) q.leg=+(recB.base.leg*recB.z/L.dh).toFixed(4);
  senseiPoses.push(q); if(senseiPoses.length>12) senseiPoses.shift(); saveSensei(); recHud(); SFX.reg(); say('taken'); recFlash=now;
  const feet=[27,28].every(i=>best[i].visibility>.4&&best[i].y<1); setMsg('とれたよ！ '+senseiPoses.length+'こめ',feet?'つづけて とる ときは、もういちど「とる」を おしてね':'{足|あし}は うつっていなかったよ。{手|て}だけを くらべるよ',{low:true});
}
const recHud=()=>{ $('hudScore').textContent='ポーズ '+senseiPoses.length+'こ'; };
