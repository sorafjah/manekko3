/* ================= 体の読み取り =================
   はじめに まっすぐ立った姿を はかって、その人の 足・どう・うでの 長さを おぼえる。
   しゃがむ・足を上げるなどは、頭の高さではなく
   「腰と 足首の 高さの差」「ももの かたむき」「肩だけ 下がっていないか」で 見る。 */

/* ===== 現場で 調整できる 数値 =====
   DEPTH  … しゃがむ深さ。立ったときの 腰の高さを 1 として、どれだけ 腰が 下がればよいか
            （カメラでは 後ろへ引いた 腰が 高めに うつるので、本当の 深さより 小さめの 数にしてある）
   STRICT … はんていの きびしさ。必要な 大きさに かける
   BOW    … 肩の下がりのうち、腰の下がりが しめる わりあい。これより 小さいと「おじぎ」と みなす */
const DEPTH = { shallow:.09, normal:.15, deep:.23 };
const STRICT = { easy:.75, normal:1, hard:1.2 };
const BOW = .45;

const d2 = (a,b)=> Math.hypot(a.x-b.x, a.y-b.y);
const mid2 = (a,b)=> ({x:(a.x+b.x)/2, y:(a.y+b.y)/2});
const clamp = (v,a,b)=> Math.max(a, Math.min(b, v));
const med = a=>{ const s=[...a].sort((p,q)=>p-q); return s.length ? s[s.length>>1] : 0; };

/* 手ぶれを おさえる（One Euro フィルター） */
class OneEuro{
  constructor(minCut, beta){ this.m=minCut; this.b=beta; this.reset(); }
  reset(){ this.x=null; this.d=0; this.p=0; }
  f(v, dt){
    if(this.x===null){ this.x=v; this.p=v; this.d=0; return v; }
    const al = c=>{ const t=1/(2*Math.PI*c); return 1/(1+t/dt); };
    this.d += ((v-this.p)/dt - this.d)*al(1); this.p=v;
    this.x += (v-this.x)*al(this.m + this.b*Math.abs(this.d));
    return this.x;
  }
}
const SIDE = { R:{sh:12,el:14,wr:16,ix:20,pk:18,hp:24,kn:26,an:28,ft:[28,30,32]}, L:{sh:11,el:13,wr:15,ix:19,pk:17,hp:23,kn:25,an:27,ft:[27,29,31]} };
const USED = [0,11,12,13,14,15,16,17,18,19,20,23,24,25,26,27,28,29,30,31,32];

