import type {AppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from './resultats';
import {configurationChargePourDate,referencesPlan} from './echeances';
/** Une obligation garde sa référence. La vue Engagements ne fabrique aucune deuxième dette. */
export function restesDusEcheances(root:AppStore,es:ResultatsFinanciers['plan']['echeances']){const refs=referencesPlan(root);return es.filter(e=>e.verification!=='a_verifier'&&e.source.type!=='engagement'&&e.reste>0&&e.statut!=='reportee'&&(e.paye>0||e.statut==='impayee'&&e.source.type==='charge'&&[configurationChargePourDate(root,e.source.id,e.source.dateISO)].some(c=>c&&(e.verification==='du'||refs.has(e.cle)||c.echelonne||['Mensuel','Ponctuel'].includes(c.periode)))));}
export function engagementsActifs(root:AppStore,r:ResultatsFinanciers){return root.engagements.filter(e=>{const es=r.plan.echeances.filter(x=>x.source.type==='engagement'&&x.source.id===e.id);return es.length?es.some(x=>x.reste>0&&x.statut!=='reportee'):e.echelonne?(e.echeances||[]).some(x=>!x.payee&&x.montant>0):e.montant>0;}).map(e=>{const es=r.plan.echeances.filter(x=>x.source.type==='engagement'&&x.source.id===e.id);return{...e,montant:es.length?es.reduce((n,x)=>n+(x.statut==='reportee'?0:x.reste),0):e.montant};});}
export function besoinsActifs(root:AppStore,r:ResultatsFinanciers){return root.besoins.filter(b=>!b.realise&&b.montant>0).map(b=>{const e=r.plan.echeances.find(x=>x.source.type==='besoin'&&x.source.id===b.id);return e?{...b,montant:e.reste}:b;}).filter(b=>b.montant>0);}

export const restesDusConsultation=(root:AppStore,r:ResultatsFinanciers)=>restesDusEcheances(root,r.plan.echeances);
