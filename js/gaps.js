/* Paroles à trous : exercice d'écoute sur les paroles synchronisées (bouton « Paroles à trous » de l'écran des paroles).
   Chaque phrase est jouée, la lecture s'arrête à la fin de la phrase, puis l'élève tape les mots manquants.
   - 3 niveaux : Facile (≈ 15 % des mots, première lettre indiquée), Moyen (≈ 30 %), Difficile (≈ 50 %) ; les mots-outils (de, que, the…) sont cachés en dernier
   - « Écouter » rejoue la phrase, « Lent » la ralentit (même réglage que la boucle A→B) ; la casse et les accents manquants sont tolérés
   - les mots ratés peuvent être ajoutés au vocabulaire (révision espacée) ; les scores sont gardés dans « melodia-gap » (pour les statistiques) */
const GP_KEY='melodia-gap',GPF={f:.15,m:.3,d:.5},GPN={f:'Facile',m:'Moyen',d:'Difficile'};
const GPS={lv:'m',h:[],n:20};
try{const o=JSON.parse(localStorage.getItem(GP_KEY)||'{}');if(o&&typeof o=='object'){if(GPF[o.lv])GPS.lv=o.lv;if(o.n===0||o.n===10||o.n===20||o.n==='r')GPS.n=o.n;if(Array.isArray(o.h))GPS.h=o.h.filter(x=>x&&x.tot>0).slice(-60)}}catch(e){}
const gpSave=()=>{try{localStorage.setItem(GP_KEY,JSON.stringify(GPS))}catch(e){}};
const GP={tid:-1,stage:'setup',items:[],i:0,sc:0,tot:0,wr:[],slow:0,tm:0,end:0,from:0,busy:0};
const gpH=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const gpRnd=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* comparaison tolérante : majuscules, accents et apostrophes typographiques ne comptent pas */
const gpNorm=s=>vNz(String(s||'').replace(/[’‘`´]/g,"'")).replace(/[^\p{L}\p{N}']+/gu,'');
/* la phrase découpée en morceaux : texte brut {x} et mots {w, n} */
function gpSplit(s){const re=new RegExp(WRE.source,'gu'),o=[];let l=0,m,n=0;
  while((m=re.exec(s))){if(m.index>l)o.push({x:s.slice(l,m.index)});o.push({w:m[0],n:n++});l=m.index+m[0].length}
  if(l<s.length)o.push({x:s.slice(l)});return o}
function gpInit(t){gpStop();GP.tid=t.id;GP.stage='setup';GP.items=[];GP.i=0;GP.sc=GP.tot=0;GP.wr=[];GP.slow=AB.rate<1?1:0}
/* phrases de l'exercice : mêmes bornes que la boucle A→B, phrases identiques (refrains) gardées une seule fois, mots cachés choisis de façon stable */
function gpBuild(t,lv){const y=pl(t),seen=new Set(),items=[],fr=GPF[lv]||.3;
  y.l.forEach((x,j)=>{const s=String(x.s||'').trim();if(!s||x.t==null)return;const k=vNz(s);if(seen.has(k))return;
    const r=abBounds(t,j);if(!r)return;const b=Math.min(r[1],dur(t)-.25);if(b-r[0]<.6)return;
    const seg=gpSplit(s),W=seg.filter(q=>q.w!=null);if(W.length<3)return;
    const rnd=gpRnd(gpH(t.id+'|'+j+'|'+lv)),
      C=W.filter(q=>[...q.w].length>=3&&!/^\d+$/.test(q.w)).map(q=>({q,sc:(SEN_FW.has(q.w.toLowerCase().replace('’',"'"))?-6:0)+Math.min(q.w.length,9)*.4+rnd()*3}));
    if(!C.length)return;
    C.sort((a,b)=>b.sc-a.sc).slice(0,Math.min(C.length,Math.max(1,Math.round(W.length*fr)))).map(c=>c.q).sort((a,b)=>a.n-b.n).forEach((q,g)=>{q.g=g});
    seen.add(k);items.push({j,s,a:r[0],b,seg,lv,ans:{},ok:{},ac:{},done:0})});
  return items}
const gpPh=(it,q)=>{const c=[...q.w],k=Math.min(c.length-1,(it.hn&&it.hn[q.g]!=null)?it.hn[q.g]:(it.lv=='f'?1:0));return c.map((x,i)=>i<k?x:'_').join('')};
const gpLine=it=>it.seg.map(q=>{if(q.w==null)return esc(q.x);if(q.g==null)return esc(q.w);const v=it.ans[q.g]||'';
  if(it.done)return it.ok[q.g]?`<span class="gpk ok">${esc(q.w)}</span>${it.ac[q.g]?`<small class="gpa"> (${esc(v)})</small>`:''}`:`<span class="gpk ko">${v?`<s>${esc(v)}</s>`:''}${esc(q.w)}</span>`;
  return `<input class="gpi" id="gp${q.g}" data-g="${q.g}" value="${esc(v)}" style="width:${Math.max(4,Math.round(q.w.length*1.05)+1)}ch" placeholder="${esc(gpPh(it,q))}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next" aria-label="Mot manquant">`}).join('');
/* mots ratés, sans doublon (avec ou sans ceux déjà présents dans le vocabulaire) */
const gpMiss=all=>{const s=new Set(),o=[];GP.wr.forEach(x=>{const k=x.w.toLowerCase();if(!s.has(k)&&(all||vbFind(x.w,'w',TLG)<0)){s.add(k);o.push(x)}});return o};
/* lecture d'une phrase : on se place au début, on joue, on s'arrête à la fin */
function gpStop(){if(GP.tm){clearInterval(GP.tm);GP.tm=0}}
function gpTick(){const t=cur();if(!t||t.id!=GP.tid||S.st[S.st.length-1]!='gaps')return gpStop();
  if(au.paused)return;const p=au.currentTime;
  if(p>=GP.end-.03){gpStop();au.pause();return}
  if(p<GP.from-1.2||p>GP.end+1.2)gpStop()}
async function gpPlay(){const t=cur(),it=GP.items[GP.i];if(!t||!it||t.id!=GP.tid)return;unlock();if(AB.on)LA.abx();gpStop();
  if(lid!=t.id){await load();if(cur()!==t)return}
  seek(it.a);if(au.paused)toggle();GP.end=it.b;GP.from=it.a;GP.tm=setInterval(gpTick,40)}
const gpFocus=()=>setTimeout(()=>{const e=$('#gp0');if(e)e.focus()},80);
function gpEnd(){gpStop();if(GP.stage=='play'&&!au.paused)au.pause();GP.stage='end';
  if(GP.tot>0){GPS.h.push({d:Date.now(),ok:GP.sc,tot:GP.tot,lv:GPS.lv});GPS.h=GPS.h.slice(-60);gpSave()}R()}
/* ajoute les mots ratés au vocabulaire (traduction demandée en ligne, comme pour un mot touché dans les paroles) */
async function gpVocab(){const t=cur(),todo=gpMiss().slice(0,15);if(!t||GP.busy)return;if(!todo.length)return toast('Ces mots sont déjà dans ton vocabulaire');
  if(!navigator.onLine)return toast('Pas de connexion internet');
  GP.busy=1;R();toast('Traduction…',30000);let n=0,same=0;
  try{let sl=SLG;if(sl=='auto'){const r0=await trans(todo[0].c,TLG,'auto');sl=r0&&r0.sl?r0.sl.split('-')[0]:'auto'}
    if(sl==TLG)same=1;
    else for(const x of todo){const r=await trans(x.w,TLG,sl);if(!r)continue;if(vbFind(x.w,'w',TLG)>=0)continue;
      VB.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:'w',s:x.w,r:r.tr,g:(r.g||[]).map(y=>y.w[0]).slice(0,3),sl:(r.sl||sl||'').split('-')[0],tl:TLG,c:x.c,k:t.t+(t.a&&t.a!='Artiste inconnu'?' – '+t.a:''),d:Date.now(),lv:0,ok:0,ko:0});n++}}
  finally{GP.busy=0}
  if(n)vbSave();
  toast(n?n+' mot'+(n>1?'s':'')+' ajouté'+(n>1?'s':'')+' au vocabulaire':same?'Les paroles sont déjà en '+lgName(TLG).toLowerCase()+' : change la langue de traduction':'Traduction impossible pour le moment',3400);
  if(S.st[S.st.length-1]=='gaps')R()}
function vGaps(t){if(GP.tid!=t.id)gpInit(t);const head=hd(['back','back'],'Paroles à trous',t.t);
  if(!abOk(t))return head+'<div class="empty">Cet exercice demande des paroles synchronisées (format .lrc).</div>';
  if(GP.stage=='setup'){const last=GPS.h[GPS.h.length-1];
    return head+`<div class="vem"><div style="display:grid;place-items:center">${ic('lyr',34)}</div><b>Écoute et complète</b><p>Chaque phrase est jouée, puis la lecture s’arrête : tape les mots qui manquent.<br>Tu peux réécouter autant de fois que tu veux, et ralentir la voix.</p></div>`
      +`<div class="chips" style="justify-content:center;margin:0 0 8px">${Object.keys(GPN).map(k=>`<button class="chip${GPS.lv==k?' sel':''}" data-a="gplv" data-m="${k}">${GPN[k]}</button>`).join('')}</div>`
      +`<div class="hint" style="text-align:center;margin:0 0 18px">${{f:'Quelques mots, avec leur première lettre.',m:'Environ un mot sur trois.',d:'Environ un mot sur deux.'}[GPS.lv]}</div>`
      +`<div class="hint" style="text-align:center;margin:0 0 6px">Longueur de la séance</div><div class="chips" style="justify-content:center;margin:0 0 16px">${[[10,'10 phrases'],[20,'20 phrases'],['r','Refrain'],[0,'Tout']].map(x=>`<button class="chip${GPS.n===x[0]?' sel':''}" data-a="gpn" data-m="${x[0]}">${x[1]}</button>`).join('')}</div>`
      +`<div class="vrbt"><button class="btn pri" data-a="gpgo">Commencer</button></div>`
      +(last?`<div class="hint" style="text-align:center;margin-top:16px">Dernier essai : ${last.ok} / ${last.tot} (${Math.round(last.ok/last.tot*100)} %) · ${GPN[last.lv]||''}</div>`:'')}
  if(GP.stage=='end'){const pct=GP.tot?Math.round(GP.sc/GP.tot*100):0,all=gpMiss(1),miss=gpMiss(),
      msg=!GP.tot?'Aucune phrase vérifiée.':pct>=90?'Excellent !':pct>=70?'Très bien.':pct>=40?'Bien, continue.':'Réécoute avec la lecture lente.';
    return head+`<div class="vem"><b style="font-size:30px;margin:6px 0">${GP.sc} / ${GP.tot}</b><p>${GP.tot?'mots retrouvés · '+pct+' %<br>':''}${msg}</p></div>`
      +(all.length?`<div class="sec">À retenir</div>`+all.slice(0,12).map(x=>`<div class="vi"><div class="vit"><b>${esc(x.w)}</b><i>« ${esc(x.c)} »</i></div></div>`).join(''):'')
      +`<div class="vrbt" style="flex-wrap:wrap;margin-top:6px"><button class="btn pri" data-a="gpagain">Rejouer</button>${miss.length?`<button class="btn" data-a="gpvoc" style="max-width:none;white-space:normal"${GP.busy?' disabled':''}>Ajouter au vocabulaire (${Math.min(15,miss.length)})</button>`:''}</div>`}
  const it=GP.items[GP.i],n=GP.items.length;if(!it)return head+'<div class="empty">Aucune phrase.</div>';
  const pv=pl(t).l[it.j-1];
  return head+`<div class="pgb" style="--p:${Math.round(GP.i/n*100)}%;margin:0 18px 6px"></div><div class="gpw"><div class="vrc"><div class="vrs">Phrase ${GP.i+1} / ${n}${GP.tot?' · '+GP.sc+' / '+GP.tot+' mot'+(GP.tot>1?'s':''):''}</div>${pv&&pv.s?`<div class="gpp">${esc(pv.s)}</div>`:''}<div class="gpl">${gpLine(it)}</div>${it.done?trLine(t,{s:it.s}):''}${it.tr?`<div class="gpt">${esc(it.tr)}</div>`:''}`
    +`<div class="vrbt"><button class="btn" data-a="gplay">${ic('vol',14)} Écouter</button><button class="btn${GP.slow?' pri':''}" data-a="gpslow">Lent</button>${it.done?`<button class="btn pri" data-a="gpnext">${GP.i+1>=n?'Résultat':'Suivant'}</button>`:'<button class="btn pri" data-a="gpchk">Vérifier</button>'}</div></div>`
    +`<div class="chips" style="justify-content:center;margin-top:16px">${it.done?'':'<button class="chip" data-a="gphint">Indice</button><button class="chip'+(it.tr?' sel':'')+'" data-a="gptr">Traduction</button><button class="chip" data-a="gpskip">Passer</button>'}<button class="chip" data-a="gpend">Terminer</button></div></div>`}
Object.assign(LA,{
gpopen:()=>{const t=cur();if(!abOk(t))return toast('Il faut des paroles synchronisées (.lrc)');gpInit(t);S.st.push('gaps');R()},
gplv:b=>{const k=b&&b.dataset&&b.dataset.m;if(!GPF[k])return;GPS.lv=k;gpSave();R()},
gpgo:()=>{const t=cur();if(!t)return;let it=gpBuild(t,GPS.lv);
  if(GPS.n==='r'){const c={};pl(t).l.forEach(x=>{const k=vNz(String(x.s||'').trim());if(k)c[k]=(c[k]||0)+1});it=it.filter(x=>c[vNz(x.s)]>=2);if(it.length<3)return toast('Pas de refrain repéré : choisis une autre longueur')}
  else if(GPS.n>0&&it.length>GPS.n){GP.off=GP.off||{};let st=GP.off[t.id]||0;if(st>=it.length)st=0;GP.off[t.id]=st+GPS.n;it=it.slice(st,st+GPS.n)}
  if(it.length<3)return toast('Pas assez de phrases complètes pour un exercice');
  GP.items=it;GP.i=0;GP.sc=GP.tot=0;GP.wr=[];GP.stage='play';R();gpPlay();gpFocus()},
gplay:()=>gpPlay(),
gpn:b=>{const v=b.dataset.m;GPS.n=v==='r'?'r':+v;gpSave();R()},
gphint:()=>{const it=GP.items[GP.i];if(!it||it.done)return;const els=[...document.querySelectorAll('.gpi')],el=els.find(x=>!x.value.trim())||els[0];if(!el)return;
  const g=+el.dataset.g,q=it.seg.find(x=>x.g===g);if(!q)return;it.hn=it.hn||{};const cu=it.hn[g]!=null?it.hn[g]:(it.lv=='f'?1:0);it.hn[g]=Math.min([...q.w].length-1,cu+1);el.placeholder=gpPh(it,q);el.focus()},
gptr:async()=>{const it=GP.items[GP.i];if(!it||it.done)return;document.querySelectorAll('.gpi').forEach(e=>{it.ans[+e.dataset.g]=e.value});
  if(it.tr){it.tr='';return R()}toast('Traduction…',2000);const r=await trans(it.s,TLG,SLG).catch(()=>null);if(!r||!r.tr)return toast('Traduction indisponible');it.tr=r.tr;R()},
gpslow:()=>{GP.slow=!GP.slow;LA.abr({dataset:{m:GP.slow?.75:1}});R()},
gpchk:()=>{const it=GP.items[GP.i];if(!it||it.done)return;
  document.querySelectorAll('.gpi').forEach(e=>{it.ans[+e.dataset.g]=e.value});
  const W=it.seg.filter(q=>q.g!=null);
  W.forEach(q=>{const v=it.ans[q.g]||'',ok=gpNorm(v)==gpNorm(q.w);it.ok[q.g]=ok;
    if(ok){GP.sc++;if(v.trim().toLowerCase()!=q.w.toLowerCase())it.ac[q.g]=1}else GP.wr.push({w:q.w,c:it.s})});
  GP.tot+=W.length;if(typeof stAdd=='function')stAdd('gp',W.filter(q=>it.ok[q.g]).length,W.length);it.done=1;GP.ck=Date.now();R()},
gpnext:()=>{const it=GP.items[GP.i];if(!it)return;if(!it.done)return LA.gpchk();GP.i++;if(GP.i>=GP.items.length)return gpEnd();R();gpPlay();gpFocus()},
gpskip:()=>{if(!GP.items[GP.i])return;GP.i++;if(GP.i>=GP.items.length)return gpEnd();R();gpPlay();gpFocus()},
gpend:()=>gpEnd(),
gpagain:()=>{GP.stage='setup';R()},
gpvoc:()=>gpVocab()});
document.addEventListener('input',e=>{const el=e.target;if(!el.classList||!el.classList.contains('gpi'))return;const it=GP.items[GP.i];if(it)it.ans[+el.dataset.g]=el.value});
/* Entrée après la correction : phrase suivante */
document.addEventListener('keydown',e=>{if(e.key!='Enter'||GP.stage!='play'||S.st[S.st.length-1]!='gaps'||Date.now()-(GP.ck||0)<500)return;const t=e.target;if(t&&(t.tagName=='BUTTON'||t.tagName=='INPUT'))return;const it=GP.items[GP.i];if(it&&it.done){e.preventDefault();LA.gpnext()}});
/* Entrée : champ suivant, puis vérification */
document.addEventListener('keydown',e=>{const el=e.target;if(e.key!='Enter'||!el.classList||!el.classList.contains('gpi'))return;e.preventDefault();
  const all=[...document.querySelectorAll('.gpi')],k=all.indexOf(el),nx=all.slice(k+1).find(x=>!x.value.trim())||all[k+1];
  if(nx)nx.focus();else LA.gpchk()});
(function(){const st=document.createElement('style');st.textContent=`
.gpl{font-size:19px;font-weight:600;line-height:2.4;color:var(--tx);margin:14px 0 14px;overflow-wrap:anywhere}
.gpi{font:inherit;font-size:17px;font-weight:600;text-align:center;color:var(--tx);border:0;outline:0;background:var(--bg);border-radius:12px;padding:3px 6px;margin:0 2px;min-width:3.2ch;max-width:100%;box-sizing:content-box;box-shadow:inset 3px 3px 6px var(--dk),inset -3px -3px 6px var(--lt)}
.gpi::placeholder{color:var(--mu);opacity:.7}.gpi:focus{box-shadow:inset 3px 3px 6px var(--dk),inset -3px -3px 6px var(--lt),0 0 0 2px #59a6c9}
.gpk{display:inline-block;border-radius:10px;padding:0 8px;line-height:1.7;font-weight:700;color:var(--tx)}.gpk.ok{background:rgba(80,190,130,.32)}.gpk.ko{background:rgba(230,90,90,.28)}.gpk s{opacity:.6;font-weight:500;margin-right:6px}
.gpw{display:flex;flex-direction:column;justify-content:center;min-height:50vh}.gpp{font-size:12px;font-style:italic;color:var(--mu);opacity:.8;margin:8px 0 0}.gpt{font-size:13px;font-style:italic;color:var(--mu);margin:0 0 10px}
.gpa{font-size:11px;font-weight:500;color:var(--mu)}
`;document.head.appendChild(st)})();
