/** Où va une dépense écrite en une phrase : habitude (elle revient), engagement (promis à d'autres) ou besoin (ce qu'on se doit). */
import type {Besoin,Charge,Engagement} from '../store/useAppStore';
import * as P from './parametrageDepense';
import {lirePhrase} from './phraseDepense';
import {chargeEstApplicableLeJour,getMontantChargePourDate} from './charges';
import {montantLisible as f} from './montants';

export type Rangement='habitude'|'engagement'|'besoin'|'a_choisir';
export type ChoixRangement='engagement'|'besoin';
export interface Classement{
 rangement?:Rangement;nom:string;montant?:number;categorie?:string;erreur?:string;
 /** Texte de la pastille de dates. */
 pastille?:string;resume?:string;
 /** Une seule échéance, ou plusieurs pour un engagement limité dans le temps. */
 echeances:{date:string;montant:number}[];limite:boolean;recurrent:boolean;
 charge?:Omit<Charge,'id'>;
 /** La phrase ne donne aucune date. */
 sansDate?:boolean;
}
const BESOIN=/(^|\s)(acheter|achat|m['’]offrir|m['’]acheter|me payer)(\s|$)/i;
const ENGAGEMENT=/(rembours|cadeau|cotisation|dette|rendre|promis|tontine|(^|\s)don(\s|$))/i;
/** Là où la phrase ne peut pas être interrogée (listes, lots) : ce qu'on prévoit pour soi est un besoin, ce qu'on doit ou a promis un engagement. */
export const rangementPonctuel=(libelle:string):ChoixRangement=>ENGAGEMENT.test(libelle)?'engagement':'besoin';
const vide=(erreur:string,nom='',pastille?:string):Classement=>({nom,erreur,pastille,echeances:[],limite:false,recurrent:false});
const jourDe=(d:string,ref:string)=>d===ref?'Aujourd’hui':d===P.plusJours(ref,1)?'Demain':P.dateCourte(d,ref);

export function classerPhrase(texte:string,aujourdhui:string,options:{choix?:ChoixRangement;categorie?:string;dateDefaut?:string;montant?:number}={}):Classement{
 let r=lirePhrase(texte,aujourdhui),montant=r.montant??r.lignes[0]?.m??options.montant;
 const manque=!montant;
 // Sans montant, on garde tout le reste (nom, dates) et on ne demande que lui.
 if(manque)r=lirePhrase(texte+' 1',aujourdhui);
 if(!r.nom)return vide('Il me faut au moins un nom.');
 if(r.erreur)return vide(r.erreur,r.nom);
 const m=montant||1,date=r.date||r.dates?.[0]||r.debut||options.dateDefaut||aujourdhui,annuel=!!r.annuel;
 let freq=r.freq||(r.lignes.length||r.excl.length?'jours':null);
 let debut=r.periode?.debut||r.debut||undefined,fin=r.periode?.fin||r.fin||undefined;
 if(r.fois){const d=new Date((debut||aujourdhui)+'T12:00:00Z');if(freq==='mois')d.setUTCMonth(d.getUTCMonth()+r.fois);else d.setUTCDate(d.getUTCDate()+7*r.fois);d.setUTCDate(d.getUTCDate()-1);fin=d.toISOString().slice(0,10);}
 const recurrent=annuel||!!freq&&!fin;
 const limite=!recurrent&&!!fin;
 if(!recurrent&&!limite&&r.debut&&!r.date)return vide('À quel rythme ? Tous les jours, chaque semaine ou chaque mois.',r.nom,'Dès '+jourDe(r.debut,aujourdhui).toLowerCase());
 const unique=!recurrent&&!limite;
 if(annuel&&!fin&&!r.date&&!r.q)return vide('Quel mois ou quelle date, chaque année ?',r.nom);
 const depart=debut||(unique||annuel?date:aujourdhui);
 if(!annuel&&depart<aujourdhui)return vide('Cette date est passée : pour un mouvement déjà fait, utilisez Saisir.',r.nom);
 if(fin&&fin<depart)return vide('La fin est avant le début.',r.nom);
 const type:Exclude<P.TypeRythme,'autre'>=freq==='mois'?'mois':freq==='semaine'?'semaine':unique?'une':'jours';
 const jours=freq==='weekend'?[6,0]:freq==='jours'&&r.jours?r.jours:P.TOUS_LES_JOURS;
 const base={jour:r.q||Number((debut||date).slice(8)),date};
 const lignes=r.lignes.length?r.lignes.map(l=>({...base,montant:l.m,jours:l.j})):[{...base,montant:m,jours:type==='semaine'?[new Date((debut||date)+'T12:00:00').getDay()]:jours.filter(j=>!r.excl.includes(j))}];
 const categorie=options.categorie||r.categorie||r.nom.split(' ')[0];
 // Une règle annuelle se répète dans sa saison : la période écrite, ou le seul jour donné.
 const saison=annuel?{debut:(r.periode?.debut||r.debut||date).slice(5),fin:(fin||date).slice(5)}:undefined;
 const gabarit:Charge={id:'',libelle:r.nom,categorie,montant:m,type:'Fixe',periode:'Ponctuel',dateEffet:annuel?aujourdhui:depart,...(limite?{dateFin:fin}:{}),...(saison?{saison}:{})};
 const fait=P.avecLignes(gabarit,annuel&&type==='une'?'jours':type,lignes,aujourdhui);
 const echeances:{date:string;montant:number}[]=[];
 if(limite)for(let d=depart,n=0;d<=fin!&&n<800;d=P.plusJours(d,1),n++){const jour=new Date(d+'T12:00:00');if(chargeEstApplicableLeJour(fait,jour)){const v=getMontantChargePourDate(fait,jour);if(v>0)echeances.push({date:d,montant:v});}}
 if(unique)for(const d of r.dates||[date])echeances.push({date:d,montant:m});
 if(limite&&!echeances.length)return vide('Aucun jour ne correspond dans cette période.',r.nom);
 const pastille=annuel?'Chaque année · '+P.dateCourte(depart,aujourdhui)+(fin?' au '+P.dateCourte(fin,aujourdhui):'')
  :unique?jourDe(date,aujourdhui)
  :'Dès '+jourDe(depart,aujourdhui).toLowerCase()+(fin?' · jusqu’au '+P.dateCourte(fin,aujourdhui):'');
 const mots=BESOIN.test(texte)?'besoin':ENGAGEMENT.test(texte)?'engagement':undefined;
 // Un besoin a une seule date : une dépense étalée reste un engagement.
 const rangement:Rangement=recurrent?'habitude':limite&&echeances.length>1?'engagement':options.choix||mots||(limite?'engagement':'a_choisir');
 if(manque)return{...vide('Quel montant ?',r.nom,pastille),rangement,categorie,limite,recurrent};
 const total=echeances.reduce((n,e)=>n+e.montant,0);
 const titre={habitude:'Habitude',engagement:'Engagement',besoin:'Besoin',a_choisir:'Engagement ou besoin ?'}[rangement];
 const detail=recurrent?f(m):limite?f(total)+(echeances.length>1?' en '+echeances.length+' fois':''):f(m);
 const {id:_,...charge}=fait;
 return{sansDate:!r.date&&!r.dates&&!r.debut&&!r.periode&&!r.q,rangement,nom:r.nom,montant:m,categorie,pastille,resume:titre+' · '+r.nom+' · '+detail,echeances,limite,recurrent,...(recurrent?{charge}:{})};
}

