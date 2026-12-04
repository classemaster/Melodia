/* Sources : registre de toutes les sources (musique et sons libres, podcasts, radios, paroles), activation, clés API,
   podcasts multi-annuaires + flux RSS + OPML, radios Radio Garden + adresse directe.
   Les clés restent sur l'appareil (localStorage « melodia-disc ») et sont envoyées seulement au service concerné. */

/* ===== 1. Registre ===== */
/* kf = champs de clé (clé obligatoire) ; own = clé déjà stockée ailleurs ; st = toujours actif ; ly = interrupteur des paroles */
const SX=[
{c:'Podcasts',id:'itunes',n:'Apple Podcasts',note:'Annuaire mondial. Sans clé.'},
{c:'Podcasts',id:'fyyd',n:'fyyd',note:'Annuaire ouvert. Sans clé.'},
{c:'Podcasts',id:'gpodder',n:'gPodder',note:'Annuaire communautaire. Sans clé.'},
{c:'Podcasts',id:'podcastindex',n:'Podcast Index',note:'Le plus grand annuaire ouvert. Clé et secret gratuits.',kf:[['k','Clé API'],['s','Secret API']],url:'https://api.podcastindex.org/'},
{c:'Podcasts',id:'listennotes',n:'Listen Notes',note:'Moteur de recherche de podcasts. Clé gratuite (quota limité).',kf:[['k','Clé API']],url:'https://www.listennotes.com/api/'},
{c:'Podcasts',id:'rss',n:'Flux RSS et OPML',note:'Colle l’adresse d’un flux RSS dans la recherche, ou importe un fichier OPML : fonctionne avec n’importe quel podcast. Sans clé.',st:1},
{c:'Radios',id:'rbrowser',n:'Radio Browser',note:'Annuaire libre de dizaines de milliers de radios. Sans clé.',st:1},
{c:'Radios',id:'rgarden',n:'Radio Garden',note:'Radios du monde entier (accès non officiel, peut cesser de fonctionner). Sans clé, recherche par nom.'},
{c:'Radios',id:'direct',n:'Adresse directe',note:'Dans Radios, « Ajouter par adresse » accepte n’importe quel flux https (.mp3, .aac, .pls, .m3u). Sans clé.',st:1},
{c:'Musique et sons libres',id:'openverse',n:'Openverse',note:'Creative Commons : musique, bruitages, livres audio. Sans clé.'},
{c:'Musique et sons libres',id:'archive',n:'Internet Archive',note:'Audio libre, bruitages, livres audio LibriVox. Sans clé.'},
{c:'Musique et sons libres',id:'wikimedia',n:'Wikimedia Commons',note:'Fichiers audio libres. Sans clé.'},
{c:'Musique et sons libres',id:'audius',n:'Audius',note:'Écoute seule. Sans clé.'},
{c:'Musique et sons libres',id:'ccmixter',n:'ccMixter',note:'Musique et remix Creative Commons. Sans clé.'},
{c:'Musique et sons libres',id:'jamendo',n:'Jamendo',note:'Musique indépendante sous licence libre. Client_id gratuit.',kf:[['jk','Client_id Jamendo']],own:'jk',url:'https://devportal.jamendo.com/'},
{c:'Musique et sons libres',id:'freesound',n:'Freesound',note:'Bruitages et ambiances. Jeton gratuit. Téléchargement seulement pour les sons CC0.',kf:[['k','Jeton API']],url:'https://freesound.org/apiv2/apply/'},
{c:'Musique et sons libres',id:'europeana',n:'Europeana',note:'Enregistrements sonores du patrimoine européen. Clé gratuite.',kf:[['k','Clé API']],url:'https://pro.europeana.eu/page/get-api'},
{c:'Paroles',id:'lrclib',n:'LRCLIB',note:'Paroles synchronisées. Sans clé.',ly:1},
{c:'Paroles',id:'ovh',n:'Lyrics.ovh',note:'Texte seul. Sans clé.',ly:1},
{c:'Paroles',id:'textyl',n:'Textyl',note:'Paroles synchronisées (accès non officiel). Sans clé.',ly:1}];
const SXI={};SX.forEach(s=>SXI[s.id]=s);
function sxVal(s,f){return s.own?String(DC[s.own]||'').trim():key_(s.id,f)}
const sxHas=s=>!s.kf||s.kf.every(f=>sxVal(s,f[0]));
/* source utilisable : activée, et clé renseignée si elle en exige une */
function sxOn(id){const s=SXI[id];if(!s)return true;if(!sxHas(s))return false;if(s.ly)return srcOn(id);return s.st?true:!(DC.on&&DC.on[id]===0)}
const sxTog=id=>{const s=SXI[id];return s.ly?srcOn(id):s.st?true:!(DC.on&&DC.on[id]===0)};

