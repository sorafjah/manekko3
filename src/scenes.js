/* ================= スタート画面と つかいかたの 絵 ================= */
function fit(c){ const r=c.getBoundingClientRect(), d=Math.min(devicePixelRatio||1,2), w=Math.max(1,Math.round(r.width*d)), h=Math.max(1,Math.round(r.height*d)); if(c.width!==w||c.height!==h){ c.width=w; c.height=h; } const g=c.getContext('2d'); g.setTransform(d,0,0,d,0,0); return {g,w:r.width,h:r.height}; }
const ez=x=>{ x=clamp(x,0,1); return x*x*(3-2*x); };
function seq(L,t,T){ const n=L.length, u=t/T, i=Math.floor(u)%n, f=ez((u%1)/.3); return {pose:lerpPose(L[(i+n-1)%n],L[i],f), i, f}; }
const sceneP=(h,o)=>mkPose({...o,R:{h:HAND[h],...(o&&o.R)},L:{h:HAND[h],...(o&&o.L)}});
// あそびごとの うごく 見本
function hero(c,mode,t){
  const {g,w,h}=fit(c); if(w<10) return; const fl=h*.86; gym(g,w,h,h*.76); const sc=Math.min(h*.415,w*.42), cx=w/2, C=S.colOne, r=sc*.13;
  const at=(x,y)=>({x:cx+x*sc,y:fl-y*sc}); const T_=(x,y,k,lit,flip)=>{ const p=at(x,y); targetIcon(g,p.x,p.y,r,C,k||'H',flip,lit); };
  if(mode==='touch'){
    const Q=[['R',.62,1.62],['L',-.66,1.2],['R',.7,1.05],['L',-.5,1.72]], n=Math.floor(t/1.5)%4, f=(t%1.5)/1.5, [s,x,y]=Q[n], gs=s==='R'?1:-1, hx=(x*gs-DIM.sh)/ARM*.86, hy=(y-1.37)/ARM*.86, k=f<.75?ez((f-.15)/.35):1-ez((f-.75)/.25);
    drawFig(g,lerpPose(mkPose(),mkPose({[s]:{h:[hx,hy,.05]}}),k),cx,fl,sc); const hit=f>.5; if(!hit) T_(x,y,'H',false,gs<0); else { const p=at(x,y), q=(f-.5)*2; g.globalAlpha=Math.max(0,1-q); for(let i=0;i<10;i++){ const a=i*.628; g.fillStyle=i%2?C:'#FFC93C'; g.beginPath(); g.arc(p.x+Math.cos(a)*r*(1+q*1.6),p.y+Math.sin(a)*r*(1+q*1.6),r*.2,0,7); g.fill(); } g.globalAlpha=1; }
  }else if(mode==='pose'){
    const q=seq([sceneP('ue'),sceneP('kata'),sceneP('yoko'),namedPose({R:'yuka',L:'yuka'})],t,1.6); const J=drawFig(g,q.pose,cx,fl,sc); const p=[[.24,2.0],[.24,1.42],[.8,1.42],[.3,.12]][q.i]; [1,-1].forEach(s=>T_(p[0]*s,p[1],'H',q.f>.95,s<0)); label(g,['うえ','かた','よこ','ゆか'][q.i],w*.14,h*.16,Math.min(h*.09,w*.09),INK);
  }else if(mode==='balance'){
    const s=Math.floor(t/3.4)%2?'L':'R', f=(t%3.4)/3.4, k=ez(f/.15)*(1-ez((f-.86)/.14)), a=namedPose({R:'yoko',L:'yoko'},{n:'takaku',s}); a.side+=Math.sin(t*3)*1.6; const J=drawFig(g,lerpPose(mkPose(),a,k),cx,fl,sc); const p={x:cx,y:h*.13}, q=clamp((f-.15)/.7,0,1), bw=Math.min(w*.5,240); rr(g,p.x-bw/2,p.y-11,bw,22,11); g.fillStyle='#FFFFFF'; g.fill(); if(q>.06){ rr(g,p.x-bw/2+4,p.y-7,(bw-8)*q,14,7); g.fillStyle='#F2B300'; g.fill(); }
  }else if(mode==='sensei'){
    const L=[sceneP('yoko'),mkPose({R:{h:HAND.ue},L:{h:HAND.koshi,ed:[1,0,-.3]}}),KINPOSE.sq(.36),sceneP('naname')], a=seq(L,t,2), b=seq(L,Math.max(0,t-.55),2), z=sc*.82, d=w*.25; drawFig(g,a.pose,cx-d,fl,z,{col:{shirt:'#2C6BDF',shirtD:'#1F55B8',pants:'#3A4654'}}); drawFig(g,b.pose,cx+d,fl,z); const f=Math.min(h*.075,w*.06); plate(g,'せんせい',cx-d,h*.09,f,{bg:'#2C6BDF',fg:'#FFFFFF'}); plate(g,'じぶん',cx+d,h*.09,f,{});
  }else if(mode==='kabe'){
    const L=[sceneP('yoko'),mkPose({R:{h:HAND.ue},L:{h:HAND.yoko}}),mkPose({drop:.36,h:HAND.yoko,f:[.24,0,0],kd:[.8,0,.7]})], T=3.4, i=Math.floor(t/T)%3, f=(t%T)/T, P=L[i]; drawFig(g,lerpPose(mkPose(),P,ez((f-.1)/.25)*(1-ez((f-.9)/.1))),cx,fl,sc*.92);
    const s=f<.75?.25+.75*Math.pow(f/.75,1.4):1+(f-.75)*2.4, a=f<.75?.95:Math.max(0,.95-(f-.75)*5); const k=document.createElement('canvas'); if(!hero.w) hero.w=k; const q=hero.w; if(q.width!==Math.round(w)||q.height!==Math.round(h)){ q.width=Math.round(w); q.height=Math.round(h); } const x=q.getContext('2d'); x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,w,h); x.setTransform(s,0,0,s,cx*(1-s),h*.55*(1-s)); x.fillStyle='#7FA6C9'; x.fillRect(w*.04,0,w*.92,h); x.strokeStyle='#A9C6DE'; x.lineWidth=3; x.beginPath(); for(let n=1;n<7;n++){ x.moveTo(w*.04,h*n/7); x.lineTo(w*.96,h*n/7); } x.stroke();
    const J=buildFig(P), G={}; for(const n of [0,11,12,13,14,15,16,23,24,25,26,27,28]) G[n]={x:cx+J[n][0]*sc*.92,y:fl-J[n][1]*sc*.92}; x.strokeStyle=x.fillStyle='#FFFFFF'; ghostPath(x,G,sc*.25,sc*.2); x.globalCompositeOperation='destination-out'; ghostPath(x,G,sc*.21,sc*.18); x.globalCompositeOperation='source-over'; g.globalAlpha=a; g.drawImage(q,0,0,w,h); g.globalAlpha=1;
  }else if(mode==='rhythm'){
    const L=[sceneP('ue'),sceneP('kata'),sceneP('yoko'),sceneP('koshi',{R:{ed:[1,0,-.3]},L:{ed:[1,0,-.3]}})], q=seq(L,t,1.2), b=Math.floor(t/.6)%4, p=1-(t%.6)/.6; const P=q.pose; P.drop+=.03*p; drawFig(g,P,cx,fl,sc); for(let i=0;i<4;i++){ const x=cx+(i-1.5)*w*.1, on=i===b; g.beginPath(); g.arc(x,h*.1,Math.min(w,h)*(on?.032+.014*p:.026),0,7); g.fillStyle=on?'#E5487A':'#FFFFFF'; g.fill(); }
  }else{
    const n=Math.floor(t/3)%4, f=t%3, Ls=[[KINPOSE.wsqUp(),KINPOSE.wsq(.4),'ワイドスクワット'],[KINPOSE.stand(),KINPOSE.momo('R'),'ももあげ'],[KINPOSE.banzai0(),KINPOSE.banzai1(),'バンザイ'],[KINPOSE.sqUp(),KINPOSE.sq(.4),'スクワット']][n]; const k=f<.5?0:f<1.1?ez((f-.5)/.6):f<2?1:1-ez((f-2)/.6), sq=n===0||n===3; drawFig(g,lerpPose(Ls[0],Ls[1],k),cx,fl,sc,{yaw:sq?22:0,hl:sq?{knee:'#FFC93C'}:{}}); plate(g,Ls[2],cx,h*.09,Math.min(h*.07,w*.055),{});
  }
}
// 小さい絵（一らん・登録の 案内・つかいかた）
const MINI={ touch:()=>mkPose({R:{h:HAND.naname}}), pose:()=>sceneP('yoko'), balance:()=>namedPose({R:'yoko',L:'yoko'},{n:'takaku',s:'R'}), sensei:()=>mkPose({R:{h:HAND.ue},L:{h:HAND.koshi,ed:[1,0,-.3]}}), kabe:()=>sceneP('naname',{f:[.3,0,0]}), rhythm:()=>mkPose({R:{h:HAND.naname},L:{h:HAND.koshi,ed:[1,0,-.3]},side:6}), kintore:()=>KINPOSE.wsq(.4) };
function mini(c,mode){ const {g,w,h}=fit(c); if(w<4) return; g.clearRect(0,0,w,h); drawFig(g,MINI[mode](),w/2,h*.95,h*.5,{mir:1}); }
function pic(c,k,t){
  const {g,w,h}=fit(c); if(w<4) return; gym(g,w,h,h*.8); const fl=h*.92, sc=Math.min(h*.4,w*.42);
  if(k==='hands'){ const u=ez((Math.sin(t*2.2)+.7)*.9); drawFig(g,lerpPose(mkPose(),mkPose({h:HAND.ue}),u),w/2,fl,sc); }
  else if(k==='stand') drawFig(g,mkPose(),w/2,fl,sc);
  else if(k==='place'){
    const z=Math.min(h*.36,w*.2), px=w*.76; drawFig(g,mkPose(),px,fl,z,{yaw:-20}); g.fillStyle='#FFFFFF'; const sw=w*.34, sh=sw*.58, sx=w*.05, sy=h*.1; g.fillRect(sx,sy,sw,sh); g.save(); g.beginPath(); g.rect(sx,sy,sw,sh); g.clip(); drawFig(g,mkPose({h:HAND.naname}),sx+sw/2,sy+sh*.96,sh*.45,{shadow:false}); g.restore(); g.lineWidth=5; g.strokeStyle='#5D7083'; g.strokeRect(sx,sy,sw,sh);
    const ix=w*.28, iy=fl-z*.95; g.strokeStyle='#5D7083'; g.lineWidth=5; g.beginPath(); g.moveTo(ix,iy); g.lineTo(ix,fl); g.moveTo(ix-w*.035,fl); g.lineTo(ix+w*.035,fl); g.stroke(); rr(g,ix-w*.055,iy-w*.04,w*.11,w*.08,6); g.fillStyle=INK; g.fill(); rr(g,ix-w*.047,iy-w*.032,w*.094,w*.064,3); g.fillStyle='#8FC7E6'; g.fill();
    const f=Math.min(h*.075,w*.034); plate(g,'iPad',ix,iy+w*.085,f*.9,{}); g.strokeStyle=INK; g.lineWidth=3; const y=fl-h*.03, a=ix+w*.06, b=px-w*.06; g.beginPath(); g.moveTo(a,y); g.lineTo(b,y); g.moveTo(a+9,y-7); g.lineTo(a,y); g.lineTo(a+9,y+7); g.moveTo(b-9,y-7); g.lineTo(b,y); g.lineTo(b-9,y+7); g.stroke(); plate(g,'3メートルくらい',(a+b)/2,y-f*1.5,f,{});
  }else if(k==='play'){ const s=Math.sin(t*2)>0; drawFig(g,mkPose({R:{h:[.8,.45,.05]}}),w/2,fl,sc); const x=w/2+sc*.68,y=fl-sc*1.66; targetIcon(g,x,y,sc*.14*(s?1.06:1),S.colOne,'H',false,s); }
  else if(k==='squat'){
    const d=w*.25, z=Math.min(h*.37,w*.24), u=ez((Math.sin(t*2)+.6)); drawFig(g,lerpPose(KINPOSE.sqUp(),KINPOSE.sq(.42),u),w/2-d,fl,z,{yaw:26,hl:{knee:'#FFC93C'}}); drawFig(g,lerpPose(KINPOSE.stand(),KINPOSE.bow(),u),w/2+d,fl,z,{yaw:40}); const f=Math.min(h*.08,w*.04); plate(g,'○ ひざを まげる',w/2-d,h*.09,f,{bg:'#0E8A62',fg:'#FFFFFF'}); plate(g,'△ おじぎ',w/2+d,h*.09,f,{bg:'#5D7083',fg:'#FFFFFF'});
  }
}
