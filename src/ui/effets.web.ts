/** Effets visuels validés sur maquette. Base : bouton qui s’enfonce, lumière qui tourne sur la saisie,
 * fenêtre en fondu, montant qui s’envole, coche qui saute. Moments particuliers : éclats, rouleaux,
 * options en cascade, étoiles, balayage, halo. Tout est coupé si le téléphone demande moins de mouvement. */
import {installerIdentite} from './identite.web';
const calme=()=>typeof matchMedia!=='function'||matchMedia('(prefers-reduced-motion:reduce)').matches;
const noeud=(el:unknown)=>el instanceof HTMLElement&&el.isConnected&&typeof el.animate==='function'?el:undefined;

const CSS=`
@property --f4tour{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes f4tour{to{--f4tour:360deg}}
[data-f4zone]:focus-within{border-color:transparent!important;background:linear-gradient(#132c3d,#132c3d) padding-box,conic-gradient(from var(--f4tour),#8a7446 0 60%,#ffd76a 75%,#fff3cf 82%,#8a7446 95%) border-box!important}
@keyframes f4halo{50%{box-shadow:0 0 0 7px #f2c67555,0 0 34px #f2c675}}
[data-f4halo]:not(:focus-within){animation:f4halo 1.6s ease-in-out infinite}
@keyframes f4fondu{from{opacity:0;translate:0 30px}}
.f4-modal-host>*{animation:f4fondu .45s ease-out}
@keyframes f4cascade{from{opacity:0;translate:60px 0}}
[data-f4cascade]>*{animation:f4cascade .38s cubic-bezier(.2,.9,.3,1.2) .2s backwards}
[data-f4cascade]>:nth-child(2){animation-delay:.32s}[data-f4cascade]>:nth-child(3){animation-delay:.44s}[data-f4cascade]>:nth-child(4){animation-delay:.56s}[data-f4cascade]>:nth-child(n+5){animation-delay:.68s}
@media(prefers-reduced-motion:reduce){[data-f4zone],[data-f4halo],.f4-modal-host>*,[data-f4cascade]>*{animation:none!important}}`;

