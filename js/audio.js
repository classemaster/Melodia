/* Lecture des fichiers audio (élément <audio> relié à une chaîne WebAudio : égaliseur, normalisation, 3D) */
function mkAu(){const a=new Audio();a.preload='auto';a.setAttribute('playsinline','');bindAu(a);return a}
let au=mkAu();
let netTry=0,ctx,mst,flt=[],lp,cp,wet,an,lid=-1,aurl='',ldn=0,slp=0,unl=0,wired=0,pre=null,shn=-1;
const SIL='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
const fxOn=()=>!!(S.nm||S.d3||S.ql!=2||(S.eqOn&&S.eq.some(x=>x)));
const route=()=>{if(ctx&&!wired&&fxOn()&&!(cur()&&cur()._nc)){ctx.createMediaElementSource(au).connect(mst);wired=1;au.volume=1}};
/* Le volume est perçu de façon logarithmique : une courbe linéaire ne change presque rien entre le milieu et le maximum.
   La position du curseur (0-1) est donc convertie en gain sur une échelle en décibels (0 dB au maximum, -40 dB vers le bas). */
const vgain=v=>v<=0?0:v<.05?v/.05*.0126:Math.pow(10,-2*(1-v));
const vol=()=>{const g=vgain(S.vol);if(wired){if(mst)mst.gain.value=g}else au.volume=g};
const fx=()=>{if(!ctx)return;route();cp.threshold.value=S.nm?-24:0;cp.ratio.value=S.nm?4:1;wet.gain.value=S.d3?.3:0;lp.frequency.value=[4000,9000,20000][S.ql]};
function init(){if(ctx)return;ctx=new(window.AudioContext||window.webkitAudioContext)();mst=ctx.createGain();mst.gain.value=vgain(S.vol);let n=mst;
[60,230,910,3600,14000].forEach((f,i)=>{const b=ctx.createBiquadFilter();b.type=i?i==4?'highshelf':'peaking':'lowshelf';b.frequency.value=f;b.gain.value=S.eqOn?S.eq[i]:0;n.connect(b);n=b;flt.push(b)});
lp=ctx.createBiquadFilter();lp.type='lowpass';n.connect(lp);cp=ctx.createDynamicsCompressor();lp.connect(cp);an=ctx.createAnalyser();an.fftSize=128;cp.connect(an);
const dl=ctx.createDelay();dl.delayTime.value=.045;wet=ctx.createGain();cp.connect(dl);dl.connect(wet);wet.connect(an);an.connect(ctx.destination);
ctx.onstatechange=()=>{if(S.play&&ctx.state!='running'&&ctx.state!='closed')ctx.resume().catch(()=>{})};
try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
fx();vol()}
/* iOS/Android : premier appui = on « débloque » l’élément audio */
function unlock(){if(unl)return;unl=1;try{init();ctx.resume();au.src=SIL;au.play().catch(()=>{})}catch(e){}}
const pos=()=>au.currentTime||0;
const dur=t=>t&&t.d||(isFinite(au.duration)?au.duration:0)||1;
function seek(p){if(cur()&&lid==cur().id)au.currentTime=Math.max(0,Math.min(p,dur(cur())))}
async function getBlob(t,ask){if(t.h){if(!(await okPerm(t.h,ask)))throw{name:'PermErr'};return t.h.getFile()}return dbAudio(t.id)}
async function prefetch(){try{const i=nextIdx(true);if(i<0||i==S.qi)return;const t=TK[S.q[i]];if(!t||t._net||(pre&&pre.id==t.id))return;const b=await getBlob(t,0);if(!b)return;if(pre)URL.revokeObjectURL(pre.url);pre={id:t.id,url:URL.createObjectURL(b)}}catch(e){}}
/* Titres de « Découvrir » : lus par le même lecteur (adresse internet au lieu d'un fichier local) */
async function netUrl(t){if(t.lz){const u=await t.lz();t.pv=t.dl=u;t.lz=0}if(!t.pv)throw 0;return t.pv}
function swapAu(){const o=au;try{o.pause();o.removeAttribute('src');o.load()}catch(e){}au=mkAu();wired=0;vol()}
async function altUrls(t,u){try{const r=await rbGet('/json/stations/search?hidebroken=true&is_https=true&nameExact=true&limit=15&name='+encodeURIComponent(t.t));return [...new Set(r.flatMap(x=>[x.url_resolved,x.url]).filter(x=>x&&/^https:/.test(x)&&x!=u))]}catch(e){return[]}}
async function playNet(t,u,my){netTry=1;
  try{if(!t._nc){au.crossOrigin='anonymous';au.src=u;lid=t.id;ctx.resume().catch(()=>{});
      try{await au.play();return}catch(e){if(my!=ldn||(e&&(e.name=='AbortError'||e.name=='NotAllowedError')))throw e}}
    /* le flux n'autorise pas le CORS : on cherche la même radio sous d'autres adresses (annuaire) qui, elles, l'autorisent */
    if(t.live&&!t._alt){t._alt=1;
      for(const a of (await altUrls(t,u)).slice(0,6)){
        if(my!=ldn)throw{name:'AbortError'};
        try{au.crossOrigin='anonymous';au.src=a;lid=t.id;await au.play();t.pv=a;return}
        catch(e){if(my!=ldn||(e&&(e.name=='AbortError'||e.name=='NotAllowedError')))throw e}}}
    /* le site n'autorise pas le mode « effets » (CORS) : on lit le titre sans égaliseur/3D */
    t._nc=1;if(wired)swapAu();au.removeAttribute('crossorigin');au.src=u;lid=t.id;vol();ctx.resume().catch(()=>{});await au.play()}
  finally{setTimeout(()=>{netTry=0},400)}}
