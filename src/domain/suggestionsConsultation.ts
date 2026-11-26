import {calculerEcartsPeriode} from './ecarts';
import {vueAjustement} from './ajustements';
import {jourISO} from '../programmes/finance';
import type {AppStore} from '../store/useAppStore';
import {historiqueSolde} from './historiqueSolde';
export interface SuggestionConsultation {id:string;nature:'charge'|'entree';libelle:string;montant:number;frequence:'Mensuel'|'Tous les jours';dates:string[];raison:string}
/** Une piste issue de faits, jamais une programmation automatique. Le rythme reste à confirmer. */
export function suggestionsConsultation(root:AppStore,contexte='personnel'):SuggestionConsultation[]{
 const cash=historiqueSolde(root,contexte),vue=vueAjustement(root,contexte),dates=[...vue.validations.map(v=>v.date),...vue.imprevus.map(i=>i.date)].sort(),ecarts=calculerEcartsPeriode(vue,dates[0]||jourISO(),dates.slice(-1)[0]||jourISO());
 const mouvements=[...cash.filter(m=>m.nature==='entree'),...ecarts.observations.filter(o=>o.statut==='hors_plan'&&(contexte!=='personnel'||!o.programmeId)).map(o=>({libelle:o.libelle,dateISO:o.dateISO,montant:-o.montant,nature:'imprevu' as const}))],groupes=new Map<string,typeof mouvements>();
 for(const m of mouvements){if(m.montant===0||!['imprevu','entree'].includes(m.nature))continue;const nom=m.libelle.trim().toLocaleLowerCase();if(/annulation|correction|modification/i.test(nom))continue;const cle=m.nature+'|'+nom;groupes.set(cle,[...(groupes.get(cle)||[]),m]);}
 const out:SuggestionConsultation[]=[];
 for(const [id,ms]of groupes){const dates=[...new Set(ms.map(m=>m.dateISO))].sort();if(dates.length<2)continue;const nature=ms[0].nature==='entree'?'entree':'charge',liste=nature==='entree'?root.entrees:root.charges;if(liste.some(c=>c.libelle.trim().toLocaleLowerCase()===ms[0].libelle.trim().toLocaleLowerCase()&&(c.periode==='Mensuel'||c.periode==='Tous les jours'||c.periode==='Lun-Ven'||c.periode==='Sam-Dim')))continue;
  const intervalles=dates.slice(1).map((d,i)=>(Date.parse(d)-Date.parse(dates[i]))/86400000).sort((a,b)=>a-b),mediane=intervalles[Math.floor(intervalles.length/2)];if(mediane>45)continue;
  out.push({id,nature,libelle:ms[0].libelle,montant:Math.abs(ms[0].montant),frequence:mediane<=3?'Tous les jours':'Mensuel',dates,raison:dates.length+' dates enregistrées · rythme à confirmer'});
 }
 return out;
}
