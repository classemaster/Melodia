/* Paroles : nettoyage des titres, recherche multi-sources, transcription IA (Whisper dans le navigateur) */
S.ls=null;S.as=null;

/* ===== 1. Nettoyage des noms de fichiers ===== */
function cleanTitle(s){
  const o=String(s||'').trim();
  let x=o.replace(/\.(mp3|m4a|aac|flac|ogg|oga|opus|wav|wma|mp4)\s*$/i,'').replace(/_+/g,' ');
  x=x.replace(/(https?:\/\/\S+|www\.\S+)/ig,' ');x=x.replace(/\b[\w-]+\.(com|net|org|fr|info|cc|me|tv|co|cd|io)\b/ig,' ');
  x=x.replace(/[\(\[\{][^\)\]\}]*?(official|lyrics?|paroles|video|vid[ée]o|audio|clip|visuali[sz]er|\bhd\b|\bhq\b|4k|mp3|kbps|download|t[ée]l[ée]charg)[^\)\]\}]*?[\)\]\}]/ig,' ');
  x=x.replace(/\b(official\s+(music\s+)?(video|audio|lyric\s+video|clip)|lyrics?\s+video|vid[ée]o\s+officielle|clip\s+officiel|audio\s+officiel|free\s+download|t[ée]l[ée]charger|download|youtube|y2mate|ytmp3|savefrom|tubidy|mdundo|audiomack|\d{2,3}\s*kbps)\b/ig,' ');
  x=x.replace(/\b(mp3|mp4|m4a|wav|flac)\b/ig,' ').replace(/\b\d{5,}\b/g,' ');
  x=x.replace(/\s+(lyrics?|paroles)\s*$/i,'').replace(/[\(\[]\s*[\)\]]/g,' ');
  x=x.replace(/\s+/g,' ').replace(/^[\s\-–—|.,]+|[\s\-–—|.,]+$/g,'');
  return x||o;
}

/* ===== 2. Recherche de paroles dans plusieurs sources ===== */
const FT=(u,ms=9000)=>{const c=new AbortController(),tm=setTimeout(()=>c.abort(),ms);return fetch(u,{signal:c.signal}).then(r=>r.ok?r.json():null).catch(()=>null).finally(()=>clearTimeout(tm))};
const qs=o=>{const p=new URLSearchParams();for(const k in o)if(o[k])p.set(k,o[k]);return p.toString()};
async function srcLrc(t,a){
  const W=t.split(/\s+/).filter(Boolean),V=[];
  if(a)V.push({track_name:t,artist_name:a});
  V.push({q:(t+' '+(a||'')).trim()});
  if(W.length>4){V.push({q:W.slice(0,4).join(' ')});if(!a)V.push({q:W.slice(-3).join(' ')})}
  const rs_=await Promise.all(V.map(v=>FT('https://lrclib.net/api/search?'+qs(v))));
  const l=[],ids=new Set();let n=0;
  rs_.forEach(r=>{if(!Array.isArray(r))return;n++;r.forEach(x=>{if(ids.has(x.id)||!(x.syncedLyrics||x.plainLyrics))return;ids.add(x.id);
    l.push({src:'LRCLIB',t:x.trackName||x.name||t,a:x.artistName||'',d:x.duration||0,sy:!!x.syncedLyrics,text:x.syncedLyrics||x.plainLyrics})})});
  return{l,n}}
async function srcOvh(t,a){
  const l=[];let n=0,L=[];
  const sg=await FT('https://api.lyrics.ovh/suggest/'+encodeURIComponent((a?a+' ':'')+t),10000);
  if(sg&&Array.isArray(sg.data)){n=1;L=sg.data.slice(0,4).map(x=>({t:x.title,a:x.artist&&x.artist.name||'',d:x.duration||0}))}
  if(a&&t)L.unshift({t,a,d:0});
  const seen=new Set();L=L.filter(x=>{if(!x.t||!x.a)return false;const k=nz(x.a+'|'+x.t);if(seen.has(k))return false;seen.add(k);return true}).slice(0,4);
  const rs_=await Promise.all(L.map(x=>FT('https://api.lyrics.ovh/v1/'+encodeURIComponent(x.a)+'/'+encodeURIComponent(x.t),12000)));
  rs_.forEach((r,i)=>{const s=r&&r.lyrics&&String(r.lyrics).replace(/\r\n?/g,'\n').replace(/^Paroles de la chanson[^\n]*\n+/i,'').trim();
    if(s&&s.length>40)l.push({src:'Lyrics.ovh',t:L[i].t,a:L[i].a,d:L[i].d,sy:false,text:s})});
  return{l,n}}
/* Textyl : paroles synchronisées (accès non officiel), converties en format .lrc */
async function srcTxt(t,a){const r=await FT('https://api.textyl.co/api/lyrics?q='+encodeURIComponent((a?a+' ':'')+t),10000);
  if(r===null)return{l:[],n:0};
  if(!Array.isArray(r)||!r.length)return{l:[],n:1};
  const text=r.map(x=>{const q=Math.max(0,+x.seconds||0),m=Math.floor(q/60);return'['+String(m).padStart(2,'0')+':'+(q%60).toFixed(2).padStart(5,'0')+'] '+String(x.lyrics||'').trim()}).join('\n');
  return{l:[{src:'Textyl',t,a:a||'',d:0,sy:true,text}],n:1}}
