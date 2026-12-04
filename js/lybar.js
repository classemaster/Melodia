/* Barre d'outils de l'écran des paroles.
   Une seule rangée de 4 boutons : Boucle, Vitesse, À trous, Réglages. Le reste (décalage, phrases par sens, traduction, points A→B,
   source des paroles) est rangé dans le panneau « Réglages », replié par défaut, pour laisser toute la place aux paroles.
   - Boucle : répète la phrase en cours (comme avant)
   - Vitesse : un toucher passe à la vitesse suivante (1× → 0,9× → 0,75× → 0,5× → 1×)
   - Les avertissements importants (paroles transcrites par IA, version de durée différente) restent visibles sous le titre */
const LYP={open:0};
const LYR_RATES=[1,.9,.75,.5];
const lyRateTxt=r=>String(r).replace('.',',')+'×';
function lyBarInner(){const t=cur();if(!t)return'';
  const ok=abOk(t),sy=pl(t).sy,loop=!!(AB.on&&AB.mode=='phrase'),
    B=(a,top,lab,on,al)=>`<button class="lbb${on?' on':''}" data-a="${a}" aria-label="${al||lab}"${on!=null?` aria-pressed="${on?'true':'false'}"`:''}><span>${top}</span><em>${lab}</em></button>`;
  let bar='<div class="lbr">';
  if(ok)bar+=B('abph',ic('rep',16),'Boucle',loop,'Répéter la phrase en cours')+B('abcyc',lyRateTxt(AB.rate),'Vitesse',AB.rate!=1,'Changer la vitesse de lecture')+B('gpopen',ic('lyr',16),'À trous',null,'Exercice de paroles à trous');
  bar+=B('lytg',ic('gear',16),'Réglages',!!LYP.open,'Réglages des paroles')+'</div>';
  if(!LYP.open)return bar;
  const tgl=(a,l,s,on)=>`<div class="lxr tp" data-a="${a}" role="switch" aria-checked="${on?'true':'false'}"><div class="lxt"><b>${l}</b><small>${s}</small></div><div class="tg${on?' on':''}"></div></div>`,
    ch=(a,l,on,x)=>`<button class="chip${on?' sel':''}" data-a="${a}"${x||''}>${l}</button>`;
  let p='<div class="lyx">';
  if(sy)p+=`<div class="lxr"><div class="lxt"><b>Décalage</b><small>Par pas de 0,5 s</small></div><div class="lxc"><button class="rb" style="width:34px;height:34px" data-a="lyoff" data-d="-0.5" aria-label="Retarder">−</button><b id="lyo">${lyOff(t)}</b><button class="rb" style="width:34px;height:34px" data-a="lyoff" data-d="0.5" aria-label="Avancer">+</button>${ch('lyoff','Zéro',0,' data-d="0"')}</div></div>`;
  p+=tgl('lysense','Phrases par sens','Recolle les lignes coupées',senseOn());
  p+=tgl('bilt','Traduction','Sous chaque phrase',BIL);
  if(BIL){const miss=bilMissing(t).length;
    p+=`<div class="lxr sb"><div class="lxc">${ch('bill',esc(lgName(TLG))+' ▾',0)}${miss&&!BT.busy?`<button class="btn pri" style="padding:8px 14px;font-size:11px;flex:none" data-a="bilgo">Traduire (${miss} ligne${miss>1?'s':''})</button>`:''}</div>${BT.busy||BT.msg?`<div id="bils" class="lxm">${esc(bilStat())}</div>`:''}</div>`}
  if(BIL&&romNeeds(TLG))p+=tgl('romt','Prononciation','Pinyin, alphabet latin sous la traduction',ROM);
  if(ok)p+=`<div class="lxr"><div class="lxt"><b>Passage A → B</b><small>Répète un passage</small></div><div class="lxc">${ch('aba','A'+(AB.a!=null?' '+fmt(AB.a):''),AB.a!=null)}${ch('abb','B'+(AB.b!=null?' '+fmt(AB.b):''),AB.b!=null)}${AB.a!=null?`<button class="chip" data-a="abx" aria-label="Effacer le passage">✕</button>`:''}</div></div>`;
  const src=lyBadge(t);if(src&&!/lsrc w/.test(src))p+=`<div class="lxr sb">${src}</div>`;
  return bar+p+'</div>'}
/* avertissement visible en permanence sous le titre (IA, version de durée différente) */
const lyWarn=t=>{const b=lyBadge(t);return /lsrc w/.test(b)?b:''};
Object.assign(LA,{
lytg:()=>{LYP.open=!LYP.open;if($('#abc'))abPaint();else R()},
abcyc:()=>{const i=LYR_RATES.indexOf(AB.rate);LA.abr({dataset:{m:LYR_RATES[(i+1)%LYR_RATES.length]}})}});
