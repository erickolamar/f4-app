/** Identité visuelle F4, validée sur les maquettes 1 à 4 : fond des écrans, fenêtres, grands cadres et petit repère.
 * Décor seul : il ne reçoit aucun toucher et ne déplace rien. Les listes gardent leur propre fond (FondListe). */
import {LOGO_4,LOGO_F} from '../components/coffre/logoTraces';

const OR='#F1C777',IVOIRE='#F6F5F1';
// La taille écrite dans l’image donne ses proportions : sans elle, « 100% auto » l’étirerait sur toute la hauteur.
const image=(boite:string,contenu:string,garder='none')=>{const [,,l,h]=boite.split(' ');return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${l}' height='${h}' viewBox='${boite}' preserveAspectRatio='${garder}'>${contenu}</svg>`)}")`;};
const marque=(x:number,y:number,largeur:number,opacite:number)=>`<g transform='translate(${x} ${y}) scale(${largeur/778}) translate(-172 -223)' opacity='${opacite}' fill-rule='evenodd'><path d='${LOGO_F}' fill='${IVOIRE}'/><path d='${LOGO_4}' fill='${OR}'/></g>`;
const vague=(L:number,H:number,h:number)=>`<path d='M0 ${H}C${L*.32} ${H-h*.12} ${L*.58} ${H-h*.2} ${L*.75} ${H-h*.42}C${L*.9} ${H-h*.6} ${L*.97} ${H-h*.8} ${L} ${H-h}V${H}Z' fill='${OR}' opacity='.11'/><path d='M0 ${H-h*.1}C${L*.31} ${H-h*.22} ${L*.57} ${H-h*.3} ${L*.73} ${H-h*.51}C${L*.87} ${H-h*.69} ${L*.95} ${H-h*.87} ${L} ${H-h*1.1}' fill='none' stroke='${IVOIRE}' stroke-width='1' opacity='.18'/>`;

const haut=image('0 50 390 72',`<path d='M0 118C140 112 280 92 390 56' fill='none' stroke='${OR}' opacity='.16' stroke-width='1'/>`);
const bas=image('0 498 390 278',marque(70,500,400,.042)+vague(390,775,170));
const fenetreHaut=image('0 0 390 46',`<path d='M0 0H390V4C270 8 130 16 0 40Z' fill='${OR}' opacity='.08'/><path d='M0 44C130 20 270 11 390 7' fill='none' stroke='${OR}' opacity='.45' stroke-width='1.2'/>`);
const fenetreBas=image('0 0 390 300',marque(120,95,330,.05)+vague(390,300,130));
const cadre=image('0 0 340 220',marque(178,104,190,.075)+`<path d='M0 214C120 208 250 176 340 118' fill='none' stroke='${OR}' stroke-width='1.1' opacity='.34'/><path d='M0 220C130 214 255 190 340 140V220Z' fill='${OR}' opacity='.055'/>`,'xMaxYMax slice');
const coin=image('0 0 60 60',`<path d='M0 0C1 34 14 56 60 60H0Z' fill='${OR}' opacity='.55'/>`);

// Partout, les cadres et les lignes de données reposent sur un voile léger ; le décor passe derrière et se devine sans gêner la lecture.
const LIGNES=['[data-testid="f4-suivi-operation"]','[data-testid^="f4-suivi-plie-"]','[data-testid^="f4-suivi-groupe-"]',"[data-f4repere='jour']","[data-f4voile='oui']"].map(l=>'.book-reader.f4-immersive '+l+':not(:has([data-testid="f4-suivi-en-cours"]))').join(',');

const CSS=`
.book-reader.f4-immersive{isolation:isolate}
.book-reader.f4-immersive::after{content:'';position:absolute;left:0;right:0;top:calc(56px + env(safe-area-inset-top));bottom:calc(73px + max(8px,env(safe-area-inset-bottom)));pointer-events:none;z-index:-1;background:${haut} top center/100% 72px no-repeat,${bas} bottom center/100% auto no-repeat}
.book-reader.f4-immersive:has(input:focus,textarea:focus)::after{background:${haut} top center/100% 72px no-repeat}
.f4-modal-host .book-share-dialog:not(:has([data-f4fond],.f4c)){isolation:isolate}
.f4-modal-host .book-share-dialog:not(:has([data-f4fond],.f4c))::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1;background:${fenetreHaut} top center/100% 46px no-repeat,${fenetreBas} bottom right/100% auto no-repeat}
#f4-saisie{isolation:isolate}
#f4-saisie::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1;background:${fenetreHaut} top center/100% 46px no-repeat,${fenetreBas} bottom right/100% auto no-repeat}
${[['#1c4064','#10263b','#0a1928','#1c394b','#0b202f'],['#1d5348','#102f2c','#0a1d1d','#1c4a41','#0d2624'],['#5a2538','#32182a','#1c101c','#4b2638','#24121f']].map(([a,b,c,d,e],i)=>`#f4-saisie[data-f4teinte="${i}"]{background:radial-gradient(120% 45% at 50% 0,${a} 0,${b} 45%,${c} 100%)!important}`+(i?`#f4-saisie[data-f4teinte="${i}"] [data-testid=f4-saisie-natural],#f4-saisie[data-f4teinte="${i}"] :is([data-testid=f4-saisie-preview],[data-testid=f4-saisie-proposition],[data-testid=f4-saisie-carte],[data-testid=f4-saisie-solde]){background:linear-gradient(135deg,${d},${e} 85%)!important}#f4-saisie[data-f4teinte="${i}"] :is([data-testid=f4-saisie-date],[data-testid^=f4-pastille-]:not([aria-pressed=true]),[data-testid=f4-saisie-epingles] [role=button],[data-testid=f4-saisie-jour]){background-color:${d}88!important}`:'')).join('')}
#f4-saisie [data-testid=f4-saisie-entete-fine]{animation:f4fine .42s ease;border-bottom-color:#f1c77755!important}@keyframes f4fine{from{margin-top:-44px;opacity:0}}
#f4-entete-monte{overflow:hidden;animation:f4monte .42s ease forwards}@keyframes f4monte{from{max-height:70px;min-height:58px}to{max-height:0;min-height:0;opacity:0;margin-bottom:-6px}}
#f4-saisie [data-testid=f4-saisie-bas]{background:transparent!important}
.f4-modal-host .book-share-dialog:has(input:focus,textarea:focus):not(:has([data-f4fond],.f4c))::after{background:${fenetreHaut} top center/100% 46px no-repeat}
[data-f4cadre]{background-image:${cadre};background-size:100% 100%;background-repeat:no-repeat;overflow:hidden}
[data-f4repere='carte']::after{content:'';position:absolute;left:0;bottom:0;width:15px;height:min(30px,55%);pointer-events:none;background:${coin} left bottom/100% 100% no-repeat;border-bottom-left-radius:13px}
[data-f4repere='jour']::before{content:'';position:absolute;left:-9px;top:0;bottom:0;width:6px;pointer-events:none;background:${coin} left bottom/100% 100% no-repeat}
${LIGNES}{background-color:rgba(38,78,108,.26)!important;border-top-width:0!important;border-radius:10px;margin-top:4px;padding:4px 9px!important;box-sizing:border-box}
[data-f4voile='ligne']{background-color:rgba(38,78,108,.26)!important}
[data-f4voile='fond']{background-color:transparent!important}`;

// Cadres et lignes des écrans et des fenêtres. Seuls les fonds bleus neutres changent : les boutons or, les alertes et les
// zones posées par-dessus (position fixe ou absolue) gardent le leur.
const tous=(racine:any,selecteur:string):any[]=>Array.from(racine.querySelectorAll(selecteur));
function voiler(){
 for(const zone of tous(document,'.book-reader.f4-immersive,.f4-modal-host .book-share-dialog')){
  tous(zone,"[data-f4voile='ligne'],[data-f4voile='fond']").forEach(e=>e.removeAttribute('data-f4voile'));
  const largeur=zone.clientWidth,choix:[any,string][]=[];
  for(const e of tous(zone,'div,button')){
   const l=e.offsetWidth,h=e.offsetHeight;if(l<20||h<20||e.closest('#f4-bottom-nav,.f4c,[role=tab],[data-testid="f4-suivi-jour"]'))continue;
   const st=getComputedStyle(e);if(st.position==='sticky'||st.position==='fixed'||st.position==='absolute')continue;
   const [r=0,v=0,b=0,a=1]=(st.backgroundColor.match(/[\d.]+/g)||[]).map(Number),uni=st.backgroundColor!=='transparent'&&a>0;
   if(uni&&!(r<60&&v<80&&b<110&&b>=r))continue;
   if(l<90||h<36){if(uni&&r<=5&&v<=20&&b<=33&&!parseFloat(st.borderTopWidth))choix.push([e,'fond']);continue;}
   // Un onglet arrondi et bas n’est pas un cadre.
   const cadre=parseFloat(st.borderLeftWidth)>0||(h>=50&&parseFloat(st.borderTopLeftRadius)>=8);
   if(cadre){if(uni||parseFloat(st.borderLeftWidth)>0)choix.push([e,'ligne']);}
   else if(uni&&h>130&&l>=largeur-20)choix.push([e,'fond']);
   else if(l>=270&&h<=130&&(uni||parseFloat(st.borderTopWidth)>0))choix.push([e,'ligne']);
   // Un aplat de la couleur du fond, sans bord (onglet, bouton discret), ne doit pas masquer le décor.
   else if(uni&&r<=5&&v<=20&&b<=33)choix.push([e,'fond']);
  }
  // La première ligne d’une liste n’a pas de filet : elle reçoit le même voile que ses voisines.
  const pris=new Set(choix.map(c=>c[0]));
  for(const [e,genre] of choix.slice()){const p=e.previousElementSibling;
   if(genre==='ligne'&&p&&!pris.has(p)&&e.offsetWidth>=270&&p.tagName===e.tagName&&p.offsetWidth===e.offsetWidth&&Math.abs(p.offsetHeight-e.offsetHeight)<=3&&getComputedStyle(p).backgroundColor===getComputedStyle(e).backgroundColor){pris.add(p);choix.push([p,'ligne']);}}
  choix.forEach(([e,genre])=>e.setAttribute('data-f4voile',genre));
 }
}

let installe=false;
export function installerIdentite(){
 if(installe||typeof document==='undefined')return;installe=true;
 const style=document.createElement('style');style.textContent=CSS;document.head.appendChild(style);
 let prevu=false;const prevoir=()=>{if(prevu)return;prevu=true;setTimeout(()=>{prevu=false;voiler();},60);};
 new MutationObserver(prevoir).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']});prevoir();
}