/* comparaison de titres : on ignore les parenthèses, « - Live/Remix », la ponctuation */
const tN=x=>{const o=nz(x).replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
  const y=nz(x).replace(/[\(\[][^\)\]]*[\)\]]/g,' ').replace(/\s[-–—]\s.*$/,' ').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();return y||o};
const wS=x=>new Set(tN(x).split(' ').filter(Boolean));
function jac(a,b){if(!a.size||!b.size)return 0;let i=0;a.forEach(x=>{if(b.has(x))i++});return i/(a.size+b.size-i)}
function scoreLy(c,q,a,d){
  const th=jac(wS(q),wS(c.t)),ah=!!(a&&c.a&&(nz(c.a).includes(nz(a))||nz(a).includes(nz(c.a))));
  c.th=th;c.ah=ah;c.df=null;
  let s=th*4+(c.sy?1.5:0)+(ah?2:0);
  if(d&&c.d){c.df=Math.abs(c.d-d);s+=c.df<=3?3:c.df<=10?2:c.df<=20?.5:-2}
  c.sc=s;
  /* ok : correspondance probable (affichée à l'utilisateur) */
  c.ok=th>=.6&&(!d||!c.d||c.df<=12);
  /* strict : seul niveau accepté pour l'enregistrement automatique (artiste connu + même titre + durée à ±5 s) */
  c.strict=!!(a&&ah&&th>=.8&&d&&c.d&&c.df<=5)}
async function findLy(t,a,d){
  const nul=Promise.resolve({l:[],n:0});
  const[x,y,z]=await Promise.all([srcOn('lrclib')?srcLrc(t,a):nul,srcOn('ovh')?srcOvh(t,a):nul,srcOn('textyl')?srcTxt(t,a):nul]);
  const all=[...x.l,...y.l,...z.l];all.forEach(c=>{scoreLy(c,t,a,d);if(c.src=='Textyl'){c.th=Math.min(c.th,.5);c.ok=false;c.strict=false;c.sc-=4}});/* Textyl ne renvoie ni titre ni artiste : jamais considéré comme vérifié */all.sort((p,q)=>q.sc-p.sc);
  const seen=new Set(),out=[];
  all.forEach(c=>{const k=nz(c.t+'|'+c.a)+'|'+Math.round((c.d||0)/3)+c.sy;if(!seen.has(k)){seen.add(k);out.push(c)}});
  const r=out.slice(0,12);r.net=x.n+y.n+z.n;return r}
/* utilisé par la recherche automatique (bibliothèque entière) : ne garde que les résultats vérifiés (titre, artiste et durée concordent) */
async function netLy(t){
  const a=t.a=='Artiste inconnu'?'':t.a,r=await findLy(cleanTitle(t.t),a,t.d||0);
  if(!r.net)throw new Error('net');
  const b=r.find(c=>c.strict);return b?{text:b.text,src:b.src}:null}

/* envoie un texte dans l'éditeur de paroles (l'utilisateur vérifie puis enregistre) */
function deliverLy(id,text,msg,src,dd){
  const top=S.st[S.st.length-1],prev=S.st[S.st.length-2];
  if(prev=='lyedit'&&S.le&&S.le.id==id){S.st.pop();S.le.text=text;S.le.src=src||'';S.le.d=dd||0}
  else{S.le={id,text,src:src||'',orig:'',d:dd||0};if(top=='lsearch'||top=='asr')S.st[S.st.length-1]='lyedit';else S.st.push('lyedit')}
  R();toast(msg,2800)}
function lsOpen(id){const t=TK[id];if(!t)return;
  S.ls={id,t:cleanTitle(t.t)||t.t,a:t.a=='Artiste inconnu'?'':t.a,res:[],busy:0,done:0,err:'',k:0};
  if(S.st[S.st.length-1]!='lsearch')S.st.push('lsearch');R();lsGo()}
async function lsGo(){const L=S.ls;if(!L||L.busy)return;
  if(!navigator.onLine){L.err='Pas de connexion internet';return R()}
  if(!srcOn('lrclib')&&!srcOn('ovh')&&!srcOn('textyl')){L.err='Aucune source en ligne activée : active-en une dans Profil > Paramètres des paroles';return R()}
  L.busy=1;L.err='';L.res=[];L.done=0;const k=++L.k;R();let r=[];
  try{r=await findLy(cleanTitle(L.t)||L.t,L.a.trim(),(TK[L.id]||{}).d||0)}catch(e){}
  if(S.ls!==L||L.k!=k)return;
  L.busy=0;L.done=1;L.res=r;L.err=r.length||r.net?'':'Impossible de joindre les services de paroles pour le moment';R()}
async function lsInfo(){const L=S.ls,t=L&&TK[L.id];if(!t)return;const nt=L.t.trim(),na=L.a.trim();if(!nt)return;
  t.t=nt;if(na)t.a=na;delete t.nly;await putMeta(t);rebuild();R();toast('Titre et artiste mis à jour')}

