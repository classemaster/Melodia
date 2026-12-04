/* Traduction sans connexion : modèles téléchargés une fois, utilisés en secours (Auto), en priorité (Local) ou jamais (En ligne seulement) */
const TMP=['en-fr','fr-en','en-es','es-en','en-de','de-en','en-ru','ru-en','en-ar','ar-en','en-nl','nl-en','en-zh','zh-en'];
const TM={mode:'auto',ready:{},busy:'',p:0,err:'',w:null,id:0,rq:{}};
try{TM.mode=localStorage.getItem('melodia-trmode')||'auto';TM.ready=JSON.parse(localStorage.getItem('melodia-trm')||'{}')}catch(e){}
const tmSave=()=>{try{localStorage.setItem('melodia-trm',JSON.stringify(TM.ready));localStorage.setItem('melodia-trmode',TM.mode)}catch(e){}};
const tmAny=()=>Object.keys(TM.ready).some(k=>TM.ready[k]);
function tmRoute(sl,tl){if(!sl||sl==tl)return null;if(TMP.includes(sl+'-'+tl))return[sl+'-'+tl];if(TMP.includes(sl+'-en')&&TMP.includes('en-'+tl))return[sl+'-en','en-'+tl];return null}
const tmOk=(sl,tl)=>{const r=tmRoute(sl,tl);return !!r&&r.every(p=>TM.ready[p])};
function tmDetect(t){t=String(t).toLowerCase();if(/[\u0600-\u06ff]/.test(t))return'ar';if(/[\u0400-\u04ff]/.test(t))return'ru';if(/[\u4e00-\u9fff]/.test(t))return'zh';
 const W={en:/\b(the|and|you|love|with|that|this|your|for|are|not)\b/g,fr:/\b(le|la|les|des|est|une|et|que|pour|dans|je|tu|pas)\b/g,es:/\b(el|los|las|una|que|por|con|para|mi|te|amor|y)\b/g,de:/\b(der|die|das|und|ich|nicht|ist|ein|du|mit)\b/g,nl:/\b(het|een|ik|niet|van|met|je|ook|maar)\b/g};
 let b='',n=0;for(const k in W){const c=(t.match(W[k])||[]).length;if(c>n){n=c;b=k}}return n>=1?b:''}
function tmWorker(){if(TM.w)return TM.w;let w;try{w=new Worker('js/translate-worker.js',{type:'module'})}catch(e){return null}
 w.onmessage=e=>{const m=e.data,q=TM.rq[m.id];
  if(m.type=='prog'){if(m.p&&m.p.progress!=null){TM.p=Math.round(m.p.progress);if(S.st[S.st.length-1]=='vocab'&&!TM._t){TM._t=1;setTimeout(()=>{TM._t=0;R()},700)}}return}
  if(m.type=='ready'){TM.ready[m.pair]=1;tmSave();TM.busy='';TM.err='';q&&q.ok(1);if(S.st[S.st.length-1]=='vocab')R()}
  else if(m.type=='out')q&&q.ok(m.out);
  else if(m.type=='err'){if(TM.busy==m.pair){TM.busy='';TM.err='Téléchargement impossible : vérifie ta connexion ou ce pack n’est pas disponible.';if(S.st[S.st.length-1]=='vocab')R()}q&&q.ko(new Error(m.msg))}
  if(q)delete TM.rq[m.id]};
 w.onerror=()=>{TM.w=null};return TM.w=w}
const tmCall=(m)=>new Promise((ok,ko)=>{const w=tmWorker();if(!w)return ko(new Error('worker'));const id=++TM.id;TM.rq[id]={ok,ko};w.postMessage(Object.assign({id},m))});
async function trLocal(text,tl,sl){if(!sl||sl=='auto')sl=tmDetect(text);const r=tmRoute(sl,tl);if(!r||!r.every(p=>TM.ready[p]))return null;
 let L=String(text).split('\n');for(const pair of r)L=await tmCall({type:'run',pair,text:L});
 const tr=L.join('\n').trim();return tr?{tr,sl,g:[],off:1}:null}
{const o=trans;trans=async function(text,tl,sl){const m=TM.mode;let r=null;
 if(m=='local'&&tmAny()){r=await trLocal(text,tl,sl).catch(()=>null);if(r)return r}
 if(navigator.onLine||!tmAny())r=await o(text,tl,sl);
 if(!r&&m!='off'&&tmAny())r=await trLocal(text,tl,sl).catch(()=>null);return r}}
function tmDl(pair){if(TM.busy||!TMP.includes(pair))return;TM.busy=pair;TM.p=0;TM.err='';R();tmCall({type:'load',pair}).catch(()=>{})}
{const o=vVocab;vVocab=function(){const h=o(),lbl=p=>{const [a,b]=p.split('-');return lgName(a)+' → '+lgName(b)};
 const packs=TMP.filter(p=>p.split('-')[1]==TLG||(p.split('-')[0]==TLG&&TLG!='en')||(TLG!='en'&&p=='en-'+TLG));
 const rows=packs.length?packs.map(p=>`<div class="set" data-a="${TM.ready[p]?'':'tmdl'}" data-k="${p}"><span>${esc(lbl(p))} · ~80 Mo</span><em>${TM.ready[p]?'✓ installé':TM.busy==p?TM.p+' %':'Télécharger'}</em></div>`).join(''):'<div class="empty">Pas encore de pack hors ligne pour '+esc(lgName(TLG))+'.</div>';
 const chip=(k,l)=>`<button class="chip${TM.mode==k?' sel':''}" data-a="tmmode" data-k="${k}">${l}</button>`;
 const c=`<div class="sec">Traduction sans connexion</div><div class="chips">${chip('auto','Auto')}${chip('local','Toujours local')}${chip('off','En ligne seulement')}</div>`
 +`<div style="font-size:11px;line-height:1.5;color:var(--mu);margin:6px 8px 8px;text-align:center">Auto : en ligne d’abord, le pack prend le relais sans internet. Les chansons traduites restent lisibles hors ligne. Qualité un peu moindre que la traduction en ligne.</div>`+rows+(TM.err?`<div class="empty">${esc(TM.err)}</div>`:'');
 return h+c}}
Object.assign(LA,{tmmode:b=>{TM.mode=b.dataset.k;tmSave();R()},tmdl:b=>tmDl(b.dataset.k)});
