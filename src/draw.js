/* ================= 絵を かく ================= */
const FONT='"BIZ UDPGothic","Hiragino Kaku Gothic ProN","Hiragino Sans",sans-serif';
const INK='#1B2C40', GREEN='#1FA85A', AMBER='#F28C1E';
function label(c,text,x,y,size,fill,maxW,stroke){
  c.save(); c.font=`700 ${Math.round(size)}px ${FONT}`; c.textAlign='center'; c.textBaseline='middle';
  if(maxW){ const w=c.measureText(text).width; if(w>maxW){ size*=maxW/w; c.font=`700 ${Math.round(size)}px ${FONT}`; } }
  c.lineJoin='round'; c.lineWidth=Math.max(4,size*.24); c.strokeStyle=stroke||'#FFFFFF'; c.strokeText(text,x,y); c.fillStyle=fill; c.fillText(text,x,y); c.restore();
}
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function plate(c,text,x,y,size,o){   // 文字の 札（まん中そろえ）
  o=o||{}; c.save(); c.font=`700 ${Math.round(size)}px ${FONT}`; let w=c.measureText(text).width; const mx=o.maxW||1e9, px=size*.8; if(w+px*2>mx){ size*=(mx-px*2)/w; c.font=`700 ${Math.round(size)}px ${FONT}`; w=c.measureText(text).width; }
  const h=size*1.7; rr(c,x-w/2-px,y-h/2,w+px*2,h,h*.28); c.fillStyle=o.bg||'#FFFFFF'; c.fill(); if(o.line){ c.lineWidth=Math.max(3,size*.12); c.strokeStyle=o.line; c.stroke(); }
  c.fillStyle=o.fg||INK; c.textAlign='center'; c.textBaseline='middle'; c.fillText(text,x,y+size*.04); c.restore(); return {w:w+px*2,h};
}
function handGlyph(c,x,y,s,flip){
  c.save(); c.translate(x,y); c.scale(flip?-1:1,1); c.fillStyle=c.strokeStyle='#FFFFFF'; c.lineCap='round'; c.beginPath(); c.ellipse(0,s*.18,s*.36,s*.34,0,0,Math.PI*2); c.fill(); c.lineWidth=s*.17;
  c.beginPath(); [[-.24,-.62],[-.08,-.72],[.08,-.7],[.23,-.58]].forEach(([fx,fy],i)=>{ c.moveTo((-.24+i*.16)*s,0); c.lineTo(fx*s,fy*s); }); c.stroke(); c.beginPath(); c.moveTo(-.28*s,.2*s); c.lineTo(-.58*s,-.08*s); c.stroke(); c.restore();
}
function footGlyph(c,x,y,s,flip){
  c.save(); c.translate(x,y); c.scale(flip?-1:1,1); c.fillStyle='#FFFFFF'; c.beginPath(); c.ellipse(.02*s,.16*s,s*.27,s*.46,-.12,0,Math.PI*2); c.fill();
  [[-.2,-.42,.12],[-.02,-.5,.1],[.13,-.47,.085],[.25,-.4,.075],[.33,-.3,.065]].forEach(([a,b,r])=>{ c.beginPath(); c.arc(a*s,b*s,r*s,0,Math.PI*2); c.fill(); }); c.restore();
}
function targetIcon(c,x,y,r,color,kind,flip,lit){
  c.beginPath(); c.arc(x,y,r*1.13,0,Math.PI*2); c.fillStyle=lit?'#FFE27A':'#FFFFFF'; c.fill(); c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fillStyle=color; c.fill(); (kind==='H'?handGlyph:footGlyph)(c,x,y,r*.82,flip);
}
/* ----- うごきの こうか ----- */
function addFloat(x,y,s){ floats.push({x,y,s,t:0}); }
function burst(x,y,color){ for(let i=0;i<18;i++){ const a=Math.PI*2*i/18+Math.random()*.3, v=(150+Math.random()*260)*MIN/700; particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,max:.5+Math.random()*.3,color:i%3?color:'#FFC93C',r:(5+Math.random()*7)*MIN/700}); } }
function updateFx(dt){
  for(const p of particles){ p.t+=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; const f=Math.exp(-dt*4); p.vx*=f; p.vy*=f; } particles=particles.filter(p=>p.t<p.max).slice(-260);
  for(const f of floats){ f.t+=dt; f.y-=34*dt*MIN/700; } floats=floats.filter(f=>f.t<.95);
}

