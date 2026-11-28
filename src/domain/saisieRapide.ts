import {dateNaturelle,montantNaturel} from './langageSaisie';
import {dateLocale,dateValide,jourISO,arrondi} from '../programmes/finance';

export type NatureSaisie='sortie'|'entree';
/** Le facteur est une donnée du calcul, jamais le numéro du toucher. */
export function montantRaccourci(habituel:number,saisi:number,precedent?:{id:string;facteur:number|null},id=''){
 if(!Number.isFinite(habituel)||habituel<=0)return {montant:saisi,facteur:null};
 const facteur=precedent?.id===id?precedent.facteur===null?1:precedent.facteur+1:saisi>0?null:1;
 return {montant:facteur===null?saisi:arrondi(habituel*facteur),facteur};
}

export function analyserOperation(texte:string,reference=jourISO()){
 let libelle=texte.trim(),dateISO:string|undefined,erreur:string|undefined;
 const original=libelle.toLocaleLowerCase('fr');
 const relatif=libelle.match(/\b(apr[eè]s[- ]demain|demain|hier|aujourd['’]hui)\b/i);
 if(relatif){const n=/apr[eè]s/i.test(relatif[0])?2:/demain/i.test(relatif[0])?1:/hier/i.test(relatif[0])?-1:0;const d=dateLocale(reference);d.setDate(d.getDate()+n);dateISO=jourISO(d);libelle=libelle.replace(relatif[0],' ');}
 const date=libelle.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}(?:\/\d{4})?)\b/);
 if(date){const morceaux=date[0].split('/');dateISO=morceaux.length>1?(morceaux[2]||reference.slice(0,4))+'-'+morceaux[1].padStart(2,'0')+'-'+morceaux[0].padStart(2,'0'):date[0];if(!dateValide(dateISO))erreur='Cette date n’existe pas. Choisissez une date dans le calendrier.';libelle=libelle.replace(date[0],' ');}
 const naturelle=dateNaturelle(libelle,reference);if(naturelle.dateISO||naturelle.erreur){if(dateISO)erreur='Deux dates sont indiquées : choisissez une seule date pour cette opération.';else{dateISO=naturelle.dateISO;erreur=naturelle.erreur;}libelle=naturelle.texte;if(dateNaturelle(libelle,reference).dateISO)erreur='Plusieurs dates : saisissez une opération par date.';}
 const lecture=montantNaturel(libelle),montant=lecture.montant;libelle=lecture.texte;erreur=erreur||lecture.erreur;
 const nature:NatureSaisie|undefined=/\b(payer|pay[eé]|achat|d[eé]pens[eé])\b/.test(original)?'sortie':/\b(salaire|revenu|prime|encaiss[eé]|re[çc]u|recevoir)\b/.test(original)?'entree':undefined;
 const prevue=!!dateISO&&dateValide(dateISO)&&dateISO>reference||/\b(pr[eé]vu|pr[eé]voir|promets|promet|dois|attendu|attendue)\b/.test(original);
 libelle=libelle.replace(/^\s*(?:je\s+)?(?:(?:promets\s+de|dois|vais)\s+)?(?:payer|pay[eé]|recevoir|encaiss[eé])\s*/i,'').replace(/\b(?:le|pour|au)\s*$/i,'').replace(/\s+/g,' ').trim();
 if(!libelle&&montant)libelle=nature==='entree'?'Entrée d’argent':'Dépense';
 return {libelle,montant,dateISO,nature,prevue,erreur,calcul:lecture.calcul,regularisation:!!dateISO&&dateISO<reference};
}