class Body{
  constructor(){
    this.p = {}; USED.forEach(i=>this.p[i]={x:0,y:0,t:-1e9,fx:new OneEuro(1.5,.012),fy:new OneEuro(1.5,.012)});
    this.base=null; this.smp=[]; this.now=0; this.dir=1; this.m={}; this.lock=false; this.z=1; this.refSY=null; this.noLegs=false;
  }
  // lm：画面の点（ピクセル）と visibility。inn：カメラの画面の中に 入っているか
  update(lm, dt, now){
    this.now = now; dt = clamp(dt, 1/240, .2);
    for(const i of USED){
      const q = lm[i], s = this.p[i]; if(!q || !q.inn || q.v < (i>=23 ? .45 : .5)) continue;
      if(now - s.t > 400){ s.fx.reset(); s.fy.reset(); }
      s.x = s.fx.f(q.x, dt); s.y = s.fy.f(q.y, dt); s.t = now;
    }
    this.measure(dt);
  }
  see(i){ return this.now - this.p[i].t < 280; }
  all(a){ return a.every(i=>this.see(i)); }
  get legsSeen(){ return this.all([23,24,25,26,27,28]); }
  get trunkSeen(){ return this.all([11,12,23,24]); }
  hand(s){
    const q=SIDE[s], w=this.p[q.wr]; if(!this.see(q.wr)) return null;
    if(!this.see(q.ix) || !this.see(q.pk)) return {x:w.x,y:w.y};
    const m=mid2(this.p[q.ix],this.p[q.pk]); return {x:w.x+(m.x-w.x)*1.2, y:w.y+(m.y-w.y)*1.2};
  }
  foot(s){ const L=SIDE[s].ft.filter(i=>this.see(i)); if(!L.length) return null; let x=0,y=0; L.forEach(i=>{x+=this.p[i].x;y+=this.p[i].y}); return {x:x/L.length,y:y/L.length}; }
  // 足を w だけ ひらいて 立ったときの、足首から 腰までの 高さ
  hipH(w){ const b=this.base, k=Math.max(0,(w-b.hw)/2); return Math.sqrt(Math.max((b.leg*.45)**2, b.leg*b.leg - k*k)); }
  raw(){
    const P=this.p, r={};
    if(this.see(11)&&this.see(12)){ r.sh=mid2(P[11],P[12]); r.sw=d2(P[11],P[12]); }
    if(this.see(23)&&this.see(24)){ r.hip=mid2(P[23],P[24]); r.hw=d2(P[23],P[24]); }
    if(r.sh&&r.hip) r.T=d2(r.sh,r.hip);
    const arms=['R','L'].filter(s=>this.all([SIDE[s].sh,SIDE[s].el,SIDE[s].wr])).map(s=>d2(P[SIDE[s].sh],P[SIDE[s].el])+d2(P[SIDE[s].el],P[SIDE[s].wr]));
    if(arms.length) r.arm=Math.max(...arms);
    if(this.legsSeen){
      r.thigh=(d2(P[23],P[25])+d2(P[24],P[26]))/2; r.shin=(d2(P[25],P[27])+d2(P[26],P[28]))/2; r.leg=r.thigh+r.shin;
      r.straight=(d2(P[23],P[27])+d2(P[24],P[28]))/2/r.leg;
      r.w=Math.abs(P[27].x-P[28].x); r.lvl=Math.abs(P[27].y-P[28].y)/r.leg;
      r.share=((P[25].y+P[26].y)-(P[23].y+P[24].y))/Math.max(1,(P[27].y+P[28].y)-(P[23].y+P[24].y));
    }
    if(this.see(0)&&r.sh) r.nose=P[0].y-r.sh.y;
    return r;
  }
  /* まっすぐ立った姿を はかる。{ok, why} を 返す。集まったら finish() */
  sample(needLegs, dt){
    const r=this.raw(); let why='';
    if(!r.sh || !r.hip) why='body';
    else if(needLegs && !r.leg) why='feet';
    else if(['R','L'].some(s=>this.see(SIDE[s].wr) && this.p[SIDE[s].wr].y < r.sh.y-.1*r.T)) why='arms';
    else if(r.T < r.sw*.75) why='up';
    else if(r.leg && (r.straight<.965 || r.lvl>.12 || r.leg < r.T*1.05)) why = needLegs ? 'up' : '';
    if(why){ this.smp=this.smp.slice(Math.min(3,this.smp.length)); return {ok:false,why,q:Math.min(1,this.smp.length/24)}; }
    // 体が 動いている あいだは はからない
    const c=this.smp[this.smp.length-1]; if(c && (Math.abs(c.sh.x-r.sh.x)>r.sw*.12 || Math.abs(c.sh.y-r.sh.y)>r.sw*.12)) this.smp=this.smp.slice(-4);
    this.smp.push(r); this.smpT=(this.smpT||0)+dt;
    const n=this.smp.length; if(n===1) this.smpT=0;
    return {ok:true, why:'', q:Math.min(1, Math.min(n/18, this.smpT/.9))};
  }
  finish(armMax){
    const S=this.smp, g=k=>med(S.map(r=>r[k]).filter(v=>v!=null && isFinite(v)));
    const T=g('T'), sw=g('sw'), leg=g('leg')||T*1.6;
    this.noLegs = !g('leg');
    this.base={ T, sw, hw:g('hw')||sw*.6, leg, thigh:g('thigh')||leg*.5, arm:clamp(Math.max(g('arm'),armMax||0), T*.85, T*1.45), nose:g('nose')||-T*.4, share:g('share')||.5 };
    this.refSY=null; this.z=1; this.smp=[]; this.smpT=0; this.measure(1/30);
  }
  measure(dt){
    const P=this.p, r=this.raw(), b=this.base, m=this.m={raw:r, legs:false};
    if(r.sh){ if(Math.abs(P[12].x-P[11].x)>r.sw*.3 && r.sw>4) this.dir = P[12].x>P[11].x ? 1 : -1; this.cx = this.cx==null ? r.sh.x : this.cx+(r.sh.x-this.cx)*Math.min(1,dt*12); }
    if(!b) return;
    m.sh=r.sh; m.hip=r.hip;
    // カメラから はなれた・近づいた：どうの長さと 肩はばが そろって 変わったぶんは、大きさの ちがいとみて のぞく（しゃがんだ ことに しない）
    if(r.T && r.sw){ const a=r.T/b.T, c=r.sw/b.sw, k=a<1&&c<1 ? Math.max(a,c) : a>1&&c>1 ? Math.min(a,c) : 1; const z=Math.abs(k-1)<.04 ? 1 : clamp(k,.6,1.5); this.z += (z-this.z)*Math.min(1,dt*6); }
    if(r.leg && r.hip && r.sh){
      m.legs=true; m.w=r.w;
      const aR=P[28], aL=P[27], df=aL.y-aR.y;          // df>0：右足が 上
      const one=Math.abs(df) > b.leg*.10;
      m.ankY = one ? Math.max(aR.y,aL.y) : (aR.y+aL.y)/2;
      const z=this.z, H=this.hipH(one ? b.hw : r.w/z)*z; m.H=H;
      m.depth = 1 - (m.ankY-r.hip.y)/H;                 // 腰の下がり（0 = 立っている）
      m.shDrop = (H + b.T*z - (m.ankY-r.sh.y))/H;         // 肩の下がり
      m.thighV = { R:(P[26].y-P[24].y)/b.thigh/z, L:(P[25].y-P[23].y)/b.thigh/z };   // ももが どれだけ 立っているか（1 = まっすぐ、0 = 水平）
      const spr = clamp(H/b.leg/z,.5,1);
      m.bend = 1 - (m.thighV.R+m.thighV.L)/2/spr;       // ひざの 曲げ（ももの かたむき）
      m.footUp = { R:df/b.leg, L:-df/b.leg };
      m.kneeUp = { R:1-m.thighV.R, L:1-m.thighV.L };
      const out=(s)=> (P[SIDE[s].an].x-P[SIDE[s].hp].x)*this.dir*(s==='R'?1:-1)/b.leg;
      m.out = { R:out('R'), L:out('L') };
      m.legLen = { R:d2(P[24],P[28])/b.leg, L:d2(P[23],P[27])/b.leg };
    }
    if(r.T){ m.tor=r.T/b.T; m.sideLean=Math.abs(Math.atan2(r.sh.x-r.hip.x, r.hip.y-r.sh.y))*180/Math.PI; }
    // カメラに 近づいた・はなれた：足も どうも 同じだけ 変わったときだけ、立っているとみて 大きさを なおす
    if(m.legs && !this.lock && r.lvl<.08 && r.straight>.965 && Math.abs(r.share-b.share)<.05){
      const a=(1-m.depth)*this.z, t=m.tor;
      if(Math.abs(a-t)<.09){ const k=1+((a+t)/2-1)*Math.min(1,dt*.35); for(const q of ['T','sw','hw','leg','thigh','arm','nose']) b[q]*=k; }
    }
    if(r.sh){ const y=r.sh.y; if(this.refSY==null || y<this.refSY) this.refSY = this.refSY==null ? y : this.refSY+(y-this.refSY)*.4; else if(!this.lock) this.refSY += (y-this.refSY)*Math.min(1,dt*.12); }
  }
  // まとを おくための「体の地図」（立っているときの 場所）
  frame(){
    const b=this.base, m=this.m; let floor, sy;
    if(m.legs){ floor=m.ankY+b.leg*.05; sy=m.ankY-this.hipH(Math.min(m.w,b.leg*.5))-b.T; }
    else { sy=this.refSY; floor=sy+b.T+b.leg*1.05; }
    const g=this.dir*b.sw/2;
    return { cx:this.cx, sw:b.sw, T:b.T, arm:b.arm, leg:b.leg, sy, hy:sy+b.T, floor, noseY:sy+b.nose, dir:this.dir, RS:{x:this.cx+g,y:sy}, LS:{x:this.cx-g,y:sy} };
  }
}

