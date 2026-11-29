import type {AppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from './resultats';
import {fluxExplication} from './exploration';
import {arrondi} from '../programmes/finance';
import {configurationChargePourDate} from './echeances';
import {configurationEntreePourDate} from './versionsFinancieres';
/** Répartition des mêmes flux datés, sans créer un second diagnostic global. */
export function projectionComptes(root:AppStore,r:ResultatsFinanciers){
 const b=root.comptabilite;if(!b||root.contexteMini)return [];
 const flux=fluxExplication(root,r);
 const affectations=flux.map(f=>{const s=f.source,liste=f.rubrique==='charge'?root.charges:f.rubrique==='engagement'?root.engagements:f.rubrique==='besoin'?root.besoins:f.rubrique==='entree'?root.entrees:[],candidats=liste.filter(p=>p.libelle===f.libelle);if(!s&&candidats.length>1)return{f,incomplet:true,compteId:undefined};const brut=s?liste.find(p=>p.id===s.id):undefined,poste=brut&&s?.type==='charge'?configurationChargePourDate(root,brut.id,f.dateISO):brut&&s?.type==='entree'?configurationEntreePourDate(root,brut as AppStore['entrees'][number],f.dateISO):brut,propose=poste?.compteDefaut,compte=b.comptes.find(c=>c.id===(propose||b.gestionDefaut)&&c.nature==='gestion'&&c.inclus);return{f,incomplet:!compte,compteId:compte?.id};});
 const incomplet=affectations.some(a=>a.incomplet);
 return b.comptes.filter(c=>c.nature==='gestion'&&c.inclus).map(c=>{
  let solde=c.solde;const operations=affectations.filter(a=>a.compteId===c.id).map(({f})=>{solde=arrondi(solde+(f.sens==='entree'?f.montant:-f.montant));return {...f,solde};});
  return{compteId:c.id,nom:c.nom,soldeInitial:c.solde,soldeFinal:solde,operations,incomplet,premierManque:c.solde<0?r.referenceISO:operations.find(o=>o.solde<0)?.dateISO};
 });
}