let installe=false;
export function installerEffets(){
 installerIdentite();
 if(installe||typeof document==='undefined')return;installe=true;
 const style=document.createElement('style');style.textContent=CSS;document.head.appendChild(style);
 // Enfoncement : un seul comportement pour tous les boutons de l’application.
 document.addEventListener('pointerdown',e=>{if(calme())return;const b=noeud((e.target as Element|null)?.closest?.('button,[role="button"],[role="checkbox"],[role="radio"],[role="tab"],[tabindex="0"]:not(input):not(textarea)'));
  if(!b||b.offsetHeight>innerHeight*.4)return;
  b.animate([{scale:'1',translate:'0 0',filter:'brightness(1)'},{scale:'.96',translate:'0 4px',filter:'brightness(.7)',offset:.4},{scale:'1',translate:'0 0',filter:'brightness(1)'}],{duration:320});},true);
}
function voler(x:number,y:number,css:Partial<CSSStyleDeclaration>,images:Keyframe[],duree:number,texte=''){
 const e=document.createElement('span');e.setAttribute('aria-hidden','true');e.textContent=texte;
 Object.assign(e.style,{position:'fixed',left:x+'px',top:y+'px',pointerEvents:'none',zIndex:'9999',whiteSpace:'nowrap'},css);
 document.body.appendChild(e);const fin=()=>e.remove();const a=e.animate(images,{duration:duree,easing:'ease-out',fill:'forwards'});a.onfinish=fin;a.oncancel=fin;
}
/** La différence s’envole au-dessus du montant : verte si c’est favorable, rouge sinon. */
/** Vrai si l’élément est réellement vu : pas sous une autre fenêtre. */
const vu=(n:HTMLElement)=>{const r=n.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!h&&(h===n||n.contains(h)||h.contains(n));};
export function envol(el:unknown,ecart:number,bon:boolean,texte:string){
 const n=noeud(el);if(!n||calme()||!ecart||!vu(n))return;const r=n.getBoundingClientRect();if(!r.width)return;
 voler(Math.max(8,Math.min(innerWidth-130,r.left+r.width/2-30)),r.top,{color:bon?'#f1c777':'#ff8095',font:'800 24px system-ui,sans-serif'},[{transform:'translateY(14px)',opacity:0},{transform:'translateY(-8px)',opacity:1,offset:.25},{transform:'translateY(-52px)',opacity:0}],1500,texte);
 n.animate([{scale:'1'},{scale:'1.14'},{scale:'1'}],{duration:450});
}
/** Compteur à rouleaux à l’ouverture : une copie défile par-dessus, le vrai texte n’est pas modifié. */
export function rouleaux(el:unknown){
 const n=noeud(el);if(!n||calme())return;const r=n.getBoundingClientRect(),texte=n.textContent||'';if(!r.width||!/\d/.test(texte)||!vu(n))return;
 const s=getComputedStyle(n),h=r.height,copie=document.createElement('span');copie.setAttribute('aria-hidden','true');
 Object.assign(copie.style,{position:'fixed',left:r.left+'px',top:r.top+'px',height:h+'px',display:'flex',pointerEvents:'none',zIndex:'9999',overflow:'hidden',color:s.color,fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,letterSpacing:s.letterSpacing,fontVariantNumeric:'tabular-nums',lineHeight:h+'px',whiteSpace:'pre'});
 let i=0;for(const c of texte){const case_=document.createElement('span');
  if(/\d/.test(c)){const col=document.createElement('span');col.style.display='block';for(let k=0;k<20;k++){const d=document.createElement('span');d.style.display='block';d.textContent=String(k%10);col.appendChild(d);}case_.appendChild(col);const y='translateY('+-(10+Number(c))*h+'px)';col.style.transform=y;col.animate([{transform:'translateY(0)'},{transform:y}],{duration:800+i++*140,easing:'cubic-bezier(.15,.8,.25,1)'});}
  else case_.textContent=c;copie.appendChild(case_);}
 document.body.appendChild(copie);n.style.visibility='hidden';
 setTimeout(()=>{copie.remove();n.style.visibility='';},850+i*140);
}
/** Effet léger : le montant apparaît en fondu. */
export function apparaitre(el:unknown){
 const n=noeud(el);if(!n||calme())return;n.animate([{opacity:.25,translate:'0 3px'},{opacity:1,translate:'0 0'}],{duration:450,easing:'ease-out'});
}
export function etoiles(el:unknown){
 const n=noeud(el);if(!n||calme())return;const r=n.getBoundingClientRect();
 for(let i=0;i<16;i++)voler(r.left+Math.random()*(r.width-20),r.top+Math.random()*(r.height-10),{color:'#ffd76a',fontSize:14+Math.random()*14+'px'},[{transform:'scale(0)',opacity:0},{transform:'translateY(-8px) scale(1.3)',opacity:1},{transform:'translateY(-30px) scale(.4)',opacity:0}],700+Math.random()*600,'✦');
}
export function eclats(el:unknown){
 const n=noeud(el);if(!n||calme())return;const r=n.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 for(let i=0;i<60;i++){const g=Math.random()*6.283,d=50+Math.random()*170;voler(x,y,{width:'9px',height:'9px',borderRadius:'2px',background:['#f1c777','#ffd76a','#fff'][i%3]},[{transform:'none',opacity:1},{transform:`translate(${Math.cos(g)*d}px,${Math.sin(g)*d+40}px) rotate(300deg)`,opacity:0}],900+Math.random()*600);}
}
export function balayage(el:unknown){
 const n=noeud(el);if(!n||calme())return;const r=n.getBoundingClientRect();
 voler(r.left,r.top,{width:r.width+'px',height:r.height+'px',background:'linear-gradient(90deg,transparent,#f1c77777,transparent)'},[{clipPath:'inset(0 100% 0 0)',transform:'translateX(0)'},{clipPath:'inset(0 0 0 0)',offset:.5},{clipPath:'inset(0 0 0 100%)',transform:'translateX(0)'}],900);
}
export function sauter(el:unknown){
 const n=noeud(el);if(!n||calme())return;n.animate([{scale:'.3'},{scale:'1.45',filter:'drop-shadow(0 0 10px #f1c777)'},{scale:'1'}],{duration:500});
}
