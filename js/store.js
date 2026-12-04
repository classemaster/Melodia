/* Stockage local (IndexedDB), lecture des tags audio, paroles (LRC), import de fichiers */
let db;
const idb=()=>db?Promise.resolve(db):new Promise((ok,ko)=>{const r=indexedDB.open('melodia',3);r.onupgradeneeded=()=>{const o=r.result.objectStoreNames;if(!o.contains('meta'))r.result.createObjectStore('meta',{keyPath:'id'});if(!o.contains('audio'))r.result.createObjectStore('audio');if(!o.contains('dirs'))r.result.createObjectStore('dirs',{keyPath:'id'});if(!o.contains('pend'))r.result.createObjectStore('pend',{keyPath:'sig'})};r.onsuccess=()=>{db=r.result;ok(db)};r.onerror=()=>ko(r.error)});
const tx=(st,mode,fn)=>idb().then(d=>new Promise((ok,ko)=>{const t=d.transaction(st,mode),rq=fn(t.objectStore(st));t.oncomplete=()=>ok(rq&&rq.result);t.onerror=t.onabort=()=>ko(t.error)}));
const dbAll=()=>tx('meta','readonly',s=>s.getAll());
const dbAudio=id=>tx('audio','readonly',s=>s.get(id));
const putMeta=t=>{if(t._net)return Promise.resolve();const m={};for(const k in t)if(k[0]!='_'&&k!='cv')m[k]=t[k];return tx('meta','readwrite',s=>s.put(m))};
const putAudio=(id,b)=>tx('audio','readwrite',s=>s.put(b,id));
const dbDirs=()=>tx('dirs','readonly',s=>s.getAll());
const putDir=d=>tx('dirs','readwrite',s=>s.put(d));
const delDir=id=>tx('dirs','readwrite',s=>s.delete(id));
const dbPendAll=()=>tx('pend','readonly',s=>s.getAll());
const putPend=p=>tx('pend','readwrite',s=>s.put(p));
const delPend=k=>tx('pend','readwrite',s=>s.delete(k));
const clrPend=()=>tx('pend','readwrite',s=>s.clear());
const dbDel=id=>idb().then(d=>new Promise((ok,ko)=>{const t=d.transaction(['meta','audio'],'readwrite');t.objectStore('meta').delete(id);t.objectStore('audio').delete(id);t.oncomplete=ok;t.onerror=t.onabort=()=>ko(t.error)}));