/* ===== 2. Écran « Sources » ===== */
function srow(s){const need=s.kf?(sxHas(s)?'clé ok':'clé obligatoire'):'sans clé',on=sxTog(s.id)&&sxHas(s);
 return `<div class="set" ${s.st?'style="cursor:default"':`data-a="srct" data-m="${s.id}"`}><span>${esc(s.n)}<small style="display:block;font-weight:400;font-size:10px;line-height:1.4;margin-top:3px">${esc(s.note)}</small></span><em>${need}</em>${s.st?'':`<div class="tg${on?' on':''}"></div>`}</div>`
 +(s.kf?`<div class="dcf">${s.kf.map(f=>`<input id="sk_${s.id}_${f[0]}" type="password" placeholder="${esc(f[1])}" value="${esc(sxVal(s,f[0]))}" autocomplete="off" autocapitalize="off" spellcheck="false">`).join('')}<div class="hint" style="margin:0"><a href="${s.url}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">Obtenir une clé gratuite</a></div></div>`:'')}
function vSrcs(){const cats=[...new Set(SX.map(s=>s.c))];
 return hd(['back','back'],'Sources','Musique, podcasts, radios, paroles')
 +`<div class="dnote">Toutes les sources activées sont interrogées en même temps. Une source qui exige une clé reste inactive tant que la clé n’est pas saisie. Les clés restent sur cet appareil, sont envoyées seulement au service concerné, et sont incluses dans ta sauvegarde Melodia.</div>`
 +cats.map(c=>`<div class="sec">${c}</div>`+SX.filter(s=>s.c==c).map(srow).join('')).join('')
 +`<div class="hint">Si un service est en panne ou bloque l’accès depuis une appli web, il est simplement ignoré : les autres répondent quand même. Pour les flux RSS et les téléchargements, Melodia peut passer par une passerelle publique quand l’accès direct est refusé (jamais pour les clés).</div>`}
{const o=vSheet;vSheet=function(){return S.st[S.st.length-1]=='srcs'?vSrcs():o()}}
Object.assign(LA,{srcs:()=>{S.st.push('srcs');R()},srct:b=>{const id=b.dataset.m,s=SXI[id];if(!s||s.st)return;
 if(s.ly){LA.lysrc({dataset:{m:id}});return}
 if(!DC.on)DC.on={};DC.on[id]=sxTog(id)?0:1;dsave();R()}});
document.addEventListener('change',e=>{const m=/^sk_([a-z0-9]+)_([a-z]+)$/.exec(e.target.id||'');if(!m)return;const s=SXI[m[1]],v=e.target.value.trim();if(!s)return;
 if(s.own)DC[s.own]=v;else{if(!DC.k)DC.k={};DC.k[s.id+'.'+m[2]]=v}dsave()});

