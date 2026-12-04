/* Paroles des radios en direct :
   1. le titre du morceau est lu dans le flux de la radio (métadonnées ICY « StreamTitle »)
   2. les paroles sont cherchées (LRCLIB, Lyrics.ovh) avec le même moteur que la bibliothèque
   3. si elles sont synchronisées, elles défilent à partir du moment où le morceau a changé (réglable) */
const LV={id:null,ac:null,tm:0,busy:0,icy:null,fail:0,mi:0,ir:null,seen:0,last:0,a:'',t:'',st:'idle',msg:'',start:0,sync:0,ed:0,et:'',ea:'',k:0,man:0,cache:new Map()};
const LVMS=12000;

/* ----- 1. lecture du titre dans le flux ----- */
function lvDec(u){try{return new TextDecoder('utf-8',{fatal:true}).decode(u)}catch(e){try{return new TextDecoder('windows-1252').decode(u)}catch(x){return''}}}
/* retourne : texte « StreamTitle=… » | '' (pas de titre en ce moment) | null (pas de métadonnées lisibles) */
async function icyGet(u,sig,fetcher){
  const r=await(fetcher||fetch)(u,{headers:{'Icy-MetaData':'1'},signal:sig,cache:'no-store'});
  if(!r.ok||!r.body)return null;
  const hm=parseInt(r.headers.get('icy-metaint'))||LV.mi||0,cand=hm?[hm]:[16000,8192,32768,16384,4096],need=Math.max(...cand)+4100,rd=r.body.getReader();
  let buf=new Uint8Array(0),res=null;
  try{while(buf.length<need&&res===null){
    const{done,value}=await rd.read();if(done)break;
    const n=new Uint8Array(buf.length+value.length);n.set(buf);n.set(value,buf.length);buf=n;
    for(const m of cand){if(buf.length<m+1)continue;const L=buf[m]*16;if(buf.length<m+1+L)continue;
      if(!L){if(hm){res='';break}continue}
      const s=lvDec(buf.subarray(m+1,m+1+L));
      if(/StreamTitle=/.test(s)){if(!hm)LV.mi=m;res=s;break}}}}
  finally{try{rd.cancel()}catch(e){}}
  return res}
function lvTitle(s){const m=String(s||'').match(/StreamTitle='([\s\S]*?)'\s*(;|$)/);return m?m[1].replace(/\0/g,'').replace(/\s+/g,' ').trim():''}
/* « Artiste - Titre » → {a,t} ; null si ce n'est pas un morceau (jingle, nom de la radio, adresse web…) */
function lvParse(x,station){
  x=String(x||'').replace(/\s+/g,' ').trim();
  if(x.length<3||/^[-\s.*_|:]+$/.test(x)||/https?:|www\./i.test(x))return null;
  const sn=nz(station).replace(/[^a-z0-9]/g,''),xn=nz(x).replace(/[^a-z0-9]/g,'');
  if(sn&&(xn==sn||(xn.length<sn.length+6&&xn.includes(sn))))return null;
  if(/^(pub|publicit[ée]|jingle|flash|annonce|advert|commercial|unknown|inconnu|n\/?a|live|en direct)\b/i.test(x)&&!/\s[-–—]\s/.test(x))return null;
  const m=x.match(/^(.+?)\s+[-–—]\s+(.+)$/),r=m?{a:m[1].trim(),t:cleanTitle(m[2].trim())}:{a:'',t:cleanTitle(x)};
  return r.t?r:null}

/* ----- 2. cycle de vie : démarre avec une radio, s'arrête avec elle ----- */
function lvReset(){lcStop();clearTimeout(LV.tm);try{LV.ac&&LV.ac.abort()}catch(e){}
  const o=TK[LV.id];if(o){delete o.ly;delete o.lys;delete o._p;delete o._s;delete o.lvT;delete o.lvA}
  Object.assign(LV,{id:null,ac:null,tm:0,busy:0,icy:null,fail:0,ir:null,seen:0,last:0,a:'',t:'',st:'idle',msg:'',start:0,sync:0,ed:0,et:'',ea:'',k:LV.k+1,man:0})}
function lvWatch(){const t=cur();
  if(!t||!t.live||!S.act){if(LV.id!==null){lvReset();lvUi()}return}
  if(LV.id!==t.id){lvReset();LV.id=t.id;lvPoll();lvUi()}}
async function lvPoll(){
  const t=cur();if(!t||!t.live||LV.id!==t.id)return;
  clearTimeout(LV.tm);let nx=document.hidden?LVMS*2:LVMS;
  if(S.play&&!LV.busy&&navigator.onLine){
    LV.busy=1;const ac=LV.ac=new AbortController(),to=setTimeout(()=>ac.abort(),12000),at=Date.now();
    try{const s=await icyGet(t.pv,ac.signal);
      if(LV.id!==t.id)return;
      if(s===null)throw 0;
      LV.icy=true;LV.fail=0;lvSong(lvTitle(s),at);LV.last=at}
    catch(e){if(LV.id===t.id){LV.fail++;if(LV.fail>=2&&LV.icy!==true){const was=LV.icy;LV.icy=false;nx=60000;if(was!==false)lvUi()}}}
    finally{clearTimeout(to);LV.busy=0;if(LV.id===t.id)LV.tm=setTimeout(lvPoll,nx)}}
  else if(LV.id===t.id)LV.tm=setTimeout(lvPoll,nx)}
setInterval(lvWatch,1500);

/* ----- 3. nouveau morceau détecté ----- */
function lvSong(raw,at){
  if(raw===LV.ir)return;
  const first=LV.ir===null;LV.ir=raw;LV.seen++;LV.man=0;LV.k++;
  const t=cur(),p=lvParse(raw,t&&t.t);
  if(!p){LV.a=LV.t='';LV.st='none';LV.sync=0;lvSet(null);return lvUi()}
  LV.a=p.a;LV.t=p.t;
  /* le premier morceau est déjà commencé : minutage inconnu (on le cale en touchant une ligne) ; ensuite, début ≈ milieu entre deux relevés */
  LV.sync=first?0:1;LV.start=LV.last?at-(at-LV.last)/2:at;
  lvFind()}
