import {codeDe} from '../../domain/codesComptes';
import {useAppStore} from '../../store/useAppStore';
/* Les trois fenêtres validées (29 décembre 2026), reproduites avec les données réelles. */
import {CSS,ICONES} from './style';
import {jourCourt,jourLong,MOIS,lireDateDite,type Vue,type VueEpargne,type VueTontine,type VueGroupe,type Cible} from '../../domain/fenetresVue';
import type {CommandeFenetre} from '../../domain/fenetresArgent';

export interface Api {
 /** Exécute et renvoie le message d’erreur éventuel. */executer:(c:CommandeSansId)=>string|undefined;
 renommerEpargne:(id:string,nom:string)=>string|undefined;
 ouvrir:(c:Cible)=>void;retourGroupe?:()=>void;fermer:()=>void;ajouter:(quoi:'epargne'|'tontine')=>void;aujourdhui:string;
}
type SansId<T>=T extends unknown?Omit<T,'id'>:never;
export type CommandeSansId=SansId<CommandeFenetre>;

const TEINTES=[['Bleu nuit','#1c4064','#10263b','#0a1928'],['Vert profond','#1d5348','#102f2c','#0a1d1d'],['Bordeaux','#5a2538','#32182a','#1c101c']];
const TRACES={lieu:'M12 21s7-6.4 7-12a7 7 0 0 0-14 0c0 5.6 7 12 7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',qui:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',note:'M6 3h9l4 4v14H6zM9 12h7M9 16h7'};
const DEGRES='<defs><linearGradient id="f4w-or" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe3ac"/><stop offset=".6" stop-color="#e5b762"/><stop offset="1" stop-color="#b4863c"/></linearGradient><radialGradient id="f4w-tb"><stop offset="0" stop-color="#2a5a83"/><stop offset="1" stop-color="#0b1c2c"/></radialGradient><radialGradient id="f4w-lu"><stop offset="0" stop-color="#f1c777" stop-opacity=".4"/><stop offset="1" stop-color="#f1c777" stop-opacity="0"/></radialGradient><radialGradient id="f4w-fe"><stop offset="0" stop-color="#2f7a5b"/><stop offset="1" stop-color="#14402f" stop-opacity=".9"/></radialGradient><linearGradient id="f4w-ai" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1c777" stop-opacity=".45"/><stop offset="1" stop-color="#f1c777" stop-opacity="0"/></linearGradient></defs>';

const f=(n:number)=>(n<0?'− ':'')+String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const k=(n:number)=>n>=1e6?String(Math.round(n/1e4)/100).replace('.',',')+' M':n>=1e4?String(Math.round(n/10)/100).replace('.',',')+' K':f(n);
const e=(t:string)=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const nombre=(t:string)=>{const n=Number(t.replace(/[\s\u00a0\u202f]/g,'').replace(',','.'));return Number.isFinite(n)&&n>0?n:undefined;};
/** « Frigo 200000 » */
const nomMontant=(t:string)=>{const m=t.match(/^(.+?)\s+(\d[\d\s\u00a0\u202f]*)$/);const n=m&&nombre(m[2]);return m&&n?{n:m[1].trim(),m:n}:undefined;};
const jours=(a:string,b:string)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/864e5);
const champ=(id:string,ex:string)=>`<input class="ajout" data-champ="${id}" placeholder="${e(ex)}" aria-label="${e(ex)}" autocomplete="off">`;
const tot=(n:number)=>`<div class="montant"><span data-mo="${n}">${f(n)}</span><small>FCFA</small></div>`;
const rg=(a:string,t:string,v:string)=>`<button class="reg" data-a="${a}"><span>${t}</span><b>${e(v)} ›</b></button>`;
const puce=(genre:keyof typeof TRACES,t:string)=>`<span class="puce"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#f1c777" stroke-width="1.8"><path d="${TRACES[genre]}"/></svg>${e(t)}</span>`;
const mouvements=(l:{dateISO:string;libelle:string;montant:number}[])=>l.length?'<h3><span>DERNIERS MOUVEMENTS</span></h3>'+l.map(m=>{const s=m.montant<0;return `<div class="mv"><span class="rond${s?' s':''}">${s?'↗':'↓'}</span><span class="t">${e(m.libelle)}<small>${jourCourt(m.dateISO)}</small></span><b>${s?'− ':'+ '}${f(Math.abs(m.montant))}</b></div>`;}).join(''):'';