function skeleton(lm,color,a,lw){
  const P=lm.map(toScr), ok=i=>lm[i].visibility>.4; ctx.save(); ctx.globalAlpha=a; ctx.lineCap='round';
  for(const [w,c] of [[lw*1.9,'#FFFFFF'],[lw,color]]){ ctx.strokeStyle=c; ctx.lineWidth=w; ctx.beginPath(); for(const [i,j] of [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]]) if(ok(i)&&ok(j)){ ctx.moveTo(P[i].x,P[i].y); ctx.lineTo(P[j].x,P[j].y); } ctx.stroke(); }
  ctx.restore();
}
function limb(B,ids,color,w){
  if(!B.all(ids)) return; ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round';
  for(const [k,c] of [[1.45,'#FFFFFF'],[1,color]]){ ctx.lineWidth=w*k; ctx.strokeStyle=c; ctx.beginPath(); ids.forEach((i,n)=>{ const p=B.p[i]; n?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y); }); ctx.stroke(); } ctx.restore();
}
const mixC=(q)=>q>=1?GREEN:AMBER;
function ring(x,y,r,q,ok,text){
  ctx.save(); ctx.lineCap='round'; ctx.lineWidth=r*.24; ctx.strokeStyle='#FFFFFF'; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.stroke(); ctx.lineWidth=r*.16; ctx.strokeStyle=ok?GREEN:AMBER; ctx.beginPath(); ctx.arc(x,y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(.02,ok?1:q)); ctx.stroke(); ctx.restore();
  if(text) label(ctx,text,x,y+r*1.55,Math.max(18,r*.55),ok?'#0E7A48':'#A65300');
}
/* ----- しゃがむ メーター：腰の下がりが そのまま 上から 下へ のびる ----- */
function squatMeter(pl,c){
  const B=pl.B, m=B.m, z=zoneOf(pl); if(!B.base) return; const F=B.frame(), h=clamp(F.leg*.8,MIN*.2,H*.42), w=clamp(MIN*.055,28,56), by=Math.min(H-w*1.2,F.floor), ty=by-h;
  let x=F.cx+F.sw*1.9+w; if(x+w*1.6>z.xb) x=F.cx-F.sw*1.9-w*2; x=clamp(x,z.xa+w*.8,z.xb-w*2);
  const q=c.cov?1:c.q; ctx.save();
  rr(ctx,x-5,ty-5,w+10,h+10,w*.5); ctx.fillStyle='#FFFFFF'; ctx.fill(); rr(ctx,x,ty,w,h,w*.4); ctx.fillStyle='#DDE6EE'; ctx.fill(); ctx.clip(); ctx.fillStyle=c.cov?GREEN:AMBER; ctx.fillRect(x,ty,w,h*q);
  ctx.restore(); const fs=clamp(MIN*.034,17,34); label(ctx,'たつ',x+w/2,ty-fs*.95,fs,INK); label(ctx,c.cov?'OK！':'ここまで',x+w/2,by+fs*1.05>H-4?by-fs*.8:by+fs*.95,fs,c.cov?'#0E7A48':'#A65300');
}
function drawJ(pl,task,c){
  const B=pl.B, m=B.m, lw=Math.max(8,MIN*.018), P=B.p, R_=Math.max(24,MIN*.045);
  if(c.id==='squat'||c.id==='stand'){ const col=c.cov?GREEN:AMBER; limb(B,[24,26,28],col,lw); limb(B,[23,25,27],col,lw); if(c.id==='squat') squatMeter(pl,c); return; }
  const s=c.on||c.s||'R';
  if(c.id==='lift'){ const q=SIDE[s]; limb(B,[q.hp,q.kn,q.an],mixC(c.cov?1:0),lw); const j=c.lv==='takaku'?q.kn:q.an; if(B.see(j)) ring(P[j].x,P[j].y,R_,c.q,c.cov,PART_JP[c.part]); return; }
  if(c.id==='lunge'||c.id==='wide'||c.id==='down'||c.id==='back'){ const col=c.cov?GREEN:AMBER; if(c.id==='lunge'){ const q=SIDE[s]; limb(B,[q.hp,q.kn,q.an],col,lw); if(B.see(q.kn)) ring(P[q.kn].x,P[q.kn].y,R_,c.q,c.cov,PART_JP[c.part]); } else { limb(B,[24,26,28],col,lw); limb(B,[23,25,27],col,lw); } return; }
  if(c.id==='hiji'){ const q=SIDE[s], o=SIDE[other(s)]; if(B.see(q.kn)) ring(P[q.kn].x,P[q.kn].y,R_,c.q,c.cov,'ひざ'); if(B.see(o.el)) ring(P[o.el].x,P[o.el].y,R_,c.q,c.cov,'ひじ'); return; }
  if(/^(kata|ue|jack)/.test(c.id)) for(const z of ['R','L']){ const q=SIDE[z]; limb(B,[q.sh,q.el,q.wr],c.cov?GREEN:AMBER,lw); if(c.id[0]==='j') limb(B,[q.hp,q.kn,q.an],c.cov?GREEN:AMBER,lw); }
}
function drawT(pl,task,t,now){
  const col=partColor(pl,t.part), F=pl.B.frame(); let s=1,a=1; if(task.state==='in') s=Math.min(1,.4+task.age*2.6); if(task.state==='out'){ const q=Math.min(1,task.outT/.35); s=task.ok?1+q*.3:1-q*.4; a=1-q; }
  const r=t.r*s*(1+Math.sin(now/260+t.x)*.025); ctx.save(); ctx.globalAlpha=a; targetIcon(ctx,t.x,t.y,r,col,t.k,t.s==='L'?F.dir>0:F.dir<0,t.lit>.5);
  if(task.keep>=1&&task.state!=='out'){ const w=Math.max(6,t.r*.14); ctx.lineCap='round'; ctx.lineWidth=w; ctx.strokeStyle='#FFFFFF'; ctx.beginPath(); ctx.arc(t.x,t.y,r*1.13+w*.9,0,Math.PI*2); ctx.stroke(); if(task.hold>0){ ctx.strokeStyle='#F2B300'; ctx.beginPath(); ctx.arc(t.x,t.y,r*1.13+w*.9,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,task.hold/task.keep)); ctx.stroke(); } }
  const fs=clamp(t.r*.5,18,MIN*.045), g=r*1.3+fs*.75, y=t.y+g+fs*.6<H?t.y+g:t.y-g; if(t.part.length===2||partCount()>1) label(ctx,PART_JP[t.part],t.x,y,fs,INK); ctx.restore();
}
/* ----- 形くらべ：お手本の 形を うすく、自分の 手足に あっている・いないを ----- */
function ghostPath(c,G,w,hr){
  const L=(a,b)=>{ c.beginPath(); c.moveTo(G[a].x,G[a].y); c.lineTo(G[b].x,G[b].y); c.stroke(); }; c.lineCap=c.lineJoin='round'; c.lineWidth=w;
  [[12,14],[14,16],[11,13],[13,15]].forEach(q=>L(...q)); c.lineWidth=w*1.2; [[24,26],[26,28],[23,25],[25,27]].forEach(q=>L(...q));
  c.beginPath(); c.moveTo(G[12].x,G[12].y); c.lineTo(G[11].x,G[11].y); c.lineTo(G[23].x,G[23].y); c.lineTo(G[24].x,G[24].y); c.closePath(); c.fill(); c.stroke();
  const n=mid2(G[11],G[12]); c.beginPath(); c.moveTo(n.x,n.y); c.lineTo(G[0].x,G[0].y); c.stroke(); c.beginPath(); c.arc(G[0].x,G[0].y,hr,0,Math.PI*2); c.fill();
}
function drawParts(pl,c){
  const B=pl.B, lw=Math.max(8,MIN*.018), sw=s=>s, pt=c.parts||{}; for(const s of ['R','L']){ const q=SIDE[s]; if(pt['arm'+s]) limb(B,[q.sh,q.el,q.wr],pt['arm'+s].ok?GREEN:AMBER,lw); const l=pt.sq||pt.legW||pt['leg'+s]; if(l) limb(B,[q.hp,q.kn,q.an],l.ok?GREEN:AMBER,lw); }
}
function drawM(pl,task,c){
  const B=pl.B, F=B.frame(), G=shapePts(c.flip?c.SF:c.S,F,F.cx,B); ctx.save(); ctx.globalAlpha=task.state==='out'?.2:.42; ctx.fillStyle=ctx.strokeStyle=c.cov?'#BFF0D2':'#FFFFFF'; ghostPath(ctx,G,F.T*.26,F.T*.27); ctx.restore(); drawParts(pl,c); if(c.parts.sq) squatMeter(pl,{cov:c.parts.sq.ok,q:c.parts.sq.q});
}
let wallCv=null;
function drawWall(pl,task,c){
  if(!wallCv) wallCv=document.createElement('canvas'); const k=.75, cw=Math.round(W*k), ch=Math.round(H*k); if(wallCv.width!==cw||wallCv.height!==ch){ wallCv.width=cw; wallCv.height=ch; }
  const g=wallCv.getContext('2d'), B=pl.B, F=B.frame(), z=zoneOf(pl), p=(task.age+(task.state==='out'?task.outT:0))/task.dur, cx=task.cx, cy=(HUDH+H)/2; let sc=p<=1?.2+.8*Math.pow(Math.max(0,p),1.5):1+(p-1)*1.6, a=p<=1?.92:Math.max(0,.92*(1-(p-1)*3));
  g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,cw,ch); g.setTransform(sc*k,0,0,sc*k,cx*(1-sc)*k,cy*(1-sc)*k);
  const x=z.xa, y=HUDH+BANH, w=z.xb-z.xa, h=H-y; g.fillStyle=task.state==='out'?(task.ok?'#64B98A':'#C8A67F'):'#7FA6C9'; g.fillRect(x,y,w,h); g.strokeStyle='#A9C6DE'; g.lineWidth=4; const bh=h/8, bw=bh*2.2; g.beginPath(); for(let i=1;i<8;i++){ g.moveTo(x,y+i*bh); g.lineTo(x+w,y+i*bh); } for(let i=0;i<8;i++) for(let q=x+(i%2?bw/2:0);q<x+w;q+=bw){ g.moveTo(q,y+i*bh); g.lineTo(q,y+(i+1)*bh); } g.stroke();
  const Sh=c.flip?c.SF:c.S, G=shapePts(Sh,F,cx,B), hr=F.T*.36, lw=F.T*.42; g.globalCompositeOperation='source-over'; g.strokeStyle=g.fillStyle='#FFFFFF'; ghostPath(g,G,lw+14,hr+7); g.globalCompositeOperation='destination-out'; ghostPath(g,G,lw,hr); g.globalCompositeOperation='source-over';
  const r=targR(F)*.8, mk=(i,k2,s,part)=>{ const q=G[i]; targetIcon(g,q.x,q.y,r,partColor(pl,part),k2,s==='L'?F.dir>0:F.dir<0,false); const fs=clamp(r*.6,18,34); label(g,PART_JP[part],q.x,q.y+r*1.15+fs*.7,fs,INK); };
  const hs=c.flip&&c.hands.length===1?[other(c.hands[0])]:c.hands; hs.forEach(s=>mk(SIDE[s].wr,'H',s,S.lr?s+'H':'H')); const lift=Sh.up.R>.08?'R':Sh.up.L>.08?'L':null; if(c.legs){ if(lift) mk(SIDE[lift].an,'F',lift,S.lr?lift+'F':'F'); else if(Sh.w>.45&&Sh.depth<.1) ['R','L'].forEach(s=>mk(SIDE[s].an,'F',s,S.lr?s+'F':'F')); if(Sh.depth>=.1) label(g,'しゃがむ',G[0].x,G[0].y-hr*1.5,clamp(hr*.8,22,46),INK); }
  ctx.save(); ctx.beginPath(); ctx.rect(z.xa,HUDH,z.xb-z.xa,H); ctx.clip(); ctx.globalAlpha=a; ctx.drawImage(wallCv,0,0,cw,ch,0,0,W,H); ctx.restore();
  if(task.state!=='out'&&p>.35) drawParts(pl,c);
}
/* ----- お手本の カード ----- */
function drawCard(pl,task,now){
  if(!S.card||(!task.pose&&!task.lm)||task.kind==='kabe'||task.state==='out') return; const z=zoneOf(pl), zw=z.xb-z.xa, h=clamp(Math.min(H*.36,two()?zw*.36:1e9),110,330), w=h*.82, right=pl.i===1; if(zw<w*2.4) return; const x=right?z.xb-w-12:z.xa+12, y=H-h-12;
  ctx.save(); rr(ctx,x,y,w,h,16); ctx.fillStyle='#CFE6F3'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle='#E9C48F'; ctx.fillRect(x,y+h*.82,w,h*.2);
  const sq=!!(task.ex&&/sq|lunge/.test(task.ex))||task.tg.some(t=>t.id==='squat'), sc=h*.405;
  if(task.lm){ thumb(ctx,task.lm,x+w*.1,y+h*.1,w*.8,h*.8); } else { const lr=S.lr; drawFig(ctx,task.pose(task.age),x+w/2,y+h*.93,sc,{mir:S.mirror?1:-1,yaw:sq?24:0,handR:lr&&S.colR,handL:lr&&S.colL,shoeR:lr&&S.colR,shoeL:lr&&S.colL,hl:sq?{kneeR:'#FFC93C',kneeL:'#FFC93C'}:{}}); }
  ctx.restore(); ctx.lineWidth=5; ctx.strokeStyle='#FFFFFF'; rr(ctx,x,y,w,h,16); ctx.stroke(); plate(ctx,'おてほん',x+w/2,y+4,clamp(h*.075,13,22),{bg:INK,fg:'#FFFFFF'}); ctx.restore();
}
function thumb(c,q,x,y,w,h){
  const P=senseiPts(q), id=[0,11,12,13,14,15,16,23,24,25,26,27,28], X=id.map(i=>P[i].x), Y=id.map(i=>P[i].y), a=Math.min(...X), b=Math.max(...X), t=Math.min(...Y), d=Math.max(...Y), hr=d2(P[11],P[12])*.42, k=Math.min(w/(b-a+.02),h/(d-t+hr*1.6)); const G={}; id.forEach(i=>G[i]={x:x+w/2+(P[i].x-(a+b)/2)*k,y:y+h/2+(P[i].y-(t+d)/2+hr*.4)*k}); c.save(); c.strokeStyle=c.fillStyle='#24528F'; ghostPath(c,G,Math.max(5,hr*k*.5),hr*k); c.restore();
}
function drawPt(pl,p){
  if(p.a<.02) return; const col=partColor(pl,p.id), r=PR(); ctx.save(); const T=p.trail; if(T.length>2&&p.id[1]==='H'){ ctx.lineCap='round'; ctx.strokeStyle=col; for(let i=1;i<T.length;i++){ ctx.globalAlpha=p.a*i/T.length*.6; ctx.lineWidth=r*i/T.length; ctx.beginPath(); ctx.moveTo(T[i-1].x,T[i-1].y); ctx.lineTo(T[i].x,T[i].y); ctx.stroke(); } }
  ctx.globalAlpha=p.a; ctx.beginPath(); if(p.id[1]==='F') rr(ctx,p.x-r*1.1,p.y-r*.75,r*2.2,r*1.5,r*.5); else ctx.arc(p.x,p.y,r,0,Math.PI*2); ctx.fillStyle='rgba(255,255,255,.75)'; ctx.fill(); ctx.lineWidth=r*.34; ctx.strokeStyle=col; ctx.stroke(); ctx.restore();
}
function gym(c,w,h,fl){ c.fillStyle='#CFE6F3'; c.fillRect(0,0,w,h); c.fillStyle='#B9D8EA'; for(let i=0;i<6;i++) c.fillRect(w*(.04+i*.165),h*.1,w*.11,fl*.34); c.fillStyle='#E9C48F'; c.fillRect(0,fl,w,h-fl); c.strokeStyle='#FFFFFF'; c.lineWidth=Math.max(3,h*.008); c.beginPath(); c.moveTo(0,fl+(h-fl)*.55); c.lineTo(w,fl+(h-fl)*.55); c.moveTo(w*.5,fl+(h-fl)*.55); c.lineTo(w*.46,h); c.stroke(); c.fillStyle='#A9C9DC'; c.fillRect(0,fl-Math.max(3,h*.012),w,Math.max(3,h*.012)); }

