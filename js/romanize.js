/* Prononciation / translittération : ligne en petits caractères sous la traduction.
   Chinois → pinyin avec tons (bibliothèque pinyin-pro, chargée une fois puis gardée en cache pour le hors ligne).
   Russe, ukrainien, bulgare, serbe… → alphabet latin. Grec → alphabet latin. Coréen → romanisation révisée. */
const ROM_KEY='melodia-rom';
let ROM=true;try{ROM=localStorage.getItem(ROM_KEY)!='0'}catch(e){}
const PY_URL='https://cdn.jsdelivr.net/npm/pinyin-pro@3.26.0/dist/index.js';
const CYR_L=['ru','uk','bg','sr','mk','be'];
const romLang=l=>{l=String(l||'').split('-')[0];return l=='zh'?'zh':CYR_L.includes(l)?'cyr':l=='el'?'el':l=='ko'?'ko':''};
const romNeeds=l=>!!romLang(l);
/* ---- chinois : chargement paresseux de pinyin-pro ---- */
let PYS=0;/* 0 = pas chargé, 1 = en cours, 2 = prêt, 3 = échec */
function pyLoad(){if(PYS==1||PYS==2)return;PYS=1;
 fetch(PY_URL).then(r=>{if(!r.ok)throw 0;return r.text()}).then(s=>{(0,eval)(s);if(!(window.pinyinPro&&window.pinyinPro.pinyin))throw 0;PYS=2;romRepaint()}).catch(()=>{PYS=3})}
function romRepaint(){try{const k=S.st[S.st.length-1];if(k=='lyr')R();if(typeof TP!='undefined'&&TP)trDraw()}catch(e){}}
function pinyinOf(s){if(!/[\u4e00-\u9fff]/.test(s))return'';if(PYS!=2){pyLoad();return''}
 try{return window.pinyinPro.pinyin(s,{toneType:'symbol',type:'string'}).replace(/\s+([，。！？、；：,.!?;:])/g,'$1')}catch(e){return''}}
/* ---- cyrillique ---- */
const CY={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya',
 і:'i',ї:'yi',є:'ye',ґ:'g',ў:'w',ј:'j',љ:'lj',њ:'nj',ћ:'c',ђ:'dj',џ:'dz',ѕ:'dz',ѓ:'g',ќ:'k'};
const CY_UK={г:'h',и:'y',і:'i',е:'e',х:'kh',щ:'shch',ц:'ts'},CY_BG={ъ:'a',щ:'sht',й:'y',ь:'y'};
function cyrOf(s,lg){if(!/[\u0400-\u04ff]/.test(s))return'';lg=String(lg).split('-')[0];let o='';
 for(const ch of s){const l=ch.toLowerCase();let m=(lg=='uk'&&CY_UK[l]!=null)?CY_UK[l]:(lg=='bg'&&CY_BG[l]!=null)?CY_BG[l]:CY[l];
  if(m==null){o+=ch;continue}if(ch!=l&&m)m=m[0].toUpperCase()+m.slice(1);o+=m}return o}
/* ---- grec ---- */
const GR={α:'a',β:'v',γ:'g',δ:'d',ε:'e',ζ:'z',η:'i',θ:'th',ι:'i',κ:'k',λ:'l',μ:'m',ν:'n',ξ:'x',ο:'o',π:'p',ρ:'r',σ:'s',ς:'s',τ:'t',υ:'y',φ:'f',χ:'ch',ψ:'ps',ω:'o'};
function grOf(s){if(!/[\u0370-\u03ff]/.test(s))return'';
 return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[Α-Ωα-ως]+/g,w=>{let x=w.toLowerCase().replace(/ου/g,'ou').replace(/αι/g,'ai').replace(/ει/g,'ei').replace(/οι/g,'oi').replace(/υι/g,'yi').replace(/γγ/g,'ng').replace(/γκ/g,'g').replace(/μπ/g,'b').replace(/ντ/g,'d');
  let o='';for(const c of x)o+=GR[c]!=null?GR[c]:c;return w[0]!=w[0].toLowerCase()?o[0].toUpperCase()+o.slice(1):o})}
/* ---- coréen (romanisation révisée, lettre à lettre avec liaison simple) ---- */
const HL=['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'],
 HV=['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'],
 HT=['','k','kk','k','n','n','n','t','l','k','m','p','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t'],
 HTI={1:'g',2:'kk',4:'n',7:'d',8:'r',16:'m',17:'b',19:'s',20:'ss',22:'j',23:'ch',24:'k',25:'t',26:'p',27:'h'};
