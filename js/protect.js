/* Protection des données : stockage persistant, copie de secours interne, rappel de sauvegarde, avant mise à jour de l'APK */
const PT={pers:null,use:0,quota:0};
async function ptInfo(){try{if(navigator.storage){if(navigator.storage.persisted)PT.pers=await navigator.storage.persisted();if(navigator.storage.estimate){const e=await navigator.storage.estimate();PT.use=e.usage||0;PT.quota=e.quota||0}}}catch(e){}}
async function ptAsk(){try{if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist()}catch(e){}await ptInfo();if(S.st[S.st.length-1]=='backup')R()}
/* copie de secours dans une base IndexedDB à part (réglages, vocabulaire, radios, programmations…) */
const sdb=(mode,fn)=>new Promise((ok,ko)=>{const o=indexedDB.open('melodia-safe',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');o.onerror=()=>ko(o.error);
 o.onsuccess=()=>{const d=o.result,tx=d.transaction('s',mode),rq=fn(tx.objectStore('s'));tx.oncomplete=()=>{d.close();ok(rq&&rq.result)};tx.onerror=tx.onabort=()=>ko(tx.error)}});
const ptKeys=()=>BK_LS.concat(['melodia-radios']);
const ptSnap=()=>{const o={};ptKeys().forEach(k=>{try{const v=localStorage.getItem(k);if(v!=null)o[k]=v}catch(e){}});return o};
async function ptSave(){try{const o=ptSnap();if(Object.keys(o).length)await sdb('readwrite',s=>s.put({d:Date.now(),o},'last'))}catch(e){}}
async function ptRestore(){try{const r=await sdb('readonly',s=>s.get('last'));if(!r||!r.o)return;
 const empty=ptKeys().every(k=>{try{return localStorage.getItem(k)==null}catch(e){return false}});
 if(empty&&Object.keys(r.o).length){Object.keys(r.o).forEach(k=>{try{localStorage.setItem(k,r.o[k])}catch(e){}});toast('Données récupérées depuis la copie de secours : l’appli va se relancer',3500);setTimeout(()=>location.reload(),2200)}}catch(e){}}
async function ptBoot(){await ptRestore();await ptInfo();if(!PT.pers)ptAsk();ptSave();setInterval(ptSave,5*60e3);
 setTimeout(()=>{const ts=bkLast();if(bkHas()&&(!ts||Date.now()-ts>14*864e5))toast('Pense à exporter une sauvegarde (Profil › Sauvegarde)',5000)},6000)}
addEventListener('pagehide',ptSave);document.addEventListener('visibilitychange',()=>{if(document.hidden)ptSave()});
const ptMB=x=>(x/1e6).toFixed(x>1e8?0:1).replace('.',',')+' Mo';
{const o=vBackup;vBackup=function(){const h=o(),c=`<div class="sec">Avant de mettre à jour l’appli</div><div style="font-size:12px;line-height:1.55;color:var(--mu);margin:0 8px 8px;text-align:center">1. Exporte une sauvegarde. 2. Installe la nouvelle version (même clé de signature, même identifiant). 3. Si quelque chose manque, importe le fichier.</div>`
 +`<div class="set" data-a="ptask"><span>Stockage protégé</span><em>${PT.pers===null?'…':PT.pers?'Activé ✓':'Non accordé · toucher pour demander'}</em></div>`
 +(PT.quota?`<div style="font-size:11px;color:var(--mu);margin:0 8px 8px;text-align:center">Espace utilisé par Melodia : ${ptMB(PT.use)} sur ${ptMB(PT.quota)}</div>`:'')
 +`<div style="font-size:11px;line-height:1.5;color:var(--mu);margin:0 8px 8px;text-align:center">Une copie de secours interne est aussi gardée automatiquement. Elle se remet toute seule si les réglages disparaissent, mais pas si l’appli est désinstallée : l’export reste la vraie protection.</div>`;
 return h.replace('<div class="sec">Ce qui est sauvegardé',c+'<div class="sec">Ce qui est sauvegardé')}}
LA.ptask=()=>ptAsk();
ptBoot();
