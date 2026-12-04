/* Rendu, gestion des clics, paroles synchronisées, thème, démarrage */
let LK=-2,LU=0;
/* si un écran plante, on l'affiche au lieu de laisser une page blanche */
const errBox=e=>`<div class="empty">Erreur d’affichage :<br><b>${esc(e&&e.message||e)}</b><br><small>${esc(String(e&&e.stack||'').split('\n').slice(1,3).join(' '))}</small></div><div class="ctl" style="justify-content:center"><button class="btn" data-a="back">Fermer</button></div>`;
/* avertissements du navigateur sans gravité (ex. « ResizeObserver loop… ») : on ne les affiche pas */
const benign=m=>/ResizeObserver|^Script error\.?$/i.test(String(m||''));
addEventListener('error',e=>{if(benign(e.message))return e.stopImmediatePropagation();toast('Erreur : '+String(e.message||'').slice(0,90),6000)});
addEventListener('unhandledrejection',e=>{const m=e.reason&&e.reason.message||e.reason||'';if(benign(m))return;toast('Erreur : '+String(m).slice(0,90),6000)});
function R(){pbQ=-1;t1Q='';const v={home:vHome,search:vSearch,disc:vDisc,radio:vRadio,lib:vLib,prof:vProf}[S.tab];const m=$('#main'),y=m.scrollTop,sh=$('#sheet'),sy=sh.scrollTop,ly=$('#lyv'),ls=ly?ly.scrollTop:0,top=S.st[S.st.length-1];
try{m.innerHTML=v()}catch(e){m.innerHTML=errBox(e)}m.scrollTop=y;
const t=cur(),on=!!(t&&S.act&&!S.mh);$('#mini').classList.toggle('on',on);$('#mini').style.transform='';$('#mpk').classList.toggle('on',!!(t&&S.act&&S.mh));$('#app').classList.toggle('hm',on);
if(t)$('#mini').innerHTML=`${cov(t.id,'width:46px;height:46px',23)}<div class="tx" data-a="push" data-m="player"><b>${esc(t.t)}</b><span>${esc(t.a)}</span></div><button class="mi" data-a="pv">${ic('prev',16,1)}</button><button class="rb pl" data-a="toggle" style="width:42px;height:42px">${ic(S.play?'pause':'play',16,!S.play)}</button><button class="mi" data-a="nx">${ic('next',16,1)}</button><div class="pbar" id="pb"></div>`;
$('#nav').innerHTML=[['home','home'],['search','search'],['disc','cloud'],['radio','radio'],['lib','lib']].map(a=>`<button class="rb${S.tab==a[0]?' on':''}" data-a="tab" data-t="${a[0]}">${ic(a[1],20)}</button>`).join('');
sh.classList.toggle('open',S.st.length>0);const focus=document.activeElement&&document.activeElement.id,sel=document.activeElement&&document.activeElement.selectionStart;
try{sh.innerHTML=vSheet()}catch(e){sh.innerHTML=errBox(e)}if(top==R.top){sh.scrollTop=sy;const l2=$('#lyv');if(l2)l2.scrollTop=ls}R.top=top;LK=-2;fit();nav();if(window.lcScroll)lcScroll();
if(focus&&/^(lt|ti|ta|tl|pn|lst|lsa|lvt|lva|gp\d+)$/.test(focus)){const e=$('#'+focus);if(e){e.focus();try{e.setSelectionRange(sel,sel)}catch(x){}}}}
function fit(){const n=$('#nav');if(n)document.documentElement.style.setProperty('--nh',n.offsetHeight+'px')}
addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,200));
/* ===== actions ===== */
document.addEventListener('click',e=>{unlock();const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,i=+b.dataset.i,m=b.dataset.m,tid=()=>S.st[S.st.length-1];
const A={hm:()=>{S.st.push('hm');R()},tm:()=>{S.mn=i;S.mq=b.dataset.q||'';S.st.push('tm');R()},nxt:()=>{if(S.qi<0){S.q=[i];S.qi=0;return load()}S.q.splice(S.qi+1,0,i);save();toast('Sera lu ensuite')},addto:()=>{S.st.push('addto');R()},
addpl:()=>{const c=co(b.dataset.k);if(c.l.includes(S.mn))toast('Déjà dans la playlist');else{c.l.push(S.mn);save();toast('Ajouté à « '+c.n+' »')}S.st.splice(-2);R()},
newpl:()=>{S.pk={k:null,name:'',sel:[S.mn],q:''};S.st[S.st.length-1]='pick';R()},rmfrom:()=>{const c=co(S.mq);c.l.splice(c.l.indexOf(S.mn),1);save();S.st.pop();R();toast('Retiré de la playlist')},
mkpl:()=>{S.pk={k:null,name:'',sel:[],q:''};S.st.push('pick');R()},savq:()=>{if(!S.q.length)return;S.pk={k:null,name:'',sel:[...S.q],q:''};S.st.push('pick');R()},
edpl:()=>{const c=co(b.dataset.k);S.pk={k:b.dataset.k,name:c.n,sel:[...c.l],q:''};S.st.push('pick');R()},pks:()=>{const j=S.pk.sel.indexOf(i);j<0?S.pk.sel.push(i):S.pk.sel.splice(j,1);pkUpd()},
pksave:()=>{const n=S.pk.name.trim();if(!n)return toast('Donne un nom à ta playlist');if(!S.pk.sel.length)return toast('Choisis au moins un titre');
if(S.pk.k){const c=co(S.pk.k);c.n=n;c.l=[...S.pk.sel];S.st.pop();toast('Playlist enregistrée')}else{PL.push({n,s:'Playlist',u:1,l:[...S.pk.sel]});S.st=[];S.tab='lib';S.lib=0;toast('Playlist « '+n+' » créée')}S.pk=null;save();R()},
pkdel:async()=>{const c=co(S.pk.k),x=PL.indexOf(c);if(!await askConfirm('Supprimer la playlist « '+c.n+' » ?',{ok:'Supprimer'}))return;PL.splice(x,1);S.fv=S.fv.filter(k=>k!='p'+x).map(k=>k[0]=='p'&&/^\d+$/.test(k.slice(1))&&+k.slice(1)>x?'p'+(+k.slice(1)-1):k);S.pk=null;S.st=[];S.tab='lib';save();R();toast('Playlist supprimée')},
eqon:()=>{S.eqOn=!S.eqOn;applyEq();save();R()},tab:()=>{S.tab=b.dataset.t;S.st=[];R()},play:()=>play(i,b.dataset.q),playgo:()=>{S.mh=0;if(!(cur()&&cur().id==i))play(i,b.dataset.q);S.st=['player'];R()},toggle,nx:()=>nx(),pv,like:()=>like(i),enq:()=>{S.q.push(i);if(S.qi<0){S.qi=0;load()}save();toast('Ajouté à la file');R()},
push:()=>{S.st.push(m);R()},back:()=>{S.st.pop();R()},open:()=>{S.st.push(b.dataset.k);R()},
plq:()=>{const l=lst(b.dataset.k);if(!l.length)return toast('Cette liste est vide');S.q=[...l];S.qn=qname(b.dataset.k);S.qi=0;load()},
plsh:()=>{const l=lst(b.dataset.k);if(!l.length)return toast('Cette liste est vide');S.qn=qname(b.dataset.k);S.q=[...l].sort(()=>Math.random()-.5);S.qi=0;S.sh=true;load()},
fo:()=>{const k=b.dataset.k,j=S.fo.indexOf(k);j<0?S.fo.push(k):S.fo.splice(j,1);save();R()},mix:()=>{S.q=[...S.q.slice(0,S.qi+1),...S.q.slice(S.qi+1).sort(()=>Math.random()-.5)];save();R();toast('File mélangée')},
nm:()=>{S.nm=!S.nm;fx();save();R()},d3:()=>{S.d3=!S.d3;fx();save();R()},ql:()=>{S.ql=(S.ql+1)%3;fx();save();R()},menu:()=>{S.tab='prof';S.st=[];R()},
enqall:()=>{const l=lst(b.dataset.k);if(!l.length)return;S.q.push(...l);if(S.qi<0){S.qi=0;load()}save();R();toast('Ajouté à la file')},
av:()=>{S.av=(S.av+1)%8;save();R()},hist:()=>{S.rec=[];save();R();toast('Historique effacé')},fv:()=>{const k=b.dataset.k,j=S.fv.indexOf(k);j<0?S.fv.push(k):S.fv.splice(j,1);save();R()},home:()=>{S.tab='home';S.st=[];R()},ty:()=>{S.ty=i;R()},
flt:()=>{S.flt=i;R()},lib:()=>{S.lib=i;R()},sh:()=>{S.sh=!S.sh;R()},rp:()=>{S.rp=(S.rp+1)%3;R()},toast:()=>toast(m),sq:()=>{S.sq=m;addRs(m);R()},pre:()=>{S.eq=[...PRE[m]];applyEq();save();R()},
dark:()=>{const d=!dk();S.dark=d;thm();save();R()},sleep:()=>{S.sleep=S.sleep==0?15:S.sleep==15?30:S.sleep==30?60:0;clearTimeout(slp);if(S.sleep)slp=setTimeout(()=>{if(S.play)toggle();S.sleep=0;R()},S.sleep*6e4);R()},
qp:()=>{S.qi=i;load()},rm:()=>{S.q.splice(i,1);if(i<S.qi)S.qi--;else if(i==S.qi){if(S.q.length){S.qi%=S.q.length;load()}else{S.qi=-1;stop();S.st=[]}}R()},clr:()=>{S.q=[];S.qi=-1;stop();S.st=[];save();R()},
/* import, paroles, infos */
imp:()=>$('#fi').click(),scan:()=>addFolder(),resc:()=>refreshDirs(true),dirdel:()=>dirDel(i),lyfile:()=>$('#fl').click(),lyr:()=>{if(tid()!='lyr'){S.st.push('lyr');R()}},lyoff:async()=>{const t=cur();if(!t)return;const d=+b.dataset.d;t.lo=d?Math.round(((t.lo||0)+d)*10)/10:0;if(!t._net)await putMeta(t);LK=-2;const o=$('#lyo');if(o)o.textContent=lyOff(t)},
lysense:()=>{try{localStorage.setItem(SENSE_KEY,senseOn()?'0':'1')}catch(e){}Object.values(TK).forEach(t=>{if(t)t._p=null});R();toast(senseOn()?'Paroles regroupées par phrases':'Paroles d’origine')},
lyedit:()=>{const t=TK[i];if(!t)return;S.le={id:t.id,text:t.ly||'',src:t.lys||'',orig:t.ly||'',d:t.lyd||0};S.st.push('lyedit');R()},
lysave:async()=>{const t=TK[S.le.id],s=S.le.text.trim();if(!t)return;if(s){if(s!=t.ly)t.lo=0;t.ly=s;t.lys=S.le.src||'Manuel';if(S.le.d)t.lyd=S.le.d;else delete t.lyd;delete t.nly}else{delete t.ly;delete t.lys;delete t.lyd;delete t.lo}await putMeta(t);S.st.pop();S.le=null;R();toast(s?'Paroles enregistrées':'Paroles supprimées')},
lydel:async()=>{const t=TK[S.le.id];if(!t||!await askConfirm('Supprimer les paroles de « '+t.t+' » ?',{ok:'Supprimer'}))return;delete t.ly;delete t.lys;await putMeta(t);S.st.pop();S.le=null;R();toast('Paroles supprimées')},
lynet:()=>lsOpen(i),
lyauto:()=>{S.al=!S.al;save();R();if(S.al)autoLy(lst('all'))},lyall:()=>{if(!navigator.onLine)return toast('Pas de connexion internet');const l=tl().filter(t=>!t.ly).map(t=>t.id);if(!l.length)return toast('Tous les titres ont des paroles');toast('Recherche en cours…',4000);autoLy(l,true)},
seekl:()=>{const c=cur();if(c&&c.live)return lvSync(+b.dataset.s);seek(+b.dataset.s);if(!S.play)toggle()},
tedit:()=>{const t=TK[i];if(!t)return;S.te={id:t.id,t:t.t,a:t.a,al:t.al==='Sans album'?'':t.al};S.st.push('ted');R()},
tsave:async()=>{const t=TK[S.te.id];if(!t)return;const n={t:S.te.t.trim(),a:S.te.a.trim(),al:S.te.al.trim()};if(!n.t)return toast('Le titre ne peut pas être vide');
if(n.t!=t.t||n.a!=t.a)delete t.nly;t.t=n.t;t.a=n.a||'Artiste inconnu';t.al=n.al||'Sans album';await putMeta(t);rebuild();S.te=null;S.st.pop();R();toast('Infos enregistrées')},
tdel:async()=>{const t=TK[i];if(t&&await askConfirm('Supprimer « '+t.t+' » de la bibliothèque ?\n\nLe fichier importé sera effacé de cet appareil.',{ok:'Supprimer'}))delTrack(i)}};
if(A[a]){A[a]();e.stopPropagation()}else if(LA[a]){LA[a](b);e.stopPropagation()}});
async function delTrack(id){const was=S.q[S.qi]==id,before=S.q.slice(0,Math.max(S.qi,0)).filter(x=>x==id).length;
S.like=S.like.filter(x=>x!=id);S.rec=S.rec.filter(x=>x!=id);PL.forEach(p=>p.l=p.l.filter(x=>x!=id));S.q=S.q.filter(x=>x!=id);S.qi-=before;
if(was){stop();if(S.q.length)S.qi=Math.min(S.qi+0,S.q.length-1);else S.qi=-1;S.st=S.st.filter(x=>x!='player'&&x!='lyr')}
const t=TK[id];if(t&&t.cv)URL.revokeObjectURL(t.cv);delete TK[id];try{await dbDel(id)}catch(e){}rebuild();S.st=S.st.filter(x=>x!='tm');save();R();toast('Titre supprimé')}
document.addEventListener('input',e=>{const t=e.target;if(t.id=='pn'){S.pk.name=t.value;return pkUpd()}if(t.id=='pq'){S.pk.q=t.value;return pkUpd()}if(t.id=='qi'){S.sq=t.value;R();const q=$('#qi');q.focus();q.setSelectionRange(q.value.length,q.value.length)}
else if(t.id=='lt')S.le.text=t.value;else if(t.id=='ti')S.te.t=t.value;else if(t.id=='ta')S.te.a=t.value;else if(t.id=='tl')S.te.al=t.value;
else if(t.id=='vo'){S.vol=t.value/100;t.style.setProperty('--p',t.value+'%');init();vol();save();if(t.value>=100&&!toast.vh){toast.vh=1;toast('Volume max de l’app : le reste se règle avec les boutons de volume du téléphone',3200)}}
else if(t.dataset.eq){const g=+t.value;S.eq[t.dataset.eq]=g;const gl=$('#g'+t.dataset.eq);if(gl)gl.textContent=(g>0?'+':'')+g;t.style.setProperty('--p',(g+12)/24*100+'%');applyEq();save()}
else if(t.id=='sk'){S.drag=1;t.style.setProperty('--p',t.value/10+'%')}});
/* ===== barre de progression : glisser dans les deux sens, zone tactile élargie (le doigt n'a plus à viser le petit rond) ===== */
let skd=null,skT=0;
const skVal=(sk,x)=>{const r=sk.getBoundingClientRect();return Math.round(Math.min(1,Math.max(0,(x-r.left-12)/Math.max(1,r.width-24)))*1000)};
const skSet=(sk,v)=>{sk.value=v;sk.style.setProperty('--p',v/10+'%');const t=cur(),t1=$('#t1');if(t&&t1)t1.textContent=fmt(v/1000*dur(t))};
document.addEventListener('pointerdown',e=>{const sk=$('#sk');if(!sk||skd||(e.pointerType=='mouse'&&e.button))return;const r=sk.getBoundingClientRect();
if(!r.width||e.clientX<r.left-14||e.clientX>r.right+14||e.clientY<r.top-20||e.clientY>r.bottom+20)return;
skd={id:e.pointerId};S.drag=1;skSet(sk,skVal(sk,e.clientX));e.preventDefault()},true);
document.addEventListener('pointermove',e=>{if(!skd||e.pointerId!=skd.id)return;const sk=$('#sk');if(sk)skSet(sk,skVal(sk,e.clientX))});
const skEnd=e=>{if(!skd||e.pointerId!=skd.id)return;skd=null;skT=Date.now();S.drag=0;const sk=$('#sk');if(sk&&cur())seek(sk.value/1000*dur(cur()))};
document.addEventListener('pointerup',skEnd);document.addEventListener('pointercancel',skEnd);
document.addEventListener('touchmove',e=>{if(skd)e.preventDefault()},{passive:false});
document.addEventListener('click',e=>{if(Date.now()-skT<450){e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('change',async e=>{const t=e.target;if(t.id=='sk'){S.drag=0;if(cur())seek(t.value/1000*dur(cur()))}
else if(t.id=='fi'||t.id=='fd'){const f=[...t.files],fd=t.id=='fd';t.value='';Promise.resolve(importFiles(f)).then(n=>{if(fd&&f.length)mfBanner(n)})}
else if(t.id=='fl'){const f=t.files[0];t.value='';if(f&&S.le){S.le.text=(await f.text()).replace(/^\uFEFF/,'');R();toast('Fichier chargé : vérifie puis enregistre')}}});
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='qi'){addRs(e.target.value);e.target.blur();R()}});
['wheel','touchmove'].forEach(n=>document.addEventListener(n,e=>{if(e.target.closest&&e.target.closest('#lyv'))LU=Date.now()},{passive:true}));
function thm(){const d=document.documentElement;S.dark===null?d.removeAttribute('data-theme'):d.dataset.theme=S.dark?'dark':'light'}
let tkT=0,pbQ=-1,t1Q='';
/* boucle de lecture : allégée (cadence réduite, aucune écriture dans le DOM si rien n’a changé) pour ne pas gêner le défilement */
function tick(ts){requestAnimationFrame(tick);if(document.hidden)return;const t=cur();if(!t)return;
const sk=$('#sk'),lv0=$('#lyv'),lq0=$('#lpv'),gap=(sk||lv0||lq0)?50:250;if(ts-tkT<gap)return;tkT=ts;
const p=t.live?livePos(t):pos(),d=dur(t),pc=t.live?0:Math.min(100,p/d*100);
if(sk){if(!S.drag){const v=p/d*1000;if(Math.abs(v-sk.value)>.5){sk.value=v;sk.style.setProperty('--p',pc+'%')}}const t1=$('#t1');if(t1){const x=fmt(S.drag?sk.value/1000*d:p);if(x!==t1Q){t1Q=x;t1.textContent=x}}}
const q=Math.round(pc*4)/4;if(q!==pbQ){pbQ=q;const pb=$('#pb');if(pb)pb.style.setProperty('--p',q+'%')}
const lv=$('#lyv'),lq=$('#lpv');if((lv||lq)&&t.ly){const y=pl(t);if(y.sy){let k=-1;const po=p+.2+(t.lo||0);for(let j=0;j<y.l.length;j++){if(y.l[j].t<=po)k=j;else break}
if(lq){const s=k>=0?y.l[k].s:(t.live?'Paroles trouvées — touche pour les voir':'');if(lq.textContent!==s)lq.textContent=s}
if(lv&&k!=LK){const was=LK;LK=k;[...lv.children].forEach((c,j)=>{c.classList.toggle('on',j==k);c.classList.toggle('nr',k>=0&&Math.abs(j-k)==1)});const c=lv.children[k];if(c&&(was==-2||Date.now()-LU>3500))lv.scrollTo({top:c.offsetTop-Math.max(lv.clientHeight*.1,Math.min(lv.clientHeight*.35,(lv.clientHeight-c.offsetHeight)/2)),behavior:was==-2?'auto':'smooth'})}}
else if(lq&&!lq.textContent)lq.textContent='Paroles disponibles'}}
function pkUpd(){const l=$('#pklist');if(l)l.innerHTML=pkList();const c=$('#pkc');if(c)c.textContent=S.pk.sel.length+' titre(s) sélectionné(s)';const b=$('#pksave');if(b)b.classList.toggle('dis',!(S.pk.name.trim()&&S.pk.sel.length))}
/* ===== démarrage : chargement de la bibliothèque enregistrée ===== */
thm();
(async()=>{try{(await dbAll()).forEach(m=>{if(m.cvb)m.cv=URL.createObjectURL(m.cvb);TK[m.id]=m;NID=Math.max(NID,m.id+1)})}catch(e){setTimeout(()=>toast('Stockage local indisponible'),500)}
rebuild();const c=S.q[S.qi];S.q=S.q.filter(ex);S.qi=c!=null&&ex(c)?S.q.indexOf(c):S.q.length?0:-1;
S.like=S.like.filter(ex);S.rec=S.rec.filter(ex);PL.forEach(p=>p.l=p.l.filter(ex));R();tick();media();save();refreshDirs(false)})();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastScan>3e4){lastScan=Date.now();refreshDirs(false)}});
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});

