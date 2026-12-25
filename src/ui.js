/* ================= 画面 ================= */
function show(id){ ['start','stage','result'].forEach(k=>$(k).hidden=k!==id); if(id==='start') heroOn(); }
/* iPadの 標準の うごきを おさえる */
['gesturestart','gesturechange','gestureend'].forEach(e=>document.addEventListener(e,x=>x.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{ if(e.touches.length>1||!(e.target.closest&&e.target.closest('.scroll'))) e.preventDefault(); },{passive:false});
let lastTap=0; document.addEventListener('touchend',e=>{ const n=Date.now(); if(n-lastTap<300&&!(e.target.closest&&e.target.closest('button,input,label,a'))) e.preventDefault(); lastTap=n; },{passive:false});
document.addEventListener('contextmenu',e=>e.preventDefault()); document.addEventListener('dblclick',e=>e.preventDefault());

let heroRaf=0, heroT0=0;
function heroOn(){ cancelAnimationFrame(heroRaf); heroT0=performance.now(); const f=n=>{ if($('start').hidden) return; heroRaf=requestAnimationFrame(f); const t=(n-heroT0)/1000; if($('helpModal').hidden) hero($('hero'),S.mode,Math.max(0,t)); else pic($('helpPic'),HELP[helpI][0],t); }; heroRaf=requestAnimationFrame(f); }
function renderStart(){
  const box=$('modes'); if(!box.children.length) MODES.forEach(m=>{ const b=document.createElement('button'); b.className='mode'; b.dataset.id=m.id; b.innerHTML='<canvas></canvas><b>'+R(m.name)+'</b>'; b.addEventListener('click',()=>{ S.mode=m.id; fixS(); saveS(); heroT0=performance.now(); renderStart(); }); box.appendChild(b); });
  [...box.children].forEach(b=>{ const on=b.dataset.id===S.mode; b.classList.toggle('sel',on); b.setAttribute('aria-pressed',on); mini(b.firstChild,b.dataset.id); });
  const m=modeOf(S.mode); $('heroName').innerHTML=R(m.name); $('heroDesc').innerHTML=R(m.desc)+(S.players===2?'<br>'+R('いまは {二人|ふたり}で あそぶ せっていだよ。'):''); renderSensei();
}
let delArm=false;
function renderSensei(){
  const box=$('senseiBox'), on=S.mode==='sensei'||(S.mode==='kabe'&&S.kabeSrc==='sensei'); box.hidden=!on; if(!on) return; box.innerHTML='<div class="sh"><b>'+R('とった ポーズ')+'　'+senseiPoses.length+'こ</b></div><div class="ths scroll"></div>';
  const rec=document.createElement('button'); rec.className='btn main'; rec.textContent='ポーズを とる'; rec.addEventListener('click',()=>{ audioOn(); startRecord(); }); box.firstChild.appendChild(rec);
  if(senseiPoses.length){ const d=document.createElement('button'); d.className='btn'; d.textContent=delArm?'ほんとうに ぜんぶ けす':'ぜんぶ けす'; d.addEventListener('click',()=>{ if(!delArm){ delArm=true; renderSensei(); setTimeout(()=>{ if(delArm){ delArm=false; renderSensei(); } },4000); return; } delArm=false; senseiPoses=[]; saveSensei(); renderStart(); }); box.firstChild.appendChild(d); }
  const L=box.lastChild; if(!senseiPoses.length) L.innerHTML='<p class="hint">'+R('まだ ないよ。「ポーズを とる」を おして、{先生|せんせい}が ポーズを してね。')+'</p>';
  senseiPoses.forEach((q,i)=>{ const d=document.createElement('div'); d.className='th'; d.innerHTML='<canvas width="144" height="176"></canvas><button>'+(i+1)+'を けす</button>'; const c=d.firstChild.getContext('2d'); try{ thumb(c,q,14,14,116,148); }catch(e){} d.lastChild.addEventListener('click',()=>{ senseiPoses.splice(i,1); saveSensei(); renderStart(); }); L.appendChild(d); });
}
/* ----- せってい ----- */
let tab='mode';
function renderSet(){
  $('tabMode').innerHTML=R(modeOf(S.mode).name); $('tabMode').classList.toggle('on',tab==='mode'); $('tabAll').classList.toggle('on',tab==='all'); const body=$('setBody'), top=body.scrollTop; body.innerHTML='';
  for(const it of SCHEMA){
    if(it.tab!==tab||(it.show&&!it.show())) continue; const row=document.createElement('div'); row.className='row'; row.innerHTML='<div class="lab">'+R(it.label)+'</div>'; const set=v=>{ S[it.key]=v; fixS(); saveS(); renderSet(); };
    if(it.type==='step'){
      const d=document.createElement('div'); d.className='step'; const mk=(s,g)=>{ const b=document.createElement('button'); b.textContent=s; b.setAttribute('aria-label',g>0?'ふやす':'へらす'); b.addEventListener('click',()=>set(clamp(S[it.key]+g*it.step,it.min,it.max))); return b; };
      const inp=document.createElement('input'); inp.type='number'; inp.inputMode='numeric'; inp.value=S[it.key]; inp.setAttribute('aria-label',it.label.replace(/[{}]|\|[^}]*/g,'')); inp.addEventListener('change',()=>{ const v=Math.round(+inp.value); set(Number.isFinite(v)&&inp.value!==''?clamp(v,it.min,it.max):S[it.key]); }); const u=document.createElement('span'); u.innerHTML=R(it.unit); d.append(mk('▽',-1),inp,mk('△',1),u); row.appendChild(d);
    }else{
      const d=document.createElement('div'); d.className='seg'; const opts=it.type==='color'?COLORS:typeof it.opts==='function'?it.opts():it.opts;
      opts.forEach(([v,t])=>{ const b=document.createElement('button'), multi=it.type==='multi', at=multi?S[it.key].indexOf(v):-1, on=multi?at>=0:S[it.key]===v; b.className=on?'on':''; b.setAttribute('aria-pressed',on); b.innerHTML=(it.type==='color'?'<i class="sw" style="background:'+v+'"></i>':'')+(at>=0?'<i class="no">'+(at+1)+'</i>':'')+R(t);
        b.addEventListener('click',()=>{ if(!multi) return set(v); const a=S[it.key].slice(); if(at>=0){ if(a.length>1) a.splice(at,1); } else a.push(v); set(a); }); d.appendChild(b); }); row.appendChild(d);
    }
    const h=typeof it.hint==='function'?it.hint():it.hint; if(h) row.insertAdjacentHTML('beforeend','<p class="hint">'+R(h)+'</p>'); body.appendChild(row);
  }
  if(tab==='all') body.insertAdjacentHTML('beforeend','<div class="about"><b>'+R('カメラの {映像|えいぞう}について')+'</b><p>'+R('{映像|えいぞう}は この iPadの {中|なか}だけで {使|つか}うよ。{保存|ほぞん}したり、ほかへ {送|おく}ったり しないよ。{先生|せんせい}ポーズで {残|のこ}るのは、{関節|かんせつ}の {位置|いち}の {数字|すうじ}だけだよ。')+'</p><b>クレジット</b><p>'+R('こえは「ぴよよみあげ」の「おねえさん」の {声|こえ}で {作|つく}ったよ。')+'<br><span lang="en">chibi-tts / chibi-runtime / chibi-yomi: Copyright 2026 Sakasegawa (simulacra-inc), Apache License 2.0<br>Pose detection: MediaPipe Pose Landmarker (Google), Apache License 2.0</span></p></div>');
  body.scrollTop=top;
}
$('btnSet').addEventListener('click',()=>{ tab='mode'; renderSet(); $('setBody').scrollTop=0; $('setModal').hidden=false; });
$('tabMode').addEventListener('click',()=>{ tab='mode'; renderSet(); $('setBody').scrollTop=0; }); $('tabAll').addEventListener('click',()=>{ tab='all'; renderSet(); $('setBody').scrollTop=0; });
$('setClose').addEventListener('click',()=>{ $('setModal').hidden=true; renderStart(); });
/* ----- つかいかた（絵） ----- */
const HELP=[
  ['place','iPadを {置|お}いて、はなれるよ','iPadは {腰|こし}くらいの {高|たか}さに {置|お}いてね。{頭|あたま}から {足|あし}の さきまで うつる {所|ところ}に {立|た}つよ。{体|からだ}に {光|ひかり}が あたると、よく {読|よ}みとれるよ。'],
  ['hands','{両手|りょうて}を あげるよ','あげた {人|ひと}を おぼえるよ。'],
  ['stand','まっすぐ {立|た}つよ','{手|て}を おろして {立|た}つと、{足|あし}や {腕|うで}の {長|なが}さを はかるよ。'],
  ['play','{体|からだ}を うごかすよ','{光|ひか}る まるに さわったり、お{手本|てほん}と おなじ ポーズを したり するよ。できない ときは、{画面|がめん}を タップすると つぎへ すすむよ。'],
  ['squat','しゃがむ ときは','ひざを まげて、おしりを {下|さ}げてね。{頭|あたま}だけ {下|さ}げても、できたに ならないよ。']
];
let helpI=0;
function renderHelp(){ const q=HELP[helpI]; $('helpTitle').innerHTML='<span class="n">'+(helpI+1)+'／'+HELP.length+'</span>'+R(q[1]); $('helpText').innerHTML=R(q[2]); $('helpPrev').style.visibility=helpI?'visible':'hidden'; $('helpNext').innerHTML=helpI<HELP.length-1?R('{次|つぎ}へ'):'わかった'; }
const openHelp=()=>{ helpI=0; $('helpNever').checked=store.get(HELP_KEY)===1; renderHelp(); $('helpModal').hidden=false; }, closeHelp=()=>{ store.set(HELP_KEY,$('helpNever').checked?1:0); $('helpModal').hidden=true; heroT0=performance.now(); };
$('btnHelp').addEventListener('click',openHelp); $('helpClose').addEventListener('click',closeHelp); $('helpPrev').addEventListener('click',()=>{ helpI=Math.max(0,helpI-1); renderHelp(); }); $('helpNext').addEventListener('click',()=>{ if(helpI<HELP.length-1){ helpI++; renderHelp(); } else closeHelp(); });
/* ----- 全画面 ----- */
(()=>{ const el=document.documentElement, q=el.requestFullscreen||el.webkitRequestFullscreen; if(!q) return; $('btnFull').hidden=false; $('btnFull').addEventListener('click',()=>{ try{ if(document.fullscreenElement||document.webkitFullscreenElement) (document.exitFullscreen||document.webkitExitFullscreen).call(document); else { const p=q.call(el); p&&p.catch&&p.catch(()=>{}); } }catch(e){} }); })();
/* ----- はじめる ----- */
function wait(a,b,err){ $('wait').hidden=false; $('waitMain').innerHTML=R(a); $('waitSub').innerHTML=R(b||''); $('waitSpin').hidden=!!err; $('waitBtns').hidden=!err; $('waitDemo').hidden=err!=='cam'; }
let prepId=0;
async function prep(){
  if(DEMO) return true; const id=++prepId;
  if(!window.isSecureContext){ wait('このページは https で ひらいてね','カメラは https の ページだけで {使|つか}えるよ。','cam'); return false; }
  wait('じゅんびを しているよ','カメラを {使|つか}うよ。「{許可|きょか}」を おしてね。');
  try{ await startCamera(); }catch(e){ stopCamera(); wait('カメラが {使|つか}えなかったよ','iPadの「{設定|せってい}」→「アプリ」→「Safari」→「カメラ」を「{許可|きょか}」に してね。ほかの アプリで カメラを {使|つか}っていないかも たしかめてね。','cam'); return false; }
  try{ $('waitSub').innerHTML=R('{体|からだ}を {読|よ}みとる じゅんびを しているよ。はじめは すこし {時間|じかん}が かかるよ。'); await loadModel(); }catch(e){ wait('じゅんびが できなかったよ','インターネットに つながっているか たしかめて、もういちど ためしてね。','net'); return false; }
  if(id!==prepId) return false; $('wait').hidden=true; return true;
}
function stageOn(){ show('stage'); resize(); keepAwake(true); lastNow=performance.now(); lastDet=0; cancelAnimationFrame(raf); raf=requestAnimationFrame(loop); }
async function startStage(){ if(!(await prep())) return; stageMode(false); simCx=.5; resetPlayers(); newGame(); stageOn(); enterRegister(false); }
async function startRecord(){ if(!(await prep())) return; players=[]; particles=[]; floats=[]; started=false; phase='record'; recCd=0; recB=new Body(); hudShow(false); stageMode(true); recHud(); stageOn(); setMsg('「とる」を おすと、5秒 あとに とるよ','はじめに まっすぐ {立|た}ってから、ポーズを してね',{low:true}); }
function stageMode(rec){ $('btnShot').hidden=!rec; $('btnStop').textContent=rec?'おわる':'やめる'; if(rec) $('hudScore').hidden=false; }
$('btnGo').addEventListener('click',()=>{ audioOn(); if(S.mode==='sensei'&&!senseiPoses.length){ wait('{先生|せんせい}ポーズが まだ ないよ','「ポーズを とる」を おして、ポーズを とってね。','no'); return; } startStage(); });
$('btnShot').addEventListener('click',()=>{ if(phase!=='record'||recCd>0) return; audioOn(); recCd=5; recN=-1; say('shot'); });
$('waitBack').addEventListener('click',()=>{ $('wait').hidden=true; goHome(); }); $('waitDemo').addEventListener('click',()=>{ DEMO=true; $('wait').hidden=true; if(phase!=='record') startStage(); });
function goHome(){ phase='off'; prepId++; cancelAnimationFrame(raf); raf=0; sayStop(); keepAwake(false); stopCamera(); setMsg(null); if(!QS.has('demo')) DEMO=false; renderAll(); }
function renderAll(){ show('start'); renderStart(); }
$('btnStop').addEventListener('click',()=>{ if(phase!=='record'&&started) endGame(); else goHome(); });
$('btnHome').addEventListener('click',goHome);
$('btnAgain').addEventListener('click',async()=>{ audioOn(); sayStop(); if(!(await prep())) return; const keep=players.length===S.players&&players.every(p=>p.B.base); if(!keep) resetPlayers(); newGame(); stageOn();
  if(keep){ players.forEach(p=>{ p.active=false; p.ready=false; }); enterRegister(true); setMsg('もういちど いくよ','{両手|りょうて}を あげてね',{bar:true,pic:'hands'}); say('hands'); } else enterRegister(false); });
