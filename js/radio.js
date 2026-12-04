/* Radios : page dédiée, annuaire libre radio-browser.info (flux https seulement, écoute seule) */
Object.assign(P,{radio:'<circle cx="12" cy="13" r="2"/><path d="M8.5 9.5a5 5 0 0 0 0 7M15.5 9.5a5 5 0 0 1 0 7M5.5 6.5a9 9 0 0 0 0 13M18.5 6.5a9 9 0 0 1 0 13"/>'});
const RD={fv:0,q:'',cc:'CG',lg:'',tag:'',res:[],more:0,busy:0,err:'',n:0,cs:null,ls:null,pk:0,pq:'',init:0},RB=['de1','de2','nl1','fi1'].map(x=>'https://'+x+'.api.radio-browser.info'),RPG=50;
const RT=[['','Toutes'],['gospel','Gospel'],['news','Infos'],['pop','Pop'],['rumba','Rumba'],['jazz','Jazz'],['hip hop','Hip-hop'],['religion','Religion'],['classical','Classique']];
async function rbGet(p){let e;for(const b of RB){try{return await J(b+p)}catch(x){e=x}}throw e}
const rmap=x=>({sr:'Radio',id:'r'+x.stationuuid,t:(x.name||'Radio').trim(),a:[x.country,(x.tags||'').split(',').filter(Boolean).slice(0,2).join(', ')].filter(Boolean).join(' · '),img:/^https:/.test(x.favicon||'')?x.favicon:'',pv:x.url_resolved,dl:'',live:1,lic:'Radio en direct'});
const RGN=(()=>{try{return new Intl.DisplayNames(['fr'],{type:'region'})}catch(e){return null}})(),LGN=(()=>{try{return new Intl.DisplayNames(['fr'],{type:'language'})}catch(e){return null}})();
const cap=x=>x?x[0].toUpperCase()+x.slice(1):x,norm=x=>(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const cname=c=>{try{const n=RGN&&RGN.of(c.iso_3166_1);if(n&&n!=c.iso_3166_1)return n}catch(e){}return c.name};
const lname=l=>{try{const n=l.iso_639&&LGN&&LGN.of(l.iso_639);if(n&&n!=l.iso_639)return cap(n)}catch(e){}return cap(l.name)};
const PINC=['CG','CD','FR','CM','CI','SN','GA','BJ','TG','BF','ML','HT','BE','CA'],PINL=['french','lingala','kongo','english','portuguese','arabic','spanish'];
async function rcountries(){try{RD.cs=(await rbGet('/json/countries?hidebroken=true')).filter(c=>c.iso_3166_1&&c.stationcount).map(c=>({v:c.iso_3166_1,n:cname(c),k:c.stationcount})).sort((a,b)=>a.n.localeCompare(b.n,'fr'));R()}catch(e){RD.cs=[]}}
async function rlangs(){try{RD.ls=(await rbGet('/json/languages?hidebroken=true')).filter(l=>l.name&&l.stationcount>=2).map(l=>({v:l.name,n:lname(l),k:l.stationcount})).sort((a,b)=>a.n.localeCompare(b.n,'fr'));R()}catch(e){RD.ls=[]}}
async function rgo(more){if(!navigator.onLine){RD.err='Pas de connexion internet';return R()}
 const k=++RD.n,off=more?RD.res.length:0;if(!more)RD.res=[];RD.err='';RD.busy=1;R();
 try{const r=await rbGet('/json/stations/search?hidebroken=true&is_https=true&order=clickcount&reverse=true&limit='+RPG+'&offset='+off+(RD.cc?'&countrycode='+RD.cc:'')+(RD.lg?'&languageExact=true&language='+encodeURIComponent(RD.lg):'')+(RD.q.trim()?'&name='+encodeURIComponent(RD.q.trim()):'')+(RD.tag?'&tag='+encodeURIComponent(RD.tag):''));
  if(k!=RD.n)return;const l=r.filter(x=>x.url_resolved).map(rmap),seen=new Set(RD.res.map(x=>x.id));RD.res=RD.res.concat(l.filter(x=>!seen.has(x.id)));RD.more=r.length>=RPG;if(!RD.res.length)RD.err='Aucune radio trouvée'}
 catch(e){if(k!=RD.n)return;RD.err='Recherche impossible (service injoignable)'}
 RD.busy=0;R()}
/* Favoris radios : gardés sur l'appareil (localStorage), indépendants de la bibliothèque musicale */
let RF=[];try{RF=JSON.parse(localStorage.getItem('melodia-radios')||'[]').filter(x=>x&&x.id&&x.pv)}catch(e){}
const rfSave=()=>{if(window.BKL)return;try{localStorage.setItem('melodia-radios',JSON.stringify(RF))}catch(e){}};
const rfIs=id=>RF.some(x=>x.id==id);
const rlist=()=>RD.fv?RF:RD.res;
function rfromTrack(t){const k=t&&Object.keys(NETID).find(x=>NETID[x]==t.id);return k?{id:k,t:t.t,a:t.a,img:t.cv&&t.cv!=PH?t.cv:'',pv:t.pv,sr:'Radio',lic:'Radio en direct'}:null}
const rfOn=t=>{const r=rfromTrack(t);return !!r&&rfIs(r.id)};
function rfToggle(r){if(!r)return;const i=RF.findIndex(x=>x.id==r.id);
 if(i<0){RF.unshift({id:r.id,t:r.t,a:r.a,img:r.img,pv:r.pv,sr:r.sr||'Radio',live:1,lic:'Radio en direct',dl:''});toast('Radio ajoutée aux favoris',2000)}
 else{RF.splice(i,1);toast('Radio retirée des favoris',2000)}rfSave();R()}
function rfList(){return RF.length?`<div class="sec">${RF.length} radio${RF.length>1?'s':''} favorite${RF.length>1?'s':''}</div>`+RF.map(rrow).join(''):'<div class="empty">Aucune radio favorite : touche le cœur d’une radio pour l’ajouter.</div>'}
function rstream(i,open){const r=rlist()[i];if(!r)return;const t=netTrack(r),c=cur();
 if(c&&c.id==t.id){if(open){S.st.push('player');R()}else toggle();return}
 const ids=rlist().map(x=>netTrack(x).id);S.q=ids;S.qi=i;S.qn=RD.fv?'Radios favorites':'Radios';
 for(const k in TK)if(TK[k]._net&&!S.q.includes(+k))delete TK[k];
 save();load();if(open){S.st.push('player');R()}}
function rrow(r,i){const nt=NETID[r.id],c=cur(),isc=!!(c&&nt&&c.id==nt),pl=isc&&S.play;
 return `<div class="tk${isc?' act':''}" data-a="rop" data-i="${i}">${cov(r.img||PH,'width:44px;height:44px',14)}<div class="tx"><b>${esc(r.t)}</b><span>${esc(r.a||'')}</span></div><em>direct</em><button class="mi" data-a="rfv" data-i="${i}">${ic('heart',16,rfIs(r.id))}</button><button class="mi" data-a="rpv" data-i="${i}">${ic(pl?'pause':'play',16,!pl)}</button></div>`}
function ropts(){const cc=RD.pk=='cc',src=(cc?RD.cs:RD.ls)||[],tot=src.reduce((a,c)=>a+c.k,0),q=norm(RD.pq.trim()),
 all={v:'',n:cc?'Monde entier':'Toutes les langues',k:cc?tot:0},cur_=cc?RD.cc:RD.lg,pin=cc?PINC:PINL;
 const row=o=>`<div class="set" data-a="rsel" data-v="${esc(o.v)}"><span>${esc(o.n)}</span>${o.k?`<em>${o.k.toLocaleString('fr-FR')}</em>`:''}${cur_==o.v?ic('check',16):''}</div>`;
 if(q){const l=src.filter(o=>norm(o.n).includes(q));return l.length?l.map(row).join(''):'<div class="empty">Aucun résultat</div>'}
 const pd=pin.map(v=>src.find(o=>o.v==v)).filter(Boolean);
 return row(all)+(pd.length?'<div class="rph">Fréquents</div>'+pd.map(row).join(''):'')+'<div class="rph">'+(cc?'Tous les pays':'Toutes les langues')+'</div>'+src.map(row).join('')}
function vRadio(){const hdr=hd(['home','back'],'Radios','Radios en direct du monde entier')
 +`<div class="chips" style="margin:8px 16px 0"><button class="chip${RD.fv?'':' sel'}" data-a="rfmode" data-k="0">Toutes</button><button class="chip${RD.fv?' sel':''}" data-a="rfmode" data-k="1">♥ Favoris (${RF.length})</button></div>`;
 return RD.fv?hdr+rfList():hdr+vRadioAll()}
function vRadioAll(){if(!RD.init){RD.init=1;setTimeout(()=>{rcountries();rlangs();rgo()},0)}
 const cs=RD.cs||[],tot=cs.reduce((a,c)=>a+c.k,0),cc=cs.find(c=>c.v==RD.cc),lg=(RD.ls||[]).find(l=>l.v==RD.lg),
 ccn=RD.cc?(cc?cc.n:RD.cc):'Monde entier',lgn=RD.lg?(lg?lg.n:cap(RD.lg)):'Toutes';
 return ''
 +`<div class="dnote">${tot?'<b>'+tot.toLocaleString('fr-FR')+' radios</b> dans l’annuaire'+(cc?' · '+cc.k+' pour '+esc(cc.n):'')+'. ':''}Écoute seulement, connexion internet nécessaire. Seules les radios en https sont affichées.</div>`
 +`<div class="rpr"><button class="rpb" data-a="rpk" data-k="cc"><small>Pays</small><b>${esc(ccn)} ▾</b></button><button class="rpb" data-a="rpk" data-k="lg"><small>Langue</small><b>${esc(lgn)} ▾</b></button></div>`
 +(RD.pk?`<div class="rpp"><div class="sbar in">${ic('search')}<input id="rps" placeholder="${RD.pk=='cc'?'Chercher un pays':'Chercher une langue'}" value="${esc(RD.pq)}" autocomplete="off"></div><div class="rpl" id="rpl">${ropts()}</div></div>`:'')
 +`<div class="sbar in">${ic('search')}<input id="rq" placeholder="Nom de radio" value="${esc(RD.q)}" autocomplete="off" enterkeyhint="search"></div>`
 +`<div class="chips" style="margin:8px 16px">${RT.map(t=>`<button class="chip${RD.tag==t[0]?' sel':''}" data-a="rtag" data-k="${esc(t[0])}">${t[1]}</button>`).join('')}</div>`
 +`<div class="chips"><button class="chip sel" data-a="rgo">${RD.busy&&!RD.res.length?'Recherche…':'Chercher'}</button></div>`
 +(RD.err?`<div class="empty">${esc(RD.err)}</div>`:'')+(RD.res.length?`<div class="sec">${RD.res.length} radio${RD.res.length>1?'s':''} affichée${RD.res.length>1?'s':''}</div>`+RD.res.map(rrow).join('')+(RD.more?`<div class="chips" style="justify-content:center;margin:6px 0 14px"><button class="chip sel" data-a="rmore">${RD.busy?'Chargement…':'Voir plus'}</button></div>`:''):'')}
Object.assign(LA,{rfv:b=>rfToggle(rlist()[+b.dataset.i]),rfmode:b=>{RD.fv=+b.dataset.k;R()},rpk:b=>{const k=b.dataset.k;RD.pk=RD.pk==k?0:k;RD.pq='';R();if(RD.pk)setTimeout(()=>{const i=$('#rps');if(i)i.focus()},50)},rsel:b=>{const v=b.dataset.v;if(RD.pk=='cc')RD.cc=v;else RD.lg=v;RD.pk=0;RD.pq='';rgo()},rgo:()=>rgo(),rmore:()=>{if(!RD.busy)rgo(1)},rtag:b=>{RD.tag=b.dataset.k;rgo()},rpv:b=>rstream(+b.dataset.i,0),rop:b=>rstream(+b.dataset.i,1)});
document.addEventListener('input',e=>{if(e.target.id=='rq')RD.q=e.target.value});
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='rq'){e.target.blur();rgo()}});
document.addEventListener('input',e=>{if(e.target.id=='rps'){RD.pq=e.target.value;const l=$('#rpl');if(l)l.innerHTML=ropts()}});