/* réorganisation de la file d’attente par glisser (poignée « = ») */
let dg=null;
const dgEnd=y=>{const d=dg;dg=null;if(!d)return;
/* la ligne visée = celle qui se trouve sous le doigt (calcul sur les positions, sans dépendre d’elementFromPoint) */
let j=-1;document.querySelectorAll('#sheet .tk[data-a=qp]').forEach(o=>{if(o===d.r)return;const b=o.getBoundingClientRect();if(y>=b.top&&y<=b.bottom)j=+o.dataset.i});
if(j<0){const l=[...document.querySelectorAll('#sheet .tk[data-a=qp]')].filter(o=>o!==d.r).map(o=>[o,o.getBoundingClientRect()]);if(l.length){if(y<l[0][1].top&&+l[0][0].dataset.i>S.qi)j=+l[0][0].dataset.i;else if(y>l[l.length-1][1].bottom)j=+l[l.length-1][0].dataset.i}}
if(j>S.qi&&j!=d.i){S.q.splice(j,0,S.q.splice(d.i,1)[0]);save();toast('Titre déplacé')}R()};
document.addEventListener('pointerdown',e=>{const h=e.target.closest('.hdl');if(!h)return;const r=h.closest('.tk'),i=+r.dataset.i;if(!(i>S.qi))return;dg={r,i,y:e.clientY,ly:e.clientY,id:e.pointerId};r.style.position='relative';r.style.zIndex=3;try{h.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()});
document.addEventListener('pointermove',e=>{if(!dg||e.pointerId!=dg.id)return;dg.ly=e.clientY;dg.r.style.transform='translateY('+(e.clientY-dg.y)+'px)';dg.r.style.opacity='.8'});
document.addEventListener('pointerup',e=>{if(dg&&e.pointerId==dg.id)dgEnd(e.clientY)});
document.addEventListener('pointercancel',e=>{if(dg&&e.pointerId==dg.id)dgEnd(dg.ly)});
/* empêche la page de défiler pendant qu’on déplace un titre au doigt */
document.addEventListener('touchmove',e=>{if(dg)e.preventDefault()},{passive:false});

/* ===== mini-lecteur : appui long puis glisser vers le bas = le ranger derrière la barre de navigation ===== */
let mg=null,mgClick=0;
const mgHide=()=>{S.mh=1;R()},mgShow=()=>{S.mh=0;R()};
document.addEventListener('pointerdown',e=>{const m=e.target.closest('#mini');if(!m||!m.classList.contains('on'))return;
mg={id:e.pointerId,x:e.clientX,y:e.clientY,dy:0,armed:false,t:setTimeout(()=>{if(!mg)return;mg.armed=true;m.classList.add('drag');if(navigator.vibrate)try{navigator.vibrate(12)}catch(x){}},320)}});
document.addEventListener('pointermove',e=>{if(!mg||e.pointerId!=mg.id)return;const dx=e.clientX-mg.x,dy=e.clientY-mg.y;
if(!mg.armed){if(Math.abs(dx)>10||Math.abs(dy)>10){clearTimeout(mg.t);mg=null}return}
mg.dy=Math.max(0,dy);$('#mini').style.transform='translateY('+mg.dy+'px)';$('#mini').style.opacity=Math.max(.35,1-mg.dy/160)});
const mgEnd=e=>{if(!mg||e.pointerId!=mg.id)return;clearTimeout(mg.t);const g=mg;mg=null;const m=$('#mini');m.classList.remove('drag');
if(g.armed){mgClick=Date.now();m.style.opacity='';if(g.dy>45)mgHide();else m.style.transform=''}};
document.addEventListener('pointerup',mgEnd);document.addEventListener('pointercancel',mgEnd);
/* après un appui long, on n’active pas le bouton sous le doigt */
document.addEventListener('click',e=>{if(Date.now()-mgClick<450&&e.target.closest('#mini')){e.stopImmediatePropagation();e.preventDefault()}},true);
document.addEventListener('touchmove',e=>{if(mg&&mg.armed)e.preventDefault()},{passive:false});
/* languette pour le faire revenir : toucher ou glisser vers le haut */
(()=>{const k=$('#mpk');let y0=null;k.addEventListener('pointerdown',e=>{y0=e.clientY});
k.addEventListener('pointerup',e=>{if(y0!==null&&(e.clientY-y0<-8||Math.abs(e.clientY-y0)<8))mgShow();y0=null});
k.addEventListener('pointercancel',()=>{y0=null})})();

/* ===== bouton « retour » du téléphone : navigation liée à l’historique du navigateur ===== */
let HS=[JSON.stringify([S.tab,S.st])],hi=0,ign=0,rs=false;
try{history.replaceState({i:0},'')}catch(x){}
function nav(){const key=JSON.stringify([S.tab,S.st]);if(key==HS[hi])return;
if(rs){HS[hi]=key;return}
if(hi>0&&key==HS[hi-1]){hi--;ign++;history.back();return}
HS.length=hi+1;HS.push(key);hi++;try{history.pushState({i:hi},'')}catch(x){}}
function okSheet(k){if(['player','lyr','gaps'].includes(k))return !!cur();if(k=='pick')return !!S.pk;if(k=='lyedit')return !!S.le;if(k=='ted')return !!S.te;if(k=='lyset'||k=='rrec'||k=='backup'||k=='stats')return true;if(k=='lsearch')return !!S.ls;if(k=='asr')return !!S.as;
if(['tm','addto'].includes(k))return !!TK[S.mn];if(['hm','queue','eq'].includes(k))return true;try{return !!co(k)}catch(x){return false}}
addEventListener('popstate',e=>{if(ign>0){ign--;return}
const from=e.state&&e.state.i||0;let idx=from;const now=JSON.stringify([S.tab,S.st]);
const snap=i=>{if(!HS[i])HS[i]=JSON.stringify(['home',[]]);const o=JSON.parse(HS[i]);return[o[0],o[1].filter(okSheet)]};
while(idx>0&&JSON.stringify(snap(idx))==now)idx--;
if(idx!=from){ign++;history.go(idx-from)}
hi=idx;const[tab,st]=snap(idx);S.tab=tab;S.st=st;rs=true;try{R()}finally{rs=false}});

/* Plusieurs dossiers : le sélecteur d'Android n'en accepte qu'un à la fois. Après chaque dossier importé, un bandeau propose d'en ajouter un autre
   (un nouveau toucher = un nouveau geste, qui rouvre le sélecteur). Les titres déjà présents sont ignorés, donc deux dossiers qui se recoupent ne créent pas de doublons. */
const MF={n:0,k:0};
function mfBanner(n){MF.n+=n||0;MF.k++;let b=document.getElementById('mfb');
  if(!b){b=document.createElement('div');b.id='mfb';b.style.cssText='position:fixed;left:14px;right:14px;bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:60;background:var(--bg);color:var(--tx);border-radius:22px;padding:12px 14px;box-shadow:0 8px 28px rgba(0,0,0,.25);text-align:center;font-size:12px';document.body.appendChild(b)}
  b.innerHTML=`<div style="margin-bottom:8px"><b>${MF.k} dossier${MF.k>1?'s':''} importé${MF.k>1?'s':''}</b> · ${MF.n} titre${MF.n>1?'s':''} ajouté${MF.n>1?'s':''} au total</div><div class="chips" style="justify-content:center;margin:0"><button class="chip sel" data-a="mfmore">+ Ajouter un autre dossier</button><button class="chip" data-a="mfdone">Terminer</button></div>`}
Object.assign(LA,{mfmore:()=>$('#fd').click(),mfdone:()=>{const e=document.getElementById('mfb');if(e)e.remove();MF.n=0;MF.k=0}});