/* ===== tags : ID3 (mp3), MP4/M4A, FLAC ===== */
const u8=d=>new TextDecoder('utf-8').decode(d);
function tdec(e,d){try{if(e==1||e==2){let be=e==2;if(d[0]==254&&d[1]==255){be=true;d=d.subarray(2)}else if(d[0]==255&&d[1]==254){be=false;d=d.subarray(2)}return new TextDecoder(be?'utf-16be':'utf-16le').decode(d).replace(/\0+$/,'')}
return new TextDecoder(e==0?'windows-1252':'utf-8').decode(d).replace(/\0+$/,'')}catch(x){return''}}
const zt=(d,s,e)=>{const w=e==1||e==2?2:1;for(let i=s;i+w<=d.length;i+=w)if(w==1?d[i]==0:(d[i]==0&&d[i+1]==0))return i;return d.length};
const sniff=(d,m)=>d[0]==255&&d[1]==216?'image/jpeg':d[0]==137&&d[1]==80?'image/png':d[0]==82&&d[1]==73?'image/webp':/^image\//.test(m||'')?m:'image/jpeg';
function frame(id,d,o,v){const T=(...n)=>n.includes(id),tx=()=>tdec(d[0],d.subarray(1)).split('\0')[0].trim();
if(T('TIT2','TT2'))o.t=tx();else if(T('TPE1','TP1'))o.a=tx();else if(T('TALB','TAL'))o.al=tx();
else if(T('TCON','TCO')){const g=tx().replace(/^\(\d+\)/,'');if(g&&!/^\d+$/.test(g))o.g=g}
else if(T('TRCK','TRK'))o.tn=parseInt(tx())||0;
else if(T('USLT','ULT')){const e=d[0],z=zt(d,4,e),w=e==1||e==2?2:1,s=tdec(e,d.subarray(z+w));if(s.trim())o.ly=s}
else if(T('TXXX')){const e=d[0],z=zt(d,1,e),k=tdec(e,d.subarray(1,z)).toUpperCase(),v=tdec(e,d.subarray(z+(e==1||e==2?2:1)));if(/^(USLT|LYRICS|UNSYNCEDLYRICS|UNSYNCED LYRICS)$/.test(k)&&v.trim()&&!o.ly)o.ly=v}
else if(T('SYLT')){const e=d[0],f=d[4];let p=zt(d,6,e)+(e==1||e==2?2:1);const L=[];while(p<d.length){const z=zt(d,p,e),w=e==1||e==2?2:1,s=tdec(e,d.subarray(p,z)).replace(/\n/g,' ').trim();p=z+w;if(p+4>d.length)break;const ms=((d[p]<<24)|(d[p+1]<<16)|(d[p+2]<<8)|d[p+3])>>>0;p+=4;if(f==2){const m=ms/1000;L.push('['+String(m/60|0).padStart(2,'0')+':'+(m%60).toFixed(2).padStart(5,'0')+']'+s)}}if(L.length)o.sy=L.join('\n')}
else if(T('APIC','PIC')){const e=d[0];let mime,p;if(v==2){mime='image/'+tdec(0,d.subarray(1,4)).toLowerCase();p=4}else{const z=d.indexOf(0,1);mime=tdec(0,d.subarray(1,z));p=z+1}const ty=d[p];p++;const z=zt(d,p,e);p=z+(e==1||e==2?2:1);const im=d.subarray(p);if(im.length>100&&(!o.cvb||ty==3))o.cvb=new Blob([im],{type:sniff(im,mime)})}}
async function id3(f,h){const v=h[3],fl=h[5],sz=(h[6]<<21)|(h[7]<<14)|(h[8]<<7)|h[9];let b=new Uint8Array(await f.slice(10,10+sz).arrayBuffer());
if(fl&128){const o=[];for(let i=0;i<b.length;i++){o.push(b[i]);if(b[i]==255&&b[i+1]==0)i++}b=Uint8Array.from(o)}
let p=0;if(fl&64&&v>2)p=v==4?((b[0]<<21)|(b[1]<<14)|(b[2]<<7)|b[3]):(((b[0]<<24)|(b[1]<<16)|(b[2]<<8)|b[3])+4);
const hl=v==2?6:10,o={};
while(p+hl<=b.length){const id=String.fromCharCode(...b.subarray(p,p+(v==2?3:4)));if(!/^[A-Z0-9]{3,4}$/.test(id))break;
const n=v==2?(b[p+3]<<16)|(b[p+4]<<8)|b[p+5]:v==4?(b[p+4]<<21)|(b[p+5]<<14)|(b[p+6]<<7)|b[p+7]:((b[p+4]<<24)|(b[p+5]<<16)|(b[p+6]<<8)|b[p+7])>>>0;
const d=b.subarray(p+hl,p+hl+n);p+=hl+n;if(n>0)try{frame(id,d,o,v)}catch(e){}}
return o}
async function id3v1(f){const b=new Uint8Array(await f.slice(Math.max(0,f.size-128)).arrayBuffer());if(b.length<128||b[0]!=84||b[1]!=65||b[2]!=71)return{};const s=(a,z)=>tdec(0,b.subarray(a,z)).replace(/\0.*$/,'').trim();return{t:s(3,33),a:s(33,63),al:s(63,93)}}
function atoms(b,s,e,cb){while(s+8<=e){let z=((b[s]<<24)|(b[s+1]<<16)|(b[s+2]<<8)|b[s+3])>>>0,h=8;const t=String.fromCharCode(b[s+4],b[s+5],b[s+6],b[s+7]);if(z==1){z=Number(new DataView(b.buffer,b.byteOffset+s+8,8).getBigUint64(0));h=16}else if(!z)z=e-s;if(z<h)break;cb(t,s+h,Math.min(s+z,e));s+=z}}
function mp4tags(b,s,e,o){atoms(b,s,e,(t,a,z)=>{if(t=='udta')mp4tags(b,a,z,o);else if(t=='meta')mp4tags(b,a+4,z,o);else if(t=='ilst')atoms(b,a,z,(k,a2,z2)=>atoms(b,a2,z2,(dt,a3,z3)=>{if(dt!='data')return;const v=b.subarray(a3+8,z3);
if(k=='\xa9nam')o.t=u8(v).trim();else if(k=='\xa9ART'||(k=='aART'&&!o.a))o.a=u8(v).trim();else if(k=='\xa9alb')o.al=u8(v).trim();else if(k=='\xa9gen')o.g=u8(v).trim();else if(k=='\xa9lyr'){const s=u8(v);if(s.trim())o.ly=s}else if(k=='trkn')o.tn=(v[2]<<8)|v[3];else if(k=='covr'&&v.length>100)o.cvb=new Blob([v.slice()],{type:sniff(v)})}))})}
async function mp4(f){let p=0;const o={};while(p<f.size){const d=new DataView(await f.slice(p,p+16).arrayBuffer());let z=d.getUint32(0),h=8;const t=String.fromCharCode(d.getUint8(4),d.getUint8(5),d.getUint8(6),d.getUint8(7));if(z==1){z=Number(d.getBigUint64(8));h=16}else if(!z)z=f.size-p;if(z<8)break;
if(t=='moov'){const b=new Uint8Array(await f.slice(p+h,p+z).arrayBuffer());atoms(b,0,b.length,(k,a,e)=>{if(k=='udta')mp4tags(b,a,e,o)});break}p+=z}return o}
async function flac(f){const o={};let p=4;while(p<f.size){const h=new Uint8Array(await f.slice(p,p+4).arrayBuffer()),last=h[0]&128,ty=h[0]&127,z=(h[1]<<16)|(h[2]<<8)|h[3];
if(ty==4||ty==6){const b=new Uint8Array(await f.slice(p+4,p+4+z).arrayBuffer()),dv=new DataView(b.buffer);
if(ty==4){let q=0;q+=4+dv.getUint32(q,true);let n=dv.getUint32(q,true);q+=4;while(n-->0&&q<b.length){const l=dv.getUint32(q,true);q+=4;const s=u8(b.subarray(q,q+l)),i=s.indexOf('=');q+=l;if(i<0)continue;const k=s.slice(0,i).toUpperCase(),v=s.slice(i+1);
if(k=='TITLE')o.t=v;else if(k=='ARTIST')o.a=v;else if(k=='ALBUM')o.al=v;else if(k=='GENRE')o.g=v;else if(k=='TRACKNUMBER')o.tn=parseInt(v)||0;else if(/^(UNSYNCED ?)?LYRICS$/.test(k)&&v.trim())o.ly=v}}
else{let q=4;const ml=dv.getUint32(q);q+=4;const mime=u8(b.subarray(q,q+ml));q+=ml;const dl=dv.getUint32(q);q+=4+dl+16;const n=dv.getUint32(q);q+=4;const im=b.subarray(q,q+n);if(im.length>100&&!o.cvb)o.cvb=new Blob([im.slice()],{type:sniff(im,mime)})}}
p+=4+z;if(last)break}return o}
async function readTags(f){let r={};try{const h=new Uint8Array(await f.slice(0,16).arrayBuffer()),s4=String.fromCharCode(...h.slice(0,4)),s48=String.fromCharCode(...h.slice(4,8));
if(s4.startsWith('ID3'))r=await id3(f,h);else if(s4=='fLaC')r=await flac(f);else if(s48=='ftyp')r=await mp4(f);
if(!r.t&&/mp3|mpeg/i.test(f.type+f.name))Object.assign(r,await id3v1(f))}catch(e){}return r}
function fromName(n){let s=n.replace(/\.[^.]+$/,'').replace(/_/g,' ').trim();s=s.replace(/^\d{1,3}\s*[-.)]\s*/,'');s=cleanTitle(s);const i=s.indexOf(' - ');return i>0?{a:s.slice(0,i).trim(),t:s.slice(i+3).trim()}:{t:s}}
function duration(f){return new Promise(ok=>{const a=new Audio(),u=URL.createObjectURL(f);const end=d=>{clearTimeout(tm);a.src='';URL.revokeObjectURL(u);ok(isFinite(d)?d:0)},tm=setTimeout(()=>end(0),8000);a.preload='metadata';a.onloadedmetadata=()=>end(a.duration);a.onerror=()=>end(0);a.src=u})}