async function lvLookup(ti,a){
  if(!srcOn('lrclib')&&!srcOn('ovh')&&!srcOn('textyl'))return{err:'Aucune source en ligne activée : active-en une dans Profil › Paramètres des paroles'};
  const good=c=>c.th>=.8&&(!a||c.ah);let l=[],l2=[];
  try{l=await findLy(ti,a,0)}catch(e){}
  let b=l.find(good),sw=0;
  if(!b&&a){try{l2=await findLy(a,ti,0)}catch(e){}b=l2.find(good);sw=!!b}
  if(!b&&!l.net&&!l2.net)return false;
  return b?{text:b.text,src:b.src,sy:b.sy,sw}:null}
async function lvFind(){
  const k=++LV.k,id=LV.id,a=LV.a,ti=LV.t,key=nz(a+'|'+ti);
  LV.st='find';lvSet(null,1);lvUi();
  let r=LV.cache.get(key);
  if(r===undefined){r=await lvLookup(ti,a);if(r!==false&&!(r&&r.err))LV.cache.set(key,r)}
  const c=cur();if(k!==LV.k||LV.id!==id||!c||c.id!==id)return;
  if(r&&r.sw){LV.a=ti;LV.t=a}
  lvSet(r&&r.text?r:null,0,r);lvUi()}
function lvSet(r,keep,raw){const t=cur();if(!t||!t.live)return;
  if(r&&r.text){t.ly=r.text;t.lys=r.src;LV.st='ok'}
  else{delete t.ly;delete t.lys;if(!keep){LV.st=raw===false||(raw&&raw.err)?'err':LV.st=='none'?'none':'no';LV.msg=raw&&raw.err||''}}
  delete t._p;delete t._s;
  if(LV.st=='none'||LV.st=='idle'){delete t.lvT;delete t.lvA}else{t.lvT=LV.t;t.lvA=LV.a}
  LK=-2;try{media()}catch(e){}}
/* position dans le morceau : temps écoulé depuis le début, moins le retard du lecteur sur le direct (tampon) */
function lvBuf(){let B=0;try{const b=au.buffered;if(b.length)B=Math.min(30,Math.max(0,b.end(b.length-1)-au.currentTime))}catch(e){}return B}
function livePos(t){return LV.sync&&t.ly?(Date.now()-LV.start)/1000-lvBuf():-1e6}
function lvSync(s){const t=cur();if(!t||!t.live)return;
  t.lo=0;LV.sync=1;LV.start=Date.now()-(s+lvBuf())*1000;LK=-2;const o=$('#lyo');if(o)o.textContent=lyOff(t);
  if(S.st[S.st.length-1]=='lyr')R();toast('Synchronisé sur cette ligne')}

/* ----- 4. affichage ----- */
const lvSong_=()=>LV.t?(LV.a?LV.a+' – ':'')+LV.t:'';
function lvLine(){
  if(LV.t&&LV.st!='none')return'♪ '+lvSong_();
  if(LV.st=='none')return'Pas de morceau identifié pour le moment';
  if(LV.icy===false)return'Titre non transmis par la radio · touche pour le saisir';
  return'Lecture du titre en cours…'}
function lvHint(){
  if(LC.ph=='run'&&LC.lines.length)return LC.lines[LC.lines.length-1];
  if(LV.st=='find')return'Recherche des paroles…';
  if(LV.st=='no')return'Pas de paroles trouvées pour ce titre';
  if(LV.st=='err')return LV.msg||'Paroles injoignables pour le moment';
  if(LV.icy===false&&!LV.t)return'Touche pour saisir le titre et voir les paroles';
  return'Paroles en direct : en attente du titre'}
function lvUi(){
  const e=document.activeElement&&document.activeElement.id;if(/^lv[ta]$/.test(e))return;
  const k=S.st[S.st.length-1],t=cur();
  if(k=='lyr'&&t&&t.live)return R();
  const n=$('#lvn');if(n)n.textContent=lvLine();
  const q=$('#lpv');if(q&&t&&t.live&&!t.ly)q.textContent=lvHint()}
function vLive(t){
  const p=pl(t),L=LV,has=!!(t.ly&&p.l.length),song=lvSong_();
  const title0=L.t&&L.st!='none'?L.t:t.t,title=title0.length>60?title0.slice(0,58)+'…':title0,sub=L.t&&L.st!='none'?(L.a?L.a+' · ':'')+t.t:t.a;
  if(LC.mode)return hd(['back','back'],title,sub)+lvTabs()+vCap(t)+`<div class="lyc">${ctls(t)}</div>`;
  const bd=has?'Source : '+(t.lys||'?')+' · '+(p.sy?(L.sync?'suivi automatique, ajuste avec − / +':'touche la ligne que tu entends pour synchroniser'):'texte sans minutage'):'';
  const edOpen=L.ed||(L.icy===false&&!L.t&&!L.seen);
  const ed=edOpen
    ?`<div class="lvf"><input id="lvt" value="${esc(L.et)}" placeholder="Titre du morceau" maxlength="120" autocomplete="off"><input id="lva" value="${esc(L.ea)}" placeholder="Artiste" maxlength="120" autocomplete="off"><div class="ctl" style="justify-content:center;gap:10px;margin:2px 0 0"><button class="btn pri" data-a="lvgo">${ic('search',14)} Chercher</button><button class="btn" data-a="lvswap">Inverser</button><button class="btn" data-a="lved">Fermer</button></div></div>`
    :`<div class="ctl" style="justify-content:center;margin:0 0 4px"><button class="btn" data-a="lved" style="padding:7px 12px">${ic('pen',13)} ${L.t?'Mauvais titre ? Corriger':'Saisir le titre'}</button></div>`;
  let msg;
  if(L.st=='find')msg='Recherche des paroles de « '+esc(song)+' »…';
  else if(L.st=='no')msg='Aucune parole trouvée pour « '+esc(song)+' ».<br>Elles sont cherchées sur LRCLIB et Lyrics.ovh : certaines chansons locales n’y figurent pas. Tu peux corriger le titre.';
  else if(L.st=='err')msg=esc(L.msg||'Impossible de joindre les services de paroles pour le moment.');
  else if(L.st=='none')msg='Pas de morceau identifié pour le moment (animation, jingle, publicité…).<br>Les paroles apparaîtront à la prochaine chanson.';
  else if(L.icy===false)msg='Cette radio n’envoie pas le titre du morceau à l’appli.<br>Saisis le titre et l’artiste : les paroles seront cherchées.';
  else msg='Lecture du titre du morceau dans le flux de la radio…';
  const pill=`<div class="lyp${S.play&&has&&p.sy&&L.sync?' pl':''}"><span class="lyb"><i></i><i></i><i></i></span>${has?(S.play?'Paroles en direct':'En pause'):L.st=='find'?'Recherche…':'Radio en direct'}</div>`;
  const body=has?`<div id="lyv" class="lyv${p.sy?' sy':''}">${p.l.map(x=>`<div class="ln${x.s||x.t!=null?'':' br'}"${x.t!=null?` data-a="seekl" data-s="${x.t}"`:''}>${lnH(x)}</div>`).join('')}</div>`
    :`<div class="lyv"><div class="empty">${msg}</div></div>`;
  return hd(['back','back'],title,sub)+lvTabs()+(bd?`<div class="lsrc">${esc(bd)}</div>`:'')+(has&&p.sy&&L.sync?lyAdj(t):'')+ed+'<div class="lyk">'+pill+body+'</div>'+`<div class="lyc">${ctls(t)}</div>`}

