/* Données : bibliothèque réelle (titres importés), état de l’appli et sauvegarde */
const $=s=>document.querySelector(s);
const VER=35;
const MOB=matchMedia('(pointer:coarse)').matches;
const P={home:'<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',lib:'<path d="M4 4v16M9 4v16M14 6l5 14"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',down:'<path d="M5 9l7 7 7-7"/>',more:'<path d="M12 5v14M5 12h14"/>',heart:'<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',play:'<path d="M7 4v16l13-8z"/>',pause:'<path d="M8 4v16M16 4v16"/>',next:'<path d="M5 5v14l10-7zM19 5v14"/>',prev:'<path d="M19 5v14L9 12zM5 5v14"/>',shuf:'<path d="M3 7h4c5 0 5 10 10 10h4M3 17h4c1.5 0 2.5-1 3.3-2.3M12 8c1-1 2.500-1 5-1h4M18 4l3 3-3 3M18 14l3 3-3 3"/>',rep:'<path d="M4 11V9a3 3 0 0 1 3-3h13l-3-3M20 13v2a3 3 0 0 1-3 3H4l3 3"/>',list:'<path d="M4 6h12M4 12h12M4 18h8M19 15v6M16 18h6"/>',share:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8 11l8-4M8 13l8 4"/>',check:'<path d="M5 12l5 5 9-10"/>',back:'<path d="M15 5l-7 7 7 7"/>',up:'<path d="M5 15l7-7 7 7"/>',dlic:'<path d="M12 4v12M6 11l6 6 6-6M5 21h14"/>',gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',vol:'<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6"/>',bell:'<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21a2 2 0 0 0 4 0"/>',moon:'<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',eq:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',menu:'<path d="M6 9h12M6 15h12"/>',dots:'<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'};
const ic=(n,s=18,f)=>`<svg class="ic${f?' f':''}" width="${s}" height="${s}" viewBox="0 0 24 24">${P[n]}</svg>`;
Object.assign(P,{lyr:'<path d="M4 6h9M4 11h6M4 16h5"/><path d="M17 5v9"/><circle cx="15" cy="15.5" r="2"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',imp:'<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',cloud:'<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 10a4 4 0 0 1 0 8z"/>',file:'<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>'});
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nz=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const cmp=(a,b)=>String(a).localeCompare(String(b),'fr',{sensitivity:'base'});
const COV=n=>'assets/covers/c'+String(n).padStart(3,'0')+'.svg',PH=COV(119);
/* image d’un titre : pochette intégrée au fichier, sinon l’une des 100 illustrations */
const cu=i=>{if(typeof i=='string')return i;const t=TK[i];return t&&t.cv?t.cv:COV((+i*7+3)%100)};
const cov=(i,sz,r,btn='')=>`<div class="cv" style="${sz};border-radius:${r}px;background:var(--dk) url('${cu(i)}') center/cover">${btn}</div>`;
const ob=(a,d,pos,s,n,f)=>`<button class="ob" data-a="${a}" ${d} style="${pos};width:${s}px;height:${s}px">${ic(n,s*.5|0,f)}</button>`;
/* ===== bibliothèque ===== */
const TK={};let NID=0,AL={},AR={},GE={};
const tl=()=>Object.values(TK).filter(t=>!t._net);  /* _net = titre en streaming (Découvrir), absent de la bibliothèque */
const ex=i=>!!TK[i];
function rebuild(){AL={};AR={};GE={};const add=(o,k,s,t)=>{(o[k]=o[k]||{n:k,s,l:[]}).l.push(t.id)};
tl().sort((x,y)=>(x.tn||999)-(y.tn||999)||cmp(x.t,y.t)).forEach(t=>{add(AL,t.al,'Album',t);add(AR,t.a,'Artiste',t);if(t.g)add(GE,t.g,'Genre',t)});
Object.values(AR).forEach(c=>c.l.sort((a,b)=>cmp(TK[a].t,TK[b].t)));
Object.values(AL).forEach(c=>{const ar=[...new Set(c.l.map(i=>TK[i].a))];c.sub='Album · '+(ar.length>1?'Artistes divers':ar[0])+' · '+c.l.length+' titre'+(c.l.length>1?'s':'')})}
let S={fo:[],nm:0,d3:0,ql:2,al:1,av:5,fv:[],up:[],ty:0,rs:[],tab:'home',q:[],qi:-1,play:false,sh:false,rp:0,vol:.8,like:[],rec:[],eq:[0,0,0,0,0],dark:null,sleep:0,st:[],flt:0,sq:'',lib:0,drag:0,qn:'',eqOn:1,pk:null,mn:0,mq:'',le:null,te:null,lz:1,sl:{lrclib:1,ovh:1}};
try{Object.assign(S,JSON.parse(localStorage.getItem('melodia')||'{}'))}catch(e){}S.play=false;S.st=[];S.sleep=0;S.le=null;S.te=null;
/* v2 : on supprime les playlists qui n'ont pas été créées par l'utilisateur (anciennes données de démonstration) */
if(S.v!=3){const keep=[],map={};(Array.isArray(S.up)?S.up:[]).forEach((p,i)=>{if(p&&p.u&&Array.isArray(p.l)&&!/^Playlist \d+$/.test(p.n)){map[i]=keep.length;keep.push(p)}});S.fv=(S.fv||[]).map(k=>/^p\d+$/.test(k)?(k.slice(1) in map?'p'+map[k.slice(1)]:null):k).filter(Boolean);S.up=keep;S.v=3}
const PL=S.up,FV=[{n:'Mes favoris',s:'Playlist',get l(){return S.like.filter(ex)}}];
const save=()=>{if(window.BKL)return;try{localStorage.setItem('melodia',JSON.stringify({v:S.v,fo:S.fo,nm:S.nm,d3:S.d3,ql:S.ql,al:S.al,eqOn:S.eqOn,av:S.av,fv:S.fv,up:S.up,rs:S.rs,like:S.like,rec:S.rec,eq:S.eq,vol:S.vol,dark:S.dark,q:S.q,qi:S.qi,lz:S.lz,sl:S.sl}))}catch(e){}};
const co=k=>{const c=k[0],n=k.slice(1);return c=='p'?PL[+n]:c=='b'?AL[n]:c=='x'?AR[n]:c=='e'?GE[n]:c=='f'?FV[0]:null};
const ci=k=>{const c=co(k);return c&&c.l.length?(c.l.find(i=>TK[i]&&TK[i].cv)??c.l[0]):PH};
const sub=c=>c.sub||c.s+' · '+c.l.length+' titre'+(c.l.length>1?'s':'');const qname=q=>{const c=co(q);return c?c.s+' '+c.n:''};
const cur=()=>TK[S.q[S.qi]];
const byT=(a,b)=>cmp(a.t,b.t);
const lst=q=>q=='all'?tl().sort(byT).map(t=>t.id):q=='f'?S.like.filter(ex):q=='r'?S.rec.filter(ex):q=='n'?tl().sort((a,b)=>b.at-a.at).map(t=>t.id):q=='h'?home():q=='s'?found():q.length>1&&'pbxef'.includes(q[0])&&co(q)?co(q).l:[];
const home=()=>S.flt==0?lst('n').slice(0,25):S.flt==1?lst('f'):tl().filter(t=>t.ly).sort(byT).map(t=>t.id);
const found=()=>{const k=nz(S.sq.trim());return k?tl().filter(t=>S.ty==3?nz(t.ly).includes(k):nz(t.t+' '+t.a+' '+t.al).includes(k)).map(t=>t.id):[]};
const fmt=s=>{s=Math.max(0,s|0);return String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const PRE={'Normal':[0,0,0,0,0],'Bass Boost':[8,5,0,0,0],'Vocal':[-2,0,5,4,-1],'Acoustique':[4,2,-1,2,3]};

/* ===== Boîtes de dialogue propres à l'appli (remplacent confirm / prompt / menus déroulants du téléphone) =====
   askConfirm(message,{title,ok,cancel,danger}) -> Promise<boolean>
   askInput(titre,valeur,{ok,max})            -> Promise<string|null>
   askPick(titre,[{v,l}],valeurActuelle)      -> Promise<valeur|null> */
(()=>{const st=document.createElement('style');st.id='dlg-css';st.textContent=`
#dlg{position:absolute;inset:0;z-index:40;display:flex;align-items:flex-end;justify-content:center;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px));background:rgba(22,26,38,.55);opacity:0;pointer-events:none;transition:opacity .24s ease}
#dlg:not(.pk){align-items:center}
#dlg.on{opacity:1;pointer-events:auto}
.dlc{width:100%;max-width:400px;max-height:80%;display:flex;flex-direction:column;border-radius:30px;padding:22px 18px 16px;background:var(--bg);border:1px solid var(--lt);box-shadow:10px 10px 26px rgba(0,0,0,.3),-4px -4px 12px var(--lt);transform:translateY(34px) scale(.96);opacity:.6;transition:transform .3s cubic-bezier(.2,.9,.25,1),opacity .24s ease}
#dlg.on .dlc{transform:none;opacity:1}
.dlt{font-size:17px;font-weight:700;line-height:1.3;color:var(--tx);text-align:center;padding:0 6px;overflow-wrap:anywhere}
.dlm{font-size:13px;line-height:1.5;color:var(--mu);text-align:center;margin-top:10px;padding:0 6px;white-space:pre-line;overflow-wrap:anywhere;overflow-y:auto}
.dli{margin:16px 0 0!important;height:46px}
.dlb{display:flex;gap:12px;margin-top:20px}.dlb .btn{flex:1;justify-content:center;padding:13px 10px}
.btn.pri.dg{background:linear-gradient(135deg,#f6c0bb,#e79a9a);color:#4d1f1f}
.dll{margin-top:14px;overflow-y:auto;min-height:0;padding:4px 2px 8px;display:flex;flex-direction:column;gap:10px;touch-action:pan-y;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.dlo{content-visibility:auto;contain-intrinsic-size:auto 48px}.dlo[hidden]{display:none}.dls{margin:14px 0 0!important;height:42px;flex:none}.dle{text-align:center;font-size:13px;color:var(--mu);padding:14px}
.dlo{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;flex:none;padding:14px 18px;border-radius:20px;font-size:14px;font-weight:600;color:var(--tx);text-align:left;background:var(--bg);box-shadow:3px 3px 6px var(--dk),-3px -3px 6px var(--lt)}
.dlo:active{box-shadow:inset 3px 3px 7px var(--dk),inset -3px -3px 7px var(--lt)}
.dlo.on{color:#1d3344;background:linear-gradient(135deg,var(--g1),var(--g2))}
`;document.head.appendChild(st)})();
function dlgOpen(o){return new Promise(res=>{const app=document.getElementById('app')||document.body,old=document.getElementById('dlg');if(old)old.remove();
const h=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),nz_=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const e=document.createElement('div');e.id='dlg';e.className=o.list?'pk':'';
e.innerHTML=`<div class="dlc" role="dialog" aria-modal="true">${o.title?`<div class="dlt">${h(o.title)}</div>`:''}${o.msg?`<div class="dlm">${h(o.msg)}</div>`:''}`
+(o.input?`<div class="sbar in dli"><input id="dli" value="${h(o.input.value)}" maxlength="${o.input.max||80}" autocomplete="off"></div>`:'')
+(o.list&&o.list.length>8?`<div class="sbar in dls"><input id="dls" placeholder="Rechercher…" autocomplete="off" enterkeyhint="search"></div>`:'')+(o.list?`<div class="dll">${o.list.map((x,i)=>`<button class="dlo${x.v==o.cur?' on':''}" data-o="${i}" data-n="${h(nz_(x.l+' '+(x.k||'')+' '+x.v))}"><span>${h(x.l)}</span>${x.v==o.cur?ic('check',16):''}</button>`).join('')}</div>`:`<div class="dlb">${o.cancel===false?'':`<button class="btn" data-d="0">${h(o.cancel||'Annuler')}</button>`}<button class="btn pri${o.danger?' dg':''}" data-d="1">${h(o.ok||'OK')}</button></div>`)+'</div>';
const none=o.list||o.input?null:false;
e.addEventListener('input',ev=>{if(ev.target.id!='dls')return;const q=nz_(ev.target.value).trim();let n=0;e.querySelectorAll('.dlo').forEach(b=>{const m=!q||b.dataset.n.includes(q);b.hidden=!m;if(m)n++});let z=e.querySelector('.dle');if(!n&&!z){z=document.createElement('div');z.className='dle';z.textContent='Aucun résultat';e.querySelector('.dll').appendChild(z)}else if(n&&z)z.remove()});
const done=v=>{document.removeEventListener('keydown',kd,true);e.classList.remove('on');setTimeout(()=>e.remove(),280);res(v)};
const kd=ev=>{if(ev.key=='Escape'){ev.stopPropagation();done(none)}else if(ev.key=='Enter'&&o.input){ev.preventDefault();ev.stopPropagation();done(document.getElementById('dli').value)}};
e.addEventListener('click',ev=>{ev.stopPropagation();if(ev.target===e)return done(none);const b=ev.target.closest('[data-o],[data-d]');if(!b)return;
if(b.dataset.o!==undefined)return done(o.list[+b.dataset.o].v);if(b.dataset.d=='1')return done(o.input?document.getElementById('dli').value:true);done(none)});
app.appendChild(e);document.addEventListener('keydown',kd,true);
requestAnimationFrame(()=>{e.classList.add('on');const i=document.getElementById('dli');if(i){i.focus();i.select()}})})}
const askConfirm=(msg,o={})=>{const p=String(msg).split('\n\n');return dlgOpen({title:o.title||p[0],msg:p.slice(o.title?0:1).join('\n\n')||null,ok:o.ok,cancel:o.cancel,danger:o.danger||/^(supprimer|effacer|retirer)/i.test(o.ok||'')})};
const askInput=(title,value,o={})=>dlgOpen({title,input:{value:value||'',max:o.max},ok:o.ok||'Enregistrer'});
const askPick=(title,list,cur)=>dlgOpen({title,list,cur});