/* ===== 3. Transcription par IA (Whisper), modèle téléchargé à la demande ===== */
const MD={tiny:{n:'Léger (brouillon)',mb:40},base:{n:'Précis',mb:80},small:{n:'Très précis',mb:275}};
const LG={auto:'Auto',french:'Français',english:'English',swahili:'Swahili',lingala:'Lingala'};
const ASR={w:null,id:null,ph:'idle',p:0,msg:'',last:'',text:'',src:'',ch:[],files:{},model:'',lang:'',pcm:null,next:'',t0:0};
const asrTr=(t)=>{try{localStorage.setItem('melodia-asr-trace',t+' ('+new Date().toLocaleTimeString()+')')}catch(e){}};
const asrBusy=()=>ASR.ph=='dl'||ASR.ph=='dec'||ASR.ph=='run'||ASR.ph=='ref';
const lsj=(k)=>{try{return JSON.parse(localStorage.getItem(k)||'{}')}catch(e){return{}}};
const asrFl=()=>lsj('melodia-asr');
const asrSet=(m)=>{const f=asrFl();f[m]=1;try{localStorage.setItem('melodia-asr',JSON.stringify(f))}catch(e){}};
const asrOpen=()=>S.st[S.st.length-1]=='asr';
function asrUi(){const b=$('#asb'),s=$('#ast'),l=$('#asl');if(b)b.style.setProperty('--p',ASR.p+'%');if(s)s.textContent=ASR.msg;if(l)l.textContent=ASR.last||''}
const asrRefresh=()=>{if(asrOpen())R();else asrUi()};
function asrEnd(ph,msg){try{localStorage.removeItem('melodia-asr-trace')}catch(e){}if(ASR.w){ASR.w.terminate();ASR.w=null}ASR.ph=ph;ASR.msg=msg;ASR.p=ph=='done'?100:0;ASR.pcm=null;asrRefresh()}
function asrFail(msg){asrEnd('err',msg);toast(msg,3200)}
/* audio -> mono 16 kHz (format attendu par Whisper) */
async function pcm16(blob){
  const AC=window.AudioContext||window.webkitAudioContext,buf=await blob.arrayBuffer();let ac;
  try{ac=new AC({sampleRate:16000})}catch(e){ac=new AC()}
  const ab=await ac.decodeAudioData(buf);try{ac.close()}catch(e){}
  const n=ab.length,c0=ab.getChannelData(0);let out=new Float32Array(n);
  if(ab.numberOfChannels>1){const c1=ab.getChannelData(1);for(let i=0;i<n;i++)out[i]=(c0[i]+c1[i])/2}else out.set(c0);
  if(ab.sampleRate!=16000){const oc=new OfflineAudioContext(1,Math.ceil(ab.duration*16000),16000),src=oc.createBufferSource(),mb=oc.createBuffer(1,n,ab.sampleRate);
    mb.copyToChannel(out,0);src.buffer=mb;src.connect(oc.destination);src.start();out=(await oc.startRendering()).getChannelData(0).slice()}
  return out}
function asrWorker(){
  let w;try{w=new Worker('js/asr-worker.js',{type:'module'})}catch(e){return asrFail('Ce navigateur ne peut pas lancer la transcription')}
  ASR.w=w;ASR.ph='dl';ASR.msg='Chargement du modèle…';ASR.p=0;ASR.files={};
  w.onerror=()=>asrFail('Moteur de transcription introuvable : vérifie la connexion et ouvre l’appli depuis son adresse web');
  w.onmessage=e=>asrMsg(e.data);
  w.postMessage({type:'load',model:ASR.model,words:localStorage.getItem('melodia-asr-words')=='1'});asrRefresh()}
function asrMsg(m){
  if(m.type=='prog'){const p=m.p||{};if(!p.file)return;const f=ASR.files[p.file]=ASR.files[p.file]||{l:0,t:0};
    if(p.total)f.t=p.total;if(p.status=='progress')f.l=p.loaded||f.l;if(p.status=='done')f.l=f.t||f.l;
    let l=0,t=0;for(const k in ASR.files){l+=ASR.files[k].l;t+=ASR.files[k].t}
    if(t>1e6){ASR.p=Math.max(ASR.p,Math.min(99,Math.round(l/t*100)));ASR.msg='Téléchargement du modèle… '+ASR.p+' % ('+Math.round(l/1e6)+' / '+Math.round(t/1e6)+' Mo)'}
    asrUi()}
  else if(m.type=='start'){asrTr('segment '+m.i+'/'+m.n+' en cours');ASR.msg='Transcription… segment '+m.i+' / '+m.n;asrUi()}
  else if(m.type=='ready'){asrSet(ASR.model);asrTr('modèle chargé');
    if(ASR.next=='run'){const a=ASR.pcm;ASR.pcm=null;ASR.ph='run';ASR.p=0;ASR.msg='Transcription… 0 %';ASR.t0=Date.now();
      ASR.w.postMessage({type:'run',audio:a,lang:ASR.lang=='auto'?'':ASR.lang},[a.buffer]);asrRefresh()}
    else{asrEnd('idle','Modèle téléchargé ✓');toast('Modèle prêt : tu peux transcrire')}}
  else if(m.type=='seg'){ASR.ch.push(...m.chunks);ASR.p=Math.round(m.i/m.n*100);
    const rest=(Date.now()-ASR.t0)/1000/m.i*(m.n-m.i);
    ASR.msg='Transcription… '+ASR.p+' %'+(m.i<m.n?' · environ '+(rest>90?Math.round(rest/60)+' min':Math.round(rest)+' s')+' restantes':'');
    if(m.chunks.length)ASR.last=m.chunks[m.chunks.length-1].t.trim();asrUi()}
  else if(m.type=='done')asrFinish();
  else if(m.type=='err')asrFail('Erreur de transcription : '+String(m.msg).slice(0,90))}
