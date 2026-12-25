/* ================= ことば・設定 ================= */
const $ = id=>document.getElementById(id);
const R = s=>s.replace(/\{([^|{}]+)\|([^{}]+)\}/g, '<ruby>$1<rt>$2</rt></ruby>');
const store = {
  get(k){ try{ return JSON.parse(localStorage.getItem(k)||'null'); }catch(e){ return null; } },
  set(k,v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
};
const QS = (()=>{ try{ return new URLSearchParams(location.search); }catch(e){ return new URLSearchParams(''); } })();
let DEMO = QS.has('demo');

const DEF = {
  mode:'touch', players:1, team:'vs', time:30, strict:'normal', depth:'normal',
  hand:'both', foot:'none', lr:false, how:'one', keepTouch:0, keepPose:2, skip:0, size:'m', reach:'normal', low:true, move:'mix',
  poseHand:['ue','kata','yoko','yuka'], poseFoot:['sukoshi','takaku','fumidasu','idou'], poseOrder:'seq', poseSquat:true,
  balFoot:'takaku', balHand:'yoko', balKeep:2,
  senseiOrder:'seq', senseiKeep:2, senseiPart:'all',
  kabeSpeed:'normal', kabeSrc:'auto', kabeSquat:true,
  rhyTempo:'normal', rhySeq:['ue','kata','yoko','koshi'],
  kinMenu:['wsq','momo','banzai'], kinReps:2, kinSets:2, kinKeep:1, kinRest:0,
  colOne:'#1FA85A', colR:'#E5487A', colL:'#1AA6C9', colP1:'#F07A18', colP2:'#7C4DDB',
  camera:'user', mirror:true, video:'full', model:'full', card:true, sound:true, voice:true
};
const STORE_KEY='poseGame2_v4', OLD_KEY='poseGame2_v3', HELP_KEY='poseGame2_help_v2', SENSEI_KEY='poseGame2_sensei';
const MODES = [
  {id:'touch', name:'タッチ', desc:'{光|ひか}る まるに、{手|て}や {足|あし}で タッチするよ。'},
  {id:'pose', name:'ポーズ', desc:'うえ・かた・よこ・ゆか。{出|で}てきた {場所|ばしょ}に {手|て}や {足|あし}を うごかすよ。'},
  {id:'balance', name:'バランス', desc:'{片足|かたあし}を あげたまま、じっと キープするよ。'},
  {id:'sensei', name:'{先生|せんせい}ポーズ', desc:'{先生|せんせい}が とった ポーズと、おなじ {形|かたち}に なるよ。'},
  {id:'kabe', name:'かべよけ', desc:'ちかづいてくる かべの あなと おなじ {形|かたち}に なって、くぐるよ。'},
  {id:'rhythm', name:'リズム{体操|たいそう}', desc:'{音|おと}に あわせて、ポーズを かえていくよ。'},
  {id:'kintore', name:'{筋|きん}トレ', desc:'スクワットなどを するよ。ひざを しっかり まげると 1{回|かい}に なるよ。'}
];
let S = Object.assign({}, DEF);
(function load(){
  let s = store.get(STORE_KEY);
  if(!s){ s = store.get(OLD_KEY); if(s){ s = Object.assign({}, s, {depth:s.kinDepth||'normal'}); if(!(s.kinDefV>=2)){ delete s.kinReps; delete s.kinKeep; } if(!(s.kinDefV>=3)) delete s.kinRest; } }
  if(s && typeof s==='object') for(const k in DEF) if(s[k]!=null && typeof s[k]===typeof DEF[k] && Array.isArray(s[k])===Array.isArray(DEF[k])) S[k]=s[k];
  const q=QS.get('mode'); if(q) S.mode=q;
  if(!MODES.some(m=>m.id===S.mode)) S.mode='touch';
})();
const saveS = ()=>store.set(STORE_KEY, S);
const modeOf = id=>MODES.find(m=>m.id===id);

const HAND_POS = [['ue','うえ'],['naname','ななめうえ'],['yoko','よこ'],['kata','かた'],['atama','あたま'],['koshi','こし'],['hiza','ひざ'],['yuka','ゆか']];
const FOOT_POS = [['sukoshi','すこし あげる'],['takaku','たかく あげる'],['yokoage','よこに あげる'],['hiraku','よこに ひらく'],['fumidasu','ふみだす'],['idou','いどう（あるく）']];
const POS_JP = Object.fromEntries(HAND_POS.concat(FOOT_POS));
const LIFTED = {sukoshi:1, takaku:1, yokoage:1}, MOVING = {fumidasu:1, idou:1}, LOW_HAND = {hiza:1, yuka:1};
const PART_JP = {RH:'みぎて', LH:'ひだりて', H:'て', RF:'みぎあし', LF:'ひだりあし', F:'あし'};
const COLORS = [['#F07A18','オレンジ'],['#E03A3A','あか'],['#E5487A','ピンク'],['#D99A00','きいろ'],['#1FA85A','みどり'],['#1AA6C9','みずいろ'],['#2C6BDF','あお'],['#7C4DDB','むらさき']];
const KABE_DUR = {slow:7, normal:5, fast:3.5}, RHY_BEAT = {slow:1.2, normal:.9, fast:.7};
const KIN = [['wsq','ワイドスクワット'],['sq','スクワット'],['momo','ももあげ'],['yokoage','よこあしあげ'],['banzai','バンザイ'],['lunge','サイドランジ'],['jack','グーパーたいそう'],['hiji','ひじひざタッチ']];
const KIN_JP = Object.fromEntries(KIN);
S.kinMenu = S.kinMenu.filter(k=>KIN_JP[k]);

const handOn = ()=>S.hand!=='none', K_ = ()=>STRICT[S.strict]||1, D_ = ()=>DEPTH[S.depth]||DEPTH.normal;
const handsLR = ()=>S.hand==='R'||S.hand==='L'||(S.hand==='both'&&S.lr);
const feetLR = ()=>S.foot==='R'||S.foot==='L'||S.lr;
const partCount = ()=>({none:0,R:1,L:1,one:1,both:2}[S.hand]||0)+({none:0,R:1,L:1,one:1,both:2}[S.foot]||0);
function fixS(){
  if(S.how==='cross' && !(S.hand==='both'&&S.lr)) S.how='diff';
  if(S.hand==='none' && S.foot==='none' && S.mode!=='balance' && S.mode!=='kintore') S.hand='both';
}
fixS();
// 足が うつっていないと できない あそびか
function needLegs(){
  if(S.mode==='balance') return true;
  if(S.mode==='kintore') return S.kinMenu.length===0 || S.kinMenu.some(k=>k!=='banzai');
  if(S.foot!=='none') return true;
  if(S.mode==='pose') return S.poseSquat;
  if(S.mode==='sensei') return S.senseiPart==='all';
  if(S.mode==='kabe') return S.kabeSrc==='sensei' ? S.senseiPart==='all' : S.kabeSquat;
  return false;
}

const KEEP=[[0,'すぐ'],[1,'1秒'],[2,'2秒'],[3,'3秒'],[5,'5秒']];
const YN=(a,b)=>[[true,a],[false,b]];
const inM=(...m)=>()=>m.includes(S.mode);
const usesHF=()=>S.mode!=='kintore' && S.mode!=='sensei';
const usesSquat=()=>S.mode==='kintore'||(S.mode==='pose'&&S.poseSquat)||(S.mode==='kabe'&&S.kabeSrc==='auto'&&S.kabeSquat);
/* tab：'mode' はえらんだゲームだけ、'all' はぜんぶのゲーム */
const SCHEMA = [
  {tab:'mode', key:'time', label:'{時間|じかん}', type:'step', min:10, max:600, step:10, unit:'秒', show:()=>S.mode!=='kintore'},
  {tab:'mode', key:'hand', label:'{使|つか}う {手|て}', type:'seg', show:usesHF, opts:[['none','なし'],['R','{右手|みぎて}'],['L','{左手|ひだりて}'],['one','{片手|かたて}（どちらでも）'],['both','{両手|りょうて}']]},
  {tab:'mode', key:'foot', label:'{使|つか}う {足|あし}', type:'seg', show:usesHF, opts:[['none','なし'],['R','{右足|みぎあし}'],['L','{左足|ひだりあし}'],['one','{片足|かたあし}（どちらでも）'],['both','{両足|りょうあし}']],
    hint:()=>S.mode==='balance'?'なしでも、{片足|かたあし}で {立|た}つよ。':S.mode==='kabe'?'{足|あし}を {使|つか}うと、{足|あし}を あげる・ひらく あなも {出|で}るよ。':''},
  {tab:'mode', key:'lr', label:'{左右|さゆう}の {区別|くべつ}', type:'seg', opts:YN('あり','なし'), hint:'あり：{右|みぎ}と {左|ひだり}が べつの {色|いろ}に なるよ。なし：どちらの {手|て}（{足|あし}）でも いいよ。'},
  {tab:'mode', key:'how', label:'{出|だ}しかた', type:'seg', show:()=>inM('touch','pose')()&&partCount()>1,
    opts:()=>[['one','ひとつずつ'],['same','いっしょ・{左右|さゆう}おなじ'],['diff','いっしょ・{左右|さゆう}ちがう']].concat(S.hand==='both'&&S.lr?[['cross','クロス（{反対|はんたい}がわ）']]:[]),
    hint:'いっしょ：えらんだ {手|て}・{足|あし}の まとが {同時|どうじ}に {出|で}て、ぜんぶ さわると できたに なるよ。'},
  {tab:'mode', key:'keepTouch', label:'キープ', type:'seg', opts:KEEP, show:inM('touch')},
  {tab:'mode', key:'size', label:'まとの {大|おお}きさ', type:'seg', opts:[['s','{小|ちい}さい'],['m','ふつう'],['l','{大|おお}きい']], show:inM('touch','pose','rhythm')},
  {tab:'mode', key:'reach', label:'まとの とおさ', type:'seg', opts:[['near','ちかい'],['normal','ふつう'],['far','とおい']], show:inM('touch')},
  {tab:'mode', key:'low', label:'{低|ひく}い まと', type:'seg', opts:YN('あり','なし'), show:()=>S.mode==='touch'&&handOn(), hint:'しゃがんで さわる まとだよ。'},
  {tab:'mode', key:'move', label:'{足|あし}の うごき', type:'seg', show:()=>S.mode==='touch'&&S.foot!=='none', opts:[['mix','いろいろ'],['stay','その{場|ば}'],['step','ふみだす'],['travel','あるいて いどう']]},
  {tab:'mode', key:'poseHand', label:'{手|て}の {場所|ばしょ}', type:'multi', opts:HAND_POS, show:()=>S.mode==='pose'&&handOn(), hint:'おした じゅんばんに {出|で}るよ。'},
  {tab:'mode', key:'poseFoot', label:'{足|あし}の {場所|ばしょ}', type:'multi', opts:FOOT_POS, show:()=>S.mode==='pose'&&S.foot!=='none'},
  {tab:'mode', key:'poseOrder', label:'じゅんばん', type:'seg', opts:[['seq','えらんだ じゅん'],['rand','ばらばら']], show:inM('pose')},
  {tab:'mode', key:'keepPose', label:'キープ', type:'seg', opts:KEEP, show:inM('pose')},
  {tab:'mode', key:'poseSquat', label:'しゃがむ', type:'seg', opts:YN('ときどき まぜる','なし'), show:inM('pose')},
  {tab:'mode', key:'balFoot', label:'{足|あし}の {高|たか}さ', type:'seg', opts:[['sukoshi','{低|ひく}い'],['takaku','{高|たか}い'],['yokoage','よこに あげる']], show:inM('balance')},
  {tab:'mode', key:'balHand', label:'{手|て}の ポーズ', type:'seg', opts:[['none','なし'],['yoko','よこ（ひこうき）'],['ue','うえ'],['koshi','こし']], show:()=>S.mode==='balance'&&handOn()},
  {tab:'mode', key:'balKeep', label:'キープ', type:'seg', opts:[[2,'2秒'],[3,'3秒'],[5,'5秒'],[10,'10秒']], show:inM('balance')},
  {tab:'mode', key:'senseiOrder', label:'じゅんばん', type:'seg', opts:[['seq','とった じゅん'],['rand','ばらばら']], show:inM('sensei')},
  {tab:'mode', key:'senseiPart', label:'くらべる ところ', type:'seg', opts:[['all','{体|からだ}ぜんたい'],['hand','{手|て}だけ']], show:()=>S.mode==='sensei'||(S.mode==='kabe'&&S.kabeSrc==='sensei')},
  {tab:'mode', key:'senseiKeep', label:'キープ', type:'seg', opts:KEEP, show:inM('sensei')},
  {tab:'mode', key:'kabeSpeed', label:'かべの はやさ', type:'seg', opts:[['slow','ゆっくり（7秒）'],['normal','ふつう（5秒）'],['fast','はやい（3.5秒）']], show:inM('kabe')},
  {tab:'mode', key:'kabeSrc', label:'あなの {形|かたち}', type:'seg', opts:[['auto','いろいろ'],['sensei','{先生|せんせい}ポーズ']], show:inM('kabe')},
  {tab:'mode', key:'kabeSquat', label:'しゃがむ あな', type:'seg', opts:YN('ときどき まぜる','なし'), show:()=>S.mode==='kabe'&&S.kabeSrc==='auto'},
  {tab:'mode', key:'rhyTempo', label:'テンポ', type:'seg', opts:[['slow','ゆっくり'],['normal','ふつう'],['fast','はやい']], show:inM('rhythm')},
  {tab:'mode', key:'rhySeq', label:'{手|て}の じゅんばん', type:'multi', opts:HAND_POS.filter(([k])=>!LOW_HAND[k]), show:()=>S.mode==='rhythm'&&handOn(), hint:'{足|あし}を {使|つか}うと、{足|あし}ぶみも いっしょに するよ。'},
  {tab:'mode', key:'kinMenu', label:'メニュー', type:'multi', opts:KIN, show:inM('kintore'), hint:'おした じゅんばんに やるよ。'},
  {tab:'mode', key:'kinReps', label:'{回数|かいすう}', type:'step', min:1, max:50, step:1, unit:'{回|かい}', show:inM('kintore')},
  {tab:'mode', key:'kinSets', label:'セット', type:'step', min:1, max:10, step:1, unit:'セット', show:inM('kintore')},
  {tab:'mode', key:'kinKeep', label:'キープ', type:'seg', opts:[[0,'なし'],[1,'1秒'],[2,'2秒'],[3,'3秒'],[5,'5秒']], show:inM('kintore')},
  {tab:'mode', key:'kinRest', label:'やすみ', type:'step', min:0, max:120, step:5, unit:'秒', show:inM('kintore'), hint:'セットと セットの あいだの やすみだよ。'},
  {tab:'mode', key:'depth', label:'しゃがむ {深|ふか}さ', type:'seg', opts:[['shallow','あさい'],['normal','ふつう'],['deep','ふかい']], show:usesSquat, hint:'{腰|こし}が どれだけ {下|さ}がったかで {見|み}るよ。{頭|あたま}だけ {下|さ}げても、できたに ならないよ。'},
  {tab:'mode', key:'skip', label:'できない とき', type:'seg', opts:[[0,'できるまで まつ'],[20,'20秒で つぎへ'],[10,'10秒で つぎへ']], show:inM('touch','pose','balance','sensei'), hint:'{画面|がめん}を タップしても、つぎへ すすむよ。'},

  {tab:'all', key:'players', label:'{人数|にんずう}', type:'seg', opts:[[1,'ひとり'],[2,'ふたり']]},
  {tab:'all', key:'team', label:'ふたりの とき', type:'seg', opts:[['vs','きょうそう'],['coop','きょうりょく']], show:()=>S.players===2},
  {tab:'all', key:'strict', label:'{判定|はんてい}', type:'seg', opts:[['easy','やさしい'],['normal','ふつう'],['hard','きびしい']], hint:'「できた」が {出|で}にくい ときは「やさしい」に してね。'},
  {tab:'all', key:'card', label:'お{手本|てほん}の {絵|え}', type:'seg', opts:YN('{出|だ}す','{出|だ}さない')},
  {tab:'all', key:'voice', label:'こえ', type:'seg', opts:YN('あり','なし')},
  {tab:'all', key:'sound', label:'{効果音|こうかおん}', type:'seg', opts:YN('あり','なし')},
  {tab:'all', key:'colOne', label:'{色|いろ}', type:'color', show:()=>S.players===1&&!S.lr},
  {tab:'all', key:'colR', label:'{右|みぎ}の {色|いろ}', type:'color', show:()=>S.players===1&&(handsLR()||feetLR())},
  {tab:'all', key:'colL', label:'{左|ひだり}の {色|いろ}', type:'color', show:()=>S.players===1&&(handsLR()||feetLR())},
  {tab:'all', key:'colP1', label:'{左|ひだり}がわの {人|ひと}', type:'color', show:()=>S.players===2},
  {tab:'all', key:'colP2', label:'{右|みぎ}がわの {人|ひと}', type:'color', show:()=>S.players===2},
  {tab:'all', key:'camera', label:'カメラ', type:'seg', opts:[['user','{画面|がめん}がわ'],['environment','うしろがわ']]},
  {tab:'all', key:'mirror', label:'かがみの {向|む}き', type:'seg', opts:YN('あり','なし'), hint:'あり：{右手|みぎて}が {画面|がめん}の {右|みぎ}に うつるよ。'},
  {tab:'all', key:'video', label:'カメラの {映像|えいぞう}', type:'seg', opts:[['full','こい'],['soft','うすい'],['none','なし']]},
  {tab:'all', key:'model', label:'{読|よ}みとり', type:'seg', opts:[['full','せいかく'],['lite','はやい']], hint:'うごきが カクカクする ときは「はやい」に してね。'}
];
