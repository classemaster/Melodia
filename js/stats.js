/* Statistiques et objectifs (écran « Statistiques et objectifs » du Profil).
   Chaque exercice compte pour 1 point : une carte révisée, une question de quiz ou une phrase vérifiée dans les paroles à trous.
   - objectif du jour réglable (5, 10, 20 ou 30 exercices) ; série = jours consécutifs avec au moins un exercice
   - niveau : 1 XP par exercice, +1 XP s'il est réussi ; niveau suivant à 80, 240, 480, 800… XP
   - mots maîtrisés (niveau 3 et plus) et mots à réviser : lus directement dans le vocabulaire, rien n'est dupliqué
   - tout est gardé dans « melodia-stats » (inclus dans la sauvegarde) */
(()=>{const st=document.createElement('style');st.id='stats-css';st.textContent=`
.stc{padding:18px 18px 16px;margin-bottom:14px;border-radius:24px;background:var(--bg);border:1px solid var(--lt);box-shadow:5px 5px 11px var(--dk),-5px -5px 11px var(--lt)}
.stc h3{margin:0;font-size:12.5px;font-weight:600;color:var(--mu)}
.stn{display:flex;align-items:baseline;gap:8px;margin:6px 0 12px}.stn b{font-size:34px;line-height:1;color:var(--tx)}.stn span{font-size:13px;color:var(--mu)}
.stt{height:12px;border-radius:8px;background:var(--bg);box-shadow:inset 2px 2px 5px var(--dk),inset -2px -2px 5px var(--lt);overflow:hidden}
.stt i{display:block;height:100%;min-width:12px;border-radius:8px;background:linear-gradient(135deg,var(--g1),var(--g2))}
.stt.z i{min-width:0}
.stm{font-size:11.5px;color:var(--mu);margin-top:9px;line-height:1.45}
.stg{display:flex;align-items:center;gap:8px;margin-top:14px;flex-wrap:wrap}.stg span{font-size:11.5px;color:var(--mu);margin-right:2px}
.stlv{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin:6px 0 12px}.stlv b{font-size:19px;color:var(--tx)}.stlv span{font-size:12px;color:var(--mu)}
.stw{display:flex;align-items:flex-end;gap:7px;height:116px;margin-top:14px}
.stw div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:0}
.stw u{display:block;width:100%;max-width:30px;border-radius:9px 9px 5px 5px;background:var(--mu);opacity:.3;min-height:4px;text-decoration:none}
.stw u.ok{opacity:1;background:linear-gradient(180deg,var(--g1),var(--g2))}
.stw small{font-size:9.5px;color:var(--mu);margin-top:6px}.stw .td small{color:var(--tx);font-weight:700}
.stw em{font-style:normal;font-size:9.5px;color:var(--mu);margin-bottom:4px;min-height:11px}
.stcl{position:relative}.stgl{position:absolute;left:0;right:0;border-top:1px dashed var(--mu);opacity:.45;pointer-events:none}
`;document.head.appendChild(st)})();
const ST_KEY='melodia-stats',STG=[5,10,20,30];
const ST={g:10,d:{}};
try{const o=JSON.parse(localStorage.getItem(ST_KEY)||'{}');if(o&&typeof o=='object'){if(STG.includes(o.g))ST.g=o.g;if(o.d&&typeof o.d=='object')for(const k in o.d)if(/^\d{4}-\d\d-\d\d$/.test(k)&&o.d[k]&&o.d[k].p>0)ST.d[k]=o.d[k]}}catch(e){}
const stSave=()=>{if(window.BKL)return;try{const k=Object.keys(ST.d).sort();if(k.length>400)k.slice(0,k.length-400).forEach(x=>delete ST.d[x]);localStorage.setItem(ST_KEY,JSON.stringify(ST))}catch(e){}};
const stKey=(t=new Date())=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
const stNum=k=>{const m=k.split('-');return Math.round(Date.UTC(+m[0],+m[1]-1,+m[2])/864e5)};
const stAgo=n=>{const t=new Date();t.setHours(12,0,0,0);t.setDate(t.getDate()-n);return t};
const stDay=k=>ST.d[k]||null;
const stToday=()=>(stDay(stKey())||{p:0}).p;
const stXp=()=>Object.values(ST.d).reduce((a,x)=>a+(x.xp||0),0);
const stLv=xp=>{let L=1;while(xp>=40*L*(L+1))L++;return{L,lo:40*(L-1)*L,hi:40*L*(L+1)}};
const STN=['Débutant','Curieux','Apprenti','Auditeur','Interprète','Polyglotte','Virtuose','Maître des mots'];
/* série en cours : se poursuit tant qu'hier a un exercice, même si aujourd'hui n'est pas encore fait */
function stStreak(){let n=0,i=stDay(stKey())?0:1;while(stDay(stKey(stAgo(i)))){n++;i++}return n}
function stBest(){const k=Object.keys(ST.d).map(stNum).sort((a,b)=>a-b);let b=0,c=0,p=-9;k.forEach(x=>{c=x==p+1?c+1:1;p=x;if(c>b)b=c});return b}
/* ok = bonnes réponses, tot = réponses données (1 et 1 pour une carte ou une question) */
function stAdd(kind,ok,tot){try{const k=stKey(),d=ST.d[k]||(ST.d[k]={p:0,xp:0,ok:0,tot:0}),g0=d.p;tot=Math.max(1,tot||1);ok=Math.max(0,Math.min(tot,ok||0));
  d.p++;d.xp+=1+(ok/tot>=.5?1:0);d.ok+=ok;d.tot+=tot;d[kind]=(d[kind]||0)+1;stSave();
  if(g0<ST.g&&d.p>=ST.g){const s=stStreak();toast('Objectif du jour atteint ! '+(s>1?s+' jours de suite':'Première étape de ta série'),3200)}}catch(e){}}