export function monterFenetre(hote:HTMLElement,api:Api){
 const style=document.createElement('style');style.textContent=CSS+'.f4w .hero{height:auto;min-height:0;max-width:100%}.f4w h2,.f4w h3{font-family:inherit}';hote.appendChild(style);
 const racine=document.createElement('div');racine.className='f4w';hote.appendChild(racine);
 racine.innerHTML='<div class="voile"><div class="feuille"><div class="poignee"></div><div class="tete"><span class="ic"></span><div style="min-width:0"><h2></h2><div class="meta"></div></div><button class="x" aria-label="Fermer">✕</button></div><div class="corps"></div></div></div>';
 const q=<T extends Element=HTMLElement>(s:string)=>racine.querySelector(s) as unknown as T;
 const feuille=q('.feuille'),ic=q('.ic'),h2=q('h2'),sous=q('.tete .meta'),c=q('.corps');
 let vue:Vue,cle='',page='vue',saisie:{ex:string;fn:(t:string)=>boolean|void;retour:string}|undefined,suite='',info=false,erreur='',anime='';
 const coches=new Set<string>();
 const aller=(p:string)=>{page=p;suite='';saisie=undefined;erreur='';dessiner(true);};
 const faire=(cmd:CommandeSansId)=>{erreur=api.executer(cmd)||'';if(erreur)dessiner();return !erreur;};
 const demander=(ex:string,fn:(t:string)=>boolean|void,retour:string)=>{aller('saisie');saisie={ex,fn,retour};dessiner();q<HTMLInputElement>('[data-champ="z"]')?.focus();};
 const reglage=(patch:Record<string,unknown>)=>vue.type==='tontine'?faire({type:'reglage_tontine',invId:vue.id,patch}):vue.type==='epargne'?faire({type:'reglage_epargne',compteId:vue.id,patch}):false;
 const NOMS_DISPOS=()=>vue.type==='tontine'?['Simple','Parcours','Grande scène']:['Tirelire','Courbe','Arbre'];

 /* ---------- Épargne ---------- */
 const attente=(v:VueEpargne)=>v.disponibleLe&&v.disponibleLe>api.aujourdhui?jours(api.aujourdhui,v.disponibleLe):0;
 const route=(v:VueEpargne)=>{if(!v.disponibleLe)return '';const debut=v.ouverte||api.aujourdhui,j=attente(v),p=j?Math.max(2,Math.min(98,jours(debut,api.aujourdhui)*100/Math.max(1,jours(debut,v.disponibleLe)))):100;
  return `<div class="route"><div class="meta">${j?'Disponible dans <b style="color:#f1c777">'+j+' jour'+(j>1?'s':'')+'</b>':'<b style="color:#f1c777">Disponible maintenant</b>'}</div><div class="ligne"><i style="width:${p}%"></i><b style="left:${p}%"></b></div><div class="bouts"><div><strong>${jourCourt(debut)}</strong>ouverture</div><div><strong>${jourLong(v.disponibleLe)}</strong>disponible</div></div></div>`;};
 const stats=(v:VueEpargne)=>{const d=v.mois[v.mois.length-1],plus=v.mois.filter(m=>m.delta>0),depuis=v.mois.length;
  return `<div class="stats"><div>En ${MOIS[+d.cle.slice(5)-1]}<b>${d.delta>0?'+ ':''}${k(d.delta)}</b></div><div>Par mois<b>${plus.length>1?k(plus.reduce((n,m)=>n+m.delta,0)/plus.length):'—'}</b></div><div>Depuis<b>${depuis} mois</b></div></div>`;};
 function bocal(v:VueEpargne){const n=v.solde>0?Math.max(1,Math.round(v.solde/(v.sommet||1)*13)):0;let s='';
  for(let i=0;i<n;i++){const y=176-i*9,d=i%2?3:-3;s+=`<g class="chute" style="animation-delay:${i*.06}s">`+[-34,0,34].map((x,j)=>`<g transform="translate(${100+x+d} ${y+(j===1?-3:0)})"><path d="M-19 0v5c0 3 9 5 19 5s19-2 19-5v-5" fill="#9a6f28"/><ellipse rx="19" ry="5" fill="url(#f4w-or)" stroke="#6b4b1d" stroke-width=".8"/></g>`).join('')+'</g>';}
  return `<svg class="hero" width="186" height="190" viewBox="20 0 160 200" role="img" aria-label="Tirelire">${DEGRES}<ellipse cx="100" cy="120" rx="100" ry="90" fill="url(#f4w-lu)"/><ellipse cx="100" cy="194" rx="62" ry="6" fill="#0008"/>${s}<path d="M66 22h68v14c22 8 30 22 30 42v92c0 14-10 22-24 22H60c-14 0-24-8-24-22V78c0-20 8-34 30-42z" fill="#bfe0ff0d" stroke="#cfe6ff66" stroke-width="2.5"/><path d="M47 80v82" stroke="#fff" stroke-opacity=".22" stroke-width="6" stroke-linecap="round"/><rect x="60" y="8" width="80" height="16" rx="6" fill="url(#f4w-or)" stroke="#6b4b1d"/><rect x="88" y="13" width="24" height="5" rx="2" fill="#4a3310"/></svg>`;}
 function courbe(v:VueEpargne){const m=v.mois,max=Math.max(...m.map(x=>x.solde),1),min=Math.min(...m.map(x=>x.solde)),bas=max===min?0:Math.max(0,min-(max-min)*.6);
  const y=(n:number)=>150-(n-bas)/(max-bas||1)*110,fin=v.disponibleLe&&v.disponibleLe>api.aujourdhui?v.disponibleLe:undefined,large=fin?150:310;
  const X=m.map((_,i)=>m.length===1?(fin?84:175):24+i*large/(m.length-1)),d=X.map((x,i)=>x+' '+y(m[i].solde)).join('L'),dx=X[X.length-1],dy=y(m[m.length-1].solde);
  return `<svg class="hero" width="350" height="184" viewBox="0 0 350 184" role="img" aria-label="Progression de l’épargne">${DEGRES}${[40,80,120,160].map(h=>`<path d="M14 ${h}H336" stroke="#ffffff12"/>`).join('')}<path d="M${d}L${dx} 160L${X[0]} 160Z" fill="url(#f4w-ai)"/><path d="M${d}" fill="none" stroke="#f1c777" stroke-width="3.5" stroke-linejoin="round"/>${X.map((x,i)=>`<circle cx="${x}" cy="${y(m[i].solde)}" r="${i===X.length-1?7:4.5}" fill="#fbe3ac"/><text x="${x}" y="178" text-anchor="middle" font-size="11" fill="#9fb3c8">${MOIS[+m[i].cle.slice(5)-1]}</text>`).join('')}${fin?`<path d="M${dx} ${dy}L318 ${dy}" stroke="#f1c777" stroke-opacity=".5" stroke-width="2" stroke-dasharray="4 6"/><path d="M318 ${dy+4}V${dy-34}" stroke="#fbe3ac" stroke-width="2.5"/><path d="M318 ${dy-34}l-26 8 26 9z" fill="#f1c777"/><text x="318" y="178" text-anchor="middle" font-size="11" fill="#f1c777">${jourCourt(fin)}</text>`:''}</svg>`;}
 function arbre(v:VueEpargne){let unite=100000;while(v.solde/unite>40)unite*=unite*10===v.solde?10:2;const n=v.solde>0?Math.max(1,Math.round(v.solde/unite)):0;let fr='';
  for(let i=0;i<n;i++){const a=i*2.39996,d=Math.sqrt((i+.5)/Math.max(n,26)),x=175+Math.cos(a)*d*112,y=96+Math.sin(a)*d*74;fr+=`<g class="chute" style="animation-delay:${.2+i*.05}s"><circle cx="${x}" cy="${y}" r="9.5" fill="url(#f4w-or)" stroke="#6b4b1d"/><text x="${x}" y="${y+3.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#4a3310">F</text></g>`;}
  return `<svg class="hero" width="350" height="262" viewBox="0 0 350 262" role="img" aria-label="Arbre : une pièce pour ${f(unite)}">${DEGRES}<path d="M14 214Q175 -46 336 214" fill="none" stroke="#f1c77755" stroke-dasharray="3 7"/><circle cx="68" cy="139" r="9" fill="#fbe3ac" style="filter:drop-shadow(0 0 8px #f1c777)"/><ellipse cx="175" cy="232" rx="150" ry="16" fill="#123324"/><path d="M162 232c8-30 8-52 4-78l-30-34 8-5 26 26 2-42h10l2 40 28-28 7 6-33 36c-4 28-3 50 4 79z" fill="#6b4726"/><g fill="url(#f4w-fe)"><circle cx="112" cy="112" r="50"/><circle cx="175" cy="78" r="64"/><circle cx="238" cy="112" r="50"/><circle cx="175" cy="126" r="48"/></g>${fr}${v.ouverte?`<text x="14" y="252" font-size="11" fill="#9fb3c8">${jourCourt(v.ouverte)}</text>`:''}${v.disponibleLe?`<text x="336" y="252" text-anchor="end" font-size="11" fill="#f1c777">${jourCourt(v.disponibleLe)} · disponible</text>`:''}</svg><div class="meta" style="text-align:center">Une pièce = ${f(unite)}</div>`;}
 function chaqueMois(v:VueEpargne){const cases=v.mois.map(m=>`<div class="${m.delta>0?'f':''}">${MOIS[+m.cle.slice(5)-1]}<b>${m.delta>0?'✓':'·'}</b></div>`);
  if(v.disponibleLe&&v.disponibleLe>api.aujourdhui){let [a,m]=api.aujourdhui.split('-').map(Number);for(let i=0;i<12&&cases.length<9;i++){m++;if(m>12){m=1;a++;}if(a+'-'+String(m).padStart(2,'0')>=v.disponibleLe.slice(0,7))break;cases.push(`<div>${MOIS[m-1]}<b>·</b></div>`);}cases.push(`<div class="moi">${jourCourt(v.disponibleLe)}<b>★</b></div>`);}
  return '<h3><span>CHAQUE MOIS</span></h3><div class="mois">'+cases.join('')+'</div>';}
 function epargne(v:VueEpargne){
  const corps=v.dispo===2?tot(v.solde)+(v.disponibleLe?`<div class="meta" style="text-align:center">${attente(v)?'Disponible dans '+attente(v)+' jours, le '+jourLong(v.disponibleLe):'Disponible maintenant'}</div>`:'')+courbe(v)+stats(v):v.dispo===3?arbre(v)+tot(v.solde)+stats(v)+route(v)+chaqueMois(v):bocal(v)+tot(v.solde)+route(v);
  return corps+`<div class="puces">${v.infos.map(x=>puce(x.k,x.t)).join('')}${info?champ('inf','Information, puis Entrée'):'<button class="puce plus" data-a="info">+ Information</button>'}</div>`+mouvements(v.mouvements)+(v.libre>0&&v.supprimable?'<button class="plein" data-a="transferer">Transférer au courant</button>':'');}

 /* ---------- Tontine ---------- */
 const argent=(v:VueTontine)=>v.etat.garde;
 const recu=(v:VueTontine)=>v.etat.recu>0;
 const montre=(v:VueTontine)=>recu(v)?argent(v):v.etat.bloque;
 const places=(v:VueTontine)=>v.etat.places;
 const moisPlace=(v:VueTontine,i:number)=>{const d=v.etat.echeances[i];return !d?String(i+1):v.frequence==='par mois'?MOIS[+d.slice(5,7)-1]:jourCourt(d);};
 const versee=(v:VueTontine,i:number)=>i<v.etat.nbVerses;
 const nomTour=(v:VueTontine)=>e(v.nom);
 const cartes=(v:VueTontine)=>`<div class="cartes"><div class="or"><span>${recu(v)?'Reçu le':'Mon tour'}</span><b>${recu(v)?f(v.etat.recu):v.etat.attendu?f(v.etat.attendu):'à préciser'}</b><span>${recu(v)?jourLong(v.recuLe!):v.tour?jourLong(v.tour)+(v.tour>api.aujourdhui?' · dans '+jours(api.aujourdhui,v.tour)+' jours':''):'date à préciser'}</span></div><div><span>Prochain versement</span><b>${v.etat.prochaine?f(v.montant):'—'}</b><span>${v.etat.prochaine?jourCourt(v.etat.prochaine)+(jours(api.aujourdhui,v.etat.prochaine)<=7?' · dans '+jours(api.aujourdhui,v.etat.prochaine)+' jours':''):v.arretee?'arrêtée':'aucun'}</span></div></div>`;
 const tetiere=(v:VueTontine)=>`<div class="leg">${recu(v)?(argent(v)?'À utiliser':'Tour reçu'):'Bloqué'}</div>${tot(montre(v))}`;
 const sur=(v:VueTontine)=>places(v)?v.etat.nbVerses+' versement'+(v.etat.nbVerses>1?'s':'')+' sur '+places(v):v.etat.nbVerses+' versement'+(v.etat.nbVerses>1?'s':'');
 function table(v:VueTontine){const n=Math.min(places(v),24);if(!n)return tetiere(v)+`<div class="meta" style="text-align:center">${sur(v)}</div>`;let s='';const r=n>14?11:n>10?14:18;
  for(let i=0;i<n;i++){const a=(i*360/n-90)*Math.PI/180,x=130+104*Math.cos(a),y=128+104*Math.sin(a),ok=versee(v,i),moi=i===v.etat.maPlace,fait=moi&&recu(v);
   s+=(moi?`<circle class="halo" cx="${x}" cy="${y}" r="${r+6}" fill="#f1c777" fill-opacity=".35"/>`:'')+`<g class="chute" style="animation-delay:${i*.05}s"><circle cx="${x}" cy="${y}" r="${moi?r+3:r}" fill="${ok||fait?'url(#f4w-or)':moi?'#2c2a1c':'#0c1e30'}" stroke="${moi||ok?'#f7d894':'#ffffff33'}" stroke-width="${moi?2.5:1.5}"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="${fait?16:r<14?8:11}" font-weight="800" fill="${ok||fait?'#2b1a03':moi?'#f7d894':'#9fb3c8'}">${moi?(recu(v)?'✓':'MOI'):e(moisPlace(v,i).replace(/\.$/,''))}</text></g>`;}
  return `<svg class="hero" width="250" height="248" viewBox="0 0 260 256" role="img" aria-label="Table de la tontine : ${n} places">${DEGRES}<circle cx="130" cy="128" r="76" fill="url(#f4w-tb)" stroke="url(#f4w-or)" stroke-width="3"/><circle cx="130" cy="128" r="68" fill="none" stroke="#f1c77740" stroke-dasharray="2 6"/>${s}<text x="130" y="102" text-anchor="middle" font-size="10" letter-spacing="2" fill="#9fb3c8">${recu(v)?(argent(v)?'À UTILISER':'TOUR REÇU'):'BLOQUÉ'}</text><text data-mo="${montre(v)}" x="130" y="135" text-anchor="middle" font-size="${montre(v)>=1e7?22:29}" font-weight="900" fill="#f1c777">${f(montre(v))}</text><text x="130" y="156" text-anchor="middle" font-size="11" fill="#cfe0f0">${recu(v)?(argent(v)?'FCFA':'rien à gérer'):sur(v)}</text></svg>`;}
 function parcours(v:VueTontine){const n=Math.min(places(v),24),p=n?v.etat.nbVerses*100/n:0;
  return tetiere(v)+`<div class="jg"><i style="width:${Math.min(100,p)}%"></i></div><div class="meta" style="text-align:center">${sur(v)}</div>`+(n?`<div class="chemin" style="--p:${Math.max(0,Math.min(100,p-50/n))}%">`+Array.from({length:n},(_,i)=>i===v.etat.maPlace?`<div class="etape moi"><span>${recu(v)?'Mon tour, reçu':'Mon tour'}<br><small>${v.recuLe?jourLong(v.recuLe):v.tour?jourLong(v.tour):e(moisPlace(v,i))}</small></span><span style="color:#f1c777">+ ${f(v.etat.total)}</span></div>`:`<div class="etape${versee(v,i)?' f':''}"><span>${e(moisPlace(v,i))} <small>${versee(v,i)?'versé':'à verser'}</small></span><span>${f(v.montant)}</span></div>`).join('')+'</div>':'');}
 function scene(v:VueTontine){const n=Math.min(places(v),16),moiI=v.etat.maPlace;if(!n)return table(v)+cartes(v);let m='';const petit=n>12?.75:1;
  for(let j=0;j<n;j++){const i=(j+Math.max(0,moiI))%n,a=(j*360/n+90)*Math.PI/180,x=170+138*Math.cos(a),y=152+116*Math.sin(a),moi=i===moiI,ok=versee(v,i)||moi&&recu(v),nomP=moi?'Moi':v.noms[i]||String(i+1);
   m+=`<g class="chute" style="animation-delay:${j*.05}s">${moi?`<circle class="halo" cx="${x}" cy="${y-4}" r="27" fill="#f1c777" fill-opacity=".35"/>`:''}<circle cx="${x}" cy="${y-9}" r="${(moi?10:8)*petit}" fill="${moi?'#fbe3ac':ok?'#e5b762':'#56728e'}"/><path d="M${x-(moi?18:15)*petit} ${y+14}a${(moi?18:15)*petit} ${(moi?17:14)*petit} 0 0 1 ${(moi?36:30)*petit} 0z" fill="${moi?'#f1c777':ok?'#b4863c':'#2c4764'}"/><text x="${x}" y="${y+27}" text-anchor="middle" font-size="10" fill="#cfe0f0">${e(nomP.slice(0,8))} · ${e(moisPlace(v,i))}</text></g>`;}
  const total=recu(v)&&!argent(v)?0:Math.min(v.etat.nbVerses*3,32),pieces=Array.from({length:total},(_,i)=>`<ellipse class="chute" style="animation-delay:${.4+i*.07}s" cx="${146+(i%4)*16+(i%8>3?8:0)}" cy="${150-Math.floor(i/4)*8}" rx="11" ry="5" fill="url(#f4w-or)" stroke="#6b4b1d"/>`).join('');
  const verse=v.etat.verses,reste=Math.max(0,(places(v)-v.etat.nbVerses)*v.montant);
  return `<svg class="hero" width="350" height="322" viewBox="0 0 340 312" role="img" aria-label="Les ${n} membres autour du pot">${DEGRES}<ellipse cx="170" cy="158" rx="104" ry="80" fill="url(#f4w-tb)" stroke="url(#f4w-or)" stroke-width="4"/>${m}<path d="M128 132c-6 34 12 60 42 60s48-26 42-60z" fill="#5b321f" stroke="#b4863c" stroke-width="2"/><ellipse cx="170" cy="132" rx="43" ry="11" fill="#2a160d" stroke="url(#f4w-or)" stroke-width="3"/>${pieces}<path d="M132 152c20 10 56 10 76 0" fill="none" stroke="#f1c777" stroke-width="3" stroke-dasharray="3 5"/></svg>`+tetiere(v)
   +`<div class="stats"><div>Versé<b>${k(verse)}</b></div><div>Reste à verser<b>${k(reste)}</b></div><div>${recu(v)?'Reçu':'À recevoir'}<b>${k(recu(v)?v.etat.recu:v.etat.attendu)}</b></div></div>`+cartes(v)
   +`<h3><span>LES ${places(v)} ${v.frequence==='par mois'?'MOIS':'TOURS'}</span></h3><div class="mois">`+Array.from({length:Math.min(places(v),30)},(_,i)=>`<div class="${i===moiI?'moi':versee(v,i)?'f':''}">${e(moisPlace(v,i))}<b>${i===moiI?(recu(v)?'✓':'Moi'):versee(v,i)?'✓':k(v.montant)}</b></div>`).join('')+'</div>';}
 /** Une question à la fois : le versement arrivé à sa date, puis le tour. */
 function question(v:VueTontine){const d=v.etat.aConfirmer;
  if(d.length&&!ignores.has(v.id)){const n=d.length;
   return `<div class="question"><b>${n>1?n+' versements sont arrivés à leur date':'Versement du '+jourCourt(d[0])}</b><span>${n>1?'Du '+jourCourt(d[0])+' au '+jourCourt(d[n-1])+' : avez-vous versé les '+f(n*v.montant)+' ?':'Avez-vous versé les '+f(v.montant)+' ?'}</span><button class="plein" data-a="verser">Oui, avec le courant</button><div class="deux"><button class="second" data-a="deja">Oui, déjà compté dans mon solde</button><button class="second" data-a="plusTard">Pas encore</button></div></div>`;}
  if(!v.etat.jourDuTour)return '';
  return `<div class="question"><b>${v.tour===api.aujourdhui?'C’est votre tour aujourd’hui':'Votre tour était le '+jourCourt(v.tour!)}</b><span>Avez-vous reçu les ${f(v.etat.attendu)} ?</span><button class="plein" data-a="toutRecu">Oui, en entier</button><div class="deux"><button class="second" data-a="partie">Une partie</button><button class="second" data-a="pasRecu">Pas encore</button></div>${suite==='partie'?champ('mp','Montant reçu, puis Entrée'):suite==='date'?champ('nd','Nouvelle date, puis Entrée'):''}</div>`;}
 const total=(v:VueTontine)=>v.liste.reduce((n,l)=>n+l.m,0);
 function tontine(v:VueTontine){
  const corps=v.dispo===2?parcours(v)+cartes(v):v.dispo===3?scene(v):table(v)+cartes(v),o=v.objectif,fait=argent(v)+v.etat.paye;
  const caseEntree=recu(v)?'':`<button class="reg" data-a="entree" role="checkbox" aria-checked="${v.entree}"><span>${v.entree?'☑':'☐'} Quand je bénéficie, c’est une entrée d’argent</span></button><div class="meta" style="margin:4px 2px 10px">${v.entree?'La somme reçue entre dans votre solde courant.':'La somme reçue reste dans la tontine.'}</div>`;
  return question(v)+corps+caseEntree+(v.infos.length?`<div class="puces">${v.infos.map(x=>puce(x.k,x.t)).join('')}</div>`:'')
   +(o?`<button class="but" data-a="liste"><div class="h"><b>${e(o.n)}</b><strong>${f(o.m)}</strong></div><div class="jg"><i style="width:${Math.min(100,(recu(v)?fait:v.etat.bloque)*100/o.m)}%"></i></div><div class="h"><small>${recu(v)?(v.etat.paye?f(v.etat.paye)+' payés':'argent reçu'):f(v.etat.bloque)+' versés, bloqués'}</small><small>${v.liste.length?'Liste : '+f(total(v))+' ›':'›'}</small></div></button>`:'')
   +mouvements(v.mouvements)+(argent(v)>0?`<button class="plein" data-a="transferer">Transférer ${f(argent(v))} au courant</button>`:'')+'<button class="second" data-a="autres">Autres choix</button>';}
 const choix=(a:string,t:string,d:string)=>`<button class="but" data-a="${a}"><div class="h"><b>${t}</b><strong>›</strong></div><small>${d}</small></button>`;
 function listeF(v:VueTontine){const o=v.objectif!,t=total(v),somme=v.liste.filter(l=>coches.has(l.id)&&!l.payeLe).reduce((n,l)=>n+l.m,0),r=recu(v);
  return `<div class="tot"><div class="leg">${r?'Payé sur la liste':'Total de la liste'}</div><div class="montant">${f(r?v.etat.paye:t)}<small>FCFA</small></div><div class="jg"><i style="width:${Math.min(100,(r?v.etat.paye/(t||1):t/o.m)*100)}%"></i></div><div class="meta">${r?'sur '+f(t)+' · dans la tontine '+f(argent(v)):t>o.m?'dépasse l’objectif de '+f(t-o.m):'objectif '+f(o.m)+' · marge '+f(o.m-t)}</div></div>`
   +(v.liste.length?`<div class="ticket">${v.liste.map(l=>{const on=!!l.payeLe||coches.has(l.id);return `<div class="ar${l.payeLe?' fait':''}"${l.payeLe?'':` data-ligne="${e(l.id)}"`}>${r?`<button class="co${on?' on':''}" data-co="${e(l.id)}" aria-label="Pointer ${e(l.n)}">${on?'✓':''}</button>`:''}<span>${e(l.n)}</span>${l.payeLe?'<span class="tampon" style="flex:none">PAYÉ</span>':''}<b>${f(l.m)}</b></div>`;}).join('')}</div><div class="dents"></div>`:'')
   +champ('li','Frigo 200000, puis Entrée')+(somme?`<button class="plein" data-a="valider">Valider · ${f(somme)}</button>`:'')+'<button class="second" data-a="retour">Retour à la tontine</button>';}

 /* ---------- Groupe ---------- */
 function groupe(v:VueGroupe){const S=(l:{montant:number}[])=>l.reduce((n,x)=>n+x.montant,0),lib=S(v.epargnes.filter(x=>x.utilisable)),date=S(v.epargnes)-lib,bloque=S(v.cotisations),t=lib+date+bloque,p=(a:number)=>t?a/t*100:0,avec=v.cotisations.length>0;
  const item=(x:{id:string;nom:string;detail:string;montant:number},genre:'epargne'|'tontine')=>`<button class="but item" data-voir="${genre}" data-id="${e(x.id)}">${ICONES[genre==='epargne'?'petiteEpargne':'petiteTontine']}<span><b>${e(x.nom)}</b><small>${e(x.detail)}</small></span><strong>${f(x.montant)}</strong></button>`;
  return tot(t)+`<div class="barre3"><i style="width:${p(lib)}%;background:#7fd0a0"></i><i style="width:${p(date)}%;background:#f1c777"></i>${avec?`<i style="width:${p(bloque)}%;background:#6aa8e8"></i>`:''}</div><div class="stats" style="grid-template-columns:repeat(${avec?3:2},1fr)"><div><em style="background:#7fd0a0"></em>Utilisable<b>${k(lib)}</b></div><div><em style="background:#f1c777"></em>À une date<b>${k(date)}</b></div>${avec?`<div><em style="background:#6aa8e8"></em>Bloqué<b>${k(bloque)}</b></div>`:''}</div>`
   +(v.epargnes.length?'<h3><span>ÉPARGNES</span></h3>'+v.epargnes.map(x=>item(x,'epargne')).join(''):'')+(avec?'<h3><span>COTISATIONS</span></h3>'+v.cotisations.map(x=>item(x,'tontine')).join(''):'')+'<button class="second" data-a="ajouter">+ Ajouter</button>';}

 /* ---------- Paramètres ---------- */
 function reglages(v:VueEpargne|VueTontine){
  const plus=v.type==='epargne'?rg('dispoLe','Disponible le',v.disponibleLe?jourLong(v.disponibleLe):'à préciser'):rg('versement','Versement',f(v.montant)+' '+v.frequence)+rg('membres','Membres',places(v)?String(places(v)):'à préciser');
  const suppr=v.type==='epargne'?(v.supprimable?'Supprimer cette épargne':''):v.arretee?'':'Arrêter cette tontine';
  return rg('nom','Nom',v.nom)+rg('dispos','Disposition',NOMS_DISPOS()[v.dispo-1])+rg('couleurs','Couleur',TEINTES[v.teinte][0])+plus+(suppr?`<button class="reg rouge" data-a="supprimer"><span>${suppr}</span><b>›</b></button>`:'')+'<button class="second" data-a="retour">Retour</button>';}
 function vignette(n:number){const g='#f1c777',w='#ffffff2e',box=(y:number,h:number,col?:string)=>`<rect x="8" y="${y}" width="64" height="${h}" rx="4" fill="${col||w}"/>`;let s='';
  if(vue.type==='epargne')s=n===1?'<rect x="28" y="6" width="24" height="6" rx="2" fill="#f1c777"/><rect x="22" y="14" width="36" height="42" rx="10" fill="none" stroke="#f1c777" stroke-width="2.5"/><path d="M28 28h24M28 36h24M28 44h24" stroke="#f1c777" stroke-width="5"/>'+box(66,12)+box(82,8)+box(94,10,g):n===2?`<path d="M10 44L24 36 36 40 50 24 70 14" fill="none" stroke="${g}" stroke-width="3"/>`+[10,24,36,50,70].map((x,i)=>`<circle cx="${x}" cy="${[44,36,40,24,14][i]}" r="3.5" fill="${g}"/>`).join('')+box(56,18)+box(78,8)+box(90,10):'<circle cx="40" cy="28" r="24" fill="#2f7a5b"/><rect x="37" y="46" width="6" height="16" fill="#8a5c33"/><circle cx="30" cy="22" r="4" fill="#f1c777"/><circle cx="46" cy="16" r="4" fill="#f1c777"/><circle cx="50" cy="32" r="4" fill="#f1c777"/><circle cx="34" cy="38" r="4" fill="#f1c777"/><rect x="8" y="68" width="20" height="14" rx="3" fill="#ffffff2e"/><rect x="30" y="68" width="20" height="14" rx="3" fill="#ffffff2e"/><rect x="52" y="68" width="20" height="14" rx="3" fill="#ffffff2e"/>'+box(88,14,g);
  else s=n===1?`<circle cx="40" cy="30" r="18" fill="none" stroke="${g}" stroke-width="5"/>`+box(56,8)+box(68,8)+box(84,14,g):n===2?'<path d="M14 8V100" stroke="#ffffff2e" stroke-width="3"/><path d="M14 8V44" stroke="#f1c777" stroke-width="3"/>'+[8,26,44,82,100].map((y,i)=>`<circle cx="14" cy="${y}" r="5" fill="${i<3?g:'#56728e'}"/><rect x="26" y="${y-4}" width="46" height="7" rx="3" fill="#ffffff2e"/>`).join('')+'<rect x="24" y="54" width="50" height="20" rx="5" fill="none" stroke="#f1c777" stroke-width="2.5"/><circle cx="14" cy="64" r="7" fill="#fbe3ac"/>':`<circle cx="40" cy="28" r="14" fill="${g}" fill-opacity=".8"/>`+[0,1,2,3,4,5,6,7].map(i=>`<circle cx="${40+23*Math.cos(i*.785)}" cy="${28+21*Math.sin(i*.785)}" r="4" fill="${g}"/>`).join('')+[8,30,52].map(x=>`<rect x="${x}" y="58" width="20" height="14" rx="3" fill="${w}"/>`).join('')+[0,1,2,3,4].map(i=>`<rect x="${8+i*13}" y="76" width="11" height="10" rx="2" fill="${i<2?g:w}"/><rect x="${8+i*13}" y="89" width="11" height="10" rx="2" fill="${w}"/>`).join('');
  return `<svg viewBox="0 0 80 108">${s}</svg>`;}

 const ignores=new Set<string>();
 function dessiner(haut?:boolean){
  const v=vue,y=c.scrollTop,actif=(document.activeElement as HTMLElement|null)?.dataset?.champ;
  let titre='',st='',html='';
  if(v.type==='groupe'){
   titre=page==='ajouter'?'Ajouter':v.cotisations.length?(v.epargnes.length?'Épargnes et cotisations':'Cotisations'):'Épargnes';st='Ce que j’ai mis de côté';ic.innerHTML=ICONES.epargne;
   const ch=(q2:'epargne'|'tontine',t:string,d:string)=>`<button class="but item" data-nouveau="${q2}">${ICONES[q2==='epargne'?'petiteEpargne':'petiteTontine']}<span><b>${t}</b><small>${d}</small></span><strong>›</strong></button>`;
   html=page==='ajouter'?ch('epargne','Une épargne','avec ou sans date')+ch('tontine','Une cotisation','tontine, association')+'<button class="second" data-a="retour">Retour</button>':groupe(v);
  }else{
   ic.innerHTML=ICONES[v.type==='epargne'?'epargne':recu(v)?'tontineRecue':'tontine'];titre=v.nom+' · '+codeDe(useAppStore.getState(),v.id);
   st=v.type==='epargne'?(v.ouverte?'Ouverte le '+jourLong(v.ouverte):'Ce que j’ai mis de côté'):[places(v)?places(v)+' membres':'',f(v.montant)+' '+v.frequence,v.arretee?'arrêtée':''].filter(Boolean).join(' · ');
   if(page==='reglages'){titre='Paramètres';st=v.nom;html=reglages(v);}
   else if(page==='dispos'){titre='Disposition';st=v.nom;html='<div class="dispos">'+NOMS_DISPOS().map((n,i)=>`<button class="dispo${v.dispo===i+1?' on':''}" data-dispo="${i+1}">${vignette(i+1)}<b>${n}</b></button>`).join('')+'</div><button class="second" data-a="reglages">Retour</button>';}
   else if(page==='couleurs'){titre='Couleur';st=v.nom;html=TEINTES.map((t,i)=>`<button class="reg" data-teinte="${i}"><span><i class="pastille" style="background:${t[1]}"></i>${t[0]}</span><b>${v.teinte===i?'✓':''}</b></button>`).join('')+'<button class="second" data-a="reglages">Retour</button>';}
   else if(page==='confirmer'){titre=v.type==='epargne'?'Supprimer cette épargne':'Arrêter cette tontine';st=v.nom;html=`<div class="meta" style="margin:8px 0">${v.type==='epargne'?'Le solde est transféré au compte courant. L’historique est gardé.':'Les versements faits restent dans l’historique. Les versements à venir sortent du Mast-Plan.'}</div><button class="plein" data-a="reglages">Garder</button><button class="second" data-a="confirmer">${titre}</button>`;}
   else if(page==='saisie'&&saisie){html=champ('z',saisie.ex)+'<button class="second" data-a="retourSaisie">Retour</button>';}
   else if(page==='autres'&&v.type==='tontine'){titre='Autres choix';st=v.nom;html=(v.etat.attendu?choix('dateTour','Mon tour change de date','Avancé, reculé ou échangé avec un membre'):'')+choix('infoTontine','Ajouter une information','Lieu, responsable, date importante')+(v.objectif?'':choix('objectif','Ajouter un objectif','Ce que cette tontine doit permettre'))+'<button class="second" data-a="retour">Retour à la tontine</button>';}
   else if(page==='liste'&&v.type==='tontine'&&v.objectif){titre=v.objectif.n;st=v.nom;html=listeF(v);}
   else html=v.type==='epargne'?epargne(v):tontine(v);
  }
  const teinte=v.type==='groupe'?TEINTES[0]:TEINTES[v.teinte];
  feuille.style.background=`radial-gradient(120% 45% at 50% 0,${teinte[1]} 0,${teinte[2]} 45%,${teinte[3]} 100%)`;
  h2.textContent=titre;sous.textContent=st;c.innerHTML=html+(erreur?`<div class="err" role="alert">${e(erreur)}</div>`:'');
  c.scrollTop=haut?0:y;
  if(actif)q<HTMLInputElement>(`[data-champ="${actif}"]`)?.focus();
  // Le montant ne « monte » qu’à l’arrivée ou quand il change.
  const mo=c.querySelector('[data-mo]');
  if(mo){const a=Number(mo.getAttribute('data-mo')),marque=vue.type+(vue as {id?:string}).id+a;if(marque!==anime){anime=marque;const t0=performance.now(),el=mo;(function p(t:number){if(!el.isConnected)return;const x=Math.min(1,Math.max(0,(t-t0)/900));el.textContent=f(Math.round(a*(1-Math.pow(1-x,3))));if(x<1)requestAnimationFrame(p);})(t0);}}
 }

 /* ---------- Gestes ---------- */
 let minuteur:ReturnType<typeof setTimeout>|undefined;
 const lacher=()=>{if(minuteur)clearTimeout(minuteur);minuteur=undefined;};
 racine.addEventListener('pointerdown',ev=>{const cible=ev.target as HTMLElement,l=cible.closest('[data-ligne]') as HTMLElement|null;
  const long=(fn:()=>void)=>{lacher();minuteur=setTimeout(()=>{navigator.vibrate?.(25);fn();},550);};
  if(cible.closest('.ic')&&vue.type!=='groupe')long(()=>aller('reglages'));
  else if(l&&!cible.closest('.co')&&vue.type==='tontine'){const id=vue.id;long(()=>faire({type:'tontine_liste_retirer',invId:id,ligneId:l.dataset.ligne!}));}});
 for(const t of ['pointerup','pointercancel','pointerleave'])racine.addEventListener(t,lacher);
 c.addEventListener('scroll',lacher);
 racine.addEventListener('contextmenu',ev=>{if((ev.target as HTMLElement).closest('.ic,[data-ligne]'))ev.preventDefault();});
 q('.x').addEventListener('click',()=>api.retourGroupe&&vue.type!=='groupe'?api.retourGroupe():api.fermer());
 c.addEventListener('click',ev=>{const b=(ev.target as HTMLElement).closest('button') as HTMLButtonElement|null;if(!b)return;const d=b.dataset,v=vue;
  if(d.voir){api.ouvrir({type:d.voir as 'epargne'|'tontine',id:d.id!});return;}
  if(d.nouveau){const quoi=d.nouveau as 'epargne'|'tontine';aller('vue');api.ajouter(quoi);return;}
  if(d.a==='ajouter'){aller('ajouter');return;}
  if(d.a==='retour'){aller('vue');return;}
  if(v.type==='groupe')return;
  if(d.dispo){if(reglage({dispo:+d.dispo}))aller('vue');return;}
  if(d.teinte){reglage({teinte:+d.teinte});aller('reglages');return;}
  if(d.co&&v.type==='tontine'){const l=v.liste.find(l=>l.id===d.co);if(!l||l.payeLe)return;if(coches.has(l.id))coches.delete(l.id);else{const deja=v.liste.filter(x=>coches.has(x.id)).reduce((n,x)=>n+x.m,0);if(deja+l.m>v.etat.garde){erreur='La tontine ne couvre pas cette ligne.';dessiner();return;}coches.add(l.id);}erreur='';dessiner();return;}
  switch(d.a){
   case 'reglages':case 'dispos':case 'couleurs':case 'autres':case 'liste':aller(d.a);break;
   case 'retourSaisie':aller(saisie?.retour||'vue');break;
   case 'info':info=true;dessiner();q<HTMLInputElement>('[data-champ="inf"]')?.focus();break;
   case 'nom':demander('Nouveau nom, puis Entrée',t=>{const m=v.type==='epargne'?api.renommerEpargne(v.id,t):api.executer({type:'tontine_nom',invId:v.id,nom:t});erreur=m||'';return !m;},'reglages');break;
   case 'dispoLe':demander('30 juin 2027, puis Entrée',t=>{const x=lireDateDite(t,api.aujourdhui);if(!x){erreur='Écrivez une date, par exemple 30 juin 2027.';return false;}return reglage({disponibleLe:x});},'reglages');break;
   case 'versement':if(v.type==='tontine')demander('Versement, puis Entrée',t=>{const n=nombre(t);return !!n&&faire({type:'tontine_versement_montant',invId:v.id,montant:n});},'reglages');break;
   case 'membres':demander('10, ou des noms séparés par des virgules',t=>{const n=Number(t);if(Number.isInteger(n)&&n>1&&n<=60)return reglage({membres:n,noms:[]});const noms=t.split(',').map(x=>x.trim()).filter(Boolean);if(noms.length<2){erreur='Indiquez au moins 2 membres.';return false;}return reglage({noms,membres:noms.length});},'reglages');break;
   case 'supprimer':aller('confirmer');break;
   case 'confirmer':if(v.type==='epargne'){if(faire({type:'epargne_supprimer',compteId:v.id}))api.retourGroupe?api.retourGroupe():api.fermer();}else if(faire({type:'tontine_arreter',invId:v.id}))api.retourGroupe?api.retourGroupe():api.fermer();break;
   case 'transferer':if(v.type==='epargne')demander('Montant, puis Entrée',t=>{const n=nombre(t);return !!n&&faire({type:'epargne_transferer',compteId:v.id,montant:n});},'vue');else if(faire({type:'tontine_transferer',invId:v.id,montant:v.etat.garde})){coches.clear();aller('vue');}break;
   case 'verser':case 'deja':if(v.type==='tontine'&&faire({type:'tontine_verser',invId:v.id,echeances:v.etat.aConfirmer,dejaCompte:d.a==='deja'}))aller('vue');break;
   case 'plusTard':ignores.add((v as VueTontine).id);dessiner();break;
   case 'entree':if(v.type==='tontine')reglage({entree:!v.entree});break;
   case 'toutRecu':if(v.type==='tontine'&&faire({type:'tontine_recevoir',invId:v.id,montant:v.etat.attendu}))aller('vue');break;
   case 'partie':suite='partie';erreur='';dessiner();q<HTMLInputElement>('[data-champ="mp"]')?.focus();break;
   case 'pasRecu':suite='date';erreur='';dessiner();q<HTMLInputElement>('[data-champ="nd"]')?.focus();break;
   case 'dateTour':demander('Nouvelle date de mon tour, puis Entrée',t=>{const x=lireDateDite(t,api.aujourdhui);if(!x){erreur='Écrivez une date, par exemple 15 mars 2027.';return false;}return faire({type:'tontine_date_tour',invId:v.id,dateISO:x});},'autres');break;
   case 'infoTontine':demander('Information, puis Entrée',t=>reglage({infos:[...v.infos,{k:'note',t}]}),'autres');break;
   case 'objectif':demander('Cuisine 450000, puis Entrée',t=>{const x=nomMontant(t);if(!x){erreur='Écrivez un nom puis un montant.';return false;}return reglage({objectif:x});},'autres');break;
   case 'valider':if(v.type==='tontine'&&faire({type:'tontine_liste_payer',invId:v.id,lignes:[...coches]})){coches.clear();dessiner();}break;
  }});
 c.addEventListener('keydown',ev=>{const i=ev.target as HTMLInputElement,id=i.dataset?.champ;if(ev.key!=='Enter'||!id||(ev as KeyboardEvent).isComposing)return;const t=i.value.trim(),v=vue;if(!t||v.type==='groupe')return;erreur='';
  if(id==='z'&&saisie){const s=saisie;if(s.fn(t)!==false){aller(s.retour);}else dessiner();}
  else if(id==='inf'){info=false;if(!reglage({infos:[...v.infos,{k:'note',t}]}))info=true;dessiner();}
  else if(id==='mp'&&v.type==='tontine'){const n=nombre(t);if(n&&faire({type:'tontine_recevoir',invId:v.id,montant:n}))aller('vue');}
  else if(id==='nd'&&v.type==='tontine'){const x=lireDateDite(t,api.aujourdhui);if(!x||x<=api.aujourdhui){erreur='Écrivez une date à venir, par exemple 30 mars.';dessiner();}else if(faire({type:'tontine_date_tour',invId:v.id,dateISO:x}))aller('vue');}
  else if(id==='li'&&v.type==='tontine'){const x=nomMontant(t);if(!x){erreur='Écrivez un nom puis un montant.';dessiner();}else{i.value='';if(faire({type:'tontine_liste_ajouter',invId:v.id,libelle:x.n,montant:x.m}))q<HTMLInputElement>('[data-champ="li"]')?.focus();}}});

 return {
  maj(v:Vue){const nouvelle=v.type+((v as {id?:string}).id||'');vue=v;if(nouvelle!==cle){cle=nouvelle;page='vue';suite='';info=false;erreur='';anime='';saisie=undefined;coches.clear();dessiner(true);}else dessiner();},
  demonter(){lacher();style.remove();racine.remove();},
 };
}
