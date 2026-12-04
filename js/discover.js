/* Découvrir : musique libre ou gratuite (Jamendo, Openverse, Internet Archive, Wikimedia Commons, Audius) ; téléchargement seulement si la licence l’autorise */
const DC={jk:'',k:{},on:{}};
try{Object.assign(DC,JSON.parse(localStorage.getItem('melodia-disc')||'{}'))}catch(e){}
const dsave=()=>{if(window.BKL)return;try{localStorage.setItem('melodia-disc',JSON.stringify(DC))}catch(e){}};
const D={src:0,q:'',res:[],busy:0,err:'',cfg:0,pv:null,cur:null,pl:[],dl:{},n:0,kind:0,rep:''};
/* Les titres trouvés passent par le MÊME lecteur que la bibliothèque (file d'attente, paroles, égaliseur, écran « Now Playing »).
   Ils sont ajoutés en mémoire dans TK avec un identifiant négatif et le drapeau _net (jamais enregistrés dans la bibliothèque). */
const NETID={};let NETN=0;
function netTrack(r){let id=NETID[r.id];if(!id)id=NETID[r.id]=-(++NETN);if(TK[id])return TK[id];
 return TK[id]={id,_net:1,t:r.t,a:r.a||r.sr||'Artiste inconnu',al:r.sr||'Découvrir',g:'',tn:0,d:r.d||0,at:0,cv:r.img||PH,pv:r.pv,dl:r.dl,lz:r.lz,lic:r.lic||'',sr:r.sr||'',live:r.live||0}}
function dstream(i,open){const r=D.res[i];if(!r)return;const t=netTrack(r),c=cur();
 if(c&&c.id==t.id){if(open){S.st.push('player');R()}else toggle();return}
 const ids=D.res.map(x=>netTrack(x).id);S.q=ids;S.qi=i;S.qn='Découvrir';
 for(const k in TK)if(TK[k]._net&&!S.q.includes(+k))delete TK[k];
 save();load();if(open){S.st.push('player');R()}}
const dec=s=>new DOMParser().parseFromString(s||'','text/html').body.textContent;
const J=(u,o)=>fetch(u,o).then(r=>{if(!r.ok)throw 0;return r.json()});
const san=q=>q.replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/g,' ').trim();
const one=x=>Array.isArray(x)?x[0]:x;
/* Sources de musique et de sons libres : toutes interrogées en même temps, résultats mélangés.
   k = types de contenu acceptés (0 musique, 1 sons et bruitages, 2 livres audio) ; une source dont la clé manque est ignorée (voir sources.js) */
