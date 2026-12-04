/* ===== Traduction intégrée + vocabulaire (mode étude) =====
   - toucher un mot des paroles (musique ou radio) : traduction, alternatives, définition, prononciation, enregistrement
   - « Traduire la phrase » : traduit la ligne entière (résultat affiché en vue, écoute, réessai ; la langue de la ligne sert à bien détecter la langue du mot)
   - page « Vocabulaire » : liste, recherche, révision en cartes, export CSV
   Services : traduction (translate.googleapis.com, repli MyMemory), définitions anglaises (dictionaryapi.dev). Internet requis pour traduire ;
   les mots enregistrés restent consultables hors ligne. */
/* styles intégrés (aucun fichier CSS supplémentaire à installer) */
(()=>{const st=document.createElement('style');st.id='vocab-css';st.textContent=`/* ===== Traduction et vocabulaire ===== */
.lt{display:block}
.ln:not(.on) .lt{display:inline}
.w{border-radius:7px;padding:2px 1px;margin:0 -1px;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;cursor:pointer;transition:background .15s}
.w.sv{text-decoration:underline dotted;text-decoration-thickness:2px;text-underline-offset:5px;text-decoration-color:#59a6c9}
.w.sel{background:rgba(110,190,220,.38);box-shadow:0 0 0 3px rgba(110,190,220,.38)}
#trp{position:absolute;left:10px;right:10px;bottom:calc(var(--nh,68px) + 10px);z-index:9;max-height:72%;display:flex;flex-direction:column;border-radius:26px;background:var(--bg);box-shadow:0 -4px 0 -2px transparent,7px 7px 16px var(--dk),-5px -5px 14px var(--lt),0 0 0 1px var(--lt);opacity:0;transform:translateY(24px) scale(.98);pointer-events:none;transition:opacity .22s ease,transform .26s cubic-bezier(.2,.8,.2,1)}
#trp.on{opacity:1;transform:none;pointer-events:auto}
.trh{display:flex;align-items:center;gap:8px;padding:12px 12px 4px 18px}
.trw{font-size:19px;font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--tx)}
.trsp{flex:1}
.trx{width:34px;height:34px;flex:none;border-radius:50%;display:grid;place-items:center;color:var(--mu);background:var(--bg);box-shadow:3px 3px 7px var(--dk),-3px -3px 7px var(--lt)}
.trx:active{box-shadow:inset 2px 2px 5px var(--dk),inset -2px -2px 5px var(--lt)}
#trl,.vlb{font:inherit;font-size:11.5px;font-weight:600;white-space:nowrap;color:var(--mu);background:var(--bg);border:0;border-radius:16px;padding:9px 12px;box-shadow:3px 3px 7px var(--dk),-3px -3px 7px var(--lt)}
#trl:active,.vlb:active{box-shadow:inset 2px 2px 5px var(--dk),inset -2px -2px 5px var(--lt)}
.trb{padding:2px 18px 6px;overflow-y:auto;min-height:0}
.trt{font-size:22px;font-weight:700;line-height:1.25;color:var(--tx);margin-top:2px}.trt.s{font-size:16px;font-weight:600;margin-top:6px}
.trn{font-size:11px;color:var(--mu);margin:3px 0 0}
.trm{font-size:13px;color:var(--mu);padding:10px 0;line-height:1.4}.trm small{opacity:.8}
.trg{margin-top:9px;font-size:12.5px;color:var(--tx);line-height:1.5}.trg em,.trd em{font-style:normal;font-size:10px;font-weight:700;letter-spacing:.8px;color:var(--mu);text-transform:uppercase;margin-right:4px}
.trd{margin-top:9px;font-size:12px;color:var(--mu);line-height:1.45;padding-top:8px;border-top:1px solid var(--lt)}.trd small{opacity:.8}
.trsl{font:inherit;font-size:11px;color:var(--mu);background:none;border:0;padding:3px 0;text-decoration:underline dotted;text-underline-offset:3px}.trd2{margin-top:5px;font-size:12.5px;color:var(--tx);line-height:1.45}.trpb{display:flex;gap:8px;margin-top:8px}.trpb .trbt{flex:none;padding:8px 14px}
.trph{margin-top:10px;padding-top:9px;border-top:1px solid var(--lt)}.trq{font-size:12.5px;color:var(--mu);font-style:italic;line-height:1.4}
.tra{display:flex;gap:8px;padding:6px 14px 14px;flex-wrap:wrap}
.trbt{flex:1 1 0;min-width:0;white-space:normal;text-align:center;line-height:1.2;display:flex;align-items:center;justify-content:center;gap:6px;padding:10px 8px;border-radius:18px;font-size:11.5px;font-weight:600;color:var(--mu);background:var(--bg);box-shadow:3px 3px 8px var(--dk),-3px -3px 8px var(--lt)}
.trbt:active{box-shadow:inset 2px 2px 6px var(--dk),inset -2px -2px 6px var(--lt)}
.trbt.sv{color:#1d3344;background:linear-gradient(135deg,var(--g1),var(--g2))}
.trbt[disabled]{opacity:.45;pointer-events:none}
.trb>.trbt{flex:none;margin-top:8px;padding:8px 12px}
.trdots{display:inline-flex;gap:4px;vertical-align:middle;margin-right:4px}.trdots i{width:6px;height:6px;border-radius:50%;background:var(--mu);animation:trd 1s infinite ease-in-out}.trdots i:nth-child(2){animation-delay:.15s}.trdots i:nth-child(3){animation-delay:.3s}
@keyframes trd{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-3px)}}
/* page vocabulaire */
.vem{text-align:center;color:var(--mu);padding:34px 14px 10px}.vem b{display:block;color:var(--tx);font-size:15px;margin:10px 0 6px}.vem p{font-size:12.5px;line-height:1.5;margin:0 0 16px}
.vlg{display:flex;align-items:center;justify-content:center;gap:10px;font-size:12px}.vi{display:flex;gap:10px;align-items:center;padding:12px 10px 12px 16px;margin-bottom:12px;border-radius:22px;background:var(--bg);border:1px solid var(--lt);box-shadow:5px 5px 10px var(--dk),-5px -5px 10px var(--lt)}
.vit{flex:1;min-width:0}.vit b{display:block;font-size:15px;color:var(--tx)}.vit span{display:block;font-size:13.5px;color:#3e7f9c;font-weight:600;margin-top:2px}.vit i{display:block;font-size:11.5px;color:var(--mu);margin-top:4px;line-height:1.35}.vit small{display:block;font-size:10px;color:var(--mu);opacity:.75;margin-top:3px}
.vib{display:flex;flex-direction:column;gap:6px}
.vrc{margin-top:8px;padding:26px 18px 20px;text-align:center;border-radius:28px;background:var(--bg);border:1px solid var(--lt);box-shadow:6px 6px 14px var(--dk),-6px -6px 14px var(--lt);position:relative}
.vrs{font-size:10.5px;letter-spacing:1.5px;text-transform:uppercase;color:var(--mu)}
.vrf{font-size:30px;font-weight:700;color:var(--tx);margin:18px 0 6px;overflow-wrap:anywhere}.vrf.p{font-size:20px;line-height:1.35}
.vsay{width:38px;height:38px;border-radius:50%;display:inline-grid;place-items:center;color:var(--mu);background:var(--bg);box-shadow:3px 3px 7px var(--dk),-3px -3px 7px var(--lt)}
.vrb{font-size:22px;font-weight:700;color:#3e7f9c;margin-top:18px}.vrg{font-size:12.5px;color:var(--mu);margin-top:6px}.vrx{font-size:12.5px;color:var(--mu);font-style:italic;margin-top:12px;line-height:1.4}.vrk{font-size:10.5px;color:var(--mu);opacity:.75;margin-top:6px}
.vrbt{display:flex;gap:12px;justify-content:center;margin-top:22px}.vrbt .btn{flex:1;max-width:160px;justify-content:center;padding-left:4px;padding-right:4px;font-size:11px;white-space:nowrap}
`;document.head.appendChild(st)})();
const VB_KEY='melodia-vocab',TL_KEY='melodia-tl';
const TLANGS=['fr','en','es','pt','de','it','ar','zh','ru','sw','ln','nl','tr','ja','ko','hi','pl','ro','la','uk','id','vi','th','sv','da','no','fi','el','he','cs','hu','bg','sr','hr','fa','ur','bn','am','yo','ha','zu','ig','af','ms'];
const lgKeys=c=>{let k=c;for(const l of ['en',c]){try{k+=' '+new Intl.DisplayNames([l],{type:'language'}).of(c)}catch(e){}}return k+(c=='zh'?' chinese mandarin 中文':c=='ru'?' russian русский':'')};
const SL_KEY='melodia-sl',TRC_KEY='melodia-trc';
let VB=[];try{VB=JSON.parse(localStorage.getItem(VB_KEY)||'[]');if(!Array.isArray(VB))VB=[]}catch(e){VB=[]}
const vbSave=()=>{if(window.BKL)return;try{localStorage.setItem(VB_KEY,JSON.stringify(VB))}catch(e){toast('Espace de stockage plein : impossible d’enregistrer')}};
let TLG='fr';try{TLG=localStorage.getItem(TL_KEY)||'fr'}catch(e){}
let SLG='auto';try{SLG=localStorage.getItem(SL_KEY)||'auto'}catch(e){}
const VLGN={fr:'Français',en:'Anglais',es:'Espagnol',pt:'Portugais',de:'Allemand',it:'Italien',ar:'Arabe',sw:'Swahili',ln:'Lingala',nl:'Néerlandais',ru:'Russe',zh:'Chinois',ja:'Japonais',ko:'Coréen',tr:'Turc',la:'Latin',hi:'Hindi',pl:'Polonais',ro:'Roumain',yo:'Yoruba',ha:'Haoussa',zu:'Zoulou'};
const lgName=c=>{c=String(c||'').split('-')[0];if(VLGN[c])return VLGN[c];try{const n=new Intl.DisplayNames(['fr'],{type:'language'}).of(c);return n&&n!=c?n[0].toUpperCase()+n.slice(1):c.toUpperCase()}catch(e){return c.toUpperCase()}};
const vbKey=(s,t)=>(t||'w')+'|'+String(s).trim().toLowerCase();
const vbSet=()=>{const m=new Set();VB.forEach(x=>{if(x.t=='w')m.add(String(x.s).toLowerCase())});return m};
const vbFind=(s,t,tl)=>VB.findIndex(x=>vbKey(x.s,x.t)==vbKey(s,t)&&x.tl==tl);