async function load(){const t=cur();if(!t)return;init();const my=++ldn;S.play=true;S.act=1;if(!t._net)S.rec=[t.id,...S.rec.filter(x=>x!=t.id)].slice(0,30);
try{if(t._net){const u=await netUrl(t);if(my!=ldn)return;if(aurl){URL.revokeObjectURL(aurl);aurl=''}await playNet(t,u,my)}else{let u;if(pre&&pre.id==t.id){u=pre.url;pre=null}else{const b=await getBlob(t,1);if(my!=ldn)return;if(!b)throw 0;u=URL.createObjectURL(b)}if(aurl)URL.revokeObjectURL(aurl);aurl=u;au.src=u;lid=t.id;route();ctx.resume().catch(()=>{});await au.play();setTimeout(prefetch,300)}}
catch(e){if(my!=ldn||(e&&e.name=='AbortError'))return;S.play=false;toast(e&&e.name=='NotAllowedError'?'Touche lecture pour démarrer':e&&e.name=='PermErr'?'Autorise l’accès au dossier de musique (Profil › Actualiser)':e&&e.name=='NotFoundError'?'Fichier introuvable : actualise le dossier (Profil)':'Lecture impossible pour ce fichier',3000)}
save();media();R()}
function play(id,q){S.mh=0;const l=lst(q);if(cur()&&cur().id==id&&JSON.stringify(S.q)==JSON.stringify(l))return toggle();S.q=[...l];S.qn=qname(q);S.qi=S.q.indexOf(id);load()}
function toggle(){const t=cur();if(!t)return;init();if(lid!=t.id)return load();if(au.paused){S.play=true;ctx.resume();au.play().catch(()=>{})}else{S.play=false;au.pause()}media();R()}
function stop(){ldn++;au.pause();S.play=false;S.act=0;lid=-1}
const applyEq=()=>{flt.forEach((f,i)=>f.gain.value=S.eqOn?S.eq[i]:0);route()};
const oneQ=()=>{if(S.q.length<2&&cur()&&!cur()._net){const id=cur().id;S.q=lst('all');S.qi=S.q.indexOf(id)}};
function nextIdx(auto){oneQ();const n=S.q.length;if(!n)return -1;if(auto&&S.rp==2)return S.qi;
if(S.sh&&n>1){if(shn<0||shn>=n||shn==S.qi)do shn=Math.random()*n|0;while(shn==S.qi);return shn}
let i=S.qi+1;if(i>=n){if(auto&&!S.rp)return -2;i=0}return i}
function nx(auto){const i=nextIdx(auto);if(i==-1)return;if(auto&&S.rp==2){au.currentTime=0;return au.play().catch(()=>{})}
if(i==-2){stop();S.qi=0;media();return R()}shn=-1;S.qi=i;load()}
function pv(){oneQ();if(!S.q.length)return;if(pos()>3&&lid==cur().id){au.currentTime=0;return}S.qi=(S.qi-1+S.q.length)%S.q.length;load()}
const toast=(m,ms=1600)=>{const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),ms)};
const like=id=>{if(TK[id]&&TK[id].live)return rfToggle(rfromTrack(TK[id]));if(TK[id]&&TK[id]._net)return toast('Ajoute ce titre à ta bibliothèque (flèche) pour le mettre en favori',2600);const i=S.like.indexOf(id);i<0?S.like.push(id):S.like.splice(i,1);save();R()};
const addRs=q=>{q=(q||'').trim();if(!q)return;S.rs=[q,...S.rs.filter(x=>x!=q)].slice(0,6);save()};
/* Notification Android / écran verrouillé : Android n'affiche que des images PNG/JPEG (pas de SVG) et colore la carte d'après la pochette.
   On fabrique donc une pochette PNG 512×512 (fond aux couleurs de l'appli + pochette du titre) et on nettoie le titre. */