Object.assign(LA,{
  lved:()=>{LV.ed=!LV.ed;if(LV.ed){LV.et=LV.t;LV.ea=LV.a}R()},
  lvswap:()=>{const x=LV.et;LV.et=LV.ea;LV.ea=x;R()},
  lvgo:()=>{const ti=(LV.et||'').trim(),a=(LV.ea||'').trim();if(!ti)return toast('Écris le titre du morceau');
    LV.seen=Math.max(LV.seen,1);LV.man=1;LV.a=a;LV.t=cleanTitle(ti);LV.ed=0;LV.sync=0;lvFind()}});
document.addEventListener('input',e=>{if(e.target.id=='lvt')LV.et=e.target.value;else if(e.target.id=='lva')LV.ea=e.target.value});
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&(e.target.id=='lvt'||e.target.id=='lva')){e.target.blur();LA.lvgo()}});
/* Sous-titres IA des radios en direct : le son de la radio est capté puis transcrit sur l'appareil (Whisper),
   par tranches d'environ 10 s coupées dans les silences. Rien n'est envoyé nulle part. */
const LC={mode:0,ph:'idle',msg:'',p:0,files:{},w:null,ac:null,sp:null,lines:[],q:[],busy:0,peak:0,t0:0,skip:0,buf:[],er:[],blen:0,nid:0,m:'',l:''};
const LCS=16000;
(()=>{const p=lsj('melodia-asr-pref');LC.m=MD[p.m]?p.m:'base';LC.l=LG[p.l]?p.l:'auto'})();
const lcSavePref=()=>{try{localStorage.setItem('melodia-asr-pref',JSON.stringify({m:LC.m,l:LC.l}))}catch(e){}};

function lcStop(){
  try{LC.w&&LC.w.terminate()}catch(e){}
  try{if(LC.sp){LC.sp.onaudioprocess=null;LC.sp.disconnect()}}catch(e){}
  try{LC.ac&&LC.ac.close()}catch(e){}
  Object.assign(LC,{w:null,ac:null,sp:null,q:[],busy:0,buf:[],er:[],blen:0,peak:0});
  if(LC.ph=='run'||LC.ph=='dl')LC.ph='idle'}
function lcFail(msg,ph){lcStop();LC.ph=ph||'err';LC.msg=msg;toast(msg,3200);R()}
async function lcStart(){
  const t=cur();if(!t||!(t.live||isPod(t)))return;
  if(asrBusy())return toast('Une transcription de titre est déjà en cours');
  if(!window.Worker)return toast('Transcription indisponible sur ce navigateur');
  if(t._nc)return lcFail('Ce flux audio ne permet pas à l’appli de capter son son (restriction du site) : la transcription est impossible.','nocors');
  lcStop();Object.assign(LC,{ph:'dl',p:0,msg:'Chargement du modèle…',files:{},lines:[],skip:0,tid:t.id,stick:true});
  let w;try{w=new Worker('js/asr-worker.js',{type:'module'})}catch(e){return lcFail('Ce navigateur ne peut pas lancer la transcription')}
  LC.w=w;w.onerror=()=>lcFail('Moteur de transcription introuvable : vérifie la connexion et ouvre l’appli depuis son adresse web');
  w.onmessage=e=>lcMsg(e.data);w.postMessage({type:'load',model:LC.m});R()}
function lcMsg(m){
  if(m.type=='prog'){const p=m.p||{};if(!p.file)return;const f=LC.files[p.file]=LC.files[p.file]||{l:0,t:0};
    if(p.total)f.t=p.total;if(p.status=='progress')f.l=p.loaded||f.l;if(p.status=='done')f.l=f.t||f.l;
    let l=0,t=0;for(const k in LC.files){l+=LC.files[k].l;t+=LC.files[k].t}
    if(t>1e6){LC.p=Math.max(LC.p,Math.min(99,Math.round(l/t*100)));LC.msg='Téléchargement du modèle… '+LC.p+' % ('+Math.round(l/1e6)+' / '+Math.round(t/1e6)+' Mo)'}
    lcUi()}
  else if(m.type=='ready'){asrSet(LC.m);lcCapture()}
  else if(m.type=='live'){LC.busy=0;lcLine(m.text);lcPump()}
  else if(m.type=='err')lcFail('Erreur de transcription : '+String(m.msg).slice(0,90))}