const KINDS=['Musique','Sons et bruitages','Livres audio'],KDEF=['gospel','pluie','conte'];
const key_=(id,f)=>String(((DC.k||{})[id+'.'+(f||'k')])||'').trim();
const toHttps=u=>typeof u=='string'?u.replace(/^http:\/\//i,'https://'):u;
const FREE=[
/* Jamendo (clé client_id gratuite, obligatoire) */
{id:'jamendo',n:'Jamendo',k:[0],f:async q=>{if(!DC.jk)return[];const r=await J('https://api.jamendo.com/v3.0/tracks/?format=json&limit=20&audiodlformat=mp32&client_id='+encodeURIComponent(DC.jk)+'&search='+encodeURIComponent(q)+'&order=popularity_total');
 return(r.results||[]).map(x=>({sr:'Jamendo',id:'j'+x.id,t:x.name,a:x.artist_name,al:x.album_name,d:x.duration,img:x.image,pv:x.audio,dl:x.audiodownload_allowed?(x.audiodownload||x.audio):'',lic:x.license_ccurl||'Creative Commons'}))}},
/* Openverse : sous licence Creative Commons (musique, effets sonores, livres audio) */
{id:'openverse',n:'Openverse',k:[0,1,2],f:async(q,kd)=>{const r=await J('https://api.openverse.org/v1/audio/?category='+['music','sound_effect','audiobook'][kd||0]+'&page_size=20&q='+encodeURIComponent(q));
 return(r.results||[]).filter(x=>x.url).map(x=>({sr:'Openverse',id:'o'+x.id,t:x.title||'Sans titre',a:x.creator||'',d:x.duration?Math.round(x.duration/1000):0,img:x.thumbnail||'',pv:x.url,dl:x.url,lic:x.license_url||('CC '+(x.license||''))}))}},
/* Internet Archive : audio sous licence Creative Commons, bruitages, livres audio LibriVox (le fichier est trouvé au moment d'écouter) */
{id:'archive',n:'Internet Archive',k:[0,1,2],f:async(q,kd)=>{kd=kd||0;const w='('+san(q)+') AND mediatype:audio AND '+['licenseurl:*creativecommons*','(subject:sfx OR subject:"sound effects" OR subject:"field recording" OR subject:ambience)','collection:librivoxaudio'][kd];
 const r=await J('https://archive.org/advancedsearch.php?q='+encodeURIComponent(w)+'&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=creator&rows=20&sort%5B%5D=downloads+desc&output=json');
 return((r.response||{}).docs||[]).map(x=>({sr:'Internet Archive',id:'a'+x.identifier,t:one(x.title)||x.identifier,a:one(x.creator)||'',img:'https://archive.org/services/img/'+encodeURIComponent(x.identifier),lic:kd==2?'Domaine public (LibriVox)':'Licence libre (Internet Archive)',
 lz:async()=>{const m=await J('https://archive.org/metadata/'+encodeURIComponent(x.identifier)),f=(m.files||[]).filter(z=>/\.(mp3|ogg|m4a)$/i.test(z.name)&&!/sample/i.test(z.format||'')),g=f.find(z=>/mp3/i.test(z.name))||f[0];if(!g)throw 0;return'https://archive.org/download/'+encodeURIComponent(x.identifier)+'/'+g.name.split('/').map(encodeURIComponent).join('/')}}))}},
/* Wikimedia Commons : fichiers audio libres */
{id:'wikimedia',n:'Wikimedia Commons',k:[0,1,2],f:async q=>{const r=await J('https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=20&prop=imageinfo&iiprop=url%7Cmime%7Cextmetadata&format=json&origin=*&gsrsearch='+encodeURIComponent(san(q)+' filetype:audio'));
 return Object.values((r.query||{}).pages||{}).sort((x,y)=>x.index-y.index).map(p=>{const ii=(p.imageinfo||[])[0];if(!ii||!/^audio\//.test(ii.mime||''))return null;const e=ii.extmetadata||{},v=k=>e[k]?dec(e[k].value):'';
 return{sr:'Wikimedia',id:'w'+p.pageid,t:v('ObjectName')||p.title.replace(/^File:/,'').replace(/\.\w+$/,''),a:v('Artist'),pv:ii.url,dl:ii.url,lic:v('LicenseShortName')||'Licence libre (Wikimedia Commons)'}}).filter(Boolean)}},
/* Audius : écoute gratuite seulement */
{id:'audius',n:'Audius',k:[0],f:async q=>{const r=await J('https://api.audius.co/v1/tracks/search?app_name=melodia&limit=20&query='+encodeURIComponent(q));
 return(r.data||[]).filter(x=>x.is_streamable!==false).map(x=>({sr:'Audius',id:'u'+x.id,t:x.title,a:(x.user||{}).name||'',d:x.duration,img:x.artwork?(x.artwork['480x480']||x.artwork['150x150']||''):'',pv:'https://api.audius.co/v1/tracks/'+encodeURIComponent(x.id)+'/stream?app_name=melodia',dl:'',lic:'Audius'}))}},
/* ccMixter : remix et musique Creative Commons (sans clé) */
{id:'ccmixter',n:'ccMixter',k:[0],f:async q=>{const r=await J('https://ccmixter.org/api/query?f=json&limit=20&sort=rank&dir=desc&search_type=all&search='+encodeURIComponent(q));
 return(Array.isArray(r)?r:[]).map(x=>{const f=(x.files||[]).find(z=>/\.mp3(\?|$)/i.test(z.download_url||''));if(!f)return null;
 return{sr:'ccMixter',id:'m'+x.upload_id,t:x.upload_name,a:x.user_real_name||x.user_name||'',pv:toHttps(f.download_url),dl:toHttps(f.download_url),lic:x.license_url||'Creative Commons (ccMixter)'}}).filter(Boolean)}},
/* Freesound : bruitages et ambiances (jeton gratuit obligatoire). Téléchargement seulement pour les sons CC0 ; les autres : écoute seule */
{id:'freesound',n:'Freesound',k:[1],f:async q=>{const t=key_('freesound');if(!t)return[];const r=await J('https://freesound.org/apiv2/search/text/?page_size=20&fields=id,name,username,duration,previews,license&query='+encodeURIComponent(q)+'&token='+encodeURIComponent(t));
 return(r.results||[]).filter(x=>x.previews).map(x=>{const u=x.previews['preview-hq-mp3']||x.previews['preview-lq-mp3'],z=/zero|publicdomain/i.test(x.license||'');
 return{sr:'Freesound',id:'f'+x.id,t:x.name,a:x.username,d:Math.round(x.duration||0),pv:u,dl:z?u:'',lic:x.license||'Creative Commons (Freesound)'}})}},
/* Europeana : enregistrements sonores du patrimoine européen, réutilisation libre (clé gratuite obligatoire) */
{id:'europeana',n:'Europeana',k:[0,1,2],f:async q=>{const t=key_('europeana');if(!t)return[];const r=await J('https://api.europeana.eu/record/v2/search.json?rows=20&profile=standard&media=true&reusability=open&qf=TYPE:SOUND&wskey='+encodeURIComponent(t)+'&query='+encodeURIComponent(q));
 return(r.items||[]).map(x=>{const u=toHttps(one(x.edmIsShownBy)||'');if(!/\.(mp3|ogg|oga|wav|m4a|flac)(\?|$)/i.test(u))return null;
 return{sr:'Europeana',id:'e'+x.id,t:one(x.title)||'Sans titre',a:one(x.dcCreator)||'',img:toHttps(one(x.edmPreview)||''),pv:u,dl:u,lic:one(x.rights)||'Réutilisation libre (Europeana)'}}).filter(Boolean)}}];
async function freeAll(q){const kd=D.kind||0;q=q||KDEF[kd];const on=FREE.filter(s=>s.k.includes(kd)&&sxOn(s.id));
 if(!on.length)throw{msg:'Aucune source activée pour ce type : ouvre les trois points pour en activer.'};
 const rs=await Promise.allSettled(on.map(s=>s.f(q,kd)));
 D.rep=on.map((s,i)=>s.n+' '+(rs[i].status=='fulfilled'?rs[i].value.length:'✗')).join(' · ');
 const ok=rs.filter(x=>x.status=='fulfilled').map(x=>x.value);if(!ok.length)throw 0;
 const o=[],n=Math.max(0,...ok.map(l=>l.length));for(let i=0;i<n;i++)ok.forEach(l=>{if(l[i])o.push(Object.assign({},l[i],{pv:toHttps(l[i].pv),dl:toHttps(l[i].dl)}))});return o}
const SRC=[freeAll];
const NOTE=['Cherche en même temps dans toutes les sources activées (touche les trois points pour les voir, les activer ou ajouter une clé). Le téléchargement dépend de la licence de chaque titre.'];
const HINT=['Titre, artiste ou mot-clé (vide = exemple)'];
const dok=()=>1;
function drow(r,i){const y=0,nt=NETID[r.id],c=cur(),isc=!y&&!!(c&&nt&&c.id==nt),pl=isc&&S.play,own=tl().some(t=>t.src==r.id);
return `<div class="tk${isc?' act':''}"${y?'':` data-a="dop" data-i="${i}"`}>${cov(r.img||PH,'width:44px;height:44px',14)}<div class="tx"><b>${esc(r.t)}</b><span>${esc(r.a||'')}${r.sr?' · '+esc(r.sr):''}</span></div>${r.d?`<em>${fmt(r.d)}</em>`:''}<button class="mi" data-a="${y?'dyt':'dpv'}" data-i="${i}">${ic(pl?'pause':'play',16,!pl)}</button>${y?'':r.dl||r.lz?`<button class="mi" data-a="ddl" data-i="${i}">${own?ic('check',16):D.dl[r.id]==1?'…':ic('imp',16)}</button>`:'<em>écoute seule</em>'}</div>`}
function vDisc(){const s=0;
return hd(['home','back'],'Découvrir','Musique, sons et livres audio libres',`<button class="rb" data-a="srcs">${ic('dots',16,1)}</button>`)
+`<div class="dnote">${NOTE[s]}</div>`
+`<div class="sbar in">${ic('search')}<input id="dq" placeholder="${HINT[s]}" value="${esc(D.q)}" autocomplete="off" enterkeyhint="search"></div>`
+`<div class="chips dkinds">${KINDS.map((k,i)=>`<button class="chip${(D.kind||0)==i?' sel':''}" data-a="dkind" data-k="${i}">${k}</button>`).join('')}</div>`
+`<div class="dgow"><button class="chip sel dgob" data-a="dgo">${D.busy?'Recherche…':'Chercher'}</button></div>`
+(D.err?`<div class="empty">${esc(D.err)}</div>`:'')+(D.rep?`<div class="dnote">Sources : ${esc(D.rep)}</div>`:'')+(D.res.length?'<div class="sec">Résultats</div>'+D.res.map(drow).join(''):'')}
async function dgo(){const s=D.src,q=D.q.trim(),k=++D.n;D.err='';D.res=[];D.rep='';
if(!dok()){D.err='Renseigne d’abord la clé de cette source ci-dessus.';return R()}
if(!navigator.onLine){D.err='Pas de connexion internet';return R()}
D.busy=1;R();
try{const r=await SRC[s](q);if(k!=D.n)return;D.res=r;if(!r.length)D.err='Aucun résultat'}catch(e){if(k!=D.n)return;D.err=(e&&e.msg)||'Recherche impossible (service injoignable)'}
D.busy=0;R()}
/* Téléchargement : accès direct, puis passerelles publiques (certains sites interdisent l’accès direct depuis une appli web) ; délai max 60 s */
const PX=[u=>u,u=>'https://corsproxy.io/?url='+encodeURIComponent(u),u=>'https://api.allorigins.win/raw?url='+encodeURIComponent(u),u=>'https://api.codetabs.com/v1/proxy?quest='+encodeURIComponent(u)];
async function grab(u){const ac=new AbortController(),to=setTimeout(()=>ac.abort(),60000);try{const x=await fetch(u,{signal:ac.signal});if(!x.ok)throw 0;const b=await x.blob();if(b.size<20000||/html|json|text/.test(b.type))throw 0;return b}finally{clearTimeout(to)}}
/* Copie du fichier dans le dossier Téléchargements du téléphone (téléchargement normal du navigateur) */
function saveOut(b,n){try{const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=n.replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim();document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)}catch(e){}}
async function dget(r){if(!r||!(r.dl||r.lz))return;if(tl().some(t=>t.src==r.id))return toast('Déjà dans ta bibliothèque');if(D.dl[r.id]==1)return;
D.dl[r.id]=1;R();toast('Téléchargement en cours…',2500);let ok=0,src='';
try{if(r.lz){const u=await r.lz();r.pv=r.dl=u;r.lz=0}src=r.dl;let b;for(const u of[...new Set([r.dl,r.pv])].filter(Boolean)){for(const f of PX){try{b=await grab(f(u));break}catch(e){}}if(b)break}if(!b)throw{name:'NetErr'};
const ex=((b.type.match(/audio\/(?:x-)?(mpeg|mp3|ogg|wav|flac|mp4|aac|webm)/)||[])[1]||(src.match(/\.(mp3|ogg|wav|flac|m4a|aac|opus)(?:\?|$)/i)||[])[1]||'mp3').replace('mpeg','mp3').replace('mp4','m4a');
const m={id:NID++,fn:r.t+'.'+ex,sz:b.size,t:r.t,a:r.a||'Artiste inconnu',al:r.al||'Sans album',g:'',tn:0,d:r.d||0,at:Date.now(),src:r.id,lic:r.lic||''};
try{if(r.img){const ib=await grab(r.img).catch(()=>null)||await(await fetch(r.img)).blob();if(/^image\//.test(ib.type))m.cvb=ib}}catch(e){}
await putAudio(m.id,b);await putMeta(m);if(m.cvb)m.cv=URL.createObjectURL(m.cvb);TK[m.id]=m;rebuild();saveOut(b,m.fn);ok=1}
catch(e){delete D.dl[r.id];R();if(e&&e.name=='QuotaExceededError')toast('Espace de stockage insuffisant',3200);
else if(src)askConfirm('Téléchargement bloqué\n\nCe site bloque le téléchargement direct depuis l’appli. Ouvrir le fichier dans le navigateur pour l’enregistrer sur le téléphone ? (tu pourras ensuite l’importer dans Melodia avec Profil › Importer)',{ok:'Ouvrir'}).then(o=>{if(o)window.open(src,'_blank')});
else if(!src)toast('Fichier introuvable pour ce titre',3000);return}
delete D.dl[r.id];R();if(ok)toast('Ajouté à ta bibliothèque et enregistré dans Téléchargements',3200)}
Object.assign(LA,{
dgo:()=>dgo(),dcfg:()=>{S.st.push('srcs');R()},dkind:b=>{D.kind=+b.dataset.k;D.res=[];D.err='';D.rep='';R()},
dpv:b=>dstream(+b.dataset.i,0),dop:b=>dstream(+b.dataset.i,1),
ddl:b=>dget(D.res[+b.dataset.i])});
document.addEventListener('input',e=>{if(e.target.id=='dq')D.q=e.target.value});
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='dq'){e.target.blur();dgo()}});
