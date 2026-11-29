import {dateLocale,dateValide,jourISO} from '../programmes/finance';
export interface PropositionDate {id:string;label:string;dateISO:string;origine:'calendrier'|'diagnostic'|'entree';sourceId?:string}
/** Une proposition est une date figée à la sélection, jamais une instruction mobile. */
export function prochainJourDuMois(reference:string,rang:number,jour:number):string {
 if(!dateValide(reference)||![1,2,3,4].includes(rang)||jour<0||jour>6)throw Error('Règle de date invalide.');
 const ref=dateLocale(reference);
 for(let mois=0;mois<3;mois++){const d=new Date(ref.getFullYear(),ref.getMonth()+mois,1);d.setDate(1+(jour-d.getDay()+7)%7+7*(rang-1));if(jourISO(d)>=reference)return jourISO(d);}
 throw Error('Date introuvable.');
}
export function proposerDates(reference:string,finISO:string,serie:{iso:string;solde:number}[]=[],entrees:{id:string;dateISO:string;libelle:string}[]=[]):PropositionDate[]{
 if(!dateValide(reference)||!dateValide(finISO)||finISO<reference)return [];
 const ref=dateLocale(reference),finMois=jourISO(new Date(ref.getFullYear(),ref.getMonth()+1,0));
 const p:PropositionDate[]=[{id:'fin-mois',label:'Fin du mois',dateISO:finMois,origine:'calendrier'},...[1,2].map(rang=>({id:'dimanche-'+rang,label:(rang===1?'1er':'2e')+' dimanche du mois',dateISO:prochainJourDuMois(reference,rang,0),origine:'calendrier' as const}))];
 const revenu=entrees.filter(e=>dateValide(e.dateISO)&&e.dateISO>=reference&&e.dateISO<=finISO).sort((a,b)=>a.dateISO.localeCompare(b.dateISO))[0];
 if(revenu)p.push({id:'prochaine-entree',label:'Prochaine entrée · '+revenu.libelle,dateISO:revenu.dateISO,origine:'entree',sourceId:revenu.id});
 const debut=serie.findIndex(j=>j.iso>=reference&&j.solde<0),retour=debut<0?-1:serie.findIndex((j,i)=>i>debut&&j.solde>=0);
 if(retour>0){p.push({id:'fin-difficulte',label:'Dernier jour de la première difficulté',dateISO:serie[retour-1].iso,origine:'diagnostic'});p.push({id:'retour-equilibre',label:'Premier retour à un solde positif ou nul',dateISO:serie[retour].iso,origine:'diagnostic'});}
 return p.filter(d=>d.dateISO>=reference&&d.dateISO<=finISO);
}