function lcCapture(){
  let st=null;try{st=au.captureStream?au.captureStream():au.mozCaptureStream?au.mozCaptureStream():null}catch(e){}
  if(!st)return lcFail('Ce navigateur ne permet pas de capter le son du flux');
  const AC=window.AudioContext||window.webkitAudioContext;let ac;try{ac=new AC({sampleRate:LCS})}catch(e){ac=new AC()}
  let src;try{src=ac.createMediaStreamSource(st)}catch(e){return lcFail('Impossible de capter le son de ce flux','nocors')}
  const sp=ac.createScriptProcessor(4096,1,1),z=ac.createGain();z.gain.value=0;
  sp.onaudioprocess=e=>lcIn(e.inputBuffer.getChannelData(0),ac.sampleRate);
  src.connect(sp);sp.connect(z);z.connect(ac.destination);ac.resume().catch(()=>{});
  Object.assign(LC,{ac,sp,ph:'run',msg:'Écoute de la radio…',t0:Date.now(),peak:0,buf:[],er:[],blen:0});R()}
/* son capté → mono 16 kHz, accumulé jusqu'à un silence (8 à 14 s) */
function lcIn(d,sr){
  const f=sr/LCS,n=Math.floor(d.length/f),x=new Float32Array(n);let e=0;
  for(let i=0;i<n;i++){const a=Math.floor(i*f),b=Math.max(a+1,Math.min(d.length,Math.floor((i+1)*f)));let s=0;for(let k=a;k<b;k++)s+=d[k];s/=b-a;x[i]=s;e+=s*s;const v=Math.abs(s);if(v>LC.peak)LC.peak=v}
  if(LC.ph!='run')return;
  if(!LC.peak&&S.play&&Date.now()-LC.t0>7000)return lcFail('Le son de ce flux est inaccessible à l’appli (restriction du site) : la transcription est impossible.','nocors');
  LC.buf.push(x);LC.er.push(Math.sqrt(e/Math.max(1,n)));LC.blen+=n;
  const sec=LC.blen/LCS;
  if(sec>=14||(sec>=8&&LC.er[LC.er.length-1]<.01))lcCut()}
function lcCut(){
  const a=new Float32Array(LC.blen);let o=0;LC.buf.forEach(b=>{a.set(b,o);o+=b.length});
  LC.buf=[];LC.er=[];LC.blen=0;
  let s=0,c=0;for(let k=0;k<a.length;k+=16){s+=a[k]*a[k];c++}
  if(Math.sqrt(s/Math.max(1,c))<.006)return;               // silence : rien à transcrire
  if(LC.q.length>=2){LC.q.shift();LC.skip++}               // l'appareil n'arrive pas à suivre : on saute la plus ancienne
  LC.q.push(a);lcPump()}
function lcPump(){if(LC.busy||!LC.q.length||!LC.w)return;LC.busy=1;const a=LC.q.shift();
  LC.w.postMessage({type:'live',audio:a,lang:LC.l=='auto'?'':LC.l},[a.buffer])}
function lcAdd(tx){
  tx=String(tx||'').replace(/\s+/g,' ').trim();
  if(!tx||/^[\s♪♫.\-–—…,!?]+$/.test(tx)||JUNK.test(tx)||SFX.test(tx)||/^\[[^\]]*\]$/.test(tx))return;
  if(LC.lines.length&&nz(LC.lines[LC.lines.length-1])==nz(tx))return;
  LC.lines.push(tx);lcTr(tx);if(LC.lines.length>80)LC.lines.shift();
  const v=$('#lcv');
  if(v){if(!LC.lines.length||v.querySelector('.empty'))v.innerHTML='';
    [...v.children].forEach(c=>c.classList.remove('on'));
    const d=document.createElement('div');d.className='ln on';d.dataset.t=tx;d.textContent=tx;if(LC.tr[tx])d.insertAdjacentHTML('beforeend',lcTrH(tx));v.appendChild(d);while(v.children.length>(LC.stick===false?200:40))v.removeChild(v.firstChild);lcScroll()}
  lcUi()}
function lcScroll(){const v=$('#lcv');if(v&&LC.stick!==false)v.scrollTop=v.scrollHeight}
function lcUi(){
  const b=$('#lcb'),s=$('#lct');if(b)b.style.setProperty('--p',(LC.ph=='dl'?LC.p:100)+'%');
  if(s)s.textContent=LC.ph=='run'?(LC.skip?'Retard : l’appareil est trop lent, '+LC.skip+' passage'+(LC.skip>1?'s':'')+' sauté'+(LC.skip>1?'s':'')+' · essaie « Léger »':LC.busy?'Transcription en cours…':'Écoute de la radio…'):LC.msg;
  const q=$('#lpv'),t=cur();if(q&&t&&t.live&&!t.ly&&LC.ph=='run'&&LC.lines.length)q.textContent=LC.lines[LC.lines.length-1]}

