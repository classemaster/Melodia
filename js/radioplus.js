/* Radios+ : enregistrements programmés, podcasts (annuaire iTunes), traduction de la transcription des radios en direct */
/* ===== 1. Traduction de la transcription IA ===== */
LC.tr={};
const lcTrH=x=>LC.tr[x]?`<small class="tr2"><span class="trwd">${twH(LC.tr[x])}</span>${romH(LC.tr[x])}</small>`:'';
function lcTrPaint(tx){const v=$('#lcv');if(!v)return;[...v.children].forEach(c=>{if(c.dataset&&c.dataset.t===tx&&!c.querySelector('.tr2')&&LC.tr[tx])c.insertAdjacentHTML('beforeend',lcTrH(tx))});lcScroll()}
function lcTr(tx){if(!BIL||(!navigator.onLine&&!tmAny())||LC.tr[tx]!=null)return;
 trans(tx,TLG,typeof SLG!='undefined'&&SLG?SLG:'auto').then(r=>{if(r&&r.sl)LC.sl=r.sl.split('-')[0];if(r&&r.tr&&nz(r.tr)!=nz(tx)){LC.tr[tx]=r.tr;lcTrPaint(tx)}}).catch(()=>{})}
{const o=LA.bilt;LA.bilt=()=>{const t=cur();if(t&&(t.live||isPod(t))&&!t.ly){BIL=!BIL;try{localStorage.setItem(BIL_KEY,BIL?'1':'0')}catch(e){}if(BIL)LC.lines.slice(-20).forEach(lcTr);R()}else o()}}
/* ===== 2. Enregistrements programmés (l'appli doit rester ouverte) ===== */
let SC=[];try{SC=JSON.parse(localStorage.getItem('melodia-sched')||'[]').filter(x=>x&&x.id)}catch(e){}
const SCF={rid:'',days:[],tm:'07:00',dur:15},scSave=()=>{try{localStorage.setItem('melodia-sched',JSON.stringify(SC))}catch(e){}},DJN=['dim','lun','mar','mer','jeu','ven','sam'];let SCA=null;
const scDays=x=>!x.days.length?'une fois':x.days.length==7?'tous les jours':x.days.map(d=>DJN[d]).join(' ');
function vSched(){
 const fav=RF.length?RF.map(r=>`<button class="chip${SCF.rid==r.id?' sel':''}" data-a="scr" data-k="${esc(r.id)}">${esc(r.t)}</button>`).join(''):'<div class="empty">Ajoute d’abord une radio en favori (♥).</div>';
 const rows=SC.map(x=>{const r=RF.find(f=>f.id==x.rid);return `<div class="tk" style="cursor:default"><div class="tx"><b>${esc(r?r.t:x.name)}</b><span>${x.tm} · ${x.dur} min · ${scDays(x)}</span></div><button class="rb" data-a="scdel" data-k="${x.id}" style="width:34px;height:34px">${ic('trash',14)}</button></div>`}).join('');
 return `<div class="sec">Enregistrements programmés</div><div class="hint">Melodia doit être ouverte (même écran éteint) à l’heure choisie : une appli installée ne peut pas se réveiller seule.</div>`
 +(rows||'<div class="empty">Aucun enregistrement programmé.</div>')
 +`<div class="sec">Nouveau</div><div class="chips">${fav}</div>`
 +`<div class="chips">${DJN.map((d,i)=>`<button class="chip${SCF.days.includes(i)?' sel':''}" data-a="scd" data-k="${i}">${d}</button>`).join('')}</div><div class="hint">Aucun jour choisi : une seule fois, à la prochaine occurrence de l’heure.</div>`
 +`<div class="set"><span>Heure de début</span><input type="time" id="sct" value="${SCF.tm}" style="background:none;border:0;color:inherit;font:inherit"></div>`
 +`<div class="chips">${[5,10,15,20].map(v=>`<button class="chip${SCF.dur==v?' sel':''}" data-a="scl" data-k="${v}">${v} min</button>`).join('')}</div>`
 +`<div class="chips" style="justify-content:center"><button class="chip sel" data-a="scadd">Programmer</button></div>`}
{const o=vRec;vRec=function(){return o().replace('<div class="sec">Mémoire des derniers',vSched()+'<div class="sec">Mémoire des derniers')}}
function scRun(x){const r=RF.find(f=>f.id==x.rid);if(!r)return toast('Radio programmée introuvable',3000);
 const t=netTrack(r);S.q=[t.id];S.qi=0;S.qn='Radios favorites';for(const k in TK)if(TK[k]._net&&!S.q.includes(+k))delete TK[k];save();load();
 let n=0;const w=setInterval(()=>{n++;if(!S.play&&n==2)toggle();const c=cur();
  if(S.play&&c&&c.id==t.id&&n>=4){clearInterval(w);if(!RR.rec&&!RR.mic)rrToggle();SCA={end:Date.now()+x.dur*60e3}}
  else if(n>25){clearInterval(w);toast('Enregistrement programmé impossible : lecture bloquée',4000)}},1000)}