function koOf(s){if(!/[\uac00-\ud7a3]/.test(s))return'';const a=[...s];let o='';
 for(let i=0;i<a.length;i++){const c=a[i].charCodeAt(0)-0xac00;if(c<0||c>11171){o+=a[i];continue}
  const L=Math.floor(c/588),V=Math.floor(c%588/28),T=c%28;let t=HT[T];
  const n=a[i+1]?a[i+1].charCodeAt(0)-0xac00:-1;
  if(T&&n>=0&&n<=11171&&Math.floor(n/588)==11&&HTI[T]){/* liaison : la finale passe devant la voyelle suivante */o+=HL[L]+HV[V];o+='\u0000'+HTI[T];continue}
  o+=HL[L]+HV[V]+t}
 return o.replace(/\u0000/g,'')}
/* ---- point d'entrée ---- */
function romOf(text,lg){if(!ROM)return'';text=String(text||'');const k=romLang(lg);
 try{return k=='zh'?pinyinOf(text):k=='cyr'?cyrOf(text,lg):k=='el'?grOf(text):k=='ko'?koOf(text):''}catch(e){return''}}
const romH=(text,lg)=>{const r=romOf(text,lg||TLG);return r&&r.trim()?`<span class="rom">${esc(r)}</span>`:''};
Object.assign(LA,{romt:()=>{ROM=!ROM;try{localStorage.setItem(ROM_KEY,ROM?'1':'0')}catch(e){}if(ROM&&romLang(TLG)=='zh')pyLoad();R()}});
if(romLang(TLG)=='zh'&&ROM)setTimeout(pyLoad,3000);

/* ---- mots touchables dans la traduction (le chinois n'a pas d'espaces : découpage par mots avec Intl.Segmenter) ---- */
function twH(text,lg){text=String(text||'');const base=String(lg||TLG).split('-')[0];let segs=null;
 try{if(typeof Intl!='undefined'&&Intl.Segmenter){segs=[];for(const x of new Intl.Segmenter(base,{granularity:'word'}).segment(text))segs.push([x.segment,!!x.isWordLike])}}catch(e){segs=null}
 if(!segs){segs=[];const re=/[\u4e00-\u9fff\u3040-\u30ff]|[\p{L}\p{M}\p{N}]+(?:['’\-][\p{L}\p{M}\p{N}]+)*/gu;let l=0,m;
  while((m=re.exec(text))){if(m.index>l)segs.push([text.slice(l,m.index),false]);segs.push([m[0],true]);l=m.index+m[0].length}if(l<text.length)segs.push([text.slice(l),false])}
 return segs.map(([s,w])=>w?`<span class="w tw" data-w="${esc(s)}">${esc(s)}</span>`:esc(s)).join('')}
/* langue vers laquelle on retraduit : celle choisie à la main, sinon la langue d'origine des paroles */
let RVL='';try{RVL=localStorage.getItem('melodia-rvl')||''}catch(e){}
function rvLang(){let s=RVL;const t=cur();
 if(!s&&typeof SLG!='undefined'&&SLG&&SLG!='auto')s=SLG;
 if(!s&&t&&t.trl&&t.trl.sl)s=t.trl.sl;
 if(!s&&typeof LC!='undefined'&&LC&&LC.sl)s=LC.sl;
 s=String(s||'').split('-')[0];if(!s||s==TLG)s=TLG=='fr'?'en':'fr';return s}
function rvTap(el){const same=TP&&TP.rv&&el.classList.contains('sel');document.querySelectorAll('.w.sel').forEach(x=>x.classList.remove('sel'));
 if(same){TP=null;trDraw();return}
 el.classList.add('sel');const box=el.closest('.trwd'),ctx=box?box.textContent.trim():'';
 TP={w:el.dataset.w,ctx,id:Date.now(),res:null,err:0,df:null,pt:null,trk:trTrack(),rv:{sl:TLG,tl:rvLang()}};trDraw();trRun()}
async function rvRun(p){p.res=null;p.err=0;trDraw();const id=p.id,r=await trans(p.w,p.rv.tl,p.rv.sl);if(!TP||TP.id!=id)return;if(!r){p.err=1;return trDraw()}p.res=r;trDraw()}
function rvPick(){const p=TP;if(!p||!p.rv)return;askPick('Retraduire vers',TLANGS.filter(c=>c!=TLG).map(c=>({v:c,l:lgName(c),k:lgKeys(c)})),p.rv.tl).then(v=>{if(v&&TP===p){RVL=v;try{localStorage.setItem('melodia-rvl',v)}catch(e){}p.rv.tl=v;p.pt=null;trRun()}})}