/* ================= うごきの はんてい =================
   どれも {ok, q, hint} を 返す。q は できぐあい（0〜1）、hint は あと何が たりないか。
   k：きびしさ、held：もう できているとき（少し ゆるめる） */
const J_ = {
  squat(B, D, k, held){
    const m=B.m; if(!m.legs) return {ok:false,q:0,hint:'feet'};
    const need=D*k*(held?.8:1), dep=m.depth/need, bend=m.bend/(need*1.1);
    const q=clamp(Math.min(dep,bend),0,1);
    const bow = m.shDrop>.05 && m.depth/m.shDrop < BOW*(held?.85:1);
    const flat = Math.abs(m.footUp.R) < .14;
    const ok = dep>=1 && bend>=1 && !bow && flat;
    let hint='';
    if(!ok){ if(!flat) hint='floor'; else if(m.shDrop>need*.8 && (bow || q<.55)) hint='knee'; else if(q>.45) hint='more'; }
    return {ok, q:ok?1:Math.min(q, bow?.45:.97), hint};
  },
  stand(B, D){
    const m=B.m; if(!m.legs) return {ok:false,q:0,hint:'feet'};
    const lim=.035+D*.27, q=clamp(1-(Math.max(m.depth,m.bend*.7)-lim)/Math.max(.05,D),0,1);
    return {ok:m.depth<lim && m.bend<lim*1.7 && Math.abs(m.footUp.R)<.12, q, hint:''};
  },
  lift(B, s, lv, k, held){
    if(!s){ const a=J_.lift(B,'R',lv,k,held), b=J_.lift(B,'L',lv,k,held); return (a.ok||(!b.ok&&a.q>=b.q)) ? {...a,s:'R'} : {...b,s:'L'}; }
    const m=B.m; if(!m.legs) return {ok:false,q:0,hint:'feet',s};
    const h=held?.72:1, o=s==='R'?'L':'R', up=m.footUp[s], sup=m.legLen[o];   // sup：立っている足が のびているか
    let q, ok, hint='';
    if(lv==='takaku'){ q=Math.min(m.kneeUp[s]/(.55*k*h), up/(.18*h)); if(up>.18 && m.kneeUp[s]<.3) hint='kneeup'; }
    else if(lv==='yokoage'){ q=Math.min(m.out[s]/(.34*k*h), up/(.045*h)); }
    else { q=up/(.10*k*h); if(m.legLen[s]>.93*(held?1.03:1) && m.kneeUp[s]<.07) q=Math.min(q,.6); }   // 前に 出しただけ・後ろに 引いただけは 数えない
    ok = q>=1 && sup>.86;
    if(lv==='yokoage' && m.sideLean>32) ok=false;
    if(!ok && !hint && q>.5) hint='moreup';
    return {ok, q:clamp(ok?1:Math.min(q,.97),0,1), hint, s};
  },
  wide(B, w, k){ const m=B.m; if(!m.legs) return {ok:false,q:0,hint:'feet'}; const q=m.w/B.base.leg/(w*k); return {ok:q>=1 && Math.abs(m.footUp.R)<.12, q:clamp(q,0,1), hint:q<1?'wide':''}; },
  lunge(B, s, D, k, held){
    if(!s){ const a=J_.lunge(B,'R',D,k,held), b=J_.lunge(B,'L',D,k,held); return (a.ok||(!b.ok&&a.q>=b.q)) ? {...a,s:'R'} : {...b,s:'L'}; }
    const m=B.m; if(!m.legs) return {ok:false,q:0,hint:'feet',s};
    const h=held?.8:1, o=s==='R'?'L':'R', need=D*k*h, mx=(B.p[27].x+B.p[28].x)/2;
    const shift=(m.hip.x-mx)*B.dir*(s==='R'?1:-1)/B.base.leg;
    const w=m.w/B.base.leg/(.68*k*h), bend=m.kneeUp[s]/(need*1.3), sh=shift/(.07*h);
    const straight=m.legLen[o] > m.legLen[s];
    const bow=m.shDrop>.06 && m.depth<m.shDrop*.2;
    const q=clamp(Math.min(w,bend,sh),0,1), ok=q>=1 && straight && !bow;
    return {ok, q:ok?1:Math.min(q,.97), hint: ok?'' : w<1?'wide' : bend<1?'knee' : '', s};
  },
  armUp(B, k, held){
    const b=B.base, h=held?.85:1; const q=['R','L'].map(s=>{ const w=B.hand(s); if(!w || !B.see(SIDE[s].sh)) return 0; return (B.p[SIDE[s].sh].y-w.y)/(b.arm*Math.min(1,.9*k)*h); });
    const z=clamp(Math.min(...q),0,1); return {ok:z>=1, q:z, hint:z<1&&z>.5?'moreup':''};
  },
  armShoulder(B){
    const b=B.base; const q=['R','L'].map(s=>{ const w=B.hand(s), sh=B.p[SIDE[s].sh]; if(!w || !B.see(SIDE[s].sh)) return 0; return 1.35-d2(w,sh)/(b.arm*.62); });
    const z=clamp(Math.min(...q)/.35,0,1); return {ok:z>=1,q:z,hint:''};
  },
  jack(B, open, k){
    const m=B.m; if(!m.legs) return {ok:false,q:0,hint:'feet'};
    const up=['R','L'].map(s=>{ const w=B.hand(s); return w ? (m.sh.y-w.y)/B.base.arm : 0; }), w=m.w/B.base.leg;
    if(open){ const q=clamp(Math.min(w/(.42*k), Math.min(...up)/(.45*k)),0,1); return {ok:q>=1,q,hint:w<.42*k?'wide':''}; }
    const ok=w<.36 && Math.max(...up)<-.25; return {ok,q:ok?1:.4,hint:''};
  },
  hiji(B, s, k, held){
    if(!s){ const a=J_.hiji(B,'R',k,held), b=J_.hiji(B,'L',k,held); return (a.ok||(!b.ok&&a.q>=b.q)) ? {...a,s:'R'} : {...b,s:'L'}; }
    const m=B.m, o=s==='R'?'L':'R'; if(!m.legs) return {ok:false,q:0,hint:'feet',s};
    if(!B.see(SIDE[o].el)) return {ok:false,q:0,hint:'',s};
    const h=held?.8:1, d=d2(B.p[SIDE[o].el],B.p[SIDE[s].kn])/B.base.T;
    const near=clamp(1-(d-.68/k/h)/.8,0,1), up=Math.min(m.kneeUp[s]/(.42*k*h), m.footUp[s]/(.13*h));
    const q=clamp(Math.min(near,up),0,1); return {ok:q>=1&&d<.68/k/h, q, hint:up<1&&near>.7?'kneeup':'', s};
  }
};