setInterval(()=>{const now=new Date(),key=now.toDateString(),mn=now.getHours()*60+now.getMinutes();
 if(SCA&&Date.now()>=SCA.end){SCA=null;if(RR.rec)rrFinish();else if(RR.mic)micFinish();if(S.play)toggle()}
 SC.slice().forEach(x=>{const [h,m]=x.tm.split(':').map(Number),d=mn-(h*60+m);
  if(d>=0&&d<=2&&x.last!=key&&(!x.days.length||x.days.includes(now.getDay()))&&!SCA){x.last=key;if(!x.days.length)SC=SC.filter(y=>y!==x);scSave();scRun(x)}})},15000);
document.addEventListener('input',e=>{if(e.target.id=='sct')SCF.tm=e.target.value||'07:00'});
Object.assign(LA,{scr:b=>{SCF.rid=b.dataset.k;R()},scd:b=>{const d=+b.dataset.k,i=SCF.days.indexOf(d);i<0?SCF.days.push(d):SCF.days.splice(i,1);R()},scl:b=>{SCF.dur=+b.dataset.k;R()},
 scadd:()=>{const r=RF.find(f=>f.id==SCF.rid);if(!r)return toast('Choisis une radio favorite');SC.push({id:Date.now(),rid:r.id,name:r.t,days:SCF.days.slice(),tm:SCF.tm,dur:SCF.dur});scSave();toast('Programmé : '+r.t+' à '+SCF.tm,3000);R()},
 scdel:b=>{SC=SC.filter(x=>x.id!=b.dataset.k);scSave();R()}});
/* ===== 3. Podcasts (annuaire iTunes, écoute en streaming) ===== */
const PC={q:'',res:[],sug:[],sb:0,si:0,show:null,eps:[],busy:0,err:''},PCAT=[['actualités','Actualités'],['religion','Religion'],['musique','Musique'],['histoire','Histoire'],['éducation','Éducation'],['afrique','Afrique'],['sport','Sport']];let PS=[];try{PS=JSON.parse(localStorage.getItem('melodia-pod')||'[]').filter(x=>x&&x.id)}catch(e){}
const psSave=()=>{try{localStorage.setItem('melodia-pod',JSON.stringify(PS))}catch(e){}},IT='https://itunes.apple.com/';
async function pcSearch(){if(!PC.q.trim())return;if(!navigator.onLine){PC.err='Pas de connexion internet';return R()}PC.busy=1;PC.err='';R();
 try{const r=await J(IT+'search?media=podcast&entity=podcast&limit=25&term='+encodeURIComponent(PC.q.trim()));PC.res=(r.results||[]).map(pcMap);if(!PC.res.length)PC.err='Aucun podcast trouvé'}
 catch(e){PC.err='Recherche impossible (service injoignable)'}PC.busy=0;R()}
async function pcOpen(p){PC.show=p;PC.eps=[];PC.err='';PC.busy=1;R();
 try{const r=await J(IT+'lookup?id='+p.id+'&entity=podcastEpisode&limit=40');PC.eps=(r.results||[]).filter(x=>x.episodeUrl).map(x=>({sr:'Podcast',id:'p'+x.trackId,t:x.trackName,a:p.n,img:p.img,pv:x.episodeUrl,d:Math.round((x.trackTimeMillis||0)/1000),dl:'',lic:'Podcast · écoute seulement',dt:x.releaseDate}));if(!PC.eps.length)PC.err='Aucun épisode lisible'}
 catch(e){PC.err='Épisodes injoignables'}PC.busy=0;R()}
