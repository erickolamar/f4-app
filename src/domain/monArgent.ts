import type {AppStore} from '../store/useAppStore';
import {arrondi} from '../programmes/finance';
import {pretsEnCours} from './motifPret';
import {tontinesVisibles,etatTontine} from './fenetresArgent';
import {coffresActifs,montantCoffre,protegeSur,soldeLibre,totalCoffres,manqueCoffres} from './coffre';

export interface LigneArgent {id?:string;nom:string;montant:number;note?:string}
/** Vue d’ensemble en lecture seule : des soldes existants, rien n’est ajouté ni deviné. */
export function monArgent(root:Pick<AppStore,'comptabilite'|'soldeActuel'|'epargne'|'investissements'>&{entrees?:AppStore['entrees'];detailsOperations?:AppStore['detailsOperations']}){
 const comptes=root.comptabilite?.comptes;
 const courants:LigneArgent[]=comptes?comptes.filter(c=>c.nature==='gestion'&&c.inclus).map(c=>({nom:c.nom,montant:soldeLibre(root.comptabilite,c),note:protegeSur(root.comptabilite,c.id)?'hors coffre':undefined})):[{nom:'Solde principal',montant:root.soldeActuel}];
 // Seul le solde que F4 utilise est courant ; tout autre argent à soi est une réserve.
 const reserves:LigneArgent[]=comptes?comptes.filter(c=>!c.aAutrui&&(c.nature==='epargne'||!c.inclus)&&!(c.fenetre?.archive&&!c.solde)).map(c=>({id:c.id,nom:c.nom,montant:soldeLibre(root.comptabilite,c),note:c.nature==='gestion'?'hors solde F4':protegeSur(root.comptabilite,c.id)?'hors coffre':undefined})):root.epargne.solde?[{id:'epargne',nom:'Épargne',montant:root.epargne.solde}]:[];
 const somme=(l:{montant:number}[])=>arrondi(l.reduce((n,x)=>n+x.montant,0)),disponible=somme(courants),epargne=somme(reserves);
 // Une tontine est une épargne bloquée : comptée dans le total, jamais dans le disponible.
 const cotisations=tontinesVisibles(root),enTontine=arrondi(cotisations.reduce((n,i)=>{const e=etatTontine(i);return n+e.bloque+e.garde;},0));
 // Argent prêté : seul un retour certain compte dans « Tout mon argent ».
 const details=Object.values(root.detailsOperations||{});
 const prets=pretsEnCours({entrees:root.entrees||[]}).map(p=>({id:p.entree.id,nom:p.nom,montant:p.reste,recu:p.recu,certain:p.certain,dateISO:p.dateISO,motif:details.find(d=>d.operationId===p.entree.pret!.operationId)?.motif}));
 const aRecuperer=somme(prets),recuperable=somme(prets.filter(p=>p.certain)),incertain=arrondi(aRecuperer-recuperable);
 const coffres=coffresActifs(root.comptabilite),auCoffre=totalCoffres(root.comptabilite),manque=manqueCoffres(root.comptabilite);
 return{coffres:coffres.map(c=>({coffre:c,montant:montantCoffre(c)})),auCoffre,manque,courants,reserves,cotisations,prets,aRecuperer,recuperable,incertain,disponible,epargne,enTontine,total:arrondi(disponible+epargne+recuperable+auCoffre+enTontine),confie:somme((comptes||[]).filter(c=>c.aAutrui).map(c=>({nom:c.nom,montant:c.solde})))};
}
