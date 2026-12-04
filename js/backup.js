/* Sauvegarde et restauration : un fichier .json avec favoris, playlists, paroles, vocabulaire, réglages et radios.
   Les fichiers musicaux ne sont PAS inclus : ils restent sur le téléphone. Chaque titre est reconnu par « nom du fichier | taille ».
   Les titres qui ne sont pas encore dans la bibliothèque attendent leur fichier (stockage « pend ») et récupèrent leurs données au prochain import. */

/*BK-CORE*/
const BK_FMT=1,BK_TS='melodia-bk';
const BK_LS=['melodia-vocab','melodia-tl','melodia-sl','melodia-sense','melodia-bil','melodia-radios','melodia-pod','melodia-sched','melodia-asr-pref','melodia-rec','melodia-disc','melodia-gap','melodia-stats'];
const BK_SC=['nm','d3','ql','al','eqOn','av','eq','vol','dark','lz','sl'];
const BK_ST=['v','fo','nm','d3','ql','al','eqOn','av','fv','up','rs','like','rec','eq','vol','dark','q','qi','lz','sl'];
const bkSig=t=>t.fn+'|'+t.sz;
const bkSy=s=>/\[\d+:\d+/.test(s||'');
const bkJ=(s,d)=>{try{const v=JSON.parse(s);return v==null?d:v}catch(e){return d}};
const bkArr=a=>Array.isArray(a)?a:[];

/* construit le contenu du fichier de sauvegarde (les numéros internes sont remplacés par « fichier|taille ») */
function bkBuild(tracks,St,ls,now){
const id2s={},T=[];
tracks.forEach(t=>{if(!t.fn)return;const s=bkSig(t);id2s[t.id]=s;const o={sig:s,t:t.t,a:t.a,al:t.al,g:t.g||'',tn:t.tn||0,at:t.at||0};
['ly','lys','lyd','lo','trl'].forEach(k=>{if(t[k]!=null&&t[k]!=='')o[k]=t[k]});T.push(o)});
const m=l=>bkArr(l).map(i=>id2s[i]).filter(Boolean),names=bkArr(St.up).map(p=>p&&p.n);
const st={like:m(St.like),rec:m(St.rec),fo:bkArr(St.fo),
fv:bkArr(St.fv).map(k=>/^p\d+$/.test(k)?(names[+k.slice(1)]?'p:'+names[+k.slice(1)]:null):k).filter(Boolean),
up:bkArr(St.up).filter(p=>p&&p.n).map(p=>({n:p.n,l:m(p.l)}))};
BK_SC.forEach(k=>{if(St[k]!==undefined)st[k]=St[k]});
const out={app:'melodia',fmt:BK_FMT,ver:typeof VER!='undefined'?VER:0,at:now,tracks:T,st,ls:{}};
BK_LS.forEach(k=>{if(ls[k]!=null)out.ls[k]=ls[k]});return out}

/* contrôle d'un fichier lu : renvoie la sauvegarde nettoyée, ou {err} */
function bkCheck(bk){
if(!bk||bk.app!='melodia'||!Array.isArray(bk.tracks)||!bk.st||typeof bk.st!='object')return{err:'Ce fichier n’est pas une sauvegarde Melodia.'};
if(bk.fmt>BK_FMT)return{err:'Cette sauvegarde vient d’une version plus récente de Melodia. Mets l’appli à jour.'};
bk.tracks=bk.tracks.filter(x=>x&&typeof x.sig=='string'&&x.sig);
['like','rec','fo','fv','up'].forEach(k=>{bk.st[k]=bkArr(bk.st[k])});
bk.st.up=bk.st.up.filter(p=>p&&typeof p.n=='string'&&p.n).map(p=>({n:p.n,l:bkArr(p.l)}));
bk.ls=bk.ls&&typeof bk.ls=='object'?bk.ls:{};return{bk}}

/* applique les données d'une sauvegarde à un titre. Les paroles ne remplacent que du vide, des paroles « Manuel »
   ou une version non synchronisée ; les titres/artistes/albums modifiés à la main sont rétablis. Renvoie true si quelque chose a changé. */
function bkApply(t,x){let ch=false;
if(x.ly&&x.ly!=t.ly&&(!t.ly||x.lys=='Manuel'||(bkSy(x.ly)&&!bkSy(t.ly)))){t.ly=x.ly;t.lys=x.lys||'Sauvegarde';if(x.lyd)t.lyd=x.lyd;else delete t.lyd;if(x.lo)t.lo=x.lo;else delete t.lo;delete t.nly;ch=true}
['t','a','al'].forEach(k=>{if(x[k]&&x[k]!=t[k]){t[k]=x[k];ch=true;delete t.nly}});
if(x.g&&!t.g){t.g=x.g;ch=true}
if(x.trl&&!t.trl){t.trl=x.trl;ch=true}return ch}

/* fusion : n'enlève jamais rien. C = {tracks, S, ls} (état actuel). Renvoie ce qu'il faut écrire. */
function bkMerge(bk,C){
const St=C.S,by={};C.tracks.forEach(t=>{if(t.fn)by[bkSig(t)]=t.id});
const fl={},F=s=>fl[s]||(fl[s]={like:0,rec:0,pls:[]}),n={matched:0,pending:0,words:0,pls:0,ly:0};
const addIds=(base,list,flag)=>{const out=[...bkArr(base)];list.forEach(s=>{const i=by[s];if(i!=null){if(!out.includes(i))out.push(i)}else F(s)[flag]=1});return out};
const like=addIds(St.like,bk.st.like,'like'),rec=addIds(St.rec,bk.st.rec,'rec');
const up=bkArr(St.up).map(p=>({...p,l:[...bkArr(p.l)]}));
bk.st.up.forEach(bp=>{let p=up.find(x=>x.n==bp.n);if(!p){p={n:bp.n,s:'Playlist',u:1,l:[]};up.push(p);n.pls++}
bp.l.forEach(s=>{const i=by[s];if(i!=null){if(!p.l.includes(i))p.l.push(i)}else F(s).pls.push(bp.n)})});
const fv=[...bkArr(St.fv)];bk.st.fv.forEach(k=>{let v=k;if(String(k).startsWith('p:')){const i=up.findIndex(p=>p.n==k.slice(2));if(i<0)return;v='p'+i}if(!fv.includes(v))fv.push(v)});
const fo=[...new Set([...bkArr(St.fo),...bk.st.fo])];
const st={};BK_ST.forEach(k=>{st[k]=St[k]});BK_SC.forEach(k=>{if(bk.st[k]!==undefined)st[k]=bk.st[k]});Object.assign(st,{fo,fv,up,like,rec});
const matched=[],pend=[];
bk.tracks.forEach(x=>{const i=by[x.sig];if(i!=null){matched.push([i,x]);n.matched++}
else{const f=fl[x.sig]||{like:0,rec:0,pls:[]},p={sig:x.sig,t:x.t,a:x.a,al:x.al,g:x.g,tn:x.tn,at:x.at,like:f.like,rec:f.rec,pls:f.pls};
['ly','lys','lyd','lo','trl'].forEach(k=>{if(x[k]!=null)p[k]=x[k]});pend.push(p);n.pending++}});
const ls={},L=bk.ls,cl=C.ls;
if(L['melodia-vocab']!=null){const a=bkArr(bkJ(cl['melodia-vocab'],[])),b=bkArr(bkJ(L['melodia-vocab'],[])),k=x=>(x.t||'w')+'|'+String(x.s).trim().toLowerCase()+'|'+x.tl,seen=new Set(a.filter(x=>x&&x.s).map(k)),add=b.filter(x=>x&&x.s&&!seen.has(k(x)));
n.words=add.length;ls['melodia-vocab']=JSON.stringify([...a,...add].sort((x,y)=>((y&&y.d)||0)-((x&&x.d)||0)))}
if(L['melodia-radios']!=null){const a=bkArr(bkJ(cl['melodia-radios'],[])),ids=new Set(a.map(x=>x&&x.id));ls['melodia-radios']=JSON.stringify([...a,...bkArr(bkJ(L['melodia-radios'],[])).filter(x=>x&&x.id&&x.pv&&!ids.has(x.id))])}
['melodia-asr-pref','melodia-disc'].forEach(k=>{if(L[k]==null)return;const a=bkJ(cl[k],{}),b=bkJ(L[k],{}),o=Object.assign({},a,b);if(k=='melodia-disc'&&!o.jk&&a.jk)o.jk=a.jk;ls[k]=JSON.stringify(o)});
if(L['melodia-stats']!=null){const a=bkJ(cl['melodia-stats'],{}),b=bkJ(L['melodia-stats'],{}),d=Object.assign({},b.d||{});for(const k in (a.d||{})){const x=a.d[k]||{},y=d[k]||{},o={};for(const f of new Set([...Object.keys(x),...Object.keys(y)]))o[f]=Math.max(x[f]||0,y[f]||0);d[k]=o}ls['melodia-stats']=JSON.stringify({g:a.g||b.g||10,d})}
['melodia-tl','melodia-sl','melodia-sense','melodia-bil','melodia-rec','melodia-gap','melodia-pod','melodia-sched'].forEach(k=>{if(typeof L[k]=='string')ls[k]=L[k]});
return{matched,pend,st,ls,n,flags:fl}}
/*END-BK-CORE*/

/* ===== stockage ===== */
var BKL=0;                         /* verrou : pendant une restauration, plus aucune sauvegarde automatique ne doit écraser les données */
const BKS={paste:0,txt:'',pn:0};   /* état de l'écran */
const bkLast=()=>{try{return +localStorage.getItem(BK_TS)||0}catch(e){return 0}};
const bkMark=()=>{try{localStorage.setItem(BK_TS,String(Date.now()))}catch(e){}};
let _pm=null;
const bkPendMap=()=>_pm||(_pm=dbPendAll().then(a=>new Map(a.map(p=>[p.sig,p]))).catch(()=>new Map()));

/* appelé à chaque import de fichier : si ce titre est dans une sauvegarde, il retrouve ses paroles, favoris et playlists */
async function bkPend(m){try{const mp=await bkPendMap(),sig=bkSig(m),p=mp.get(sig);if(!p)return;
bkApply(m,p);if(p.like&&!S.like.includes(m.id))S.like.push(m.id);if(p.rec&&!S.rec.includes(m.id))S.rec.push(m.id);
bkArr(p.pls).forEach(nm=>{const pl=PL.find(x=>x.n==nm);if(pl&&!pl.l.includes(m.id))pl.l.push(m.id)});
mp.delete(sig);await delPend(sig);save()}catch(e){}}

/* ===== export ===== */
const bkLsGet=()=>{const o={};BK_LS.forEach(k=>{try{o[k]=localStorage.getItem(k)}catch(e){}});return o};
async function bkExport(){
const bk=bkBuild(tl(),S,bkLsGet(),new Date().toISOString()),json=JSON.stringify(bk),d=new Date(),
nm='melodia-sauvegarde-'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'.json';
let f=null;try{f=new File([json],nm,{type:'application/json'})}catch(e){}
if(f&&MOB&&navigator.canShare&&navigator.share){let ok=false;try{ok=navigator.canShare({files:[f]})}catch(e){}
if(ok){try{await navigator.share({files:[f],title:'Sauvegarde Melodia'});bkMark();R();toast('Sauvegarde partagée',2400);return}catch(e){if(e&&e.name=='AbortError')return}}}
try{const u=URL.createObjectURL(f||new Blob([json],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=nm;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4e4);
bkMark();R();toast('Sauvegarde enregistrée : '+nm,3600)}catch(e){toast('Export impossible : utilise « Copier le texte » plus bas',4200)}}
async function bkCopy(){const json=JSON.stringify(bkBuild(tl(),S,bkLsGet(),new Date().toISOString()));
try{await navigator.clipboard.writeText(json);bkMark();R();toast('Sauvegarde copiée : colle-la dans un message ou une note',3600)}catch(e){toast('Copie impossible sur cet appareil',3000)}}

/* ===== import ===== */
function bkInfo(bk){const nl=bk.tracks.filter(x=>x.ly).length;let nw=0;try{nw=bkArr(JSON.parse(bk.ls['melodia-vocab']||'[]')).length}catch(e){}
const d=bk.at?new Date(bk.at):null,ds=d&&!isNaN(d)?d.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}):'date inconnue';
return{ds,txt:[bk.tracks.length+' titre'+(bk.tracks.length>1?'s':''),nl+' paroles',nw+' mot'+(nw>1?'s':'')+' de vocabulaire',bk.st.up.length+' playlist'+(bk.st.up.length>1?'s':''),bk.st.like.length+' favori'+(bk.st.like.length>1?'s':'')].join('\n')}}
async function bkImportText(text){let raw;try{raw=JSON.parse(String(text).replace(/^\uFEFF/,''))}catch(e){return toast('Fichier illisible : ce n’est pas une sauvegarde Melodia',3600)}
const r=bkCheck(raw);if(r.err)return toast(r.err,4200);const bk=r.bk,i=bkInfo(bk);
if(!await askConfirm('Sauvegarde du '+i.ds+'\n\n'+i.txt+'\n\nElle sera ajoutée à ton appli : rien n’est supprimé. Les titres dont le fichier n’est pas encore sur ce téléphone récupèrent leurs données quand tu les importes.',{title:'Restaurer cette sauvegarde ?',ok:'Restaurer'}))return;
BKL=1;
try{const C={tracks:tl(),S,ls:bkLsGet()},p=bkMerge(bk,C);
for(const [id,x] of p.matched){const t=TK[id];if(t&&bkApply(t,x))await putMeta(t)}
for(const q of p.pend)await putPend(q);
localStorage.setItem('melodia',JSON.stringify(p.st));for(const k in p.ls)localStorage.setItem(k,p.ls[k]);
const parts=[];if(p.n.matched)parts.push(p.n.matched+' titre'+(p.n.matched>1?'s':'')+' retrouvé'+(p.n.matched>1?'s':''));if(p.n.words)parts.push(p.n.words+' mot'+(p.n.words>1?'s':''));if(p.n.pending)parts.push(p.n.pending+' titre'+(p.n.pending>1?'s':'')+' en attente de leur fichier');
try{sessionStorage.setItem('melodia-bkmsg','Sauvegarde restaurée'+(parts.length?' · '+parts.join(' · '):''))}catch(e){}
toast('Restauration en cours…',3000);setTimeout(()=>location.reload(),700)}
catch(e){BKL=0;toast('Restauration impossible : '+String(e&&e.message||e).slice(0,80),5000)}}
try{const m=sessionStorage.getItem('melodia-bkmsg');if(m){sessionStorage.removeItem('melodia-bkmsg');setTimeout(()=>toast(m,5200),900)}}catch(e){}

