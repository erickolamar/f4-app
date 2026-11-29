import type {AppStore} from '../store/useAppStore';
import {arrondi,jourISO,montantValide} from '../programmes/finance';
/** Recevoir son tour ne solde pas les cotisations futures. Une réception ne peut être rejouée. */
export function encaisserRetour(root:AppStore,id:string,versEpargne:boolean,now=new Date().toISOString()):Partial<AppStore>{
 if(root.contexteMini||root.contexteRevision)throw Error('Enregistrez ce retour dans votre F4 personnel.');
 const inv=root.investissements.find(i=>i.id===id);if(!inv||!montantValide(inv.retourMontant||0))throw Error('Retour à recevoir introuvable ou montant invalide.');
 if(inv.retourRecu)throw Error('Ce retour a déjà été reçu.');
 const montant=arrondi(inv.retourMontant!),continuer=inv.type==='cotisation'&&(!inv.dateFin||inv.dateFin.slice(0,10)>=jourISO(new Date(now)));
 const investissements=root.investissements.map(i=>i.id===id?{...i,retourRecu:true,statut:continuer?'actif' as const:'termine' as const}:i);
 return{investissements,soldeActuel:arrondi(root.soldeActuel+(versEpargne?0:montant)),epargne:{...root.epargne,solde:arrondi(root.epargne.solde+(versEpargne?montant:0))},journal:[...root.journal,{id:'retour-'+id,dateHeure:now,typeObjet:'investissement',libelle:'Retour reçu · '+inv.libelle,ancienneValeur:inv,nouvelleValeur:{...investissements.find(i=>i.id===id)!,versEpargne,montantRecu:montant,dateISO:jourISO(new Date(now))},differenceEstimee:versEpargne?0:montant,commentaire:continuer?'Le retour est reçu ; les cotisations restant prévues continuent.':'Retour effectivement reçu.'}]};
}
