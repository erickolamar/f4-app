import type {AppStore} from '../store/useAppStore';
import {arrondi,jourISO,montantValide} from '../programmes/finance';
import {synchroniserComptes} from './comptes';
/** Recevoir son tour ne solde pas les cotisations futures. Une réception ne peut être rejouée. */
export function encaisserRetour(root:AppStore,id:string,versEpargne:boolean,now=new Date().toISOString(),compteId?:string):Partial<AppStore>{
 if(root.contexteMini||root.contexteRevision)throw Error('Enregistrez ce retour dans votre F4 personnel.');
 const inv=root.investissements.find(i=>i.id===id);if(!inv||!montantValide(inv.retourMontant||0))throw Error('Retour à recevoir introuvable ou montant invalide.');
 if(inv.retourRecu)throw Error('Ce retour a déjà été reçu.');
 if(!Number.isFinite(new Date(now).getTime()))throw Error('Date réelle de réception invalide.');
 const compte=root.comptabilite?.comptes.find(c=>c.id===(compteId||(versEpargne?root.comptabilite?.epargneDefaut:root.comptabilite?.gestionDefaut)));
 if(compteId&&!root.comptabilite||root.comptabilite&&(!compte||compte.nature!==(versEpargne?'epargne':'gestion')||!versEpargne&&!compte.inclus))throw Error('Choisissez un compte de réception valide.');
 const montant=arrondi(inv.retourMontant!),continuer=inv.type==='cotisation'&&(!inv.dateFin||inv.dateFin.slice(0,10)>=jourISO(new Date(now)));
 const investissements=root.investissements.map(i=>i.id===id?{...i,retourRecu:true,statut:continuer?'actif' as const:'termine' as const}:i);
 const patch:Partial<AppStore>={investissements,soldeActuel:arrondi(root.soldeActuel+(versEpargne?0:montant)),epargne:{...root.epargne,solde:arrondi(root.epargne.solde+(versEpargne?montant:0))},journal:[...root.journal,{id:'retour-'+id,dateHeure:now,typeObjet:'investissement',libelle:'Retour reçu · '+inv.libelle,ancienneValeur:inv,nouvelleValeur:{...investissements.find(i=>i.id===id)!,versEpargne,montantRecu:montant,compteReceptionId:compte?.id,dateISO:jourISO(new Date(now))},differenceEstimee:versEpargne?0:montant,commentaire:continuer?'Le retour est reçu ; les cotisations restant prévues continuent.':'Retour effectivement reçu.'}]};
 return synchroniserComptes(root,patch,{id:'retour-'+id,now,dateISO:jourISO(new Date(now)),gestionId:versEpargne?undefined:compte?.id,epargneId:versEpargne?compte?.id:undefined});
}
