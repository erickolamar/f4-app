import type {AppStore} from '../store/useAppStore';
import {arrondi} from '../programmes/finance';

export interface LigneArgent {nom:string;montant:number;note?:string}
/** Vue d’ensemble en lecture seule : des soldes existants, rien n’est ajouté ni deviné. */
export function monArgent(root:Pick<AppStore,'comptabilite'|'soldeActuel'|'epargne'|'investissements'>){
 const comptes=root.comptabilite?.comptes;
 const courants:LigneArgent[]=comptes?comptes.filter(c=>c.nature==='gestion'&&c.inclus).map(c=>({nom:c.nom,montant:c.solde})):[{nom:'Solde principal',montant:root.soldeActuel}];
 // Seul le solde que F4 utilise est courant ; tout autre argent à soi est une réserve.
 const reserves:LigneArgent[]=comptes?comptes.filter(c=>!c.aAutrui&&(c.nature==='epargne'||!c.inclus)&&c.solde).map(c=>({nom:c.nom,montant:c.solde,note:c.nature==='gestion'?'hors solde F4':undefined})):root.epargne.solde?[{nom:'Épargne',montant:root.epargne.solde}]:[];
 const somme=(l:LigneArgent[])=>arrondi(l.reduce((n,x)=>n+x.montant,0)),disponible=somme(courants),epargne=somme(reserves);
 // F4 n’enregistre pas encore les versements de tontine : ils ne sont donc comptés nulle part ici.
 const cotisations=root.investissements.filter(i=>i.type==='cotisation'&&!i.retourRecu&&i.statut!=='termine');
 return{courants,reserves,cotisations,disponible,epargne,total:arrondi(disponible+epargne),confie:somme((comptes||[]).filter(c=>c.aAutrui).map(c=>({nom:c.nom,montant:c.solde})))};
}
