/* Boucle A→B et lecture ralentie (écran des paroles synchronisées).
   - « Boucle sur la phrase » : répète la phrase en cours ; toucher une autre phrase déplace la boucle sur elle.
   - A / B : l'élève marque lui-même le début et la fin du passage à répéter.
   - Vitesse 0,5× à 1× : la voix est ralentie sans changer de hauteur (preservesPitch).
   La boucle et la vitesse reviennent à la normale au changement de titre. */
const AB={a:null,b:null,on:0,mode:'',rate:1,id:-1,tm:0};
const AB_RATES=[.5,.75,.9,1];
/* une ligne [t] devient « active » à t − 0,2 s − décalage : on reprend la même règle pour que la boucle démarre au bon endroit */
const abOff=t=>(t.lo||0)+.2;
const abOk=t=>!!(t&&t.ly&&!t.live&&pl(t).sy);
function abApply(){try{au.preservesPitch=true;au.mozPreservesPitch=true;au.webkitPreservesPitch=true}catch(e){}
  if(Math.abs((au.playbackRate||1)-AB.rate)>.001)au.playbackRate=AB.rate}
function abTimer(){const need=AB.on||AB.rate!=1;
  if(need&&!AB.tm)AB.tm=setInterval(abTick,30);
  if(!need&&AB.tm){clearInterval(AB.tm);AB.tm=0}}
function abPaint(){const t=cur(),e=$('#abc');if(e&&t)e.innerHTML=abInner()}
function abReset(){AB.a=AB.b=null;AB.on=0;AB.mode='';AB.rate=1;AB.id=-1;try{au.playbackRate=1}catch(e){}abTimer();abPaint()}
function abTick(){const t=cur();
  if(!t||t.live||t.id!=AB.id){return abReset()}
  abApply();
  if(!AB.on||au.paused)return;
  const p=au.currentTime;
  if(p>=AB.b-.03&&(p<AB.b+1||document.hidden)){au.currentTime=AB.a;return}
  /* l'utilisateur a déplacé la lecture hors de la boucle (barre de progression, autre phrase en mode manuel) : on la libère */
  if(!document.hidden&&(p<AB.a-1||p>AB.b+1.2)){AB.on=0;AB.mode='';AB.a=AB.b=null;abTimer();abPaint();toast('Boucle désactivée')}}
/* bornes (secondes de lecture) de la phrase qui commence à la ligne j */
function abBounds(t,j){const y=pl(t),o=abOff(t),l=y.l[j];if(!l)return null;
  const a=Math.max(0,l.t-o),n=y.l[j+1];let b=n?n.t-o:a+8;const d=dur(t);if(b>d)b=d;
  if(b-a<.5)return null;return[a,b]}
function abLineAt(t,p){const y=pl(t),po=p+abOff(t);let k=-1;for(let j=0;j<y.l.length;j++){if(y.l[j].t<=po)k=j;else break}return Math.max(0,k)}
function abStart(a,b,mode){const t=cur();if(!t)return;AB.a=a;AB.b=b;AB.mode=mode;AB.on=1;AB.id=t.id;abApply();abTimer();abPaint()}
const abInner=()=>lyBarInner();
const abBtns=t=>t&&t.ly&&!t.live?`<div id="abc" class="abc">${abInner()}</div>`:'';
Object.assign(LA,{
abph:()=>{const t=cur();if(!abOk(t))return;
  if(AB.on&&AB.mode=='phrase'){AB.on=0;AB.mode='';AB.a=AB.b=null;abTimer();return abPaint()}
  const j=abLineAt(t,pos()),r=abBounds(t,j);if(!r)return toast('Phrase trop courte pour une boucle');
  abStart(r[0],r[1],'phrase');if(pos()<r[0]||pos()>=r[1])seek(r[0]);if(!S.play)toggle()},
aba:()=>{const t=cur();if(!abOk(t))return;const p=pos();AB.id=t.id;AB.a=p;if(AB.mode=='phrase')AB.mode='ab';
  if(AB.b!=null&&AB.b>p+.3){AB.on=1;AB.mode='ab'}else{AB.b=null;AB.on=0}abApply();abTimer();abPaint()},
abb:()=>{const t=cur();if(!abOk(t))return;if(AB.a==null)return toast('Place d’abord le point A');
  const p=pos();if(p<=AB.a+.3)return toast('B doit venir après A');
  AB.id=t.id;AB.b=p;AB.on=1;AB.mode='ab';abApply();abTimer();abPaint()},
abx:()=>{AB.a=AB.b=null;AB.on=0;AB.mode='';abTimer();abPaint()},
abr:(e)=>{const r=+(e&&e.dataset&&e.dataset.m);if(!(r>0))return;const t=cur();if(t)AB.id=t.id;AB.rate=r;abApply();abTimer();abPaint()}});
/* en mode « phrase », toucher une autre phrase déplace la boucle sur elle (écoute au passage, sans bloquer le clic d'origine) */
document.addEventListener('click',e=>{const t=cur(),el=e.target.closest&&e.target.closest('[data-a]');
  /* seul un appui sur la ligne elle-même compte : toucher un mot ouvre sa traduction et ne change pas la lecture */
  if(!el||el.dataset.a!='seekl'||!t||t.live||!AB.on||AB.mode!='phrase'||!abOk(t))return;
  const s=+el.dataset.s,y=pl(t);let j=-1;for(let k=0;k<y.l.length;k++)if(Math.abs(y.l[k].t-s)<.001){j=k;break}
  const r=j>=0&&abBounds(t,j);if(r){AB.a=r[0];AB.b=r[1];abPaint()}},true);