/* ----- 上の ひょうじ ----- */
function hudShow(on){ $('hudScore').hidden=!on; $('hudTime').hidden=!on; $('hudScore2').hidden=!on||!two(); $('hudGrow2').hidden=!on||!two(); }
let hudKey='';
function hudUpdate(){
  const a=players[0], b=players[1], k=a.kin, t=S.mode==='kintore'?(k.phase==='done'?'おわり':'セット '+k.set+'／'+S.kinSets+(kinList(a).length>1?'　うんどう '+(k.ei+1)+'／'+kinList(a).length:'')):'のこり '+Math.max(0,Math.ceil(remain))+'秒'; const s=[t,a.score,b&&b.score].join(); if(s===hudKey) return; hudKey=s;
  $('hudTime').textContent=t; $('hudScore').textContent='できた '+a.score; $('hudScore').style.borderColor=b?a.color:'transparent'; if(b){ $('hudScore2').textContent='できた '+b.score; $('hudScore2').style.borderColor=b.color; }
}
/* ----- けっか ----- */
function renderResult(){
  const n=players.map(p=>p.score), sum=n.reduce((a,b)=>a+b,0), box=$('resBoxes'); box.innerHTML=''; const nm=S.mode==='kabe'?'くぐれた {数|かず}':S.mode==='kintore'?'できた {回数|かいすう}':'できた {数|かず}'; const solo=!two()||S.team==='coop';
  $('resLbl').innerHTML=R((two()&&solo?'ふたりで ':'')+nm); $('resNum').hidden=!solo; $('resNum').textContent=sum; const add=(a,v,c)=>box.insertAdjacentHTML('beforeend','<div style="border-color:'+c+'">'+R(a)+'<em>'+v+'</em></div>');
  if(two()) players.forEach(p=>add(sideName(p),p.score,p.color)); else if(S.mode==='kintore') kinList(players[0]).filter((k,i,a)=>a.indexOf(k)===i).forEach(k=>add(KIN_JP[k],(players[0].tally[k]||0)+'かい','#C6D2DC')); else if(S.mode==='rhythm') add('{出|で}た ポーズ',players[0].tries,'#C6D2DC');
  box.className=box.children.length>3?'many':''; $('resPraise').innerHTML=sum?R('{体|からだ}を たくさん うごかしたね'):R('やってみたね。また あそぼう'); requestAnimationFrame(()=>{ const t0=performance.now(), f=t=>{ if($('result').hidden) return; const {g,w,h}=fit($('resPic')); gym(g,w,h,h*.8); const u=Math.abs(Math.sin((t-t0)/260)); drawFig(g,lerpPose(mkPose({h:HAND.naname}),mkPose({h:HAND.ue,up:.12}),u),w/2,h*.94,Math.min(h*.38,w*.62),{shadow:true}); if(t-t0<9000) requestAnimationFrame(f); }; f(t0); });
}
addEventListener('resize',()=>{ if(!$('start').hidden) renderStart(); });
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(()=>{ if(!$('start').hidden) renderStart(); });
renderAll();
if(store.get(HELP_KEY)!==1&&!QS.has('nohelp')) openHelp();
if(!DEMO&&/^https?:$/.test(location.protocol)) setTimeout(()=>loadModel().catch(()=>{}),1200);   // 先に よみこんで、はじめるまでの 待ち時間を へらす
if(QS.has('demo')) window.__pg={S,players:()=>players,phase:()=>phase,hook:f=>{simHook=f;},fig:{mkPose,KINPOSE,HAND},sensei:()=>senseiPoses,save:saveS,task:()=>players[0]&&players[0].task};