const stamp=s=>{const c=Math.max(0,Math.round(s*100)),m=Math.floor(c/6000);return'['+String(m).padStart(2,'0')+':'+((c%6000)/100).toFixed(2).padStart(5,'0')+']'};
function splitSeg(s,e,tx){
  if(!(e>s))e=s+Math.min(8,tx.length/12);
  if(tx.length<=64)return[{s,t:tx}];
  let parts=[];(tx.match(/[^,;.!?…]+[,;.!?…]*\s*/g)||[tx]).forEach(p=>{p=p.trim();if(!p)return;if(parts.length&&parts[parts.length-1].length<22)parts[parts.length-1]+=' '+p;else parts.push(p)});
  const fin=[];parts.forEach(p=>{if(p.length<=70)return fin.push(p);const w=p.split(' '),k=Math.ceil(p.length/45),sz=Math.ceil(w.length/k);for(let i=0;i<w.length;i+=sz)fin.push(w.slice(i,i+sz).join(' '))});
  const tot=fin.reduce((a,p)=>a+p.length,0);let cum=0;
  return fin.map(p=>{const o={s:s+(e-s)*cum/tot,t:p};cum+=p.length;return o})}
/* filtre des invention classiques de Whisper : [Music], sous-titres, « merci d'avoir regardé »… */
const JUNK=/amara\.org|sous-?titr|subtitles? by|merci d.avoir regard|thanks? for watching|abonnez-vous|please subscribe|^(thank you|thanks|merci)\W*$/i;
const SFX=/^[\[\(\*♪♫\s]*(music|musique|applause|applaudissements|laughter|rires?|singing|chant|silence|instrumental|blank_audio)[\]\)\*♪♫\s.]*$/i;
function cleanCh(ch){return ch.filter(c=>{const tx=String(c.t||'').replace(/\s+/g,' ').trim();
  if(!tx||/^[\s♪♫.\-–—…,!?]+$/.test(tx))return false;
  return!(JUNK.test(tx)||SFX.test(tx)||/^\[[^\]]*\]$/.test(tx))})}
function buildLrc(ch){
  const L=[],C=cleanCh(ch);let cur=null;
  const flush=()=>{if(cur){L.push({s:cur.s,t:cur.t.trim()});cur=null}};
  C.forEach(c=>{
    if(c.w){/* minutage mot par mot : on regroupe en lignes selon les pauses et la longueur */
      const wd=String(c.t).replace(/\s+/g,' ').trim();if(!wd)return;
      if(cur&&(c.s-cur.e>.9||cur.t.length+wd.length>42||(/[.!?…]$/.test(cur.t)&&cur.t.length>18)||(/,$/.test(cur.t)&&cur.t.length>30)))flush();
      const e=c.e!=null?c.e:c.s+.3;
      if(!cur)cur={s:c.s,e,t:wd};else{cur.t+=' '+wd;cur.e=e}
      return}
    flush();const tx=String(c.t||'').replace(/\s+/g,' ').trim();
    splitSeg(c.s||0,c.e,tx).forEach(x=>L.push(x))});
  flush();
  const out=[];let prev='',rep=0;
  L.forEach(x=>{const k=nz(x.t);if(k==prev){if(++rep>=3)return}else{prev=k;rep=0}out.push(x)});
  return out.map(x=>stamp(x.s)+x.t).join('\n')}

