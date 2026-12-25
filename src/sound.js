/* ================= 音と声 ================= */
let ac=null; const VBUF={}; let vNode=null, vNext=null, vBusy=0, jaVoice=null;
function audioOn(){
  try{
    if(!ac){ const A=window.AudioContext||window.webkitAudioContext; ac=new A(); setTimeout(decodeAll,50); }
    if(ac.state!=='running') ac.resume();
  }catch(e){}
}
// 声は 先に つくって アプリに 入れてある（chibi-tts「おねえさん」）。だから 待たずに すぐ 出る
function decodeAll(){
  for(const k in VOICE){ if(VBUF[k]) continue;
    try{ const b=atob(VOICE[k]), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i);
      ac.decodeAudioData(u.buffer, a=>{ VBUF[k]=a; }, ()=>{}); }catch(e){} }
}
function say(k, wait){
  if(!S.voice || !ac) return;
  if(vNode && wait){ vNext=k; return; }
  sayStop(); const b=VBUF[k]; if(!b) return;
  try{ const n=ac.createBufferSource(), g=ac.createGain(); g.gain.value=1; n.buffer=b; n.connect(g).connect(ac.destination);
    n.onended=()=>{ if(vNode===n){ vNode=null; const q=vNext; vNext=null; if(q) say(q); } }; vNode=n; n.start(); }catch(e){ vNode=null; }
}
function sayStop(){ vNext=null; if(vNode){ const n=vNode; vNode=null; try{ n.stop(); }catch(e){} } }
function tone(f, dur, type, vol, when){
  if(!S.sound || !ac) return;
  try{ const t=ac.currentTime+(when||0), o=ac.createOscillator(), g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.01); g.gain.exponentialRampToValueAtTime(.0008,t+dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t+dur+.03); }catch(e){}
}
function kick(){ if(!S.sound||!ac) return; try{ const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(); o.frequency.setValueAtTime(150,t); o.frequency.exponentialRampToValueAtTime(48,t+.14); g.gain.setValueAtTime(.5,t); g.gain.exponentialRampToValueAtTime(.001,t+.22); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+.25); }catch(e){} }
const SFX = {
  hit(){ tone(880,.12,'triangle',.2); tone(1320,.22,'triangle',.17,.07); },
  step(){ tone(740,.09,'triangle',.13); },
  hold(n){ tone(560+n*70,.12,'sine',.14); },
  skip(){ tone(500,.1,'sine',.09); tone(420,.14,'sine',.09,.08); },
  soft(){ tone(440,.18,'sine',.09); },
  tick(){ tone(660,.14,'sine',.16); },
  go(){ tone(988,.3,'triangle',.2); },
  reg(){ [523,659,784].forEach((f,i)=>tone(f,.16,'triangle',.16,i*.1)); },
  lost(){ tone(440,.2,'sine',.09); tone(349,.25,'sine',.09,.18); },
  end(){ [523,659,784,1047].forEach((f,i)=>tone(f,.26,'triangle',.18,i*.13)); },
  beat(one){ kick(); tone(one?988:740,.08,'triangle',one?.2:.12); }
};