/* ===== paroles : texte simple ou LRC synchronisé ===== */
/* ===== Paroles par unité de sens : coupe aux fins de phrase, recolle les lignes coupées en plein milieu ===== */
const SENSE_KEY='melodia-sense';
const senseOn=()=>{try{return localStorage.getItem(SENSE_KEY)!=='0'}catch(e){return true}};
const SEN_END=/[.!?…»”"]\s*$/;
const SEN_FW=new Set(("que qu' qui de d' du des et ou où à au aux le la les l' un une ce ces cet mon ma mes ton ta tes son sa ses notre votre leur leurs pour par dans sur sous avec sans chez vers car mais donc or ni si quand comme dont en y ne n' je j' tu il elle on nous vous ils elles me m' te t' se s' lui the a an of to in on at for with and or but that which who is are was were be my your his her its our their").split(' '));
const senseOpen=t=>{t=String(t||'').toLowerCase();const m=t.match(/([a-zàâäçéèêëîïôöùûüÿœ]+['’]?)\s*$/);return!!m&&t[m.index-1]!=='-'&&SEN_FW.has(m[1].replace('’',"'"))};
const senseWc=t=>String(t||'').trim().split(/\s+/).filter(Boolean).length;
function senseMerge(L){if(!senseOn()||!L||!L.length)return L;const P=[];
L.forEach((x,i)=>{const s=String(x.s||'');if(!s.trim()){P.push(x);return}
const parts=s.split(/(?<=[.!?…])\s+(?=[A-ZÀ-ÖØ-Þ«“"¿¡])/);if(parts.length<2){P.push(x);return}
const nx=L[i+1],span=x.t!=null?Math.min(8,nx&&nx.t!=null&&nx.t>x.t?nx.t-x.t:4):0,tot=s.length;let cum=0;
parts.forEach(p=>{P.push({t:x.t!=null?x.t+span*cum/tot:x.t,s:p});cum+=p.length+1})});
/* lignes sans ponctuation (vers de chanson) : on ne recolle que les coupures après un mot de liaison */
const ls=L.filter(x=>x.s&&String(x.s).trim()),pr=ls.length>0&&ls.filter(x=>/[.!?…,;:]\s*$/.test(x.s)).length/ls.length>=.2;
const O=[];
P.forEach(x=>{const a=O[O.length-1];
if(a&&a.s&&x.s&&!SEN_END.test(a.s)&&(senseOpen(a.s)?a.n<5&&(a.s+' '+x.s).length<=210:a.n<3&&(a.s+' '+x.s).length<=90)&&(x.t==null||a.t==null||x.t-a.t<=7)&&(senseOpen(a.s)||(pr&&/^[a-zà-ÿ]/.test(x.s)&&!/[,;:]$/.test(a.s)&&(x.t==null||a.t==null||x.t-a.t<=4)&&(senseWc(a.s)<=2||senseWc(x.s)<=3||senseWc(a.s)<=4)))){a.s+=' '+x.s;a.n++}
else O.push({t:x.t,s:x.s,n:1})});
/* unités trop longues : coupe vers la fin, jamais après un mot de liaison (« de », « que »… passent au début de la ligne suivante) */
const Q=[];
O.forEach((u,i)=>{let s=u.s;const t=u.t,nt=O[i+1]&&O[i+1].t!=null?O[i+1].t:null,span=t!=null?Math.min(8,nt!=null&&nt>t?nt-t:6):0,tot=s.length;let off=0;
while(s.length>80){const w=s.split(' ');let best=-1,bd=1e9,c=0;const tg=s.length*.74;
for(let k=0;k<w.length-1;k++){c+=w[k].length+1;if(k<2||w.length-k-1<3)continue;const sc=Math.abs(c-tg)-(/[,;:]$/.test(w[k])?10:0);if(sc<bd){bd=sc;best=k}}
if(best<0)break;let k=best;while(k>2&&senseOpen(w.slice(0,k+1).join(' ')))k--;
const left=w.slice(0,k+1).join(' '),right=w.slice(k+1).join(' ');if(!right)break;
Q.push({t:t!=null?t+span*off/tot:t,s:left});off+=left.length+1;s=right}
Q.push({t:t!=null?t+span*off/tot:t,s})});
for(let i=0;i<Q.length-1;i++){const a=Q[i],b=Q[i+1];
while(a.s&&b.s&&!SEN_END.test(a.s)&&senseOpen(a.s)&&senseWc(a.s)>2&&(b.t==null||a.t==null||b.t-a.t<=8)){const m=a.s.lastIndexOf(' ');b.s=a.s.slice(m+1)+' '+b.s;a.s=a.s.slice(0,m)}}
return Q}
function parseLy(s){const L=[],re=/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;let off=0,sy=0;if(!s)return{sy:0,l:[]};
s.replace(/^\uFEFF/,'').split(/\r?\n/).forEach(line=>{const om=line.match(/^\[offset:\s*(-?\d+)\]/i);if(om){off=+om[1]/1000;return}if(/^\[(ar|ti|al|au|by|length|re|ve|la|id|offset):/i.test(line))return;
const ts=[...line.matchAll(re)],txt=line.replace(re,'').replace(/<\d+:\d+(?:[.:]\d+)?>/g,'').trim();
if(ts.length){sy=1;ts.forEach(m=>L.push({t:Math.max(0,+m[1]*60+ +m[2]+(m[3]?+('0.'+m[3]):0)+off),s:txt}))}else L.push({t:null,s:line.trim()})});
if(sy)return{sy:1,l:senseMerge(L.filter(x=>x.t!=null).sort((a,b)=>a.t-b.t))};
while(L.length&&!L[0].s)L.shift();while(L.length&&!L[L.length-1].s)L.pop();return{sy:0,l:senseMerge(L)}}
const pl=t=>{const y=t.ly||'';if(t._s!==y||!t._p){t._p=parseLy(y);t._s=y}return t._p};
let autoBusy=0;
async function autoLy(ids,force){if(autoBusy||(!S.al&&!force)||!navigator.onLine)return;if(!srcOn('lrclib')&&!srcOn('ovh')&&!srcOn('textyl')){if(force)toast('Aucune source en ligne activée (Paramètres des paroles)',3000);return}autoBusy=1;let n=0,tot=0,err=0;
try{for(const id of ids){const t=TK[id];if(!t||t.ly||(t.nly&&!force))continue;tot++;try{const s=await netLy(t);if(s){t.ly=s.text;t.lys=s.src;delete t.nly;n++}else t.nly=1;await putMeta(t)}catch(e){err=1;break}if(n&&n%3==0)R()}}finally{autoBusy=0}
if(tot){R();toast(err&&!n?'Service de paroles injoignable pour le moment':n?n+' paroles vérifiées trouvées en ligne':'Aucune parole fiable trouvée (utilise la recherche manuelle)',2600)}}

/* ===== import ===== */
const AUD=['mp3','m4a','aac','flac','ogg','oga','opus','wav','weba','mp4','wma'];
const ext=n=>n.split('.').pop().toLowerCase(),bn=n=>n.replace(/\.[^.]+$/,'').toLowerCase().trim();
let importing=0;
async function importFiles(fl){if(importing)return toast('Import déjà en cours');fl=[...fl];const A=[],Ly={};
fl.forEach(f=>{const e=ext(f.name);if(e=='lrc'||e=='txt')Ly[bn(f.name)]=f;else if((f.type||'').startsWith('audio/')||AUD.includes(e))A.push(f)});
if(!A.length&&!Object.keys(Ly).length)return toast('Aucun fichier audio reconnu');
importing=1;const ids=[];let dup=0,bad=0;
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
for(let i=0;i<A.length;i++){const f=A[i];toast('Import '+(i+1)+'/'+A.length+'…',60000);
if(tl().some(t=>t.fn==f.name&&t.sz==f.size)){dup++;continue}
try{const g=await readTags(f),nm=fromName(f.name),d=await duration(f);
if(!d&&!g.t&&!(f.type||'').startsWith('audio/')&&!['mp3','m4a','flac','ogg','wav','opus','aac'].includes(ext(f.name))){bad++;continue}
const m={id:NID++,fn:f.name,sz:f.size,t:g.t||nm.t||f.name,a:g.a||nm.a||'Artiste inconnu',al:g.al||'Sans album',g:g.g||'',tn:g.tn||0,d:d||0,at:Date.now()+i};
let ly=g.ly;if(g.sy&&!(ly&&/\[\d+:\d+/.test(ly)))ly=g.sy;const lf=Ly[bn(f.name)];if(lf)ly=await lf.text();if(ly){m.ly=ly;m.lys='Fichier'}
if(g.cvb)m.cvb=g.cvb;
await bkPend(m);
if(f._h){m.h=f._h;m.dir=f._d}else await putAudio(m.id,f);await putMeta(m);if(m.cvb)m.cv=URL.createObjectURL(m.cvb);TK[m.id]=m;ids.push(m.id)}catch(e){bad++;if(e&&e.name=='QuotaExceededError'){toast('Espace de stockage insuffisant');break}}}
/* fichiers de paroles seuls : rattachés aux titres déjà importés */
let lyN=0;for(const k in Ly){const t=tl().find(x=>bn(x.fn)==k);if(t&&!ids.includes(t.id)){t.ly=(await Ly[k].text());t.lys='Fichier';delete t.nly;await putMeta(t);lyN++}}
rebuild();S.tab=S.tab=='home'||S.tab=='lib'?S.tab:'lib';R();
const parts=[];if(ids.length)parts.push(ids.length+' titre'+(ids.length>1?'s':'')+' ajouté'+(ids.length>1?'s':''));if(lyN)parts.push(lyN+' paroles ajoutées');if(dup)parts.push(dup+' déjà présent'+(dup>1?'s':''));if(bad)parts.push(bad+' ignoré'+(bad>1?'s':''));
toast(parts.join(' · ')||'Rien à importer',2600)}finally{importing=0}
if(ids.length)setTimeout(()=>autoLy(ids),2800);return ids.length}


/* ===== analyse de dossiers (File System Access API) : détecte automatiquement toute la musique d’un dossier,
   sans la copier ; le dossier est mémorisé et re-scanné à chaque ouverture de l’app ===== */
let DIRS=[],PD=0,lastScan=0;
const SCAN=['mp3','m4a','aac','flac','ogg','oga','opus','wav','weba'];
const hasFS=()=>typeof window.showDirectoryPicker=='function';
async function okPerm(h,ask){try{const o={mode:'read'};if(await h.queryPermission(o)=='granted')return true;return !!ask&&(await h.requestPermission(o))=='granted'}catch(e){return false}}
async function walk(dh,out,d=0){for await(const [n,h] of dh.entries()){if(n[0]=='.')continue;if(h.kind=='directory'){if(d<10)await walk(h,out,d+1)}else out.push(h)}}
/* retourne -1 si l’accès n’est pas autorisé, sinon le nombre de titres ajoutés */
async function scanDir(r,ask){if(!(await okPerm(r.h,ask)))return -1;
const hs=[];try{await walk(r.h,hs)}catch(e){return -1}
const A=[],L=[],seen=new Set();
for(const h of hs){const e=ext(h.name);if(e=='lrc'||e=='txt'){L.push(h);continue}if(!SCAN.includes(e))continue;
let f;try{f=await h.getFile()}catch(x){continue}
if(f.size<1e5)continue;seen.add(f.name+'|'+f.size);
if(tl().some(t=>t.fn==f.name&&t.sz==f.size))continue;f._h=h;f._d=r.id;A.push(f)}
const names=new Set(A.map(f=>bn(f.name))),ly=[];
for(const h of L)if(names.has(bn(h.name)))try{ly.push(await h.getFile())}catch(x){}
const n0=tl().length;
if(A.length)await importFiles([...A,...ly]);
const added=Math.max(0,tl().length-n0);
/* titres du dossier qui n’existent plus : retirés de la bibliothèque */
if(hs.length){const gone=tl().filter(t=>t.dir==r.id&&!seen.has(t.fn+'|'+t.sz));for(const t of gone)await delTrack(t.id)}
return added}
async function addFolder(){
if(!hasFS())return $('#fd').click();
let h;try{h=await window.showDirectoryPicker({id:'melodia-music',mode:'read',startIn:'music'})}catch(e){if(e&&e.name=='AbortError')return;try{h=await window.showDirectoryPicker({mode:'read'})}catch(x){if(!x||x.name!='AbortError')toast('Dossier inaccessible');return}}
let r=null;for(const d of await dbDirs()){try{if(await d.h.isSameEntry(h)){r=d;break}}catch(e){}}
if(!r){r={id:Date.now(),name:h.name,h};await putDir(r)}
DIRS=(await dbDirs()).map(d=>({id:d.id,name:d.name}));PD=0;
toast('Analyse de « '+h.name+' »…',60000);R();
const n=await scanDir(r,true);if(n===0)toast('Aucun nouveau morceau dans « '+h.name+' »',2600);else if(n<0)toast('Accès au dossier refusé',2600);R()}
/* actualiser : interactive=true → peut redemander l’autorisation (geste de l’utilisateur) */
async function refreshDirs(ask){if(importing)return;let ds;try{ds=await dbDirs()}catch(e){return}
DIRS=ds.map(d=>({id:d.id,name:d.name}));if(!ds.length){if(ask)toast('Aucun dossier enregistré');return}
let need=0,tot=0;for(const d of ds){const n=await scanDir(d,ask);if(n<0)need=1;else tot+=n}
PD=need;R();if(ask){if(need)toast('Autorisation nécessaire pour accéder au dossier',2600);else if(!tot)toast('Bibliothèque à jour',2000)}}
async function dirDel(id){await delDir(id);DIRS=DIRS.filter(d=>d.id!=id);if(!DIRS.length)PD=0;R();toast('Dossier retiré (les titres déjà ajoutés restent)',2400)}