/* ===== Caler un texte officiel sur la transcription IA (le texte vient du site, l'IA ne donne que le minutage) ===== */
const wl=x=>nz(x).replace(/'/g,'').replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(Boolean);
function asrWords(ch){const W=[];
  ch.forEach(c=>{const tx=String(c.t||'').trim();if(!tx)return;const ws=wl(tx);if(!ws.length)return;
    if(c.w){ws.forEach(w=>W.push({w,s:c.s}));return}
    const e=c.e>c.s?c.e:c.s+Math.min(8,ws.length*.4),tot=ws.reduce((a,x)=>a+x.length,0)||1;let cum=0;
    ws.forEach(w=>{W.push({w,s:c.s+(e-c.s)*cum/tot});cum+=w.length})});
  return W}
function alignLy(ref,ch){
  const A=asrWords(cleanCh(ch)),R=[];
  String(ref||'').replace(/\r\n?/g,'\n').split('\n').forEach(l=>{const x=l.replace(/\[[^\]]*\]/g,'').replace(/<[^>]*>/g,'').trim();if(x){const w=wl(x);if(w.length)R.push({t:x,w})}});
  if(A.length<8||R.length<4)return null;
  const T=new Array(R.length).fill(null);let cur=0,hit=0,miss=0;
  R.forEach((r,i)=>{const n=r.w.length,set=new Set(r.w),hi=Math.min(A.length-1,cur+40+miss*40+n*4);let best=-1,bs=0;
    for(let p=cur;p<=hi;p++){let sc=0;for(let k=0;k<n&&p+k<A.length;k++)if(set.has(A[p+k].w))sc++;sc=sc/n-(p-cur)*.002;if(sc>bs){bs=sc;best=p}}
    if(best>=0&&bs>=.4){T[i]=A[best].s;cur=Math.min(A.length-1,best+Math.max(1,Math.round(n*.8)));hit++;miss=0}else miss++});
  const cov=hit/R.length;if(cov<.5)return null;
  /* lignes non trouvées : on répartit entre la ligne connue d'avant et celle d'après */
  let k=0;while(k<R.length&&T[k]==null)k++;
  for(let i=k-1;i>=0;i--)T[i]=Math.max(0,T[i+1]-3);
  let last=k;
  for(let i=k+1;i<R.length;i++){if(T[i]!=null){const a=T[last],b=T[i];for(let j=last+1;j<i;j++)T[j]=a+(b-a)*(j-last)/(i-last);last=i}}
  for(let i=last+1;i<R.length;i++)T[i]=T[i-1]+3;
  for(let i=1;i<R.length;i++)if(T[i]<T[i-1])T[i]=T[i-1]+.1;
  return{text:R.map((r,i)=>stamp(T[i])+r.t).join('\n'),cov}}