export interface Ecritures{addCharge:(c:Omit<Charge,'id'>)=>void;addEngagement:(e:Omit<Engagement,'id'>)=>void;addBesoin:(b:Omit<Besoin,'id'>)=>void}
/** Enregistre au bon endroit. Rien n'est deviné : sans choix entre engagement et besoin, on le demande. */
/** `sansDate` : depuis une rubrique, une ligne écrite sans date le reste. */
export function enregistrerClassement(c:Classement,store:Ecritures,options:{gardeSansDate?:boolean;unParDate?:boolean}={}):void{
 if(c.erreur)throw Error(c.erreur);
 if(c.rangement==='a_choisir')throw Error('Choisissez « Engagement » ou « Besoin ».');
 if(c.rangement==='habitude'){store.addCharge(c.charge!);return;}
 const categorie=c.categorie;
 // Un mini-projet n'a pas d'échéancier : une ligne par date.
 if(options.unParDate&&c.echeances.length>1){for(const e of c.echeances)store.addEngagement({libelle:c.nom,categorie,montant:e.montant,echelonne:false,datePrevueRemb:e.date});return;}
 const nonDate=!!options.gardeSansDate&&!!c.sansDate,[premiere]=c.echeances,total=c.echeances.reduce((n,e)=>n+e.montant,0);
 if(c.rangement==='besoin'){store.addBesoin({libelle:c.nom,categorie,montant:total,...(nonDate?{}:{datePrevue:premiere.date})});return;}
 store.addEngagement(c.echeances.length>1
  ?{libelle:c.nom,categorie,montant:total,echelonne:true,echeances:c.echeances.map((e,i)=>({id:'ech-'+Date.now().toString(36)+'-'+i,date:e.date,montant:e.montant}))}
  :{libelle:c.nom,categorie,montant:total,echelonne:false,...(nonDate?{}:{datePrevueRemb:premiere.date})});
}

const JOURS_SEMAINE=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const REVIENT=/(chaque|tous les|toutes les|par (jour|semaine|mois|an)|hebdo|quotidien|mensuel|\b(dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi)s\b|jusqu|\bdu\b|\bau\b|à partir|dès|sauf)/i;
/** Saisie du Plan : « lundi et mardi », sans « chaque », désigne les deux prochains jours, pas une habitude. */
export function classerJoursNommes(texte:string,aujourdhui:string,options:{choix?:ChoixRangement;categorie?:string}={}):Classement|undefined{
 const trouves=texte.match(/\b(dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi)\b/gi);
 if(!trouves||REVIENT.test(texte))return undefined;
 const reste=texte.replace(/\b(dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi)\b(\s+prochain)?/gi,' ').replace(/(\s+(et|le|les|,))+\s*$/i,'').replace(/\s+(et|le)\s+(?=(et|le|,|$))/gi,' ').replace(/[\s,]+$/,'').replace(/\s+/g,' ').trim();
 const base=classerPhrase(reste,aujourdhui,{categorie:options.categorie,choix:options.choix||'besoin'});
 if(!base.montant||!base.nom||base.recurrent)return base;
 const depart=new Date(aujourdhui+'T12:00:00').getDay();
 const dates=[...new Set(trouves.map(j=>P.plusJours(aujourdhui,(JOURS_SEMAINE.indexOf(j.toLowerCase())-depart+7)%7)))].sort();
 const mots=BESOIN.test(texte)?'besoin':ENGAGEMENT.test(texte)?'engagement':undefined;
 // Un besoin a une seule date : plusieurs jours font un engagement.
 return{...base,erreur:undefined,charge:undefined,sansDate:false,limite:false,recurrent:false,rangement:dates.length>1?'engagement':options.choix||mots||'a_choisir',pastille:dates.map(d=>P.dateCourte(d,aujourdhui)).join(', '),echeances:dates.map(date=>({date,montant:base.montant!}))};
}