function draw(now){
  if(DEMO){ gym(ctx,W,H,simFloor()-H*.05); }
  else { ctx.fillStyle='#DCE7EF'; ctx.fillRect(0,0,W,H); if(S.video!=='none'&&video.readyState>=2){ ctx.save(); if(S.mirror){ ctx.translate(W,0); ctx.scale(-1,1); ctx.drawImage(video,W-L.ox-L.dw,L.oy,L.dw,L.dh); } else ctx.drawImage(video,L.ox,L.oy,L.dw,L.dh); ctx.restore(); if(S.video==='soft'){ ctx.fillStyle='rgba(240,246,250,.6)'; ctx.fillRect(0,0,W,H); } } }
  if(DEMO&&simP) players.forEach((pl,i)=>{ const n=two()?pl.i:0; if(simP[n]) drawFig(ctx,simP[n],L.ox+(pl.simCx==null?simCx:pl.simCx)*L.dw,simFloor(),simSc(),{}); });
  const lw=Math.max(5,MIN*.009);
  if(phase==='register') for(const lm of poses){ const pl=players.find(p=>p.active&&p.lm===lm), c=regCand&&regCand.lm===lm; skeleton(lm,pl||c?'#0E8A62':'#7C8B9A',pl||c?.95:.5,lw); }
  else if(phase==='record'){ if(recLm) skeleton(recLm,'#2C6BDF',.9,lw); }
  else if(S.video==='none'&&!DEMO) for(const pl of players) if(pl.active&&pl.lm) skeleton(pl.lm,'#5D7083',.9,lw);
  if(two()&&started){ ctx.save(); ctx.strokeStyle='#FFFFFF'; ctx.lineWidth=lw*1.4; ctx.beginPath(); ctx.moveTo(W/2,HUDH); ctx.lineTo(W/2,H); ctx.stroke(); players.forEach(pl=>{ const z=zoneOf(pl); ctx.fillStyle=pl.color; ctx.fillRect(z.xa,H-lw*1.6,z.xb-z.xa,lw*1.6); }); ctx.restore(); }
  if(started) for(const pl of players){
    const t=pl.task, z=zoneOf(pl), zc=(z.xa+z.xb)/2, zw=z.xb-z.xa, fs=clamp(MIN*.05,22,Math.min(46,zw*.055)), by=HUDH+BANH*.5; if(!t||!pl.B.base) continue;
    if(t.kind==='kabe') drawWall(pl,t,t.tg[0]); else if(pl.active) for(const c of t.tg){ if(c.c==='m') drawM(pl,t,c); else if(c.c==='j'&&t.state!=='out') drawJ(pl,t,c); }
    if(pl.active) handFoot(pl,t); if(t.kind!=='kabe') for(const c of t.tg) if(c.c==='t') drawT(pl,t,c,now); drawCard(pl,t,now);
    if(t.state!=='out'){
      let s=t.title; if(t.rest) s+='　あと '+Math.max(1,Math.ceil(t.dur-t.age))+'秒'; const keep=t.keep>=1&&t.hold>0; if(keep) s='そのまま キープ！　あと '+Math.max(1,Math.ceil(t.keep-t.hold))+'秒';
      const q=plate(ctx,s,zc,by,fs,{maxW:zw*.95,line:keep?'#F2B300':two()?pl.color:null}); if(keep){ const w=q.w-20; ctx.fillStyle='#F2B300'; ctx.fillRect(zc-w/2,by+q.h/2-7,w*Math.min(1,t.hold/t.keep),7); }
      if(t.info) plate(ctx,t.info,zc,by+fs*1.9,fs*.75,{maxW:zw*.9});
      if(pl.tip) plate(ctx,pl.tip.s,zc,by+fs*2.0,fs*.95,{bg:'#FFE27A',maxW:zw*.95});
    }
    if(t.kind==='kin'&&!t.rest) repDots(pl,z); if(S.mode==='rhythm'&&phase==='play'){ const f=MIN*.1; label(ctx,String(rhy.cnt),z.xb-f*.9,H-f,f*(1+rhy.flash*.22),rhy.beat%2?'#2C6BDF':'#E5487A'); }
  }
  for(const p of particles){ ctx.globalAlpha=1-p.t/p.max; ctx.fillStyle=p.color; ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill(); } ctx.globalAlpha=1;
  for(const f of floats){ ctx.globalAlpha=Math.min(1,(0.95-f.t)*4); const s=clamp(MIN*.075,32,72)*Math.min(1,.6+f.t*4); label(ctx,f.s,clamp(f.x,s*3.4,W-s*3.4),Math.max(HUDH+BANH+s,f.y),s,'#0E7A48'); } ctx.globalAlpha=1;
  if(phase==='record'&&now-recFlash<400){ ctx.globalAlpha=1-(now-recFlash)/400; ctx.fillStyle='#FFFFFF'; ctx.fillRect(0,0,W,H); ctx.globalAlpha=1; }
  if(msgPic&&!$('msgPic').hidden&&!$('msg').hidden) pic($('msgPic'),msgPic,now/1000);
}
function handFoot(pl,t){ if(S.mode==='kintore'||S.mode==='sensei'||S.mode==='kabe') return; const n=new Set(); t.tg.forEach(c=>{ if(c.c==='t') CAND[c.part].forEach(i=>n.add(i)); }); if(S.mode==='touch') slots().forEach(o=>CAND[o.p].forEach(i=>n.add(i))); n.forEach(i=>drawPt(pl,pl.pts[i])); }
function repDots(pl,z){
  const k=pl.kin, n=S.kinReps, right=pl.i===1, fs=clamp(MIN*.045,20,40), x=right||two()?(right?z.xa+18:z.xb-18):z.xb-18, al=right?1:-1; const y0=two()?H-fs*3.2:HUDH+BANH+fs*1.2; const s=k.rep+'／'+n+'かい'; ctx.font=`700 ${Math.round(fs)}px ${FONT}`; const w=ctx.measureText(s).width+fs*1.6; plate(ctx,s,x+al*w/2,y0,fs,{});
  if(n<=10){ const r=fs*.32; for(let i=0;i<n;i++){ const cx=x+al*(r+4+(right?i:n-1-i)*r*2.5), cy=y0+fs*1.5; ctx.beginPath(); ctx.arc(cx,cy,r+3,0,Math.PI*2); ctx.fillStyle='#FFFFFF'; ctx.fill(); ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fillStyle=i<k.rep?GREEN:'#C6D2DC'; ctx.fill(); } }
}
