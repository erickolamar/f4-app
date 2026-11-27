import type {AppStore,Engagement} from '../store/useAppStore';
import {dateValide,jourISO,occurrencesProgramme} from '../programmes/finance';
export function rappelsEmprunts(root:AppStore,contexte='personnel',reference=jourISO()){
 const mini=root.programmes.items.find(p=>p.id===contexte);
 const engagements:Engagement[]=contexte==='personnel'?root.engagements:root.programmes.lignes.filter(l=>l.programmeId===contexte&&l.rubrique==='engagement'&&!l.annulee).map(l=>l.configuration as Engagement).filter(Boolean);
 const occurrences=mini?occurrencesProgramme(root.programmes,mini):[];
 return engagements.filter(e=>e.financementEntreeId&&e.datePrevueRemb).map(e=>{
  const reste=mini?occurrences.filter(o=>o.ligne.id===e.id).reduce((n,o)=>n+o.reste,0):e.echelonne?(e.echeances||[]).filter(x=>!x.payee).reduce((n,x)=>n+x.montant,0):e.montant;
  return {id:e.id,libelle:e.libelle,preteur:e.preteur,reste,remboursementISO:e.datePrevueRemb!,alerteISO:e.dateAlerte,actif:root.preferencesAlertes?.emprunts!==false&&!!e.dateAlerte&&dateValide(e.dateAlerte)&&e.dateAlerte<=reference};
 }).filter(e=>e.reste>0).sort((a,b)=>(a.alerteISO||a.remboursementISO).localeCompare(b.alerteISO||b.remboursementISO));
}