/* ----- vue ----- */
const lvTabs=()=>`<div class="chips" style="justify-content:center;margin:0 0 8px"><button class="chip${LC.mode?'':' sel'}" data-a="lcmode" data-m="0">Paroles</button><button class="chip${LC.mode?' sel':''}" data-a="lcmode" data-m="1">Transcription IA</button><button class="chip${BIL?' sel':''}" data-a="bilt">Traduction · ${esc(lgName(TLG))}</button><button class="chip" data-a="bill">▾</button></div>`;
function vCap(t){
  const L=LC,fl=asrFl(),ok=!!fl[L.m],run=L.ph=='run',dl=L.ph=='dl';
  const chips=(a,o,cu,lab)=>Object.keys(o).map(x=>`<button class="chip${cu==x?' sel':''}" data-a="${a}" data-m="${x}">${lab(x)}</button>`).join('');
  const pill=`<div class="lyp${run&&S.play?' pl':''}"><span class="lyb"><i></i><i></i><i></i></span>${run?'Transcription en direct':dl?'Chargement…':'Transcription IA'}</div>`;
  let body;
  if(run)body=`<div class="lyv" id="lcv">${L.lines.length?L.lines.slice(-40).map((x,i,a)=>`<div class="ln${i==a.length-1?' on':''}" data-t="${esc(x)}">${esc(x)}${lcTrH(x)}</div>`).join(''):'<div class="empty">Écoute de la radio…<br>Les premières phrases arrivent dans quelques secondes.</div>'}</div>`;
  else if(dl)body=`<div class="lyv"><div class="empty">${esc(L.msg)}</div></div>`;
  else if(L.ph=='nocors'||L.ph=='err')body=`<div class="lyv"><div class="empty">${esc(L.msg)}</div></div>`;
  else body=`<div class="lyv"><div class="empty">L’IA écoute la radio et écrit ce qu’elle entend, par phrases, avec quelques secondes de retard.<br>Tout se passe sur ton appareil. Mieux adapté aux émissions parlées (infos, débats) qu’à la musique. Les erreurs sont normales.</div></div>`;
  const busy=run||dl;if(run){LC.stick=true;setTimeout(lcScroll,30)}
  const ctl=busy
    ?`<div class="pgb" id="lcb" style="--p:${dl?L.p:100}%;margin:12px 16px 0"></div><div class="hint" id="lct" style="text-align:center">${esc(dl?L.msg:'Écoute de la radio…')}</div><div class="ctl" style="justify-content:center"><button class="btn" data-a="lcstop">${ic('x',14)} Arrêter</button>${L.lines.length?`<button class="btn" data-a="lcexp">${ic('share',14)} Exporter</button>`:''}</div>`
    :`<div class="sec">Modèle</div><div class="chips">${chips('lcm',MD,L.m,x=>MD[x].n+' · ~'+MD[x].mb+' Mo'+(fl[x]?' ✓':''))}</div><div class="sec">Langue</div><div class="chips">${chips('lcl',LG,L.l,x=>LG[x])}</div><div class="hint" style="text-align:center">${ok?'Modèle déjà téléchargé ✓':'Téléchargement unique : ~'+MD[L.m].mb+' Mo'}</div><div class="ctl" style="justify-content:center"><button class="btn pri" data-a="lcgo">${ic('mic',14)} Démarrer la transcription</button>${L.lines.length?`<button class="btn" data-a="lcexp">${ic('share',14)} Exporter</button>`:''}</div>`;
  return busy?'<div class="lyk">'+pill+body+'</div>'+ctl:'<div class="lcs">'+body.replace('<div class="lyv"><div class="empty">','<div class="lcx">').replace('</div></div>','</div>')+ctl+'</div>'}
Object.assign(LA,{
  lcmode:b=>{LC.mode=+b.dataset.m;R()},
  lcm:b=>{LC.m=b.dataset.m;lcSavePref();R()},
  lcl:b=>{LC.l=b.dataset.m;lcSavePref();R()},
  lcgo:()=>lcStart(),
  lcstop:()=>{lcStop();LC.ph='idle';R()}});

/* =====================================================================================
   ÉCRAN RADIO + ENREGISTREUR
   - écran de lecture propre aux radios (sans lecture aléatoire ni répétition) ; la musique garde le sien
   - ⏺ Enregistrer : garde le son de la radio à partir de maintenant, puis le range dans « Enregistrements »
   - ⟲ Rattraper : sauve les dernières secondes déjà passées (mémoire tampon, 1 à 5 min)
   Le son est capté sur l'appareil (PCM mono 22 kHz) et enregistré en WAV dans IndexedDB.
   ===================================================================================== */
Object.assign(P,{rec:'<circle cx="12" cy="12" r="6"/>',rew:'<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4l3 2"/>'});
const RR={kb:128,on:1,mem:120,sec:60,rate:22050,ac:null,sp:null,id:null,ring:[],rlen:0,rec:null,peak:0,t0:0,ph:'idle',list:[],pa:null,pid:null};
(()=>{const p=lsj('melodia-rec');if(p.mem)RR.mem=p.mem;if(p.on===0)RR.on=0;if(p.sec)RR.sec=p.sec;if(p.kb)RR.kb=p.kb})();
const rrPref=()=>{try{localStorage.setItem('melodia-rec',JSON.stringify({mem:RR.mem,on:RR.on,sec:RR.sec,kb:RR.kb}))}catch(e){}};
const rrMS=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

/* --- stockage des enregistrements --- */
const rdb=(mode,fn)=>new Promise((ok,ko)=>{const o=indexedDB.open('melodia-rec',1);o.onupgradeneeded=()=>o.result.createObjectStore('r',{keyPath:'id'});
  o.onerror=()=>ko(o.error);o.onsuccess=()=>{const d=o.result,tx=d.transaction('r',mode),rq=fn(tx.objectStore('r'));tx.oncomplete=()=>{d.close();ok(rq&&rq.result)};tx.onerror=tx.onabort=()=>ko(tx.error)}});
