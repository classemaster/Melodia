/* Export du texte : paroles / transcription d'un titre, et transcription en direct d'une radio.
   Choix : copier, partager (feuille Android), enregistrer en .txt, ou avec minutage (.lrc) quand les paroles sont synchronisées. */
const exFn=(n,ext)=>(String(n||'texte').replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60)||'texte')+'.'+ext;
const exMS=s=>{s=Math.max(0,s||0);const m=Math.floor(s/60),r=s-m*60;return String(m).padStart(2,'0')+':'+r.toFixed(2).padStart(5,'0')};
function exText(t){const p=pl(t);return p.l.map(x=>x.s||'').join('\n').replace(/\n{3,}/g,'\n\n').trim()}
function exLrc(t){const p=pl(t);if(!p.sy)return'';
 return(t.t?'[ti:'+t.t+']\n':'')+(t.a?'[ar:'+t.a+']\n':'')+p.l.filter(x=>x.t!=null).map(x=>'['+exMS(x.t)+'] '+(x.s||'')).join('\n')}
async function exOut(kind,name,text){
 if(kind=='copy'){
  try{await navigator.clipboard.writeText(text);toast('Texte copié')}
  catch(e){const a=document.createElement('textarea');a.value=text;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}a.remove();toast(ok?'Texte copié':'Copie impossible',2500)}
  return}
 const f=new File([text],exFn(name,kind=='lrc'?'lrc':'txt'),{type:'text/plain'});
 if(kind=='share'){
  try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});return}
   if(navigator.share){await navigator.share({title:name,text});return}
   toast('Le partage n’est pas disponible ici : utilise Enregistrer',3500)}
  catch(e){if(!e||e.name!='AbortError')toast('Partage impossible : utilise Enregistrer',3500)}
  return}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();
 setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);toast('Enregistré : voir le dossier Téléchargements',3500)}
const exAsk=sy=>askPick('Exporter le texte',[{v:'copy',l:'Copier le texte'},{v:'share',l:'Partager le texte…'},{v:'txt',l:'Enregistrer en .txt'}].concat(sy?[{v:'lrc',l:'Enregistrer avec minutage (.lrc)'}]:[]),null);
Object.assign(P,{});
Object.assign(LA,{
 lyexp:async()=>{const t=cur();if(!t)return;const p=pl(t),v=await exAsk(p.sy);if(!v)return;
  const tx=v=='lrc'?exLrc(t):exText(t);if(!tx.trim())return toast('Rien à exporter');
  exOut(v,t.t+(t.a?' - '+t.a:''),tx)},
 lcexp:async()=>{if(!LC.lines.length)return toast('Rien à exporter');const v=await exAsk(false);if(!v)return;
  const t=cur();exOut(v,'Transcription'+(t&&t.t?' - '+t.t:''),LC.lines.join('\n'))}});
