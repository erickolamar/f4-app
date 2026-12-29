/** Donne une date aux repères à partir de la situation. Fonctions pures : rien n'est payé ici. */
import type {AppStore,Besoin,Charge,Engagement,EntreeFinanciere} from '../store/useAppStore';
import type {Repere} from './reperes';
import {entreeApplicable} from './versionsFinancieres';
import {calculerResultats} from './resultats';
import {arrondi,jourISO} from '../programmes/finance';

const plus=(iso:string,n:number)=>{const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return jourISO(d);};
const jourDe=(iso:string)=>new Date(iso+'T12:00:00').getDay();
const recu=(root:AppStore,id:string,iso:string)=>root.suiviFinancier.encaissements.some(e=>e.entreeId===id&&!e.annulePar&&!e.annulationDe&&(e.occurrenceISO===iso||e.dateISO>=iso));

/** Prochaine occurrence d'un salaire après aujourd'hui (du jour de semaine demandé, le cas échéant). */
export function prochainSalaire(root:AppStore,aujourdhui:string,jour?:number):{entree:EntreeFinanciere;date:string}|undefined{
 const salaires=root.entrees.filter(e=>/salaire|paie|paye/i.test(e.libelle+' '+(e.categorie||''))&&!e.pret);
 // Un jour demandé doit être un vrai jour de salaire : on ne va pas le chercher des mois plus loin.
 for(let i=1;i<=(jour===undefined?400:35);i++){const d=plus(aujourdhui,i);if(jour!==undefined&&jourDe(d)!==jour)continue;
  const e=salaires.find(e=>entreeApplicable(e,d)&&!recu(root,e.id,d));if(e)return{entree:e,date:d};}
 return undefined;
}
/** La date d'un repère daté par un événement. `date` absente : l'événement n'est pas encore connu. */
function dateEvenement(root:AppStore,r:Repere,actuelle:string|undefined,aujourdhui:string):{date?:string;ref?:string}{
 if(r.type==='salaire'){
  // La date est passée : reçu, elle reste ; en retard, la dépense attend avec lui.
  if(actuelle&&actuelle<=aujourdhui&&r.ref){const [id,visee]=r.ref.split('@');if(recu(root,id,visee))return{date:actuelle,ref:r.ref};if(root.entrees.some(e=>e.id===id))return{date:aujourdhui,ref:r.ref};}
  const p=prochainSalaire(root,aujourdhui,r.jour);return p?{date:p.date,ref:p.entree.id+'@'+p.date}:{};
 }
 const t=root.investissements.filter(i=>i.type==='cotisation'&&i.retourDate&&(r.ref?i.id===r.ref:!i.retourRecu&&i.statut!=='termine')).sort((a,b)=>a.retourDate!.localeCompare(b.retourDate!))[0];
 if(!t)return{};
 const tour=t.retourDate!.slice(0,10);
 return{date:t.retourRecu?actuelle||tour:tour<aujourdhui?aujourdhui:tour,ref:t.id};
}
/** Le rythme d'une dépense « à chaque salaire » : celui de l'entrée suivie. */
export function suivreSalaire(root:AppStore,c:Charge,aujourdhui:string):Charge{
 const r=c.repere!,entree=(r.ref&&root.entrees.find(e=>e.id===r.ref))||prochainSalaire(root,aujourdhui)?.entree;
 if(!entree)return{...c,periode:'Ponctuel',dateSpecifique:undefined,jourDuMois:undefined,dateDebut:undefined};
 const montant=r.pourcent?arrondi(Math.round(entree.montant*r.pourcent)/100):c.montant;
 const periode=['Mensuel','Hebdomadaire','Tous les jours','Ponctuel'].includes(entree.periode)?entree.periode:'Ponctuel';
 return{...c,montant,periode,jourDuMois:periode==='Mensuel'?entree.jourDuMois:undefined,dateDebut:periode==='Hebdomadaire'?(entree.dateDebut||entree.dateSpecifique):undefined,dateSpecifique:periode==='Ponctuel'?entree.dateSpecifique:undefined,dateFin:entree.dateFin,repere:{...r,ref:entree.id}};
}
type Date_={id:string;montant:number;repere?:Repere};
const figee=(root:AppStore,type:string,id:string)=>root.validations.some(v=>!v.annulePar&&!v.annulationDe&&v.montantReel>0&&v.typeSource===type&&v.chargeId===type+':'+id);

/** Les objets à repère remis à jour. `null` quand rien ne change. */
export function resoudreReperes(root:AppStore,aujourdhui=jourISO()):Partial<AppStore>|null{
 if(![...root.engagements,...root.besoins,...root.charges].some(x=>x.repere))return null;
 const charges=root.charges.map(c=>c.repere?.type==='chaque_salaire'?suivreSalaire(root,c,aujourdhui):c);
 const attente:{type:'engagement'|'besoin';id:string;montant:number;limite?:string}[]=[];
 const dater=<T extends Date_>(x:T,type:'engagement'|'besoin',champ:'datePrevueRemb'|'datePrevue'):T=>{
  const r=x.repere;if(!r||r.type==='chaque_salaire'||!(x.montant>0)||(x as {realise?:boolean}).realise||figee(root,type,x.id))return x;
  if(r.type==='possible'){attente.push({type,id:x.id,montant:x.montant,limite:r.limite});return{...x,[champ]:undefined};}
  const e=dateEvenement(root,r,(x as unknown as Record<string,string|undefined>)[champ],aujourdhui);
  return{...x,[champ]:e.date,repere:{...r,ref:e.ref??r.ref}};
 };
 let engagements=root.engagements.map(e=>dater<Engagement>(e,'engagement','datePrevueRemb')),besoins=root.besoins.map(b=>dater<Besoin>(b,'besoin','datePrevue'));
 if(attente.length){
  // La prévision de F4, sans les dépenses qui attendent ; puis chacune prend la première place qui tient.
  const serie=calculerResultats({...root,charges,engagements,besoins},plus(aujourdhui,122),aujourdhui).diagnostic.serie;
  const soldes=serie.map(j=>j.solde);
  for(const a of attente){
   for(let i=0;i<=90&&i<soldes.length;i++){
    if(i>0&&!(serie[i].entrees>0))continue;
    if(Math.min(...soldes.slice(i,i+31))<a.montant)continue;
    const date=serie[i].iso;for(let k=i;k<soldes.length;k++)soldes[k]-=a.montant;
    if(a.type==='engagement')engagements=engagements.map(e=>e.id===a.id?{...e,datePrevueRemb:date}:e);else besoins=besoins.map(b=>b.id===a.id?{...b,datePrevue:date}:b);
    break;
   }
  }
 }
 const patch:Partial<AppStore>={};
 if(JSON.stringify(charges)!==JSON.stringify(root.charges))patch.charges=charges;
 if(JSON.stringify(engagements)!==JSON.stringify(root.engagements))patch.engagements=engagements;
 if(JSON.stringify(besoins)!==JSON.stringify(root.besoins))patch.besoins=besoins;
 return Object.keys(patch).length?patch:null;
}