async function refText(t){
  const syn=x=>/\[\d+:\d+/.test(x||'');
  let own=t.ly&&!syn(t.ly)?t.ly:'',osrc=t.lys||'Paroles existantes';
  if(S.le&&S.le.id==t.id&&S.le.text&&!syn(S.le.text)){own=S.le.text;osrc=S.le.src||'Paroles saisies'}
  if(own&&!/^IA/.test(osrc))return{text:own,src:osrc};
  if(!navigator.onLine)return null;
  try{const r=await findLy(cleanTitle(t.t),t.a=='Artiste inconnu'?'':t.a,t.d||0),b=r.find(c=>c.ok);return b?{text:b.text,src:b.src}:null}catch(e){return null}}
async function asrFinish(){
  const t=TK[ASR.id];if(ASR.w){ASR.w.terminate();ASR.w=null}
  const raw=buildLrc(ASR.ch);
  if(!raw)return asrFail('Aucune parole détectée : la voix est peut-être couverte par la musique');
  ASR.ph='ref';ASR.p=100;ASR.msg='Recherche des paroles officielles pour caler le minutage…';asrRefresh();
  const id=ASR.id,rf=t?await refText(t):null;
  if(ASR.ph!='ref'||ASR.id!=id)return;
  let txt=raw,src='IA',note=' · transcription brute, non officielle : écoute et corrige';
  if(rf){const al=alignLy(rf.text,ASR.ch);
    if(al){txt=al.text;src='IA + '+rf.src;note=' · texte « '+rf.src+' », minutage par l’IA ('+Math.round(al.cov*100)+' % des lignes calées)'}
    else note=' · paroles officielles trouvées mais impossibles à caler : texte IA brut, non officiel'}
  ASR.text=txt;ASR.src=src;ASR.ph='done';ASR.p=100;ASR.msg=txt.split('\n').length+' lignes'+note;
  asrRefresh();if(!asrOpen())toast('Transcription terminée : ouvre Transcrire pour la voir',3000)}
async function asrGo(){
  const a=S.as,t=a&&TK[a.id];if(!t)return;
  if(asrBusy())return toast('Une transcription est déjà en cours');
  if(!window.Worker)return toast('Transcription indisponible sur ce navigateur');
  Object.assign(ASR,{id:t.id,ph:'dec',p:0,msg:'Lecture de l’audio…',last:'',text:'',src:'',ch:[],files:{},model:a.m,lang:a.l,pcm:null,next:'run'});asrRefresh();asrTr('décodage audio');
  let pcm;try{pcm=await pcm16(await getBlob(t,1))}catch(e){return asrFail('Impossible de lire ce fichier audio sur cet appareil')}
  if(ASR.ph!='dec'||ASR.id!=t.id)return;
  asrTr('audio décodé ('+Math.round(pcm.length/16000)+' s) · chargement du modèle');ASR.pcm=pcm;asrWorker()}
function asrDl(){const a=S.as;if(!a)return;if(asrBusy())return toast('Une opération est déjà en cours');
  Object.assign(ASR,{id:a.id,model:a.m,lang:a.l,next:'dl',text:'',ch:[],last:''});asrWorker()}
async function asrDel(){if(asrBusy())return toast('Arrête d’abord la transcription');
  if(!await askConfirm('Supprimer les modèles de transcription téléchargés ?\n\nIls seront retéléchargés si tu relances une transcription.',{ok:'Supprimer'}))return;
  try{await caches.delete('transformers-cache')}catch(e){}
  try{const c=await caches.open('melodia-fonts');for(const k of await c.keys())if(/jsdelivr/.test(k.url))await c.delete(k)}catch(e){}
  try{localStorage.removeItem('melodia-asr')}catch(e){}toast('Modèles supprimés');R()}

/* ===== vues ===== */
function vLy(k){
  const fld=(id,l,v,ph)=>`<div class="h2" style="color:var(--mu);margin:10px 6px 6px;text-align:left">${l}</div><div class="sbar in" style="height:42px;margin-bottom:0"><input id="${id}" value="${esc(v)}" maxlength="120" placeholder="${ph||''}" autocomplete="off"></div>`;
  if(k=='lsearch'){const L=S.ls,t=TK[L.id];if(!t)return'';
    const chg=L.t.trim()&&(L.t.trim()!=t.t||(L.a.trim()&&L.a.trim()!=t.a));
    const prv=c=>(c.text||'').split(/\r?\n/).map(x=>x.replace(/\[[^\]]*\]/g,'').replace(/<[^>]*>/g,'').trim()).filter(Boolean).slice(0,2).join(' · ');
    return hd(['back','back'],'Chercher les paroles',t.t)
    +fld('lst','TITRE',L.t)+fld('lsa','ARTISTE (si tu le connais)',L.a,'Ex. Neville Kanono')
    +`<div class="ctl" style="justify-content:center;gap:10px;flex-wrap:wrap"><button class="btn pri" data-a="lsgo">${ic('search',14)} Rechercher</button><button class="btn" data-a="asropen" data-i="${L.id}">${ic('mic',14)} Transcrire avec l’IA</button></div>`
    +(chg?`<div class="ctl" style="justify-content:center;margin:0 0 6px"><button class="btn" data-a="lsinfo">${ic('check',14)} Garder ce titre et cet artiste</button></div>`:'')
    +(L.busy?'<div class="empty">Recherche dans plusieurs sources…</div>':L.err?`<div class="empty">${esc(L.err)}</div>`:L.done&&!L.res.length?'<div class="empty">Aucune parole trouvée.<br>Vérifie l’orthographe, ajoute l’artiste, ou transcris la chanson avec l’IA.</div>':'')
    +(L.res.length?`<div class="sec">${L.res.length} résultat${L.res.length>1?'s':''}</div>`+L.res.map((c,j)=>`<div class="tk" data-a="lspick" data-j="${j}"><div class="mi" style="width:34px;color:var(--ac)">${ic(c.sy?'clock':'lyr',18)}</div><div class="tx"><b>${esc(c.t)}</b><span>${esc(c.a||'Artiste inconnu')} · ${c.src}${c.d?' · '+fmt(c.d):''} · <u>${c.strict?'fiable':c.ok?'probable':'à vérifier'}</u></span><span class="pv">${esc(prv(c))}</span></div><em>${c.sy?'Synchro':'Texte'}</em></div>`).join(''):'')
    +'<div class="hint">Le titre et l’artiste sont envoyés à '+[srcOn('lrclib')?'lrclib.net':'',srcOn('ovh')?'lyrics.ovh':'',srcOn('textyl')?'textyl.co':''].filter(Boolean).join(' et ')+'. Touche un résultat pour le voir et le corriger avant de l’enregistrer.</div>'}
  const a=S.as,t=TK[a.id];if(!t)return'';
  const fl=asrFl(),ok=!!fl[a.m],mine=ASR.id==a.id,ph=mine?ASR.ph:'idle',busy=asrBusy(),other=busy&&!mine,M=MD[a.m];
  const chips=(ac,o,cu,lab)=>Object.keys(o).map(x=>`<button class="chip${cu==x?' sel':''}" data-a="${ac}" data-m="${x}">${lab(x)}</button>`).join('');
  let btn;
  if(other)btn='<div class="hint">Une autre transcription est en cours.</div>';
  else if(ph=='dec'||ph=='dl'||ph=='run'||ph=='ref')btn=`<button class="btn" data-a="asrstop">${ic('x',14)} Arrêter</button>`;
  else if(ph=='done')btn=`<button class="btn pri" data-a="asrview">${ic('pen',14)} Voir et corriger</button><button class="btn" data-a="asrgo">Refaire</button>`;
  else btn=ok?`<button class="btn pri" data-a="asrgo">${ic('mic',14)} Transcrire ce titre</button>`:`<button class="btn pri" data-a="asrdl">${ic('dlic',14)} Télécharger le modèle (~${M.mb} Mo)</button>`;
  const msg=mine&&ph!='idle'?ASR.msg:ok?'Modèle déjà téléchargé ✓ — fonctionne hors ligne':'Pas encore téléchargé : ~'+M.mb+' Mo, une seule fois';
  return hd(['back','back'],'Transcription IA',t.t)
  +`<div class="hint" style="margin-top:0">L’IA écoute la chanson et écrit les paroles avec leur minutage. Si des paroles officielles existent (déjà enregistrées ou en ligne), c’est leur texte qui est utilisé et l’IA ne sert qu’à le caler dans le temps. Tout se passe sur ton appareil : la musique n’est envoyée nulle part.</div>`
  +`<div class="sec">Modèle</div><div class="chips">${chips('asrm',MD,a.m,x=>MD[x].n+' · ~'+MD[x].mb+' Mo'+(fl[x]?' ✓':''))}</div>`
  +`<div class="sec">Langue</div><div class="chips">${chips('asrl',LG,a.l,x=>LG[x])}</div>`+(a.l=='auto'?'<div class="hint">Conseil : choisis la langue de la chanson. La détection automatique se trompe souvent quand il y a de la musique.</div>':'')
  +`<div class="pgb" id="asb" style="--p:${mine&&ph!='idle'?ASR.p:0}%;margin-top:18px"></div><div class="hint" id="ast" style="text-align:center">${esc(msg)}</div><div class="hint" id="asl" style="text-align:center;font-style:italic">${esc(mine&&ph=='run'?ASR.last:'')}</div>`
  +`<div class="ctl" style="justify-content:center;gap:10px;flex-wrap:wrap">${btn}</div>`
  +(Object.keys(fl).length&&!busy?`<div class="ctl" style="justify-content:center;margin-top:0"><button class="btn" data-a="asrdel">${ic('trash',14)} Supprimer les modèles</button></div>`:'')
  +'<div class="hint">Garde l’appli ouverte pendant le traitement. Une chanson de plusieurs minutes peut prendre un moment sur téléphone : « Léger » donne souvent du texte faux : préfère « Précis » ou « Très précis ». La précision baisse quand la musique couvre la voix, et reste approximative en lingala ou en swahili : corrige ensuite le texte.</div>'}

