/* Paroles bilingues : chaque phrase est suivie de sa traduction (langue choisie dans « Vocabulaire et traduction »).
   La chanson entière se traduit d'un coup, par blocs ; le résultat est gardé avec le titre, donc lisible ensuite sans connexion. */
const BIL_KEY='melodia-bil';
let BIL=false;try{BIL=localStorage.getItem(BIL_KEY)=='1'}catch(e){}
const BT={busy:0,done:0,tot:0,msg:''};
/* traductions du titre dans la langue actuelle : { texte de la ligne : traduction } */
const bilMap=t=>{const m=t&&t.trl;return m&&m.l==TLG&&m.m?m.m:null};
const bilKey=x=>String(x&&x.s||'').trim();
const bilLines=t=>{const seen=new Set();return pl(t).l.map(bilKey).filter(s=>s&&!/^[\W_♪]+$/.test(s)&&!seen.has(s)&&seen.add(s))};
const bilMissing=t=>{const m=bilMap(t)||{};return bilLines(t).filter(s=>m[s]==null)};
function trLine(t,x){if(!BIL||!x||!x.s)return'';const m=bilMap(t),v=m&&m[bilKey(x)];return v&&nz(v)!=nz(x.s)?`<small class="tr2"><span class="trwd">${twH(v)}</span>${romH(v)}</small>`:''}
const bilBtns=t=>{if(!t||!t.ly)return'';const miss=BIL?bilMissing(t).length:0;
return `<div class="ctl" style="justify-content:center;gap:8px;flex-wrap:wrap;margin:0 0 6px"><button class="btn" style="padding:7px 14px;font-size:11px;flex:none" data-a="bilt">Traduction : ${BIL?'activée':'désactivée'}</button><button class="btn" style="padding:7px 14px;font-size:11px;flex:none" data-a="bill">${esc(lgName(TLG))} ▾</button>${BIL&&miss&&!BT.busy?`<button class="btn pri" style="padding:7px 14px;font-size:11px;flex:none" data-a="bilgo">Traduire (${miss} ligne${miss>1?'s':''})</button>`:''}</div>${BIL&&(BT.busy||BT.msg)?`<div id="bils" style="text-align:center;font-size:11px;color:var(--mu);margin:0 0 6px">${esc(bilStat())}</div>`:''}`};
const bilStat=()=>BT.busy?'Traduction… '+BT.done+' / '+BT.tot:BT.msg;
/* ajoute / retire les traductions dans l'écran déjà affiché, sans le redessiner (la position de lecture ne bouge pas) */
function bilPaint(t){const lv=$('#lyv');if(!lv||cur()!==t)return;const p=pl(t);
[...lv.children].forEach((c,j)=>{const x=p.l[j];if(!x||!x.s)return;const h=BIL?trLine(t,x):'',o=c.querySelector('.tr2');if(o){if(!h)o.remove()}else if(h)c.insertAdjacentHTML('beforeend',h)});
const s=$('#bils');if(s)s.textContent=bilStat()}
/* blocs de lignes d'environ 800 caractères : une seule requête par bloc */
function bilChunks(L){const o=[];let c=[],n=0;L.forEach(s=>{if(c.length&&(n+s.length>800||c.length>=20)){o.push(c);c=[];n=0}c.push(s);n+=s.length+1});if(c.length)o.push(c);return o}
async function bilRun(t){if(BT.busy||!t||!t.ly)return;
if(!navigator.onLine&&!tmAny()){BT.msg='Pas de connexion internet';bilPaint(t);return toast(BT.msg)}
const L=bilMissing(t);if(!L.length){BT.msg='';return}
if(!t.trl||t.trl.l!=TLG)t.trl={l:TLG,m:{}};const M=t.trl.m;
BT.busy=1;BT.done=0;BT.tot=L.length;BT.msg='';bilPaint(t);let fail=0;const CH=bilChunks(L);
try{for(let k=0;k<CH.length;k++){const ch=CH[k],r=await trans(ch.join('\n'),TLG,SLG);let out=null;if(r&&r.sl&&!t.trl.sl)t.trl.sl=r.sl.split('-')[0];
if(r){const a=String(r.tr).split('\n').map(x=>x.trim());if(a.length==ch.length&&a.every(x=>x))out=a}
if(!r&&!out){fail=1;break}
if(!out){out=[];/* le service a fusionné ou coupé des lignes : on traduit ligne par ligne */
for(let i=0;i<ch.length;i+=3){const g=await Promise.all(ch.slice(i,i+3).map(s=>trans(s,TLG,SLG).catch(()=>null)));g.forEach(x=>out.push(x?x.tr:null))}}
ch.forEach((s,i)=>{if(out[i])M[s]=out[i];else fail=1});BT.done+=ch.length;bilPaint(t);
if(k==0&&r&&r.sl&&r.sl.split('-')[0]==TLG){BT.msg='Ces paroles sont déjà en '+lgName(TLG).toLowerCase()+' : change la langue.';break}
await new Promise(ok=>setTimeout(ok,120))}}
finally{BT.busy=0;if(!BT.msg)BT.msg=fail?'Traduction interrompue : vérifie ta connexion puis réessaie.':'';try{await putMeta(t)}catch(e){}if(cur()===t&&S.st[S.st.length-1]=='lyr')R();else bilPaint(t)}}
Object.assign(LA,{
bilt:()=>{BIL=!BIL;try{localStorage.setItem(BIL_KEY,BIL?'1':'0')}catch(e){}BT.msg='';const t=cur();R();if(BIL&&t&&bilMissing(t).length)bilRun(t)},
bilgo:()=>bilRun(cur()),
bill:()=>pickLang(()=>{BT.msg='';R();const t=cur();if(BIL&&t)bilRun(t)})});