/* ================= 形くらべ（先生ポーズ・かべよけ） =================
   形：手は 肩から、足は 腰からの 向きを、うで・足の 長さで わったもの（x は その人の 右が プラス） */
function shapeFromPts(P, leg, arm, dir, depth){
  const S={h:{},e:{},f:{},k:{},depth:depth||0};
  for(const s of ['R','L']){ const q=SIDE[s], v=(a,b,l)=>({x:(P[a].x-P[b].x)*dir/l, y:(P[a].y-P[b].y)/l});
    S.h[s]=v(q.wr,q.sh,arm); S.e[s]=v(q.el,q.sh,arm); S.f[s]=v(q.an,q.hp,leg); S.k[s]=v(q.kn,q.hp,leg); }
  const hm=mid2(P[23],P[24]), sm=mid2(P[11],P[12]), T=Math.max(1e-6,d2(hm,sm));
  S.t={x:(sm.x-hm.x)*dir/T, y:(sm.y-hm.y)/T};
  S.w=Math.abs(P[27].x-P[28].x)/leg; const up=(P[27].y-P[28].y)/leg; S.up={R:up,L:-up}; S.n={x:(P[0].x-sm.x)*dir/T,y:(P[0].y-sm.y)/T};
  return S;
}
function shapeFromPose(p){ const J=buildFig(p), P={}; for(let i=0;i<33;i++) if(J[i]) P[i]={x:J[i][0],y:-J[i][1]}; return shapeFromPts(P,LEG,ARM,1,p.drop); }
const flipShape = S=>{ const m=v=>({x:-v.x,y:v.y}), sw=o=>({R:m(o.L),L:m(o.R)}); return {h:sw(S.h),e:sw(S.e),f:sw(S.f),k:sw(S.k),depth:S.depth,t:m(S.t),n:m(S.n),w:S.w,up:{R:S.up.L,L:S.up.R}}; };
function matchShape(B, S, o, k, held){
  const b=B.base, m=B.m, tol=(held?.44:.36)/Math.sqrt(k), out={}, hs=o.hands||['R','L'];
  for(const s of hs){
    const q=SIDE[s], sh=B.p[q.sh]; let r={ok:false,q:0};
    if(B.all([q.sh,q.wr])){
      const v=i=>({x:(B.p[i].x-sh.x)*B.dir/b.arm, y:(B.p[i].y-sh.y)/b.arm});
      const dh=d2(v(q.wr),S.h[s]), de=B.see(q.el) ? d2(v(q.el),S.e[s]) : 0;
      r={ok:dh<tol && de<tol*.95, q:clamp(1.6-Math.max(dh,de)/tol*.6,0,1)};
    }
    out['arm'+s]=r;
  }
  if(o.legs!==false){
    const lift = S.up.R>.08 ? 'R' : S.up.L>.08 ? 'L' : null;
    if(S.depth>=.1) out.sq=J_.squat(B, Math.max(.1,S.depth*.7), k, held);
    else if(!m.legs){ if(lift || S.w>.45) out.sq={ok:false,q:0,hint:'feet'}; }
    else if(lift){
      const f=B.p[SIDE[lift].an], hp=B.p[SIDE[lift].hp], v={x:(f.x-hp.x)*B.dir/b.leg,y:(f.y-hp.y)/b.leg};
      const d=d2(v,S.f[lift]); out['leg'+lift]={ok:m.footUp[lift]>S.up[lift]*.5/ (held?1.3:1) && d<tol, q:clamp(m.footUp[lift]/(S.up[lift]*.5),0,1), hint:'moreup'};
    }else if(S.w>.45) out.legW=J_.wide(B, S.w*.72, 1);
  }
  const L=Object.values(out); return {parts:out, ok:L.length>0 && L.every(r=>r.ok), q:L.length?L.reduce((a,r)=>a+(r.ok?1:r.q*.8),0)/L.length:0, hint:(out.sq&&out.sq.hint)||''};
}
// 形 → その人の 体の 大きさの 画面の 点
function shapePts(S, F, cx, B){
  const d=F.dir, H=F.floor-.05*F.leg, G={}; const base=B.base;
  const fy=Math.max(S.f.R.y,S.f.L.y), hip={x:cx, y:H-fy*F.leg}, sm={x:hip.x+S.t.x*d*F.T, y:hip.y+S.t.y*F.T};
  for(const s of ['R','L']){ const g=(s==='R'?1:-1)*d, q=SIDE[s], sh={x:sm.x+g*F.sw/2,y:sm.y}, hp={x:hip.x+g*base.hw/2,y:hip.y};
    const at=(o,v,l)=>({x:o.x+v.x*d*l,y:o.y+v.y*l});
    G[q.sh]=sh; G[q.hp]=hp; G[q.el]=at(sh,S.e[s],F.arm); G[q.wr]=at(sh,S.h[s],F.arm); G[q.kn]=at(hp,S.k[s],F.leg); G[q.an]=at(hp,S.f[s],F.leg); }
  G[0]={x:sm.x+S.n.x*d*F.T*.6, y:sm.y+F.noseY-F.sy + (S.n.y>-.25? (S.n.y+.45)*F.T*.5:0)};
  return G;
}
