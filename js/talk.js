/* Radios et podcasts (pas les chansons) : parole rapide.
   1. Les blocs transcrits sont découpés en phrases courtes (une ligne = une phrase).
   2. Le défilement automatique s'arrête quand on remonte relire ; bouton « Revenir au direct ».
   3. Transcription IA aussi pour les podcasts (quand le serveur laisse l'appli capter le son).
   4. Podcasts : vitesse de lecture 0,75× à 2× et boutons −15 s / +30 s. */
const isPod=t=>!!(t&&((t._net&&t.sr=='Podcast'&&!t.live)||t.pod));
const ppId=t=>(t&&(t.pv||t.pu))||'';

/* ---- 1. phrases courtes ---- */
function lcSplit(tx){tx=String(tx||'').replace(/\s+/g,' ').trim();if(!tx)return[];
 const cjk=/[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(tx),MAX=cjk?34:90,MIN=cjk?6:22,J=cjk?'':' ';
 let a=tx.split(/(?<=[.!?…؟])\s+|(?<=[。！？])\s*/u).map(x=>x.trim()).filter(Boolean),m=[];
 for(let i=0;i<a.length;i++){let s=a[i];while(s.length<MIN&&i<a.length-1){s+=J+a[++i]}m.push(s)}
 if(m.length>1&&m[m.length-1].length<MIN){const l=m.pop();m[m.length-1]+=J+l}
 const out=[];
 m.forEach(s=>{if(s.length<=MAX*1.4)return out.push(s);
  let parts=s.split(/(?<=[,;:，、；：])\s*/u).filter(Boolean);
  if(parts.length<2)parts=cjk?s.match(new RegExp('.{1,'+MAX+'}','gu')):s.split(' ');
  let c='';parts.forEach(p=>{if(c&&(c+J+p).length>MAX){out.push(c);c=p}else c=c?c+J+p:p});if(c)out.push(c)});
 return out}
function lcLine(tx){lcSplit(tx).forEach(lcAdd)}

/* ---- 2. défilement : on ne tire plus l'écran vers le bas si on relit ---- */
function lcBk(show){const v=$('#lcv'),box=v&&v.parentElement;let b=$('#lcbk');
 if(show&&!b&&box){b=document.createElement('button');b.id='lcbk';b.className='lcbk';b.dataset.a='lcbk';b.textContent='↓ Revenir au direct';box.appendChild(b)}
 else if(!show&&b)b.remove()}
document.addEventListener('scroll',e=>{const v=e.target;if(!v||v.id!='lcv')return;
 const near=v.scrollHeight-v.scrollTop-v.clientHeight<140;LC.stick=near;lcBk(!near)},true);
Object.assign(LA,{lcbk:()=>{LC.stick=true;lcBk(false);const v=$('#lcv');if(v)v.scrollTo({top:v.scrollHeight,behavior:'smooth'})}});

/* ---- 3. écran de transcription d'un podcast ---- */
function vPodTr(t){
 return hd(['back','back'],t.t,t.a)
 +`<div class="chips" style="justify-content:center;margin:0 0 8px"><button class="chip${BIL?' sel':''}" data-a="bilt">Traduction · ${esc(lgName(TLG))}</button><button class="chip" data-a="bill">▾</button></div>`
 +vCap(t)+`<div class="lyc">${ctls(t)}</div>`}
/* la transcription s'arrête quand on change de titre */
setInterval(()=>{const t=cur();
 if(LC.tid!=null&&(LC.ph=='run'||LC.ph=='dl')&&(!t||t.id!=LC.tid)){lcStop();LC.ph='idle';LC.lines=[];LC.tr={};LC.tid=null;if(S.st[S.st.length-1]=='lyr')R()}},1000);

/* ---- 4. vitesse des podcasts ---- */
const POD={rate:1,on:0,R:[.75,1,1.25,1.5,1.75,2]};
try{const r=+localStorage.getItem('melodia-podrate');if(POD.R.includes(r))POD.rate=r}catch(e){}
const podTxt=r=>String(r).replace('.',',')+'×';
const podBar=()=>`<div class="podr"><button class="chip" data-a="podskip" data-d="-15">⟲ 15 s</button><button class="chip${POD.rate!=1?' sel':''}" data-a="podrate">Vitesse ${podTxt(POD.rate)}</button><button class="chip" data-a="podskip" data-d="30">30 s ⟳</button></div>`;
function podApply(){const t=cur();
 if(isPod(t)){try{au.preservesPitch=true;au.mozPreservesPitch=true;au.webkitPreservesPitch=true}catch(e){}
  if(Math.abs((au.playbackRate||1)-POD.rate)>.001)au.playbackRate=POD.rate;POD.on=1}
 else if(POD.on){POD.on=0;try{au.playbackRate=(typeof AB!='undefined'&&AB.rate)||1}catch(e){}}}
setInterval(podApply,600);
Object.assign(LA,{
 podrate:()=>{const i=POD.R.indexOf(POD.rate);POD.rate=POD.R[(i+1)%POD.R.length];try{localStorage.setItem('melodia-podrate',String(POD.rate))}catch(e){}podApply();R()},
 podskip:b=>{const d=+b.dataset.d||0;try{au.currentTime=Math.max(0,Math.min((au.duration||1e9)-1,au.currentTime+d))}catch(e){}}});

/* ---- 5. podcasts : reprendre là où on s'est arrêté ---- */
const PP={};try{Object.assign(PP,JSON.parse(localStorage.getItem('melodia-podpos')||'{}'))}catch(e){}
const ppK=u=>String(u||'').slice(0,300),ppGet=u=>{const p=PP[ppK(u)];return p&&p[0]>10&&p[1]-p[0]>30?p:null};
function ppSave(){try{const k=Object.keys(PP);if(k.length>60)k.sort((a,b)=>PP[a][2]-PP[b][2]).slice(0,k.length-60).forEach(x=>delete PP[x]);localStorage.setItem('melodia-podpos',JSON.stringify(PP))}catch(e){}}
let PR={id:null,pos:0};
setInterval(()=>{const t=cur();if(!isPod(t)||!ppId(t))return;
 if(PR.id!==t.id){PR.id=t.id;const p=ppGet(ppId(t));PR.pos=p?p[0]:0}
 if(PR.pos&&typeof lid!='undefined'&&lid==t.id&&au.readyState>=1&&isFinite(au.duration)){
  if(au.currentTime<8){au.currentTime=Math.max(0,PR.pos-3);toast('Reprise à '+rrMS(PR.pos),2500)}PR.pos=0}
 else if(!PR.pos&&S.play&&isFinite(au.duration)&&au.duration>60&&au.currentTime>3){
  const d=Math.floor(au.duration),c=Math.floor(au.currentTime);
  if(d-c<20)delete PP[ppK(ppId(t))];else PP[ppK(ppId(t))]=[c,d,Date.now()];ppSave()}},4000);
document.addEventListener('visibilitychange',()=>{if(document.hidden){const t=cur();if(isPod(t)&&ppId(t)&&!PR.pos&&isFinite(au.duration)&&au.currentTime>3&&au.duration-au.currentTime>=20){PP[ppK(ppId(t))]=[Math.floor(au.currentTime),Math.floor(au.duration),Date.now()];ppSave()}}});

/* ---- 6. podcasts : télécharger un épisode pour l'écouter hors ligne ---- */
const PDL={};/* id d'épisode → pourcentage (0-100) pendant le téléchargement */
const podLocal=r=>{try{return tl().find(x=>x.src==r.id&&x.pod)}catch(e){return null}};
async function podGrab(u,on){const ac=new AbortController();let last=Date.now();const sv=setInterval(()=>{if(Date.now()-last>45000)ac.abort()},5000);
 try{const x=await fetch(u,{signal:ac.signal});if(!x.ok)throw 0;const tot=+x.headers.get('content-length')||0,rd=x.body&&x.body.getReader();
  if(tot){try{const e=await navigator.storage.estimate();if(e&&e.quota&&e.quota-e.usage<tot*1.15)throw{name:'QuotaExceededError'}}catch(e){if(e&&e.name=='QuotaExceededError')throw e}}
  on&&on(0,tot);let b;
  if(!rd)b=await x.blob();else{const ch=[];let n=0;for(;;){const o=await rd.read();if(o.done)break;ch.push(o.value);n+=o.value.length;last=Date.now();on&&on(n,tot)}b=new Blob(ch,{type:x.headers.get('content-type')||'audio/mpeg'})}
  if(b.size<20000||/html|json|text/.test(b.type))throw 0;return b}finally{clearInterval(sv)}}
function podDlPaint(id){const e=document.querySelector('[data-a="pcdl"][data-k="'+id+'"]');if(e)e.innerHTML=podDlIc(id)}
const podDlIc=id=>{const r=PC.eps.find(x=>x.id==id);if(r&&podLocal(r))return ic('check',16);return PDL[id]!=null?'<span style="font-size:10px;font-weight:700">'+PDL[id]+' %</span>':ic('imp',16)};
async function podDl(r){if(!r||!r.pv)return;if(podLocal(r))return toast('Épisode déjà téléchargé');if(PDL[r.id]!=null)return;
 PDL[r.id]=0;podDlPaint(r.id);toast('Téléchargement de l’épisode…',2500);let last=0,sz=0;
 try{const b=await podGrab(r.pv,(n,tot)=>{sz=tot;const p=tot?Math.min(99,Math.floor(n/tot*100)):Math.min(99,Math.floor(n/1e6));if(p!=last){last=p;PDL[r.id]=p;podDlPaint(r.id)}});
  const ex=((b.type.match(/audio\/(?:x-)?(mpeg|mp3|ogg|wav|flac|mp4|aac|webm)/)||[])[1]||(r.pv.match(/\.(mp3|ogg|wav|flac|m4a|aac|opus)(?:\?|$)/i)||[])[1]||'mp3').replace('mpeg','mp3').replace('mp4','m4a');
  const m={id:NID++,fn:r.t+'.'+ex,sz:b.size,t:r.t,a:r.a||'Podcast',al:(PC.show&&PC.show.n)||'Podcast',g:'',tn:0,d:r.d||0,at:Date.now(),src:r.id,lic:'Podcast',pod:1,pu:r.pv};
  try{if(r.img){const ib=await(await fetch(r.img)).blob();if(/^image\//.test(ib.type))m.cvb=ib}}catch(e){}
  await putAudio(m.id,b);await putMeta(m);if(m.cvb)m.cv=URL.createObjectURL(m.cvb);TK[m.id]=m;rebuild();
  delete PDL[r.id];podDlPaint(r.id);toast('Épisode téléchargé : écoutable sans connexion',3200)}
 catch(e){delete PDL[r.id];podDlPaint(r.id);
  if(e&&e.name=='QuotaExceededError')toast('Espace de stockage insuffisant',3500);
  else toast('Téléchargement impossible : le site du podcast bloque l’accès direct, ou la connexion a été coupée.',4500)}}
Object.assign(LA,{pcdl:b=>{const r=PC.eps.find(x=>x.id==b.dataset.k);podDl(r)}});
/* un épisode téléchargé est lu depuis le téléphone, sans internet */
{const o=pcPlay;pcPlay=function(i){const r=PC.eps[i],L=r&&podLocal(r);
 if(L){const c=cur();if(c&&c.id==L.id){S.st.push('player');return R()}S.q=[L.id];S.qi=0;S.qn=(PC.show&&PC.show.n)||'Podcast';save();load();S.st.push('player');return R()}
 return o(i)}}