function pcPlay(i){const r=PC.eps[i];if(!r)return;const t=netTrack(r),c=cur();if(c&&c.id==t.id){S.st.push('player');return R()}
 const ids=PC.eps.map(x=>netTrack(x).id);S.q=ids;S.qi=i;S.qn=PC.show.n;for(const k in TK)if(TK[k]._net&&!S.q.includes(+k))delete TK[k];save();load();S.st.push('player');R()}
const pcMap=x=>({id:String(x.collectionId),n:x.collectionName,a:x.artistName,img:(x.artworkUrl600||x.artworkUrl100||'').replace('http:','https:')});
async function pcSug(){if(!navigator.onLine)return;PC.sb=1;
 try{const L=await Promise.all(['afrique actualités','religion foi','histoire culture','musique','éducation'].map(t=>J(IT+'search?media=podcast&entity=podcast&limit=5&country=FR&term='+encodeURIComponent(t)).catch(()=>({results:[]}))));
  const seen=new Set();PC.sug=[];for(let k=0;k<5;k++)L.forEach(r=>{const x=(r.results||[])[k];if(x&&!seen.has(String(x.collectionId))){seen.add(String(x.collectionId));PC.sug.push(pcMap(x))}})}catch(e){}
 PC.sb=0;if(S.st.length==0||true)R()}
