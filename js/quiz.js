/* Quiz de vocabulaire (onglet « Quiz » de la page Vocabulaire).
   10 questions tirées des mots et phrases enregistrés depuis les paroles, en commençant par ceux à revoir :
   - « Que signifie ce mot ? »  (mot → traduction)
   - « Quel mot signifie… ? »   (traduction → mot)
   - « Complète la phrase »     (la phrase de la chanson où le mot a été touché, avec un blanc)
   Les réponses alimentent la révision espacée : une erreur baisse le niveau du mot et le remet à réviser tout de suite ;
   une bonne réponse fait monter le niveau seulement si le mot était à réviser. */
const QZ={s:null};
const qzReset=()=>{QZ.s=null};
const qzSh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const qzN=s=>vNz(s).replace(/\s+/g,' ').trim();
/* la phrase de la chanson avec le mot remplacé par un blanc (null si le mot n'y figure pas tel quel) */
function qzBlank(c,w){const e=String(w).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  let re;try{re=new RegExp('(^|[^\\p{L}\\p{M}\\p{N}])('+e+')(?=$|[^\\p{L}\\p{M}\\p{N}])','iu')}catch(x){return null}
  return re.test(c)?c.replace(re,(m,p)=>p+'_____'):null}
/* 4 choix : la bonne réponse + 3 autres éléments du vocabulaire, sans doublon (null s'il n'y en a pas assez) */
function qzOpts(item,field,pool){const key=x=>qzN(x[field]),seen=new Set([key(item)]),o=[];
  qzSh(pool).forEach(x=>{const k=key(x);if(o.length<3&&k&&!seen.has(k)){seen.add(k);o.push(x)}});
  return o.length==3?qzSh([item,...o]).map(x=>({id:x.id,txt:x[field]})):null}
function qzBuild(){
  const W=VB.filter(x=>x.t=='w'&&x.s&&x.r),P=VB.filter(x=>x.t=='p'&&x.s&&x.r);
  const pr=x=>(vDue(x)?0:1e3)+(x.lv||0)*10+Math.random()*9;
  const items=[...W,...P].sort((a,b)=>pr(a)-pr(b)).slice(0,30),qs=[];
  for(const x of items){if(qs.length>=10)break;
    const ty=[];if(x.t=='w'&&x.c&&qzBlank(x.c,x.s))ty.push('cl');ty.push('tr');if(x.t=='w')ty.push('rv');
    const k=ty[Math.random()*ty.length|0];let q=null,o;
    if(k=='cl'){if(o=qzOpts(x,'s',W))q={ty:k,p:qzBlank(x.c,x.s),o,h:x.k||''}}
    else if(k=='rv'){/* deux mots enregistrés peuvent avoir la même traduction : on les écarte des choix pour qu'il n'y ait qu'une bonne réponse */
      if(o=qzOpts(x,'s',W.filter(y=>qzN(y.r)!=qzN(x.r))))q={ty:k,p:x.r,o}}
    else if(o=qzOpts(x,'r',x.t=='w'?W:P))q={ty:k,p:x.s,o,kd:x.t};
    if(q){q.id=x.id;qs.push(q)}}
  return qzSh(qs)}
function qzAnswer(j){const s=QZ.s,q=s&&s.qs[s.i];if(!q||s.sel!=null||!q.o[j])return;
  s.sel=j;const ok=q.o[j].id==q.id,m=VB.find(y=>y.id==q.id);
  if(ok)s.sc++;else s.wr.push(q.id);
  if(typeof stAdd=='function')stAdd('qz',ok?1:0,1);
  if(m){const now=Date.now();
    if(ok){m.ok=(m.ok||0)+1;if(vDue(m)){m.lv=Math.min(5,(m.lv||0)+1);m.nx=now+vIv(m.lv)}}
    else{m.ko=(m.ko||0)+1;m.lv=vLvKo(m.lv);m.nx=now}
    vbSave()}}