async function rrLoad(){try{RR.list=((await rdb('readonly',s=>s.getAll()))||[]).sort((a,b)=>b.date-a.date);if(S.st[S.st.length-1]=='rrec')R()}catch(e){}}
function wavBlob(ch,n,rate){
  const b=new ArrayBuffer(44+n*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  let o=44;ch.forEach(c=>{new Int16Array(b,o,c.length).set(c);o+=c.length*2});return new Blob([b],{type:'audio/wav'})}
async function rrSave(ch,n,station,kind){
  const blob=wavBlob(ch,n,RR.rate),d=new Date(),id=Date.now(),
    name=station+' · '+d.toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'})+' '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}),
    r={id,name,station,date:id,dur:n/RR.rate,size:blob.size,kind,blob};
  try{await rdb('readwrite',s=>s.put(r));RR.list.unshift(r);toast('Enregistré : '+rrMS(r.dur)+' · voir « Enregistrements »',3000)}
  catch(e){toast('Impossible d’enregistrer : stockage plein ?',3500)}
  if(S.st[S.st.length-1]=='rrec')R()}

/* --- capture du son --- */
function rrStopCap(){try{if(RR.sp){RR.sp.onaudioprocess=null;RR.sp.disconnect()}}catch(e){}try{RR.ac&&RR.ac.close()}catch(e){}RR.ac=null;RR.sp=null}
function rrReset(){if(RR.rec)rrFinish(1);if(RR.mic)micFinish(1);rrStopCap();Object.assign(RR,{id:null,ring:[],rlen:0,peak:0,ph:'idle'})}
function rrNoCap(msg){rrStopCap();RR.ph='nocors';if(RR.rec){rrFinish(1)}toast(msg||'Le son de cette radio n’est pas accessible à l’appli (restriction du site, ou effets audio activés)',4000);R()}
function rrCapture(){
  const t=cur();if(!t||!t.live)return;
  if(t._nc)return rrNoCap();
  let st=null;try{st=au.captureStream?au.captureStream():au.mozCaptureStream?au.mozCaptureStream():null}catch(e){}
  if(!st)return rrNoCap('Ce navigateur ne permet pas de capter le son de la radio');
  const AC=window.AudioContext||window.webkitAudioContext;let ac;try{ac=new AC({sampleRate:RR.rate})}catch(e){ac=new AC()}
  let src;try{src=ac.createMediaStreamSource(st)}catch(e){return rrNoCap()}
  const sp=ac.createScriptProcessor(4096,1,1),z=ac.createGain();z.gain.value=0;
  sp.onaudioprocess=e=>rrIn(e.inputBuffer.getChannelData(0),ac.sampleRate);
  src.connect(sp);sp.connect(z);z.connect(ac.destination);ac.resume().catch(()=>{});
  Object.assign(RR,{ac,sp,ph:'run',peak:0,t0:Date.now()})}
function rrIn(d,sr){
  const f=sr/RR.rate,n=Math.floor(d.length/f),x=new Int16Array(n);let pk=0;
  for(let i=0;i<n;i++){const a=Math.floor(i*f),b=Math.max(a+1,Math.min(d.length,Math.floor((i+1)*f)));let s=0;for(let k=a;k<b;k++)s+=d[k];s/=b-a;const v=Math.abs(s);if(v>pk)pk=v;x[i]=Math.max(-1,Math.min(1,s))*32767}
  if(pk>RR.peak)RR.peak=pk;
  if(!RR.peak&&S.play&&Date.now()-RR.t0>7000)return rrNoCap();
  if(!S.play||au.paused)return;
  RR.ring.push(x);RR.rlen+=n;const mx=RR.mem*RR.rate;
  while(RR.ring.length>1&&RR.rlen-RR.ring[0].length>=mx)RR.rlen-=RR.ring.shift().length;
  if(RR.rec){RR.rec.ch.push(x);RR.rec.n+=n;if(RR.rec.n>=20*60*RR.rate){toast('Limite de 20 min atteinte : enregistrement sauvegardé',3000);rrFinish()}}}
function rrWatch(){if(RR.mic&&Date.now()-RR.mic.t0>30*60e3){toast('Limite de 30 min atteinte : enregistrement sauvegardé',3000);micFinish()}
  
  const t=cur(),ok=t&&t.live&&S.act;
  if(RR.id!==null&&(!ok||RR.id!==t.id))rrReset();
  if(S.st[S.st.length-1]!='rrec'&&RR.pa&&!RR.pa.paused){RR.pa.pause();RR.pid=null}
  if(!ok)return;
  RR.id=t.id;
  if(S.play&&!RR.ac&&RR.ph!='nocors'&&(RR.on||RR.rec))rrCapture();
  if(RR.ac&&!RR.on&&!RR.rec){rrStopCap();RR.ring=[];RR.rlen=0;RR.ph='idle'}}
setInterval(rrWatch,1500);
setInterval(()=>{const e=$('#rrt');if(e){e.textContent=rrTxt();e.className='rrt'+(RR.rec?' rec':'')}},500);
const rrTxt=()=>RR.rec?'● REC '+rrMS((Date.now()-RR.rec.t0)/1000):RR.mic?'● REC micro '+rrMS((Date.now()-RR.mic.t0)/1000):RR.ph=='nocors'?'Enregistrement par micro':RR.ac&&RR.on&&RR.rlen?'Mémoire '+rrMS(RR.rlen/RR.rate):'';

/* --- enregistrement par le micro (radios dont le son est inaccessible à l'appli) ---
   Le micro du téléphone enregistre le son qui sort du haut-parleur. Fichier gardé en local, dans la même liste « Enregistrements ». */
async function micStart(t){
  if(!S.play)return toast('Lance la radio pour l’enregistrer');
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder)return toast('Ce navigateur ne permet pas d’enregistrer avec le micro',3500);
  if(RR.micBusy)return;RR.micBusy=1;
  let st;try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
  catch(e){RR.micBusy=0;return toast(e&&e.name=='NotAllowedError'?'Autorise le micro pour enregistrer (réglages du site)':'Micro indisponible',3500)}
  RR.micBusy=0;
  if(cur()!==t||!S.play){st.getTracks().forEach(x=>x.stop());return}
  const mt=['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg'].find(m=>MediaRecorder.isTypeSupported(m))||'';
  let mr;try{mr=new MediaRecorder(st,mt?{mimeType:mt,audioBitsPerSecond:RR.kb*1000}:{audioBitsPerSecond:RR.kb*1000})}catch(e){st.getTracks().forEach(x=>x.stop());return toast('Enregistrement par micro impossible sur cet appareil',3500)}
  const m={mr,st,ch:[],t0:Date.now(),name:t.t,type:mr.mimeType||mt||'audio/webm'};
  mr.ondataavailable=e=>{if(e.data&&e.data.size)m.ch.push(e.data)};
  mr.onstop=()=>micSave(m);
  RR.mic=m;mr.start(1000);toast('Enregistrement par le micro : monte le volume et pas d’écouteurs',4500);R()}
function micFinish(quiet){const m=RR.mic;if(!m)return;RR.mic=null;m.quiet=quiet;
  try{if(m.mr.state!='inactive')m.mr.stop();else micSave(m)}catch(e){micSave(m)}
  try{m.st.getTracks().forEach(x=>x.stop())}catch(e){}R()}
async function micSave(m){if(m.saved)return;m.saved=1;const dur=(Date.now()-m.t0)/1000;
  if(dur<2||!m.ch.length){if(!m.quiet)toast('Enregistrement trop court (moins de 2 s)');return}
  const blob=new Blob(m.ch,{type:m.type}),d=new Date(),id=Date.now(),
    name=m.name+' · '+d.toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'})+' '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}),
    r={id,name,station:m.name,date:id,dur,size:blob.size,kind:'mic',blob};
  try{await rdb('readwrite',s=>s.put(r));RR.list.unshift(r);toast('Enregistré : '+rrMS(dur)+' · voir « Enregistrements »',3000)}
  catch(e){toast('Impossible d’enregistrer : stockage plein ?',3500)}
  if(S.st[S.st.length-1]=='rrec')R()}

