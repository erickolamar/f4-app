import type {AppStore} from '../store/useAppStore';
import {enumererEcheances} from './echeances';
import {periodesBudgets} from './budgetsFinanciers';
import type {ReferenceEcheance} from './resultatsTypes';
import type {LigneRapprochement} from './rapprochementComptes';

const net=(t:string)=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
/** Les lignes de la liste deviennent des justificatifs ; une dépense du même nom que le prévu du jour le règle. */
export function lignesJustificatives(root:AppStore,lignes:{id:string;libelle:string;montant:number}[],entrees:boolean,dateISO:string):LigneRapprochement[]{
 if(entrees)return lignes.map(l=>({id:l.id,libelle:l.libelle,montant:l.montant,dateISO,type:'entree'}));
 const prevues:{libelle:string;source:ReferenceEcheance}[]=[
  ...periodesBudgets(root,dateISO,dateISO,dateISO).filter(p=>p.etat.reste>0).map(p=>({libelle:p.configuration.libelle,source:{type:'charge' as const,id:p.configuration.id,dateISO}})),
  ...enumererEcheances(root,dateISO,dateISO,dateISO).filter(e=>e.reste>0&&!e.budget&&e.statut!=='reportee'&&e.statut!=='annulee').map(e=>({libelle:e.libelle,source:e.source}))];
 return lignes.map(l=>{const i=prevues.findIndex(p=>net(p.libelle)===net(l.libelle)),source=i<0?undefined:prevues.splice(i,1)[0].source;return{id:l.id,libelle:l.libelle,montant:l.montant,dateISO,type:'depense',...(source?{source}:{})};});
}