function vQuiz(){const s=QZ.s;
  if(!s){const W=VB.filter(x=>x.t=='w'&&x.r).length,P=VB.filter(x=>x.t=='p'&&x.r).length;
    if(W<4&&P<4)return `<div class="vem">${ic('lyr',34)}<b>Pas encore assez de mots</b><p>Enregistre au moins 4 mots (ou 4 phrases) depuis les paroles pour lancer un quiz.<br>Tu en as ${VB.length} pour l’instant.</p></div>`;
    return `<div class="vem">${ic('check',34)}<b>Quiz de vocabulaire</b><p>10 questions tirées de tes mots et de tes phrases, en commençant par ceux qu’il faut revoir.<br>Tes réponses comptent pour la révision.</p><button class="btn pri" data-qz="go" style="margin:0 auto">Commencer</button></div>`}
  const n=s.qs.length;
  if(s.i>=n){const wr=s.wr.map(id=>VB.find(y=>y.id==id)).filter(Boolean),msg=s.sc==n?'Parfait !':s.sc>=n*.7?'Très bien.':'Ces mots reviendront en révision.';
    return `<div class="vem"><b style="font-size:30px;margin:6px 0">${s.sc} / ${n}</b><p>${msg}</p></div>`
      +(wr.length?`<div class="sec">À retenir</div>`+wr.map(x=>`<div class="vi"><div class="vit"><b>${esc(x.s)}</b><span>${esc(x.r)}</span>${x.c?`<i>« ${esc(x.c)} »</i>`:''}</div></div>`).join(''):'')
      +`<div class="vrbt" style="margin-top:6px"><button class="btn pri" data-qz="go">Rejouer</button>${wr.length?`<button class="btn" data-qz="rev">Réviser</button>`:''}</div>`}
  const q=s.qs[s.i],m=VB.find(y=>y.id==q.id),done=s.sel!=null;
  const title=q.ty=='cl'?'Complète la phrase':q.ty=='rv'?'Quel mot signifie…':q.kd=='p'?'Que signifie cette phrase ?':'Que signifie ce mot ?';
  const opts=q.o.map((o,j)=>{const c=!done?'':o.id==q.id?' qok':j==s.sel?' qko':'';return `<button class="btn${c}" data-qz="a" data-j="${j}"${done?' disabled':''}>${esc(o.txt)}</button>`}).join('');
  return `<div class="vrc"><div class="vrs">Question ${s.i+1} / ${n} · ${s.sc} bonne${s.sc>1?'s':''}</div>`
    +`<div class="qzq">${title}</div><div class="qzp${q.ty=='cl'||q.kd=='p'?' s':''}">${esc(q.p)}</div>`
    +(q.ty=='cl'&&q.h?`<div class="vrk" style="margin:-6px 0 12px">${esc(q.h)}</div>`:'')
    +`<div class="qzo">${opts}</div>`
    +(done?`<div class="qzf">${m?`<b>${esc(m.s)}</b> · ${esc(m.r)}`:''}</div><div class="vrbt"><button class="btn pri" data-qz="n">${s.i+1>=n?'Voir le score':'Suivant'}</button></div>`:'')+`</div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-qz]');if(!b)return;e.stopImmediatePropagation();
  const a=b.dataset.qz,s=QZ.s;
  if(a=='go'){const qs=qzBuild();if(qs.length<2){toast('Pas assez de choix différents pour un quiz');return}QZ.s={qs,i:0,sel:null,sc:0,wr:[]}}
  else if(a=='a'){qzAnswer(+b.dataset.j)}
  else if(a=='n'&&s){s.i++;s.sel=null}
  else if(a=='rev'){QZ.s=null;VU.tab='rev';VU.rv=null;VU.fl=0;VU.free=0;VU.seen=0}
  R()},true);
(function(){const st=document.createElement('style');st.textContent=`
.qzq{font-size:12.5px;color:var(--mu);margin:16px 0 6px}
.qzp{font-size:26px;font-weight:700;color:var(--tx);overflow-wrap:anywhere;margin:6px 0 18px}.qzp.s{font-size:17px;line-height:1.45;font-weight:600;font-style:italic}
.qzo{display:flex;flex-direction:column;gap:10px}
.qzo .btn{justify-content:center;text-align:center;white-space:normal;line-height:1.3;padding:12px 14px}
.qzo .btn.qok{background:rgba(80,190,130,.32);color:var(--tx)}.qzo .btn.qko{background:rgba(230,90,90,.32);color:var(--tx)}
.qzo .btn:disabled{opacity:1}
.qzf{margin-top:16px;font-size:12.5px;color:var(--mu)}.qzf b{color:var(--tx)}
`;document.head.appendChild(st)})();