/* --- actions : enregistrer / rattraper --- */
function rrToggle(){const t=cur();if(!t||!t.live)return;
  if(RR.rec)return rrFinish();
  if(RR.mic)return micFinish();
  if(RR.ph=='nocors'||t._nc)return micStart(t);
  if(!S.play)return toast('Lance la radio pour l’enregistrer');
  RR.rec={ch:[],n:0,t0:Date.now(),name:t.t};if(!RR.ac)rrCapture();toast('Enregistrement démarré');R()}
async function rrFinish(quiet){const r=RR.rec;RR.rec=null;if(!r)return;
  if(r.n<RR.rate*2){if(!quiet)toast('Enregistrement trop court (moins de 2 s)');return R()}
  R();await rrSave(r.ch,r.n,r.name,'rec')}
function rrCatch(){const t=cur();if(!t||!t.live)return;
  if(RR.ph=='nocors'||t._nc)return toast('« Rattraper » est impossible sur cette radio (son non accessible). Utilise ⏺ : enregistrement par le micro.',4000);
  if(!RR.on)return toast('La mémoire des derniers instants est désactivée (Enregistrements › Réglages)',3500);
  if(RR.rlen<RR.rate*3)return toast('Pas encore assez de son en mémoire : réessaie dans quelques secondes');
  const want=Math.min(RR.sec,RR.mem)*RR.rate,ch=[];let got=0;
  for(let i=RR.ring.length-1;i>=0&&got<want;i--){let c=RR.ring[i];if(got+c.length>want)c=c.subarray(c.length-(want-got));ch.unshift(c);got+=c.length}
  rrSave(ch,got,t.t,'catch')}

/* --- écran de lecture des radios --- */
function vRadioPlayer(t){
  const rec=!!(RR.rec||RR.mic),n=RR.list.length;
  return hd(['back','back'],'En direct','Melodia · '+(S.qn||'Radios'),`<button class="rb" data-a="push" data-m="queue">${ic('dots',16,1)}</button>`)
  +`<div class="pcv">${cov(t.id,'height:100%;width:auto;max-width:100%;aspect-ratio:1',36,ob('like',`data-i="${t.id}"`,'right:14px;top:14px',38,'heart',rfOn(t))+ob('toggle','','left:50%;top:50%;margin:-23px 0 0 -23px',46,S.play?'pause':'play',!S.play))}</div>`
  +`<div class="song" style="margin-bottom:6px"><b>${esc(t.t)}</b><span>${esc(t.a)}</span></div>`
  +`<div class="lvn" id="lvn" data-a="lyr">${esc(lvLine())}</div><div class="lpv" id="lpv" data-a="lyr">${t.ly?'':esc(lvHint())}</div>`
  +`<div class="tm"><span class="lv">● EN DIRECT</span><span id="rrt" class="rrt${rec?' rec':''}">${esc(rrTxt())}</span></div>`
  +`<div class="ctl" style="justify-content:center;gap:26px"><button class="rb lg" data-a="pv">${ic('prev',18,1)}</button><button class="rb pl" data-a="toggle">${ic(S.play?'pause':'play',24,!S.play)}</button><button class="rb lg" data-a="nx">${ic('next',18,1)}</button></div>`
  +`<div style="display:flex;gap:10px;align-items:center;color:var(--mu);margin:6px 4px">${ic('vol',16)}<input type="range" id="vo" min="0" max="100" value="${S.vol*100}" style="--p:${S.vol*100}%"><button class="rb${t.ly||LC.ph=='run'?' on':''}" data-a="lyr" style="width:36px;height:36px">${ic('lyr',16)}</button><button class="rb${rec?' on':''}" data-a="rrtoggle" title="Enregistrer" style="width:36px;height:36px${rec?';color:#e0524d':''}">${ic('rec',16,rec)}</button><button class="rb" data-a="push" data-m="eq" style="width:36px;height:36px">${ic('eq',16)}</button></div>`
  +`<div class="chips" style="justify-content:center;margin:2px 0 4px"><button class="chip" data-a="rrcatch">${ic('rew',13)} Rattraper ${Math.min(RR.sec,RR.mem)} s</button><button class="chip" data-a="push" data-m="rrec">${ic('list',13)} Enregistrements${n?' ('+n+')':''}</button></div>`}