const pcRow=(p,i,a,src)=>`<div class="tk" data-a="${a}" data-i="${i}">${cov(p.img||PH,'width:44px;height:44px',14)}<div class="tx"><b>${esc(p.n)}</b><span>${esc(p.a||'')}</span></div><button class="mi" data-a="pcfol" data-s="${src}" data-i="${i}">${ic('heart',16,PS.some(x=>x.id==p.id))}</button></div>`;
function vPod(){const hdr=hd(['home','back'],'Radios','Podcasts')+`<div class="chips" style="margin:8px 16px 0"><button class="chip" data-a="rfmode" data-k="0">Toutes</button><button class="chip" data-a="rfmode" data-k="1">♥ Favoris (${RF.length})</button><button class="chip sel" data-a="rfmode" data-k="2">Podcasts</button></div>`;
 if(PC.show){const sub=PS.some(x=>x.id==PC.show.id);
  return hdr+`<div class="chips" style="margin:8px 16px"><button class="chip" data-a="pcback">← Retour</button><button class="chip${sub?' sel':''}" data-a="pcsub">${sub?'♥ Suivi':'♡ Suivre'}</button></div><div class="sec">${esc(PC.show.n)}</div>`+(PC.busy?'<div class="empty">Chargement…</div>':'')+(PC.err?`<div class="empty">${esc(PC.err)}</div>`:'')
  +PC.eps.map((r,i)=>{const c=cur(),nt=NETID[r.id],isc=!!(c&&nt&&c.id==nt),pl=isc&&S.play;return `<div class="tk${isc?' act':''}" data-a="pcplay" data-i="${i}">${cov(r.img||PH,'width:44px;height:44px',14)}<div class="tx"><b>${esc(r.t)}</b><span>${r.dt?new Date(r.dt).toLocaleDateString('fr-FR'):''}${r.d?' · '+rrMS(r.d):''}${(()=>{const q=ppGet(r.pv);return q?' · reprise à '+rrMS(q[0]):''})()}</span></div><button class=\"mi\" data-a=\"pcdl\" data-k=\"${esc(r.id)}\" aria-label=\"Télécharger l’épisode\">${podDlIc(r.id)}</button>${ic(pl?'pause':'play',16,!pl)}</div>`}).join('')}
 if(!PC.si){PC.si=1;setTimeout(pcSug,0)}
 return hdr+`<div style="height:14px"></div><div class="sbar in">${ic('search')}<input id="pcq" placeholder="Chercher un podcast" value="${esc(PC.q)}" autocomplete="off" enterkeyhint="search"></div><div class="chips" style="margin:10px 16px 0"><button class="chip sel" data-a="pcgo">${PC.busy?'Recherche…':'Chercher'}</button></div><div class="chips" style="margin:10px 16px 4px;flex-wrap:wrap">${PCAT.map(c=>`<button class="chip" data-a="pccat" data-k="${esc(c[0])}">${c[1]}</button>`).join('')}</div>`
 +(PC.err?`<div class="empty">${esc(PC.err)}</div>`:'')+(PC.res.length?'<div class="sec">Résultats</div>'+PC.res.map((p,i)=>pcRow(p,i,'pcsh','res')).join(''):'<div class="sec">Suggestions</div>'+(PC.sug.length?PC.sug.map((p,i)=>pcRow(p,i,'pcsh','sug')).join(''):'<div class="empty">'+(PC.sb?'Chargement…':navigator.onLine?'Suggestions indisponibles : utilise la recherche.':'Pas de connexion internet')+'</div>'))
 +'<div class="sec">Mes podcasts</div>'+(PS.length?PS.map((p,i)=>pcRow(p,i,'pcmy','my')).join(''):'<div class="empty">Touche « Suivre » sur un podcast pour le retrouver ici.</div>')
 +'<div class="hint">Écoute en streaming seulement, connexion internet nécessaire.</div>'}
{const o=vRadio;vRadio=function(){if(RD.fv==2)return vPod();return o().replace(/(data-k="1">[^<]*<\/button>)/,'$1<button class="chip" data-a="rfmode" data-k="2">Podcasts</button>')}}
document.addEventListener('input',e=>{if(e.target.id=='pcq')PC.q=e.target.value});
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='pcq'){e.target.blur();pcSearch()}});
Object.assign(LA,{pcgo:()=>pcSearch(),pcsh:b=>pcOpen((PC.res.length?PC.res:PC.sug)[+b.dataset.i]),pccat:b=>{PC.q=b.dataset.k;pcSearch()},
 pcfol:b=>{const L=b.dataset.s=='res'?PC.res:b.dataset.s=='sug'?PC.sug:PS,p=L[+b.dataset.i];if(!p)return;const i=PS.findIndex(x=>x.id==p.id);i<0?PS.unshift({id:p.id,n:p.n,a:p.a,img:p.img}):PS.splice(i,1);psSave();toast(i<0?'Podcast suivi':'Podcast retiré',1800);R()},pcmy:b=>pcOpen(PS[+b.dataset.i]),pcback:()=>{PC.show=null;PC.err='';R()},pcplay:b=>pcPlay(+b.dataset.i),
 pcsub:()=>{const p=PC.show,i=PS.findIndex(x=>x.id==p.id);i<0?PS.unshift({id:p.id,n:p.n,a:p.a,img:p.img}):PS.splice(i,1);psSave();R()}});
/* ===== 4. Radios : sous-titres IA automatiques (plus de saisie manuelle du titre) ===== */
const AS={on:1,k:''};try{AS.on=localStorage.getItem('melodia-autosub')!='0'}catch(e){}
{const o=LA.lcstop;LA.lcstop=()=>{const t=cur();if(t)AS.k=t.id+':'+LV.k;LC.auto=0;o()}}
setInterval(()=>{const t=cur();if(!AS.on||!t||!t.live||!S.act)return;
 const hasLy=!!(t.ly&&pl(t).l.length),noTitle=LV.icy===false&&!LV.t&&!LV.seen,noLy=LV.st=='no'||LV.st=='none'||LV.st=='err';
 if(LC.ph=='run'&&LC.auto&&hasLy){lcStop();LC.ph='idle';LC.auto=0;LC.mode=0;if(S.st[S.st.length-1]=='lyr')R();return}
 if(!(noTitle||noLy)||hasLy)return;
 const key=t.id+':'+LV.k;
 if(noTitle&&AS.m!==t.id){AS.m=t.id;if(!LC.mode){LC.mode=1;if(S.st[S.st.length-1]=='lyr')R()}}
 if(LC.ph=='idle'&&S.play&&AS.k!==key&&!t._nc&&!asrBusy()&&asrFl()[LC.m]){AS.k=key;LC.auto=1;LC.mode=1;lcStart()}},2500);