/* ===== actions ===== */
const LA={
  lsgo:()=>lsGo(),
  lspick:b=>{const c=S.ls&&S.ls.res[+b.dataset.j];if(c)deliverLy(S.ls.id,c.text,c.strict||c.ok?'Paroles trouvées ('+c.src+') : vérifie puis enregistre':'Correspondance incertaine ('+c.src+') : écoute et vérifie bien',c.src,c.d)},
  lsinfo:()=>lsInfo(),
  asropen:b=>{const id=+b.dataset.i;if(!TK[id])return;const p=lsj('melodia-asr-pref');S.as={id,m:MD[p.m]?p.m:'base',l:LG[p.l]?p.l:'auto'};if(S.st[S.st.length-1]!='asr')S.st.push('asr');R()},
  asrm:b=>{if(asrBusy())return;S.as.m=b.dataset.m;try{localStorage.setItem('melodia-asr-pref',JSON.stringify({m:S.as.m,l:S.as.l}))}catch(e){}R()},
  asrl:b=>{if(asrBusy())return;S.as.l=b.dataset.m;try{localStorage.setItem('melodia-asr-pref',JSON.stringify({m:S.as.m,l:S.as.l}))}catch(e){}R()},
  asrdl:()=>asrDl(),asrgo:()=>asrGo(),
  asrstop:()=>{if(asrBusy())asrEnd('idle','Arrêtée')},
  asrview:()=>{if(ASR.text&&S.as)deliverLy(S.as.id,ASR.text,ASR.src=='IA'?'Transcription IA brute : écoute et corrige avant d’enregistrer':'Texte officiel calé par l’IA : vérifie puis enregistre',ASR.src)},
  asrdel:()=>asrDel(),
  cleanall:async()=>{const l=tl().filter(t=>{const c=cleanTitle(t.t);return c&&c!=t.t});if(!l.length)return toast('Aucun titre à nettoyer');
    const x=l.slice(0,3).map(t=>'« '+t.t+' » → « '+cleanTitle(t.t)+' »').join('\n');
    if(!await askConfirm('Nettoyer '+l.length+' titre(s) ?\n\n'+x+(l.length>3?'\n…':''),{ok:'Nettoyer'}))return;
    for(const t of l){t.t=cleanTitle(t.t);delete t.nly;await putMeta(t)}rebuild();R();toast(l.length+' titre(s) nettoyé(s)')}
};
document.addEventListener('input',e=>{const t=e.target;if(!S.ls)return;if(t.id=='lst')S.ls.t=t.value;else if(t.id=='lsa')S.ls.a=t.value});
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&(e.target.id=='lst'||e.target.id=='lsa')){e.target.blur();lsGo()}});

/* ===== Source des paroles (badge affiché sous le titre) ===== */
function lyBadge(t){if(!t||!t.ly)return'';const x=t.lys||'';let m,c='';
  if(x=='IA'){m='Transcrit par IA · non officiel, peut contenir des erreurs';c=' w'}
  else if(/^IA \+ /.test(x))m='Texte : '+x.slice(5)+' · minutage par IA';
  else if(x=='Manuel')m='Paroles saisies à la main';
  else if(x=='Fichier')m='Paroles lues dans le fichier audio ou .lrc';
  else if(x)m='Source : '+x;
  else m='Source des paroles inconnue';
  const df=t.lyd&&t.d?Math.abs(t.lyd-t.d):0;
  if(df>8){m+=' · ⚠ paroles d’une version de '+fmt(t.lyd)+' (ton fichier : '+fmt(t.d)+') : le minutage peut être décalé, ajuste-le avec − / +';c=' w'}
  return`<div class="lsrc${c}">${esc(m)}</div>`}