/* ---- mots touchables dans les paroles ---- */
const WRE=/[\p{L}\p{M}\p{N}]+(?:['’\-][\p{L}\p{M}\p{N}]+)*/gu;
function wrapW(s){s=String(s||'');const sv=vbSet();let o='',l=0,m;WRE.lastIndex=0;
while((m=WRE.exec(s))){o+=esc(s.slice(l,m.index));l=m.index+m[0].length;o+=`<span class="w${sv.has(m[0].toLowerCase())?' sv':''}" data-w="${esc(m[0])}">${esc(m[0])}</span>`}
return o+esc(s.slice(l))}
const lnH=x=>x.s?`<span class="lt">${wrapW(x.s)}</span>`:(x.t!=null?'♪':'');

/* ---- traduction ---- */
const trC=new Map();try{JSON.parse(localStorage.getItem(TRC_KEY)||'[]').forEach(a=>{if(Array.isArray(a)&&a.length==2)trC.set(a[0],a[1])})}catch(e){}
const POS={noun:'nom',verb:'verbe',adjective:'adjectif',adverb:'adverbe',pronoun:'pronom',preposition:'préposition',conjunction:'conjonction',interjection:'interjection',article:'article',abbreviation:'abréviation',particle:'particule'};
async function fetchJ(u,ms=8000){const ac=new AbortController(),to=setTimeout(()=>ac.abort(),ms);try{const r=await fetch(u,{signal:ac.signal});if(!r.ok)throw new Error('http '+r.status);return await r.json()}finally{clearTimeout(to)}}
async function trans(text,tl,sl){text=String(text).trim();sl=sl||'auto';const k=tl+'|'+sl+'|'+text;if(trC.has(k))return trC.get(k);let r=null;
try{const j=await fetchJ('https://translate.googleapis.com/translate_a/single?client=gtx&sl='+encodeURIComponent(sl)+'&tl='+encodeURIComponent(tl)+'&dt=t&dt=bd&q='+encodeURIComponent(text));
const tr=(j[0]||[]).map(a=>a&&a[0]||'').join('').trim();
if(tr){const g=[];(j[1]||[]).forEach(e=>{const w=(e[1]||[]).filter(x=>x&&x.toLowerCase()!=tr.toLowerCase()).slice(0,6);if(w.length)g.push({p:POS[e[0]]||e[0],w})});r={tr,sl:typeof j[2]=='string'?j[2]:(sl!='auto'?sl:''),g:g.slice(0,4)}}}catch(e){}
if(!r){try{const j=await fetchJ('https://api.mymemory.translated.net/get?q='+encodeURIComponent(text.slice(0,450))+'&langpair='+(sl!='auto'?encodeURIComponent(sl=='zh'?'zh-CN':sl):'Autodetect')+'|'+encodeURIComponent(tl=='zh'?'zh-CN':tl));
const tr=((j.responseData||{}).translatedText||'').trim();if(tr&&!/^(MYMEMORY WARNING|PLEASE SELECT)/i.test(tr))r={tr,sl:((j.responseData||{}).detectedLanguage||'').toString().slice(0,5),g:[]}}catch(e){}}
if(r){trC.set(k,r);if(text.length<400){try{localStorage.setItem(TRC_KEY,JSON.stringify([...trC].slice(-250)))}catch(e){}}}return r}
async function define(w){try{const j=await fetchJ('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(w.toLowerCase()),6000);const m=(j[0]||{}).meanings||[];const d=m[0]&&m[0].definitions&&m[0].definitions[0];
return d?{p:POS[m[0].partOfSpeech]||m[0].partOfSpeech||'',d:d.definition,ph:(j[0]||{}).phonetic||''}:null}catch(e){return null}}
/* ---- prononciation : voix du téléphone (hors ligne), sinon audio en ligne ; 2e appui rapide = lecture lente ---- */
let SAYA=null,SAYT=0,SAYK='';
function sayVoices(){return new Promise(r=>{try{const g=()=>speechSynthesis.getVoices()||[];const v=g();if(v.length)return r(v);let d=0;const f=()=>{if(d)return;d=1;r(g())};speechSynthesis.addEventListener('voiceschanged',f,{once:true});setTimeout(f,1200)}catch(e){r([])}})}
function sayNet(t,l,slow){return new Promise((ok,ko)=>{try{if(SAYA)SAYA.pause();const a=new Audio('https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&ttsspeed='+(slow?'0.3':'1')+'&tl='+encodeURIComponent(l)+'&q='+encodeURIComponent(t.slice(0,190)));SAYA=a;a.onended=ok;a.onerror=()=>ko(new Error('audio'));const p=a.play();if(p&&p.catch)p.catch(ko)}catch(e){ko(e)}})}
async function say(t,l){t=String(t||'').trim();if(!t)return;l=String(l||'').trim();const lg=(!l||l=='auto')?'fr':l,base=lg.toLowerCase().split(/[-_]/)[0],now=Date.now();
const slow=SAYK==lg+'|'+t&&now-SAYT<3000;SAYK=lg+'|'+t;SAYT=now;if(slow)toast('Lecture lente');
const net=()=>sayNet(t,base,slow).catch(()=>toast('Prononciation indisponible : active la voix du téléphone ou connecte-toi à Internet'));
try{if('speechSynthesis' in window&&typeof SpeechSynthesisUtterance!='undefined'){const vs=await sayVoices();
const nl=x=>String(x.lang||'').toLowerCase().replace('_','-');
const v=vs.find(x=>nl(x)==lg.toLowerCase())||vs.find(x=>nl(x).split('-')[0]==base);
if(v){if(SAYA)SAYA.pause();speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.rate=slow?.55:.9;
let st=false;u.onstart=()=>{st=true};u.onerror=()=>{if(!st){st=true;net()}};speechSynthesis.speak(u);
setTimeout(()=>{if(!st){st=true;try{speechSynthesis.cancel()}catch(e){}net()}},1800);return}}}catch(e){}
net()}

/* ---- fenêtre de traduction ---- */
let TP=null;
const trpEl=()=>{let e=document.getElementById('trp');if(!e){e=document.createElement('div');e.id='trp';$('#app').appendChild(e)}return e};
const trTrack=()=>{const t=cur();if(!t)return '';if(t.live&&LV.id===t.id&&LV.t)return LV.t+(LV.a?' – '+LV.a:'');return t.t+(t.a&&!t.live?' – '+t.a:'')};
const langSel=()=>`<button id="trl" data-v="lang" aria-label="Langue de traduction">${esc(lgName(TLG))} ▾</button>`;
function trDraw(){const e=trpEl();if(!TP){e.classList.remove('on');return}const ob=e.querySelector('.trb'),os=ob?ob.scrollTop:0;
const p=TP,tl=p.rv?p.rv.tl:TLG,r=p.res,sv=vbFind(p.w,'w',tl)>=0;let body;
if(p.err)body=`<div class="trm">Impossible de traduire pour le moment.<br><small>Vérifie ta connexion Internet.</small></div><button class="trbt" data-v="retry">Réessayer</button>`;
else if(!r)body='<div class="trm"><span class="trdots"><i></i><i></i><i></i></span> Traduction…</div>';
else{const same=r.sl&&r.sl.split('-')[0]==tl;
body=`<div class="trt">${esc(r.tr)}</div>${romH(r.tr)}`+(same?`<div class="trn">Ce mot est déjà en ${esc(lgName(tl).toLowerCase())} : change la langue de traduction ci-dessus, ou la langue du mot ci-dessous.</div>`:'')+(p.rv?`<div class="trn">${esc(lgName(p.rv.sl))} → ${esc(lgName(tl))}</div>`:r.sl?`<div class="trn"><button class="trsl" data-v="src">${esc(lgName(r.sl.split('-')[0]))} → ${esc(lgName(tl))} ✎</button></div>`:'')
+(r.g&&r.g.length?`<div class="trg">${r.g.map(g=>`<div><em>${esc(g.p)}</em> ${g.w.map(esc).join(', ')}</div>`).join('')}</div>`:'')
+(p.df?`<div class="trd"><em>${esc(p.df.p)}</em> ${esc(p.df.d)}${p.df.ph?` <small>${esc(p.df.ph)}</small>`:''}${p.df.dt?`<div class="trd2">${esc(p.df.dt)}</div>`:''}</div>`:'')}
let ph='';if(p.ctx&&p.ctx.toLowerCase()!=p.w.toLowerCase()){ph=p.pt?`<div class="trph"><div class="trq">${esc(p.ctx)}</div>${p.pt=='err'?'<div class="trn">Traduction impossible.</div><div class="trpb"><button class="trbt" data-v="ph">Réessayer</button></div>':p.pt=='…'?'<div class="trn">Traduction…</div>':`<div class="trt s">${esc(p.pt.tr)}</div><div class="trpb"><button class="trbt" data-v="sayp">${ic('vol',14)} Écouter</button><button class="trbt" data-v="savep">${ic('heart',14,vbFind(p.ctx,'p',tl)>=0)} ${vbFind(p.ctx,'p',tl)>=0?'Phrase enregistrée':'Enregistrer la phrase'}</button></div>`}</div>`:''}
e.innerHTML=`<div class="trh"><b class="trw">${esc(p.w)}</b><button class="trx" data-v="say" aria-label="Écouter">${ic('vol',16)}</button><span class="trsp"></span>${p.rv?`<button id="trl" data-v="rvlang" aria-label="Retraduire vers">${esc(lgName(tl))} ▾</button>`:langSel()}<button class="trx" data-v="x" aria-label="Fermer">${ic('x',14)}</button></div><div class="trb">${p.rv?romH(p.w,p.rv.sl):''}${body}${ph}</div>`
+`<div class="tra"><button class="trbt${sv?' sv':''}" data-v="save"${r?'':' disabled'}>${ic('heart',14,sv)} ${sv?'Enregistré':'Enregistrer'}</button>${p.ctx&&p.ctx.toLowerCase()!=p.w.toLowerCase()?`<button class="trbt" data-v="ph">${p.pt&&p.pt!='err'?'Masquer la phrase':'Traduire la phrase'}</button>`:''}<button class="trbt" data-v="voc">Vocabulaire${VB.length?' ('+VB.length+')':''}</button></div>`;
const nb=e.querySelector('.trb');if(nb){if(p.sc&&p.pt){const q=nb.querySelector('.trph');if(q)nb.scrollTop=Math.max(0,q.offsetTop-nb.offsetTop-4);if(p.pt!='…')p.sc=0}else nb.scrollTop=os}e.classList.add('on')}
async function trWord(w,ctx,el){document.querySelectorAll('.w.sel').forEach(x=>x.classList.remove('sel'));if(el)el.classList.add('sel');
const id=Date.now();TP={w,ctx,id,res:null,err:0,df:null,pt:null,trk:trTrack()};trDraw();trRun()}
async function trRun(){const p=TP;if(!p)return;if(p.rv)return rvRun(p);p.res=null;p.err=0;trDraw();const id=p.id;
const pre=p.ctx&&p.ctx.toLowerCase()!=p.w.toLowerCase()?trans(p.ctx,TLG,SLG):null;
let r=await trans(p.w,TLG,SLG);if(!TP||TP.id!=id)return;if(!r){p.err=1;return trDraw()}p.res=r;trDraw();
/* la langue de la ligne entière est plus fiable que celle d’un mot isolé (ex. « chair » pris pour de l’anglais) */
if(pre&&SLG=='auto'&&!/\s/.test(p.w)){const pr=await pre;if(!TP||TP.id!=id)return;const cs=pr?(pr.sl||'').split('-')[0]:'';
if(cs){p.csl=cs;const ws=(r.sl||'').split('-')[0];if(ws&&ws!=cs){const r2=await trans(p.w,TLG,cs);if(!TP||TP.id!=id)return;
if(r2&&r2.tr.toLowerCase()!=p.w.toLowerCase()){r2.sl=cs;p.res=r2;r=r2;trDraw()}}}}
if((r.sl||'').startsWith('en')&&!/\s/.test(p.w)){const d=await define(p.w);if(TP&&TP.id==id&&d){p.df=d;trDraw();
if(TLG!='en'){const t=await trans(d.d,TLG,'en');if(TP&&TP.id==id&&t){d.dt=t.tr;trDraw()}}}}}
async function trPhrase(){const p=TP;if(!p||!p.ctx)return;if(p.pt&&p.pt!='err'){p.pt=null;return trDraw()}p.pt='…';p.sc=1;trDraw();const id=p.id,r=await (p.rv?trans(p.ctx,p.rv.tl,p.rv.sl):trans(p.ctx,TLG,SLG));if(!TP||TP.id!=id)return;p.pt=r||'err';p.sc=1;trDraw()}
function trSave(kind){const p=TP;if(!p)return;const s=kind=='p'?p.ctx:p.w,r=kind=='p'?(p.pt&&p.pt.tr?p.pt:null):p.res;if(!r)return;
const i=vbFind(s,kind,(p.rv?p.rv.tl:TLG));if(i>=0){VB.splice(i,1);toast(kind=='p'?'Phrase retirée':'Mot retiré')}
else{VB.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:kind,s,r:r.tr,g:(r.g||[]).map(x=>x.w[0]).slice(0,3),sl:(r.sl||'').split('-')[0],tl:(p.rv?p.rv.tl:TLG),c:kind=='p'?'':p.ctx,k:p.trk,d:Date.now(),lv:0,ok:0,ko:0});toast(kind=='p'?'Phrase enregistrée':'Mot enregistré')}
vbSave();document.querySelectorAll('.w').forEach(x=>{if(vbSet().has(x.dataset.w.toLowerCase()))x.classList.add('sv');else x.classList.remove('sv')});trDraw();if(S.st[S.st.length-1]=='vocab')R()}

/* phrase complète autour de la ligne touchée (lignes coupées en plein sens, ex. radio en direct) */
const lnTxt=el=>{const l=el.querySelector&&el.querySelector('.lt');return(l||el).textContent.trim()};
function senseCtx(ln){let s=lnTxt(ln);if(!senseOn())return s;
const tx=el=>el&&el.classList&&el.classList.contains('ln')&&!el.classList.contains('br')?lnTxt(el):'';
let n=0,p=ln.previousElementSibling,q=ln.nextElementSibling;
while(p&&n<2&&tx(p)&&!SEN_END.test(tx(p))&&/^[a-zà-ÿ]/.test(s)&&(tx(p)+' '+s).length<160){s=tx(p)+' '+s;p=p.previousElementSibling;n++}
n=0;while(q&&n<2&&tx(q)&&!SEN_END.test(s)&&(s+' '+tx(q)).length<160&&(senseOpen(s)||/^[a-zà-ÿ]/.test(tx(q)))){s+=' '+tx(q);q=q.nextElementSibling;n++}
return s}
/* ---- clics : mot touché / boutons de la fenêtre ---- */
document.addEventListener('click',e=>{const tw=e.target.closest&&e.target.closest('.tr2 .tw');if(tw){e.stopImmediatePropagation();e.preventDefault();rvTap(tw);return}const w=e.target.closest&&e.target.closest('.lyv .w');
if(w){e.stopImmediatePropagation();e.preventDefault();const ln=w.closest('.ln');const ctx=ln?senseCtx(ln):'';if(TP&&w.classList.contains('sel')){TP=null;trDraw();w.classList.remove('sel');return}trWord(w.dataset.w,ctx,w);return}
const b=e.target.closest&&e.target.closest('#trp [data-v]');
if(b){e.stopImmediatePropagation();const a=b.dataset.v;
if(a=='x'){TP=null;document.querySelectorAll('.w.sel').forEach(x=>x.classList.remove('sel'));trDraw()}
else if(a=='say'&&TP)say(TP.w,TP.rv?TP.rv.sl:((TP.res&&TP.res.sl)||''));
else if(a=='lang')pickLang(()=>{if(TP){TP.pt=null;TP.df=null;trRun()}});
else if(a=='sayp'&&TP)say(TP.ctx,TP.rv?TP.rv.sl:(TP.csl||''));else if(a=='rvlang')rvPick();else if(a=='src')pickSrc(()=>{if(TP){TP.pt=null;TP.df=null;TP.csl=null;trRun()}});
else if(a=='save')trSave('w');else if(a=='savep')trSave('p');else if(a=='ph')trPhrase();else if(a=='retry')trRun();
else if(a=='voc'){TP=null;document.querySelectorAll('.w.sel').forEach(x=>x.classList.remove('sel'));trDraw();VU.tab='list';S.st.push('vocab');R()}
return}
if(TP&&!(e.target.closest&&(e.target.closest('#trp')||e.target.closest('#dlg')))){TP=null;document.querySelectorAll('.w.sel').forEach(x=>x.classList.remove('sel'));trDraw()}},true);
function pickLang(after){askPick('Langue de traduction',TLANGS.map(c=>({v:c,l:lgName(c),k:lgKeys(c)})),TLG).then(v=>{if(v&&v!=TLG){TLG=v;try{localStorage.setItem(TL_KEY,TLG)}catch(x){}after&&after();if(S.st[S.st.length-1]=='vocab')R()}})}
function pickSrc(after){askPick('Langue du mot (paroles)',[{v:'auto',l:'Automatique'}].concat(TLANGS.map(c=>({v:c,l:lgName(c),k:lgKeys(c)}))),SLG).then(v=>{if(v&&v!=SLG){SLG=v;try{localStorage.setItem(SL_KEY,SLG)}catch(x){}after&&after()}})}
/* la fenêtre se ferme quand on change d’écran */
setInterval(()=>{if(TP&&!(S.st.length&&/^(lyr|player)$/.test(S.st[S.st.length-1]))){TP=null;trDraw()}},700);

/* ---- page « Vocabulaire » ---- */
const VU={tab:'list',q:'',f:'all',rv:null,fl:0,seen:0};
const vNz=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
/* révision espacée (boîtes de Leitner) : un mot réussi revient après 1, 3, 7, 14 puis 30 jours ; un mot raté revient dans 10 minutes */
const VI=[0,1,3,7,14,30],vIv=lv=>lv<=0?6e5:VI[Math.min(5,lv)]*864e5;
/* trois réponses : « À revoir » (retour dans 10 min, niveau −2), « Difficile » (même niveau, délai réduit de moitié), « Je savais » (niveau +1) */
const vLvKo=lv=>Math.max(0,(lv||0)-2),vLvHd=lv=>Math.max(1,Math.min(5,lv||0)),vIvHd=lv=>Math.max(432e5,vIv(vLvHd(lv))/2);
const vDue=x=>!x.nx||x.nx<=Date.now();
const vIvTxt=ms=>ms<36e5?Math.round(ms/6e4)+' min':ms<864e5?Math.round(ms/36e5)+' h':Math.round(ms/864e5)+' j';
const vDueN=()=>VB.filter(vDue).length;
function vPick(){const f=VB.filter(x=>VU.f=='all'||x.t==VU.f);if(!f.length)return null;const prev=VU.rv&&VU.rv.id;
if(VU.free){const o=f.filter(x=>x.id!=prev),l=o.length?o:f,min=Math.min(...l.map(x=>x.lv||0)),c=l.filter(x=>(x.lv||0)<=min);return c[Math.floor(Math.random()*c.length)]}
const d=f.filter(vDue).sort((a,b)=>(a.nx||a.d||0)-(b.nx||b.d||0));return d.find(x=>x.id!=prev)||d[0]||null}
function vVocab(){const n=VB.length,w=VB.filter(x=>x.t=='w').length,p=n-w,mast=VB.filter(x=>(x.lv||0)>=3).length;
const head=hd(['back','back'],'Vocabulaire',n?n+' enregistré'+(n>1?'s':'')+' · '+mast+' maîtrisé'+(mast>1?'s':''):'Mots et phrases enregistrés','<i style="width:40px"></i>');
const tabs=`<div class="chips" style="margin:10px 0 14px;padding:4px 4px 8px"><button class="chip${VU.tab=='list'?' sel':''}" data-vc="tab" data-t="list">Liste</button><button class="chip${VU.tab=='rev'?' sel':''}" data-vc="tab" data-t="rev">Réviser${vDueN()?' ('+vDueN()+')':''}</button>${n?`<button class="chip${VU.tab=='quiz'?' sel':''}" data-vc="tab" data-t="quiz">Quiz</button><button class="chip" data-vc="csv">Exporter</button>`:''}</div>`;
if(!n)return head+tabs+`<div class="vem">${ic('lyr',34)}<b>Aucun mot enregistré</b><p>Ouvre les paroles d’un morceau ou d’une radio, touche un mot pour le traduire, puis appuie sur « Enregistrer ».<br>Il apparaîtra ici pour que tu puisses le réviser.</p><div class="vlg"><span>Langue de traduction</span><button class="vlb" data-vc="lang">${esc(lgName(TLG))} ▾</button></div></div>`;
if(VU.tab=='quiz')return head+tabs+vQuiz();
const fch=`<div class="chips" style="margin:2px 0 18px;padding:2px 2px 6px">${[['all','Tout ('+n+')'],['w','Mots ('+w+')'],['p','Phrases ('+p+')']].map(a=>`<button class="chip${VU.f==a[0]?' sel':''}" data-vc="f" data-t="${a[0]}">${a[1]}</button>`).join('')}</div>`;
if(VU.tab=='rev'){let c=VU.rv&&VB.find(x=>x.id==VU.rv.id&&(VU.f=='all'||x.t==VU.f));if(!c){c=vPick();VU.rv=c;VU.fl=0}
if(!c){const f=VB.filter(x=>VU.f=='all'||x.t==VU.f);if(!f.length)return head+tabs+fch+`<div class="vem"><p>Rien à réviser dans cette catégorie.</p></div>`;
const nx=Math.min(...f.map(x=>x.nx||Infinity)),wt=isFinite(nx)?Math.max(6e4,nx-Date.now()):0;
return head+tabs+fch+`<div class="vem">${ic('check',34)}<b>Tout est à jour</b><p>${VU.seen?VU.seen+' carte'+(VU.seen>1?'s':'')+' révisée'+(VU.seen>1?'s':'')+' dans cette série.<br>':''}${wt?'Prochaine révision dans '+vIvTxt(wt)+'.':''}<br>Les mots reviennent au bon moment pour mieux rester en mémoire.</p><div class="vrbt"><button class="btn" data-vc="free">Réviser quand même</button></div></div>`}
return head+tabs+fch+`<div class="vrc"><div class="vrs">${VU.seen} révisé${VU.seen>1?'s':''} · niveau ${Math.min(5,c.lv||0)}/5${VU.free?' · entraînement libre':' · '+VB.filter(x=>(VU.f=='all'||x.t==VU.f)&&vDue(x)).length+' à réviser'}</div><div class="vrf${c.t=='p'?' p':''}">${esc(c.s)}</div><button class="vsay" data-vc="say" data-i="${c.id}">${ic('vol',16)}</button>${VU.fl?`<div class="vrb">${esc(c.r)}</div>${c.g&&c.g.length?`<div class="vrg">${c.g.map(esc).join(' · ')}</div>`:''}${c.c?`<div class="vrx">« ${esc(c.c)} »</div>`:''}${c.k?`<div class="vrk">${esc(c.k)}</div>`:''}<div class="vrbt"><button class="btn" data-vc="ko">À revoir${VU.free?'':' · '+vIvTxt(vIv(0))}</button><button class="btn" data-vc="hd">Difficile${VU.free?'':' · '+vIvTxt(vIvHd(c.lv))}</button><button class="btn pri" data-vc="ok">Je savais${VU.free?'':' · '+vIvTxt(vIv(Math.min(5,(c.lv||0)+1)))}</button></div>`:`<div class="vrbt"><button class="btn pri" data-vc="flip">Voir la traduction</button></div>`}</div>`}
const q=vNz(VU.q),l=VB.filter(x=>(VU.f=='all'||x.t==VU.f)&&(!q||vNz(x.s+' '+x.r+' '+(x.c||'')).includes(q)));
return head+tabs+`<div class="sbar in" style="height:44px;margin:4px 0 16px">${ic('search',16)}<input id="vq" placeholder="Chercher dans mon vocabulaire…" value="${esc(VU.q)}" autocomplete="off"></div>`+fch
+(l.length?l.map(x=>`<div class="vi"><div class="vit"><b>${esc(x.s)}</b><span>${esc(x.r)}</span>${x.c?`<i>« ${esc(x.c)} »</i>`:''}${x.k?`<small>${esc(x.k)}</small>`:''}</div><div class="vib"><button class="mi" data-vc="say" data-i="${x.id}" aria-label="Écouter">${ic('vol',15)}</button><button class="mi" data-vc="del" data-i="${x.id}" aria-label="Supprimer">${ic('trash',15)}</button></div></div>`).join(''):'<div class="empty">Aucun résultat.</div>')}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-vc]');if(!b)return;e.stopImmediatePropagation();const a=b.dataset.vc,id=b.dataset.i;
if(a=='tab'){VU.tab=b.dataset.t;VU.rv=null;VU.fl=0;VU.free=0;VU.seen=0;if(typeof qzReset=='function')qzReset()}
else if(a=='free'){VU.free=1;VU.rv=null;VU.fl=0}
else if(a=='f'){VU.f=b.dataset.t;VU.rv=null;VU.fl=0}
else if(a=='say'){const x=VB.find(y=>y.id==id);if(x)say(x.s,x.sl);return}
else if(a=='lang'){pickLang();return}
else if(a=='del'){const x=VB.find(y=>y.id==id);if(!x)return;askConfirm('Supprimer « '+x.s+' » du vocabulaire ?',{ok:'Supprimer'}).then(ok=>{if(ok){const j=VB.indexOf(x);if(j>=0)VB.splice(j,1);vbSave();R()}});return}
else if(a=='flip')VU.fl=1;
else if(a=='ok'||a=='ko'||a=='hd'){const x=VU.rv;if(x){const m=VB.find(y=>y.id==x.id);if(m){if(a=='ok'){m.ok=(m.ok||0)+1;if(!VU.free){m.lv=Math.min(5,(m.lv||0)+1);m.nx=Date.now()+vIv(m.lv)}}else if(a=='hd'){m.hd=(m.hd||0)+1;if(!VU.free){const iv=vIvHd(m.lv);m.lv=vLvHd(m.lv);m.nx=Date.now()+iv}}else{m.ko=(m.ko||0)+1;if(!VU.free){m.lv=vLvKo(m.lv);m.nx=Date.now()+vIv(0)}}if(typeof stAdd=='function')stAdd('rv',a=='ko'?0:1,1);vbSave()}}VU.seen++;VU.rv=null;VU.fl=0}
else if(a=='csv'){const q=s=>'"'+String(s==null?'':s).replace(/"/g,'""')+'"',rows=[['Mot ou phrase','Traduction','Contexte','Source','Langue','Date'],...VB.map(x=>[x.s,x.r,x.c,x.k,(x.sl||'?')+'→'+x.tl,new Date(x.d).toISOString().slice(0,10)])];
const bl=new Blob(['﻿'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv;charset=utf-8'}),u=URL.createObjectURL(bl),l=document.createElement('a');l.href=u;l.download='vocabulaire-melodia.csv';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return}
R()},true);
document.addEventListener('input',e=>{if(e.target.id=='vq'){VU.q=e.target.value;R();const q=$('#vq');if(q){q.focus();q.setSelectionRange(q.value.length,q.value.length)}}});