const ART={};
function artDraw(t){return new Promise(res=>{
  const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,512,512);g.addColorStop(0,'#a9ecf1');g.addColorStop(1,'#aebdd9');x.fillStyle=g;x.fillRect(0,0,512,512);
  const done=()=>{try{res(c.toDataURL('image/png'))}catch(e){res('')}};
  /* pas de pochette intégrée au fichier : pochette de marque (dégradé turquoise/bleu + disque en relief + note) */
  const brand=()=>{x.save();x.shadowColor='rgba(60,80,120,.35)';x.shadowBlur=40;x.shadowOffsetY=16;x.fillStyle='#eceff5';x.beginPath();x.arc(256,256,150,0,7);x.fill();x.restore();
    x.fillStyle='#5a9cc4';x.font='700 190px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('♪',262,270);done()};
  if(!t.cv)return brand();
  const im=new Image();
  im.onload=()=>{try{const w=im.naturalWidth||512,h=im.naturalHeight||512,k=Math.max(512/w,512/h);x.drawImage(im,(512-w*k)/2,(512-h*k)/2,w*k,h*k);done()}catch(e){brand()}};
  im.onerror=brand;im.src=t.cv})}
function media(){if(!('mediaSession' in navigator))return;const t=cur();if(!t)return;
  const ms=navigator.mediaSession,id=t.id,lv=t.live&&t.lvT,ttl=lv?t.lvT:(typeof cleanTitle=='function'&&cleanTitle(t.t))||t.t,
    art=lv?(t.lvA?t.lvA+' · ':'')+t.t:t.a&&t.a!='Artiste inconnu'?t.a:'Melodia',alb=t.al&&t.al!='Sans album'?t.al:'Melodia';
  const set=(src,ty)=>{try{ms.metadata=new MediaMetadata({title:ttl,artist:art,album:alb,artwork:[ty===0?{src,sizes:'512x512'}:{src,sizes:'512x512',type:'image/png'}]})}catch(e){}};
  if(t._net){set(/^https?:/.test(t.cv||'')?t.cv:new URL('assets/icons/icon-512.png',location.href).href,0);try{ms.playbackState=S.play?'playing':'paused'}catch(e){}return}
  if(ART[id])set(ART[id]);
  else{set(new URL('assets/icons/icon-512.png',location.href).href);
    artDraw(t).then(u=>{if(!u)return;if(Object.keys(ART).length>8)for(const k in ART)delete ART[k];ART[id]=u;const c=cur();if(c&&c.id==id)set(u)})}
  try{ms.playbackState=S.play?'playing':'paused'}catch(e){}}
if('mediaSession' in navigator){const m=navigator.mediaSession,h=(a,f)=>{try{m.setActionHandler(a,f)}catch(e){}};
h('play',()=>{if(!S.play)toggle()});h('pause',()=>{if(S.play)toggle()});h('previoustrack',pv);h('nexttrack',()=>nx());
h('stop',()=>{if(S.play)toggle()});h('seekto',e=>seek(e.seekTime));h('seekbackward',()=>seek(pos()-10));h('seekforward',()=>seek(pos()+10))}
document.addEventListener('visibilitychange',()=>{if(S.play&&ctx&&ctx.state!='running')ctx.resume().catch(()=>{});if(S.play&&au.paused&&lid>=0&&!au.ended)au.play().catch(()=>{})});
function bindAu(a){
a.addEventListener('ended',()=>{if(a===au)nx(true)});
a.addEventListener('error',()=>{if(a!==au||netTry)return;const t=cur();if(lid>=0&&(a.src.startsWith('blob:')||(t&&t._net&&t.id==lid))){S.play=false;toast(t&&t._net?'Lecture impossible pour ce titre':'Format non pris en charge sur cet appareil');R()}});
a.addEventListener('loadedmetadata',()=>{if(a!==au)return;const t=cur();if(t&&lid==t.id&&isFinite(a.duration)&&Math.abs(a.duration-t.d)>1){t.d=a.duration;putMeta(t).catch(()=>{});R()}});
let lps=0;a.addEventListener('timeupdate',()=>{if(a!==au)return;const n=Date.now();if(n-lps<1000||!('mediaSession' in navigator)||!isFinite(a.duration))return;lps=n;try{navigator.mediaSession.setPositionState({duration:a.duration,position:Math.min(a.currentTime,a.duration),playbackRate:a.playbackRate||1})}catch(e){}});
a.addEventListener('play',()=>{if(a===au&&lid>=0&&!S.play){S.play=true;media();R()}});
a.addEventListener('pause',()=>{if(a===au&&lid>=0&&S.play&&!a.ended){S.play=false;media();R()}})}