/* ===== 3. Réseau : accès direct, puis passerelles publiques (jamais pour les requêtes avec clé) ===== */
const hsh=s=>{let h=5381;s=String(s);for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return(h>>>0).toString(36)};
async function fto(u,o,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||12000);try{return await fetch(u,Object.assign({signal:c.signal},o||{}))}finally{clearTimeout(t)}}
async function getTxt(u,test){for(const f of PX){try{const r=await fto(f(u));if(!r.ok)continue;const x=await r.text();if(!test||test(x))return x}catch(e){}}throw 0}
const isJson=x=>/^\s*[\[{]/.test(x);

/* ===== 4. Podcasts : plusieurs annuaires + flux RSS ===== */
const pdur=s=>{s=String(s||'').trim();if(!s)return 0;if(/^\d+(\.\d+)?$/.test(s))return Math.round(+s);return s.split(':').map(Number).reduce((a,v)=>a*60+(v||0),0)};
const epn=(p,k,t,u,d,ms,img)=>({sr:'Podcast',id:'p'+hsh(k),t:t||'Épisode',a:p.n,img:toHttps(img)||p.img,pv:toHttps(u),d:Math.round(+d)||0,dl:'',lic:'Podcast · écoute seulement',dt:ms||''});
const kid=(el,n)=>[...el.children].find(c=>c.tagName==n);
async function rssParse(u){const x=await getTxt(u,t=>/<(rss|rdf:RDF)\b/i.test(t)),d=new DOMParser().parseFromString(x,'text/xml'),ch=d.querySelector('channel');if(!ch)throw 0;
 const tx=(el,n)=>{const e=kid(el,n);return e?(e.textContent||'').trim():''},im=el=>{const e=kid(el,'itunes:image');return e?e.getAttribute('href')||'':''};
 const show={n:tx(ch,'title')||u,a:tx(ch,'itunes:author')||tx(ch,'author')||'Flux RSS',img:toHttps(im(ch)||((kid(ch,'image')&&kid(kid(ch,'image'),'url'))?kid(kid(ch,'image'),'url').textContent.trim():''))};
 const items=[...d.getElementsByTagName('item')].slice(0,100).map(it=>{const en=kid(it,'enclosure'),url=en&&en.getAttribute('url');if(!url||!/^https?:/i.test(url))return null;
  const ty=(en.getAttribute('type')||'').toLowerCase();if(ty&&!/^(audio|video)\//.test(ty)&&!/octet/.test(ty))return null;
  const g=tx(it,'guid')||url,dt=Date.parse(tx(it,'pubDate'));
  return{k:g,t:tx(it,'title'),u:url,d:pdur(tx(it,'itunes:duration')),ms:isNaN(dt)?0:dt,img:im(it)}}).filter(Boolean);
 return{show,items}}
async function rssShow(u){const r=await rssParse(u);return{id:'f'+hsh(u),n:r.show.n,a:r.show.a+' · RSS',img:r.show.img,sr:'rss',feed:u}}
async function rssEps(p){const r=await rssParse(p.feed);return r.items.map(x=>epn(p,x.k,x.t,x.u,x.d,x.ms,x.img))}
async function itEps(p){const r=await J(IT+'lookup?id='+p.id+'&entity=podcastEpisode&limit=40');return(r.results||[]).filter(x=>x.episodeUrl).map(x=>epn(p,'it'+x.trackId,x.trackName,x.episodeUrl,(x.trackTimeMillis||0)/1000,x.releaseDate,''))}
/* annuaires de recherche */
const pcIt=async q=>{const r=await J(IT+'search?media=podcast&entity=podcast&limit=25&term='+encodeURIComponent(q));return(r.results||[]).map(x=>({id:String(x.collectionId),n:x.collectionName,a:(x.artistName||'')+' · Apple',img:(x.artworkUrl600||x.artworkUrl100||'').replace('http:','https:'),sr:'it',feed:toHttps(x.feedUrl||'')}))};
const pcFy=async q=>{const r=await J('https://api.fyyd.de/0.2/search/podcast?count=25&title='+encodeURIComponent(q));return(r.data||[]).filter(x=>x.xmlURL).map(x=>({id:'y'+x.id,n:x.title,a:(x.author||'')+' · fyyd',img:toHttps(x.imgURL||x.layoutImageURL||''),sr:'fy',feed:toHttps(x.xmlURL)}))};
const pcGp=async q=>{const r=await J('https://gpodder.net/search.json?q='+encodeURIComponent(q));return(Array.isArray(r)?r:[]).filter(x=>x.url).slice(0,25).map(x=>({id:'g'+hsh(x.url),n:x.title||x.url,a:'gPodder',img:toHttps(x.scaled_logo_url||x.logo_url||''),sr:'gp',feed:toHttps(x.url)}))};
async function piHdr(){const k=key_('podcastindex','k'),s=key_('podcastindex','s'),d=String(Math.floor(Date.now()/1000)),b=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(k+s+d));return{'X-Auth-Date':d,'X-Auth-Key':k,'Authorization':[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}}
const piGet=async p=>{const r=await fto('https://api.podcastindex.org/api/1.0/'+p,{headers:await piHdr()});if(!r.ok)throw 0;return r.json()};
const pcPi=async q=>{const r=await piGet('search/byterm?max=25&q='+encodeURIComponent(q));return(r.feeds||[]).map(x=>({id:'x'+x.id,ext:x.id,n:x.title,a:(x.author||'')+' · Podcast Index',img:toHttps(x.image||x.artwork||''),sr:'pi',feed:toHttps(x.url||'')}))};
const piEps=async p=>{const r=await piGet('episodes/byfeedid?max=100&id='+p.ext);return(r.items||[]).filter(x=>x.enclosureUrl).map(x=>epn(p,'pi'+x.id,x.title,x.enclosureUrl,x.duration,(x.datePublished||0)*1000,x.image||x.feedImage))};
const lnGet=async p=>{const r=await fto('https://listen-api.listennotes.com/api/v2/'+p,{headers:{'X-ListenAPI-Key':key_('listennotes','k')}});if(!r.ok)throw 0;return r.json()};
const pcLn=async q=>{const r=await lnGet('search?type=podcast&safe_mode=0&q='+encodeURIComponent(q));return(r.results||[]).map(x=>({id:'l'+x.id,ext:x.id,n:x.title_original,a:(x.publisher_original||'')+' · Listen Notes',img:toHttps(x.image||x.thumbnail||''),sr:'ln'}))};
const lnEps=async p=>{const r=await lnGet('podcasts/'+p.ext+'?sort=recent_first');return(r.episodes||[]).filter(x=>x.audio).map(x=>epn(p,'ln'+x.id,x.title,x.audio,x.audio_length_sec,x.pub_date_ms,x.image))};
const PCP=[['itunes',pcIt,'Apple'],['fyyd',pcFy,'fyyd'],['gpodder',pcGp,'gPodder'],['podcastindex',pcPi,'Podcast Index'],['listennotes',pcLn,'Listen Notes']];
pcSearch=async function(){const q=PC.q.trim();if(!q)return;if(!navigator.onLine){PC.err='Pas de connexion internet';return R()}
 const k=PC.n=(PC.n||0)+1;PC.busy=1;PC.err='';PC.res=[];PC.rep='';R();
 if(/^https?:\/\//i.test(q)){try{const s=await rssShow(q);if(k!=PC.n)return;PC.busy=0;PC.res=[s];await pcOpen(s)}catch(e){if(k!=PC.n)return;PC.busy=0;PC.err='Flux illisible : vérifie l’adresse du flux RSS';R()}return}
 const on=PCP.filter(p=>sxOn(p[0])),rs=await Promise.allSettled(on.map(p=>p[1](q)));if(k!=PC.n)return;
 PC.rep=on.map((p,i)=>p[2]+' '+(rs[i].status=='fulfilled'?rs[i].value.length:'✗')).join(' · ');
 const L=rs.filter(x=>x.status=='fulfilled').map(x=>x.value),seen=new Set(),o=[],mx=Math.max(0,...L.map(l=>l.length));
 for(let i=0;i<mx;i++)L.forEach(l=>{const x=l[i];if(!x||!x.n)return;const key=x.feed?x.feed.replace(/\/+$/,'').toLowerCase():norm(x.n+x.a);if(seen.has(key)||seen.has(norm(x.n)))return;seen.add(key);seen.add(norm(x.n));o.push(x)});
 PC.res=o;PC.busy=0;if(!o.length)PC.err=on.length?'Aucun podcast trouvé':'Aucune source de podcasts activée';R()};
pcOpen=async function(p){if(!p)return;const k=PC.o=(PC.o||0)+1;PC.show=p;PC.eps=[];PC.err='';PC.busy=1;R();const sr=p.sr||'it';
 try{let e=[];
  if(sr=='it'){try{e=await itEps(p)}catch(x){}}
  else if(sr=='pi'){try{e=await piEps(p)}catch(x){}}
  else if(sr=='ln'){e=await lnEps(p)}
  if(!e.length&&p.feed){try{e=await rssEps(p)}catch(x){}}
  if(k!=PC.o)return;PC.eps=e;if(!e.length)PC.err='Aucun épisode lisible'}
 catch(x){if(k!=PC.o)return;PC.err='Épisodes injoignables'}PC.busy=0;R()};
const pcKeep=p=>({id:p.id,n:p.n,a:p.a,img:p.img,sr:p.sr,feed:p.feed,ext:p.ext});
Object.assign(LA,{pcfol:b=>{const L=b.dataset.s=='res'?PC.res:b.dataset.s=='sug'?PC.sug:PS,p=L[+b.dataset.i];if(!p)return;const i=PS.findIndex(x=>x.id==p.id);i<0?PS.unshift(pcKeep(p)):PS.splice(i,1);psSave();toast(i<0?'Podcast suivi':'Podcast retiré',1800);R()},
 pcsub:()=>{const p=PC.show,i=PS.findIndex(x=>x.id==p.id);i<0?PS.unshift(pcKeep(p)):PS.splice(i,1);psSave();R()},
 pcopml:()=>OI.click(),
 pcxopml:()=>{const l=PS.filter(p=>p.feed);if(!l.length)return toast('Aucun podcast avec flux RSS à exporter',3000);const e=x=>String(x||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  saveOut(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0"><head><title>Melodia</title></head><body>\n'+l.map(p=>'<outline type="rss" text="'+e(p.n)+'" title="'+e(p.n)+'" xmlUrl="'+e(p.feed)+'"/>').join('\n')+'\n</body></opml>'],{type:'text/x-opml'}),'melodia-podcasts.opml');toast(l.length+' podcast'+(l.length>1?'s':'')+' exporté'+(l.length>1?'s':''),2500)}});
const OI=document.createElement('input');OI.type='file';OI.accept='.opml,.xml,text/xml,text/x-opml';OI.hidden=true;document.body.appendChild(OI);
OI.onchange=async()=>{const f=OI.files[0];OI.value='';if(!f)return;
 try{const d=new DOMParser().parseFromString(await f.text(),'text/xml'),o=[...d.getElementsByTagName('outline')].filter(x=>x.getAttribute('xmlUrl'));let n=0;
  o.forEach(x=>{const u=toHttps(x.getAttribute('xmlUrl')),id='f'+hsh(u);if(PS.some(p=>p.id==id||p.feed==u))return;PS.push({id,n:x.getAttribute('title')||x.getAttribute('text')||u,a:'Flux RSS',img:'',sr:'rss',feed:u});n++});
  psSave();toast(n+' podcast'+(n>1?'s':'')+' importé'+(n>1?'s':'')+(o.length-n?' ('+(o.length-n)+' déjà présent'+(o.length-n>1?'s':'')+')':''),3500);R()}
 catch(e){toast('Fichier OPML illisible',3000)}};
{const o=vPod;vPod=function(){let h=o();if(PC.show)return h;
 h=h.replace('placeholder="Chercher un podcast"','placeholder="Nom du podcast ou adresse d’un flux RSS"');
 h=h.replace('<div class="sec">Mes podcasts</div>',(PC.rep?`<div class="dnote">Sources : ${esc(PC.rep)}</div>`:'')+'<div class="sec">Mes podcasts</div>');
 return h.replace('<div class="hint">Écoute en streaming seulement','<div class="chips" style="margin:10px 16px"><button class="chip" data-a="pcopml">Importer OPML</button><button class="chip" data-a="pcxopml">Exporter OPML</button><button class="chip" data-a="srcs">Sources</button></div><div class="hint">Écoute en streaming seulement')}}

/* ===== 5. Radios : Radio Garden + ajout par adresse directe ===== */
const RX={add:0,url:'',nm:''};
async function rgGet(q){const r=JSON.parse(await getTxt('https://radio.garden/api/search?q='+encodeURIComponent(q),isJson));
 return((r.hits||{}).hits||[]).map(h=>h._source||{}).filter(s=>s.type=='channel'&&s.url).map(s=>{const id=String(s.url).split('/').pop();
  return{sr:'Radio',id:'g'+id,t:String(s.title||'Radio').trim(),a:s.subtitle||'Radio Garden',img:'',pv:'https://radio.garden/api/ara/content/listen/'+id+'/channel.mp3',dl:'',live:1,lic:'Radio en direct'}})}
{const o=rgo;rgo=async function(more){const q=RD.q.trim(),k0=RD.n+1,gp=(!more&&q&&sxOn('rgarden'))?rgGet(q).catch(()=>null):null;
 await o(more);if(!gp)return;const g=await gp;if(RD.n!=k0||!g||!g.length)return;
 const seen=new Set(RD.res.map(x=>x.id)),add=g.filter(x=>!seen.has(x.id));if(add.length){RD.res=RD.res.concat(add);RD.err='';R()}}}
async function radd(){let u=RX.url.trim();const n=RX.nm.trim();if(!/^https:\/\//i.test(u))return toast('L’adresse doit commencer par https://',3500);
 if(/\.(pls|m3u)(\?|$)/i.test(u)){try{const x=await getTxt(u),m=(x.match(/https?:\/\/[^\s"'<>]+/g)||[]).find(v=>v!=u);if(!m)throw 0;u=toHttps(m)}catch(e){return toast('Playlist illisible : essaie l’adresse du flux lui-même',3500)}}
 const id='u'+hsh(u);if(rfIs(id))return toast('Déjà dans tes favoris',2000);
 let host=u;try{host=new URL(u).hostname}catch(e){}
 RF.unshift({id,t:n||host,a:'Adresse directe',img:'',pv:u,sr:'Radio',live:1,lic:'Radio en direct',dl:''});rfSave();RX.url='';RX.nm='';RX.add=0;RD.fv=1;toast('Radio ajoutée aux favoris',2500);R()}
const rxBar=()=>`<div class="chips" style="margin:8px 16px 0"><button class="chip${RX.add?' sel':''}" data-a="rxadd">Ajouter par adresse</button><button class="chip" data-a="srcs">Sources</button></div>`
 +(RX.add?`<div class="dcf"><input id="rxu" placeholder="Adresse du flux (https://…)" value="${esc(RX.url)}" autocomplete="off" autocapitalize="off" spellcheck="false"><input id="rxn" placeholder="Nom de la radio (facultatif)" value="${esc(RX.nm)}" autocomplete="off"><div class="chips" style="justify-content:center"><button class="chip sel" data-a="rxok">Ajouter aux favoris</button></div></div>`:'');
/* Réservé à l'administrateur : « Ajouter par adresse » et « Sources » ne sont plus affichés dans l'écran Radios.
   Pour les remettre : passer RX_SHOW à true. */
const RX_SHOW=false;
{const o=vRadio;vRadio=function(){const h=o();if(!RX_SHOW||RD.fv==2)return h;return h.includes('<div class="rpr">')?h.replace('<div class="rpr">',rxBar()+'<div class="rpr">'):h+rxBar()}}
Object.assign(LA,{rxadd:()=>{RX.add=!RX.add;R()},rxok:()=>radd()});
document.addEventListener('input',e=>{if(e.target.id=='rxu')RX.url=e.target.value;else if(e.target.id=='rxn')RX.nm=e.target.value});