const lyOff=t=>{const o=t.lo||0;return(o>0?'+':'')+o.toFixed(1)+' s'};
const lySenseBtn=()=>`<div class="ctl" style="justify-content:center;margin:0 0 6px"><button class="btn" style="padding:7px 14px;font-size:11px" data-a="lysense">Phrases par sens : ${senseOn()?'activé':'désactivé'}</button></div>`;
const lyAdj=t=>`<div class="ctl" style="justify-content:center;gap:10px;margin:2px 0 6px"><span style="font-size:10px;color:var(--mu)">Décalage</span><button class="rb" style="width:32px;height:32px" data-a="lyoff" data-d="-0.5">−</button><b id="lyo" style="font-size:11px;min-width:46px;text-align:center">${lyOff(t)}</b><button class="rb" style="width:32px;height:32px" data-a="lyoff" data-d="0.5">+</button><button class="btn" style="padding:7px 12px" data-a="lyoff" data-d="0">0</button></div>`;

/* ===== Paramètres des paroles : taille du texte, sources en ligne, titres sans paroles ===== */
const srcOn=k=>!S.sl||S.sl[k]!==0;
const LZ=[{n:'Petit',k:.85},{n:'Normal',k:1},{n:'Grand',k:1.3}];
function lyApply(){document.documentElement.style.setProperty('--lyk',(LZ[S.lz]||LZ[1]).k)}
lyApply();
function vLyset(){
  const all=tl().sort(byT),no=all.filter(t=>!t.ly),ia=all.filter(t=>t.ly&&t.lys=='IA');
  const chip=(a,m,cu,l)=>`<button class="chip${cu==m?' sel':''}" data-a="${a}" data-m="${m}">${l}</button>`;
  const sw=(k,l)=>`<div class="set" data-a="lysrc" data-m="${k}"><span>${l}</span><div class="tg${srcOn(k)?' on':''}"></div></div>`;
  const bt=(a,i,ic_,tt)=>`<button class="rb" title="${tt}" data-a="${a}" data-i="${i}" style="width:34px;height:34px;margin-left:6px">${ic(ic_,14)}</button>`;
  const row=(t,st)=>`<div class="tk" style="cursor:default">${cov(t.id,'width:40px;height:40px',12)}<div class="tx"><b>${esc(t.t)}</b><span>${esc(t.a)} · ${st}</span></div>${bt('lynet',t.id,'cloud','Chercher en ligne')}${bt('asropen',t.id,'mic','Transcrire avec l’IA')}${bt('lyedit',t.id,'pen','Coller / modifier')}</div>`;
  const lst=(l,f)=>l.slice(0,80).map(f).join('')+(l.length>80?`<div class="hint" style="text-align:center">+ ${l.length-80} autres titres</div>`:'');
  return hd(['back','back'],'Paramètres des paroles','')
  +`<div class="sec">Taille du texte</div><div class="chips">${LZ.map((x,j)=>chip('lyz',j,S.lz,x.n)).join('')}</div>`
  +`<div class="ln on" style="opacity:1;color:var(--tx);margin:14px 8px 4px;transform:none">Aperçu des paroles</div>`
  +`<div class="sec">Sources en ligne</div>${sw('lrclib','LRCLIB (paroles synchronisées)')}${sw('ovh','Lyrics.ovh (texte seul)')}${sw('textyl','Textyl (synchronisées, non officielle)')}${tg('lyauto',S.al,'lyr','Paroles automatiques en ligne')}`
  +`<div class="hint">Quand tu cherches des paroles, le titre et l’artiste sont envoyés aux sources activées. Désactive-les toutes pour ne jamais rien envoyer : tu pourras toujours coller les paroles ou utiliser l’IA, qui fonctionne sur ton appareil.</div>`
  +`<div class="sec">Titres sans paroles (${no.length})</div>`
  +(no.length?tg('lyall',0,'cloud','Chercher tout en ligne',no.length+' titre'+(no.length>1?'s':''))+`<div class="hint">Pour chaque titre : <b>nuage</b> = chercher en ligne, <b>micro</b> = transcrire avec l’IA, <b>crayon</b> = coller ou importer les paroles.</div>`+lst(no,t=>row(t,t.nly?'introuvable en ligne':'pas encore cherchée')):'<div class="empty">Tous tes titres ont des paroles.</div>')
  +(ia.length?`<div class="sec">À vérifier : transcrites par l’IA (${ia.length})</div><div class="hint">Ces paroles viennent de l’écoute de l’IA, pas d’un texte officiel : relis-les ou cherche une version officielle.</div>`+lst(ia,t=>row(t,'non officielles')):'')}
LA.lyz=b=>{S.lz=+b.dataset.m;lyApply();save();R()};
LA.lysrc=b=>{const k=b.dataset.m;if(!S.sl)S.sl={lrclib:1,ovh:1};S.sl[k]=srcOn(k)?0:1;save();R()};

/* pastille « Paroles en cours… » au-dessus de la carte des paroles */
function lyPill(p){return`<div class="lyp${S.play&&p.sy?' pl':''}"><span class="lyb"><i></i><i></i><i></i></span>${p.sy?(S.play?'Paroles en cours…':'En pause'):'Paroles'}</div>`}

/* trace de plantage : si la page a été tuée pendant une transcription, on dit à quelle étape */
try{const _t=localStorage.getItem('melodia-asr-trace');if(_t){localStorage.removeItem('melodia-asr-trace');setTimeout(()=>toast('La dernière transcription s’est arrêtée brutalement à : '+_t,8000),1800)}}catch(e){}