/* ===== écran ===== */
function bkAgo(ts){const d=Math.floor((Date.now()-ts)/864e5);return d<=0?'Aujourd’hui':d==1?'Hier':'Il y a '+d+' jours'}
const bkHas=()=>VB.length>0||S.like.length>0||PL.length>0||tl().some(t=>t.ly);
function bkState(){const ts=bkLast();return ts?bkAgo(ts):(bkHas()?'À faire':'—')}
const bkRow=()=>`<div class="set" data-a="bkopen">${ic('cloud',16)}<span>Sauvegarde et restauration</span><em>${esc(bkState())}</em></div>`;
function vBackup(){const nl=tl().filter(t=>t.ly).length,ts=bkLast(),old=ts&&Date.now()-ts>30*864e5,p=BKS.pn,hs='font-size:12px;line-height:1.55;color:var(--mu);margin:0 8px 12px;text-align:center';
return hd(['back','back'],'Sauvegarde','Garde tes données en sécurité')
+`<div class="stats"><div><b>${nl}</b><span>Paroles</span></div><div><b>${VB.length}</b><span>Mots</span></div><div><b>${PL.length+(S.like.length?1:0)}</b><span>Playlists</span></div></div>`
+`<div class="sec">Ce qui est sauvegardé</div><div style="${hs}">Favoris, playlists, paroles, vocabulaire, réglages et radios favorites.<br>Les fichiers musicaux ne sont pas inclus : ils restent sur ton téléphone.</div>`
+`<div class="ctl" style="justify-content:center;gap:10px;flex-wrap:wrap"><button class="btn pri" data-a="bkexp">${ic('dlic',14)} Exporter</button><button class="btn" data-a="bkimp">${ic('imp',14)} Importer</button></div>`
+`<div style="${hs};margin-top:14px">${ts?'Dernière sauvegarde : '+esc(bkAgo(ts).toLowerCase()):'Aucune sauvegarde pour le moment.'}${old?'<br><b style="color:var(--ac)">Pense à en refaire une.</b>':''}</div>`
+(p?`<div class="sec">En attente</div><div style="${hs}">${p} titre${p>1?'s':''} de la sauvegarde attend${p>1?'ent':''} son fichier. Ajoute ton dossier de musique : leurs paroles, favoris et playlists reviennent automatiquement.</div><div class="ctl" style="justify-content:center"><button class="btn" data-a="bkforget">Oublier ces titres</button></div>`:'')
+`<div class="sec">Autre méthode</div>${tg('bkcopy',0,'file','Copier la sauvegarde (texte)','+')}${tg('bkpaste',0,'file','Coller une sauvegarde (texte)','+')}`
+(BKS.paste?`<textarea id="bkt" class="ta" style="min-height:140px" placeholder="Colle ici le texte de ta sauvegarde" spellcheck="false">${esc(BKS.txt)}</textarea><div class="ctl" style="justify-content:center"><button class="btn pri" data-a="bkpgo">Restaurer ce texte</button></div>`:'')}
async function bkCount(){try{BKS.pn=(await dbPendAll()).length}catch(e){BKS.pn=0}if(S.st[S.st.length-1]=='backup')R()}
Object.assign(LA,{
bkopen:()=>{BKS.paste=0;BKS.txt='';S.st.push('backup');R();bkCount()},
bkexp:()=>bkExport(),bkcopy:()=>bkCopy(),
bkimp:()=>$('#fbk').click(),
bkpaste:()=>{BKS.paste=!BKS.paste;R()},
bkpgo:()=>{const t=BKS.txt.trim();if(!t)return toast('Colle d’abord le texte de ta sauvegarde');bkImportText(t)},
bkforget:async()=>{if(!await askConfirm('Oublier les '+BKS.pn+' titres en attente ?\n\nLeurs paroles, favoris et playlists de la sauvegarde ne seront plus rétablis à l’import. Tu pourras réimporter le fichier de sauvegarde.',{title:'Oublier ces titres ?',ok:'Oublier'}))return;try{await clrPend();_pm=null;BKS.pn=0}catch(e){}R();toast('Titres en attente oubliés')}});
document.addEventListener('change',async e=>{const t=e.target;if(t.id!='fbk')return;const f=t.files[0];t.value='';if(f)bkImportText(await f.text())});
document.addEventListener('input',e=>{if(e.target.id=='bkt')BKS.txt=e.target.value});