const stSum=n=>{let p=0,ok=0,tot=0,rv=0,qz=0,gp=0;for(let i=0;i<n;i++){const x=stDay(stKey(stAgo(i)));if(x){p+=x.p;ok+=x.ok||0;tot+=x.tot||0;rv+=x.rv||0;qz+=x.qz||0;gp+=x.gp||0}}return{p,ok,tot,rv,qz,gp}};
const stPl=(n,a,b)=>n+' '+(n>1?b:a);
/* ligne du Profil */
const stLine=()=>{const s=stStreak();return s>0?stPl(s,'jour de suite','jours de suite'):stToday()+' / '+ST.g+' aujourd’hui'};
function vStats(){const h=hd(['back','back'],'Statistiques','Objectif et progression'),td=stToday(),g=ST.g,pct=Math.min(100,Math.round(td/g*100)),s=stStreak(),best=stBest(),xp=stXp(),lv=stLv(xp),
  mast=VB.filter(x=>(x.lv||0)>=3).length,due=vDueN(),w7=stSum(7);
  const left=g-td,
    msg=td>=g?'Objectif atteint, bravo !'+(td>g?' Tu as fait '+stPl(td-g,'exercice','exercices')+' de plus.':''):td?'Encore '+stPl(left,'exercice','exercices')+' pour atteindre ton objectif.':'Fais une révision, un quiz ou des paroles à trous pour commencer.';
  const hint=s>0&&!td?`<div class="stm">Fais un exercice aujourd’hui pour garder ta série de ${stPl(s,'jour','jours')}.</div>`:'';
  const hero=`<div class="stc"><h3>Aujourd’hui</h3><div class="stn"><b>${td}</b><span>/ ${g} exercices</span></div><div class="stt${td?'':' z'}"><i style="width:${pct}%"></i></div><div class="stm">${msg}</div>${hint}<div class="stg"><span>Objectif</span>${STG.map(n=>`<button class="chip${g==n?' sel':''}" data-st="goal" data-n="${n}">${n}</button>`).join('')}</div></div>`;
  const row=`<div class="stats" style="margin-bottom:14px"><div><b>${s}</b><span>${s>1?'Jours de suite':'Jour de suite'}</span></div><div><b>${Math.max(best,s)}</b><span>Record</span></div><div><b>${lv.L}</b><span>Niveau</span></div></div>`;
  const lvc=`<div class="stc"><h3>Progression</h3><div class="stlv"><b>${STN[Math.min(lv.L-1,STN.length-1)]}</b><span>${xp} XP</span></div><div class="stt${xp-lv.lo?'':' z'}"><i style="width:${Math.round((xp-lv.lo)/(lv.hi-lv.lo)*100)}%"></i></div><div class="stm">${lv.hi-xp} XP avant le niveau ${lv.L+1}. Chaque exercice rapporte 1 XP, et 1 de plus s’il est réussi.</div></div>`;
  let mx=Math.max(g,1);const days=[];for(let i=6;i>=0;i--){const t=stAgo(i),x=stDay(stKey(t)),p=x?x.p:0;if(p>mx)mx=p;days.push({p,l:'DLMMJVS'[t.getDay()],td:i==0})}
  const bars=days.map(d=>`<div${d.td?' class="td"':''}><em>${d.p||''}</em><u class="${d.p>=g?'ok':''}" style="height:${Math.round(d.p/mx*84)}px"></u><small>${d.l}</small></div>`).join('');
  const acc=w7.tot?Math.round(w7.ok/w7.tot*100):0;
  const wk=`<div class="stc"><h3>7 derniers jours</h3><div class="stcl"><div class="stw">${bars}</div><div class="stgl" style="bottom:${Math.round(g/mx*84)+19}px"></div></div><div class="stm">${w7.p?stPl(w7.p,'exercice','exercices')+' · '+acc+' % de réponses justes<br>Révisions '+w7.rv+' · Quiz '+w7.qz+' · Paroles à trous '+w7.gp:'Aucun exercice cette semaine. La ligne pointillée marque ton objectif.'}</div></div>`;
  const wd=`<div class="sec">Vocabulaire</div><div class="stats"><div><b>${mast}</b><span>${mast>1?'Maîtrisés':'Maîtrisé'}</span></div><div><b>${VB.length}</b><span>Enregistrés</span></div><div><b>${due}</b><span>À réviser</span></div></div>`
    +`<div class="hint" style="margin:10px 6px 0">Un mot est maîtrisé quand il atteint le niveau 3 sur 5 de la révision espacée.</div>`
    +`<div class="vrbt">${VB.length?`<button class="btn pri" data-st="rev">${due?'Réviser ('+due+')':'Voir mes mots'}</button>`:'<button class="btn" data-st="rev">Ouvrir le vocabulaire</button>'}</div>`;
  return h+hero+row+lvc+wk+wd}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-st]');if(!b)return;e.stopImmediatePropagation();const a=b.dataset.st;
  if(a=='goal'){const n=+b.dataset.n;if(STG.includes(n)){ST.g=n;stSave()}}
  else if(a=='rev'){VU.tab=VB.length&&vDueN()?'rev':'list';VU.rv=null;VU.fl=0;VU.free=0;VU.seen=0;if(typeof qzReset=='function')qzReset();S.st.push('vocab')}
  R()},true);
