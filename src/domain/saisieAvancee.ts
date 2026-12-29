import {lireRegleMensuelleTexte} from './reglesSaisie';
import {lireTournure,deplier} from './tournures';
import {prochainJourDuMois} from './datesIntelligentes';
import {analyserOperation,type NatureSaisie} from './saisieRapide';
import type {AssociationSaisie} from './saisieTypes';
import {dateLocale,jourISO} from '../programmes/finance';
const dictionnaire:[RegExp,string][]=[[/\b(banane|pomme|fruit|legume|courses)\b/,'Courses'],[/\b(repas|restaurant|dejeuner|diner|nourriture)\b/,'Repas'],[/\b(transport|taxi|bus|moto|carburant)\b/,'Transport'],[/\b(internet|wifi|recharge|telephone)\b/,'Télécommunications'],[/\b(loyer|logement)\b/,'Logement'],[/\b(vente)\b/,'Vente'],[/\b(salaire|revenu|prime)\b/,'Revenus']];
export const normaliserSaisie=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' ');
export function analyserSaisie(texte:string,reference=jourISO(),associations:AssociationSaisie[]=[]){
 // Raccourcis, rythmes particuliers et repères : la saisie les prévoit, elle ne les enregistre pas comme déjà payés.
 const tour=lireTournure(texte,reference),special=!!(tour.reperes.length||tour.cadence||tour.regle||tour.joursMois||tour.moisExclus.length||tour.autres.length||tour.fois||deplier(texte)!==texte.replace(/\s+/g,' ').trim());
 let brut=(special&&!tour.erreur?tour.texte:texte).trim(),montantPrevu:number|undefined;const partiel=brut.match(/^(.*?)\s*(\d[\d \u00a0\u202f]*?(?:,\d{1,2})?)\s+pay[eé]\s+(\d[\d \u00a0\u202f]*(?:,\d{1,2})?)\s*$/i);
 if(partiel){montantPrevu=Number(partiel[2].replace(/\s|\u00a0|\u202f/g,'').replace(',','.'));brut=partiel[1]+' '+partiel[3];}
 const mensuelle=lireRegleMensuelleTexte(brut);if(mensuelle)brut=mensuelle.texte;
 const repetition=brut.match(/\b(chaque|tous les|toutes les)\s+(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|jour|jours|semaine|semaines|mois)\b/i),frequence=mensuelle?'mois':repetition?repetition[2].toLowerCase():undefined;
 if(repetition)brut=brut.replace(repetition[0],' ');
 const a=analyserOperation(brut,reference),normal=normaliserSaisie(a.libelle),regle=associations.find(r=>normaliserSaisie(r.expression)===normal),categorie=regle?.categorie||(/\bvente\b/.test(normal)?'Vente':undefined)||dictionnaire.find(([re])=>re.test(normal))?.[1];
 const nature:NatureSaisie|undefined=partiel?'sortie':regle?.validee&&regle.nature?regle.nature:a.nature||(/\b(vente|vendu|virement recu|remboursement recu)\b/.test(normal)?'entree':undefined);
 let dateISO=a.dateISO;
 if(mensuelle&&!dateISO)dateISO=mensuelle.regle.type==='jour_classe'?prochainJourDuMois(reference,mensuelle.regle.rang,mensuelle.regle.jour):jourISO(new Date(Number(reference.slice(0,4)),Number(reference.slice(5,7)),0));
 if(frequence&&!dateISO){const d=dateLocale(reference),jours=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'],i=jours.indexOf(frequence);if(i>=0)d.setDate(d.getDate()+(i-d.getDay()+7)%7);dateISO=jourISO(d);}
 if(special)a.libelle=a.libelle.replace(/\s+(et|sauf)$/i,'');
 return{...a,...(special?{prevue:true,erreur:undefined}:{}),regleMensuelle:special?undefined:mensuelle?.regle,dateISO,nature,categorie,nonClasse:!categorie,frequence:special?undefined:frequence,montantPrevu,intention:frequence?'repeter' as const:partiel?'partiel' as const:a.prevue?'prevoir' as const:'enregistrer' as const,prevue:special||a.prevue||!!frequence,propositionApprise:!!regle&&!regle.validee};
}
/** Une carte représente toujours un montant unitaire et un nombre de taps. */
export function montantCarte(unitaire:number,facteur:number){if(!Number.isFinite(unitaire)||unitaire<=0||!Number.isSafeInteger(facteur)||facteur<1)throw Error('Montant de carte invalide.');return Math.round(unitaire*facteur*100)/100;}
export function analyserListe(texte:string,reference=jourISO(),associations:AssociationSaisie[]=[]){return texte.split(/\n|\s\/\s(?=[A-Za-zÀ-ÿ])|;/).map(t=>t.trim()).filter(Boolean).map((texte,i)=>({id:'ligne-'+i,texte,...analyserSaisie(texte,reference,associations)}));}
