/* ================= カメラと 読みとり ================= */
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.1';
const MODEL = m=>`https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_${m}/float16/1/pose_landmarker_${m}.task`;
let stream=null, facing=null, wakeLock=null;
let TV=null, fileset=null, lmk=null, lmkKey='', loading=null, detErr=0, forceCPU=false;
function stopCamera(){ if(stream) stream.getTracks().forEach(t=>t.stop()); stream=null; facing=null; $('vid').srcObject=null; }
async function startCamera(){
  const video=$('vid');
  if(stream && facing===S.camera && stream.getVideoTracks().some(t=>t.readyState==='live')){ try{ await video.play(); }catch(e){} return; }
  stopCamera();
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
  stream=await navigator.mediaDevices.getUserMedia({audio:false, video:{facingMode:{ideal:S.camera}, width:{ideal:1280}, height:{ideal:720}, frameRate:{ideal:30}}});
  facing=S.camera; video.srcObject=stream;
  await new Promise(r=>{ if(video.readyState>=1) r(); else video.onloadedmetadata=()=>r(); });
  try{ await video.play(); }catch(e){}
}
async function loadModel(){
  const key=S.model+(S.players+1)+(forceCPU?'c':'');
  if(lmk && lmkKey===key) return;
  if(loading){ try{ await loading; }catch(e){} if(lmk && lmkKey===key) return; }
  loading=(async()=>{
    if(!TV) TV=await import(MP+'/vision_bundle.mjs');
    if(!fileset) fileset=await TV.FilesetResolver.forVisionTasks(MP+'/wasm');
    const opt=d=>({ baseOptions:{modelAssetPath:MODEL(S.model), delegate:d}, runningMode:'VIDEO', numPoses:S.players+1, minPoseDetectionConfidence:.5, minPosePresenceConfidence:.5, minTrackingConfidence:.5 });
    let n; try{ if(forceCPU) throw 0; n=await TV.PoseLandmarker.createFromOptions(fileset, opt('GPU')); }catch(e){ n=await TV.PoseLandmarker.createFromOptions(fileset, opt('CPU')); }
    if(lmk){ try{ lmk.close(); }catch(e){} } lmk=n; lmkKey=key; detErr=0;
  })();
  try{ await loading; } finally { loading=null; }
}
let lastVT=-1, lastTs=0;
function detectPoses(now){
  if(DEMO) return simPoses(now);
  const video=$('vid'); if(!lmk || loading || video.readyState<2 || video.currentTime===lastVT) return null;
  lastVT=video.currentTime; const ts=lastTs=Math.max(now, lastTs+1);
  try{ const r=lmk.detectForVideo(video, ts); detErr=0; return (r&&r.landmarks)||[]; }
  catch(e){ if(++detErr===20 && !forceCPU){ forceCPU=true; loadModel().catch(()=>{}); } return null; }
}
async function keepAwake(on){
  try{ if(on && 'wakeLock' in navigator && !wakeLock){ wakeLock=await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release',()=>{wakeLock=null;}); }
    if(!on && wakeLock){ const w=wakeLock; wakeLock=null; await w.release(); } }catch(e){ wakeLock=null; }
}
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState!=='visible' || $('stage').hidden) return; keepAwake(true); if(!DEMO) startCamera().catch(()=>{}); });