/* --- page « Enregistrements » --- */
function vRec(){
  const L=RR.list,tot=L.reduce((a,x)=>a+x.size,0),mb=x=>(x/1e6).toFixed(1).replace('.',',')+' Mo';
  const chip=(a,v,cu,l)=>`<button class="chip${cu==v?' sel':''}" data-a="${a}" data-m="${v}">${l}</button>`;
  const bt=(a,i,ic_,tt)=>`<button class="rb" title="${tt}" data-a="${a}" data-i="${i}" style="width:34px;height:34px;margin-left:6px">${ic(ic_,14)}</button>`;
  const row=x=>{const pl=RR.pid==x.id&&RR.pa&&!RR.pa.paused,d=new Date(x.date);
    return `<div class="tk" style="cursor:default"><button class="mi" data-a="rrplay" data-i="${x.id}">${ic(pl?'pause':'play',16,!pl)}</button><div class="tx"><b>${esc(x.name)}</b><span>${d.toLocaleDateString('fr-FR')} · ${rrMS(x.dur)} · ${mb(x.size)}${x.kind=='catch'?' · rattrapé':x.kind=='mic'?' · micro':''}</span></div>${bt('rrdl',x.id,'dlic','Télécharger')}${bt('rrshare',x.id,'share','Partager')}${bt('rrren',x.id,'pen','Renommer')}${bt('rrdel',x.id,'trash','Supprimer')}</div>`
    +(RR.pid==x.id?`<div class="ctl" style="margin:0 14px 6px;font-size:10px;color:var(--mu)"><span id="rrc">0:00</span><input type="range" id="rrs" min="0" max="1000" value="0" style="--p:0%;flex:1;margin:0 10px"><span>${rrMS(x.dur)}</span></div>`:'')};
  return hd(['back','back'],'Enregistrements',L.length?L.length+' · '+mb(tot):'Aucun pour le moment')
  +`<div class="sec">Mémoire des derniers instants</div><div class="set" data-a="rrmem"><span>Garder en mémoire le son qui vient de passer</span><div class="tg${RR.on?' on':''}"></div></div>`
  +(RR.on?`<div class="chips">${[60,120,300].map(v=>chip('rrmm',v,RR.mem,v/60+' min')).join('')}</div>`:'')
  +`<div class="sec">Durée du bouton « Rattraper »</div><div class="chips">${[30,60,120].map(v=>chip('rrss',v,RR.sec,v<60?v+' s':v/60+' min')).join('')}</div>`
  +`<div class="sec">Qualité de l’enregistrement par micro</div><div class="chips">${[64,96,128,192,256].map(v=>chip('rrkb',v,RR.kb,v+' kb/s')).join('')}</div>`
  +`<div class="hint">Plus le débit est élevé, meilleur est le son et plus le fichier est gros : environ ${Math.round(RR.kb*450/1000)} Mo par heure à ${RR.kb} kb/s. Ce réglage ne concerne que l’enregistrement par le micro.</div>`
  +`<div class="hint">Le son est capté et gardé uniquement sur ton appareil (WAV mono). La mémoire tampon n’est active que pendant l’écoute d’une radio. Elle est vidée quand tu changes de radio. Quand une radio interdit la capture de son son, ⏺ enregistre avec le micro du téléphone (fichier gardé aussi sur l’appareil) : monte le volume et n’utilise pas d’écouteurs.</div>`
  +`<div class="sec">Mes enregistrements</div>`+(L.length?L.map(row).join(''):'<div class="empty">Rien d’enregistré.<br>Pendant une radio, touche ⏺ pour enregistrer, ou « Rattraper » pour sauver ce que tu viens d’entendre.</div>')}
const rrDur=()=>{const a=RR.pa;return a&&isFinite(a.duration)&&a.duration>0?a.duration:(RR.pdur||0)};
function rrPlay(id){const x=RR.list.find(r=>r.id==id);if(!x)return;
  if(!RR.pa){RR.pa=new Audio();RR.pa.onended=()=>{RR.pid=null;R()};
    RR.pa.ontimeupdate=()=>{const a=RR.pa,s=$('#rrs'),c=$('#rrc'),du=rrDur();if(c)c.textContent=rrMS(a.currentTime);if(s&&!RR.drag&&du){s.value=Math.min(1000,a.currentTime/du*1000);s.style.setProperty('--p',Math.min(100,a.currentTime/du*100)+'%')}}}
  const a=RR.pa;
  if(RR.pid==id){if(a.paused)a.play().catch(()=>{});else a.pause();return R()}
  try{if(a.src)URL.revokeObjectURL(a.src)}catch(e){}
  if(S.play)toggle();
  a.src=URL.createObjectURL(x.blob);RR.pid=id;RR.pdur=x.dur;a.play().catch(()=>{});R()}
const rrFn=x=>x.name.replace(/[\\/:*?"<>|]+/g,' ').trim()+'.'+(/mp4/.test(x.blob.type)?'m4a':/ogg/.test(x.blob.type)?'ogg':/webm/.test(x.blob.type)?'webm':'wav');
/* Télécharger : enregistre directement le fichier dans les téléchargements du téléphone (sans feuille de partage) */
function rrDl(id){const x=RR.list.find(r=>r.id==id);if(!x)return;
  const a=document.createElement('a');a.href=URL.createObjectURL(x.blob);a.download=rrFn(x);document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);toast('Téléchargé : voir le dossier Téléchargements',3500)}
/* Partager : ouvre la feuille de partage d'Android (WhatsApp, Bluetooth, Gmail…) */
async function rrShare(id){const x=RR.list.find(r=>r.id==id);if(!x)return;
  try{const f=new File([x.blob],rrFn(x),{type:x.blob.type||'audio/wav'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:x.name});return}
    toast('Le partage de fichiers n’est pas disponible ici : utilise Télécharger',3500)}
  catch(e){if(!e||e.name!='AbortError')toast('Partage impossible : utilise Télécharger',3500)}}
Object.assign(LA,{
  rrtoggle:()=>rrToggle(),rrcatch:()=>rrCatch(),
  rrmem:()=>{RR.on=RR.on?0:1;rrPref();R()},
  rrmm:b=>{RR.mem=+b.dataset.m;if(RR.sec>RR.mem)RR.sec=RR.mem;rrPref();R()},
  rrkb:b=>{RR.kb=+b.dataset.m;rrPref();R()},
  rrss:b=>{RR.sec=+b.dataset.m;if(RR.sec>RR.mem)RR.mem=Math.max(60,RR.sec);rrPref();R()},
  rrplay:b=>rrPlay(+b.dataset.i),rrdl:b=>rrDl(+b.dataset.i),rrshare:b=>rrShare(+b.dataset.i),
  rrren:async b=>{const x=RR.list.find(r=>r.id==+b.dataset.i);if(!x)return;const n=await askInput('Nom de l’enregistrement',x.name);if(n&&n.trim()){x.name=n.trim();try{await rdb('readwrite',s=>s.put(x))}catch(e){}R()}},
  rrdel:async b=>{const x=RR.list.find(r=>r.id==+b.dataset.i);if(!x||!await askConfirm('Supprimer « '+x.name+' » ?',{ok:'Supprimer'}))return;
    if(RR.pid==x.id&&RR.pa){RR.pa.pause();RR.pid=null}try{await rdb('readwrite',s=>s.delete(x.id))}catch(e){}RR.list=RR.list.filter(r=>r.id!=x.id);R();toast('Enregistrement supprimé')}});
document.addEventListener('input',e=>{if(e.target.id=='rrs'&&RR.pa&&rrDur()){RR.drag=1;RR.pa.currentTime=e.target.value/1000*rrDur();e.target.style.setProperty('--p',e.target.value/10+'%');clearTimeout(RR.dt);RR.dt=setTimeout(()=>{RR.drag=0},400)}});
rrLoad();
