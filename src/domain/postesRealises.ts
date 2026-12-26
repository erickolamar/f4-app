import type {AppStore} from '../store/useAppStore';
import {enumererEcheances} from './echeances';
import {periodesBudgets} from './budgetsFinanciers';
import {dateLocale,jourISO,occurrencesProgramme} from '../programmes/finance';

const decaler=(iso:string,n:number)=>{const d=dateLocale(iso);d.setDate(d.getDate()+n);return jourISO(d);};
/** Postes entièrement réalisés : réglés pour ce jour, ou sans plus rien à payer. Lecture seule. */
export function postesRealises(root:AppStore,contexte:string,dateISO:string):(posteId:string)=>boolean{
 const debut=decaler(dateISO,-400),fin=decaler(dateISO,400);
 let lignes:{id:string;dateISO:string;reste:number;paye:number}[];
 if(contexte!=='personnel'){const p=root.programmes.items.find(p=>p.id===contexte);lignes=p?occurrencesProgramme(root.programmes,p,debut,fin).map(o=>({id:o.ligne.id,dateISO:o.dateISO,reste:o.reste,paye:o.paye})):[];}
 else lignes=enumererEcheances(root,debut,fin).filter(e=>!e.budget&&e.statut!=='annulee').map(e=>({id:e.source.id,dateISO:e.dateISO,reste:e.reste,paye:e.paye}));
 const budgets=contexte==='personnel'?periodesBudgets(root,dateISO,dateISO,jourISO()):[];
 return posteId=>{
  const budget=budgets.find(b=>b.configuration.id===posteId);if(budget)return budget.etat.reste<=0;
  const siennes=lignes.filter(l=>l.id===posteId);if(!siennes.length)return false;
  const jour=siennes.filter(l=>l.dateISO===dateISO);
  if(jour.length&&jour.every(l=>l.reste<=0)&&jour.some(l=>l.paye>0))return true;
  return siennes.every(l=>l.reste<=0);
 };
}
