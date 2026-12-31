import {codeDe} from '../domain/codesComptes';
import React from 'react';
import PleinEcran from './coffre/PleinEcran';
import {useAppStore,type AppStore} from '../store/useAppStore';
import PorteCoffre from './coffre/PorteCoffre';
import {formatMontant} from '../utils/finance';
import {montantLisible} from '../domain/montants';
import {disponibleEpargneCompte} from '../domain/ressourcesCorrection';
import {lignesPlanDisponibles,ligneAJour} from '../domain/coffrePlan';
import {avanceLigne,compteursCoffre,executionsListe,montantCoffre,payeObjectif,protegeSur,resteLigne,soldeLibre} from '../domain/coffre';
import {lienCoffre} from '../domain/partageCoffre';
import {jourISO} from '../programmes/finance';
import {appliquerCommandeCompte,type CommandeCompte} from '../domain/comptes';

const uid=()=>'coffre-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export default function CoffreFenetre({coffreId,onClose}:{coffreId:string;onClose:()=>void}){
 const s=useAppStore(),b=s.comptabilite,c=b?.coffres?.find(c=>c.id===coffreId&&!c.archive);
 if(!b||!c)return null;
 const nom=(id?:string)=>b.comptes.find(a=>a.id===id)?.nom||'Compte';
 const k=compteursCoffre(c,jourISO()),total=montantCoffre(c),niveau='NIVEAU '+k.niveau.toUpperCase()+(k.suivant?' · '+k.suivant.nom+' dans '+k.suivant.dans+(k.suivant.dans>1?' jours':' jour'):'');
 // Un compte qui ne couvre plus ce qu'il protège : F4 le signale sans inventer de mouvement.
 const manque=c.affectations.map(a=>b.comptes.find(x=>x.id===a.compteId)!).filter(a=>protegeSur(b,a.id)>a.solde);
 const libre=(id:string)=>{const a=b.comptes.find(a=>a.id===id)!;return a.nature==='epargne'?disponibleEpargneCompte(s,id):Math.max(0,soldeLibre(b,a));};
 const jour=(d:string)=>new Date(d.slice(0,10)+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'}).replace(/^1 /,'1er ');
 // Un mini coffre date de la première somme posée après sa dernière mise à vide.
 const depuisDe=(id:string)=>{let t=0,d:string|undefined;for(const m of c.mouvements){if(m.compteId!==id)continue;if(m.type==='retrait')t-=m.montant;else{if(t<=0)d=m.dateISO;t+=m.montant;}}return d?jour(d):undefined;};
 const emplacements=c.affectations.map(a=>({compteId:a.compteId,nom:nom(a.compteId),valeur:a.montant,depuis:depuisDe(a.compteId),lieu:a.lieu}));
 const liste=(c.liste||[]).map(x=>ligneAJour(s,x)).map(l=>({id:l.id,libelle:l.libelle,montant:l.montant,paye:!resteLigne(l),reste:resteLigne(l),nature:l.nature||'besoin' as const,dateISO:l.dateISO,total:l.source&&l.source.total>l.montant?l.source.total:undefined,avance:avanceLigne(l),
  paiements:(l.paiements||(l.payeLe?[{montant:l.montant,dateISO:l.payeLe}]:[])).map(p=>({montant:p.montant,dateISO:p.dateISO,enCours:'enCours' in p?p.enCours:undefined,mode:'mode' in p?p.mode:undefined}))}));
 const debut=new Date(jourISO()+'T12:00:00');debut.setDate(debut.getDate()-k.preservation);
 const commande=(x:Record<string,unknown>)=>{try{const st=useAppStore.getState();st.executerCompte({...(x.type==='coffre_ligne_payee'&&x.mode==='courant'?{compteId:st.comptabilite?.gestionDefaut}:{}),...x,id:uid(),coffreId} as CommandeCompte);return null;}catch(e){return (e as Error).message;}};
 const ouverture=c.ouverture||'points';
 // Supprimer : le coffre lâche son argent ; ses lignes non payées restent dans le plan et y comptent de nouveau.
 const supprimer=({coffre,compte}:{coffre?:string;compte?:string})=>{
  const posees=c.affectations.map(a=>({...a}));
  // Tout est d’abord essayé à blanc : on ne supprime rien si le transfert demandé ne peut pas suivre.
  const transferts=compte?posees.filter(a=>a.compteId!==compte).map(a=>({type:'transfert' as const,id:uid(),de:a.compteId,vers:compte,montant:a.montant,dateISO:jourISO(),note:'Coffre supprimé'})):[];
  try{let essai=useAppStore.getState() as AppStore;for(const x of [{type:'coffre_supprimer' as const,id:uid(),coffreId,versCoffre:coffre},...transferts])essai={...essai,...appliquerCommandeCompte(essai,x)};}catch(e){return (e as Error).message;}
  const erreur=commande({type:'coffre_supprimer',versCoffre:coffre});if(erreur)return erreur;
  // Vers un compte : le même transfert que partout dans F4, une fois l’argent libéré.
  for(const x of transferts)useAppStore.getState().executerCompte(x);
  return null;
 };
 return <PleinEcran onClose={onClose} porte={
   <PorteCoffre nom={c.nom+' · '+codeDe(useAppStore.getState(),c.id)} modele={c.modele} montant={montantLisible(total)} montantBrut={total} vide={!total}
    creeLe={jour(c.creeLe)+' '+c.creeLe.slice(0,4)} depuis={total?jour(jourISO(debut)):undefined} palier={k.niveau} suivant={k.suivant?k.suivant.nom+' dans '+k.suivant.dans+(k.suivant.dans>1?' jours':' jour'):undefined} executions={executionsListe(c)}
    preservation={k.preservation} record={k.record} niveau={niveau}
    alerte={manque.length?'À régulariser : '+manque.map(a=>a.nom+' ne couvre plus '+formatMontant(protegeSur(b,a.id)-a.solde)).join(' · '):undefined}
    ouverture={ouverture} code={c.code} lieux={c.lieux} objectif={c.objectif} paye={payeObjectif(c)} emplacements={emplacements} liste={liste}
    autresCoffres={b.coffres!.filter(x=>x.id!==c.id&&!x.archive).map(x=>({id:x.id,nom:x.nom}))} comptes={b.comptes.filter(a=>a.nature==='gestion'&&!a.aAutrui).map(a=>({id:a.id,nom:a.nom}))} onSupprimer={supprimer} planDisponible={lignesPlanDisponibles(s)}
    sources={b.comptes.filter(a=>!a.aAutrui&&libre(a.id)>0).map(a=>({id:a.id,nom:a.nom,max:libre(a.id)}))}
    carnet={[...c.mouvements].reverse().map(m=>({libelle:new Date(m.dateISO.slice(0,10)+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'})+' · '+(m.type==='creation'?'Création':m.type==='depot'?'Dépôt':m.motif?'Pour l’objectif':'Retrait')+(m.compteId?' · '+nom(m.compteId):''),valeur:(m.type==='depot'?'+ ':m.type==='retrait'?'− ':'')+montantLisible(m.montant),compteId:m.compteId,execution:c.liste?.some(l=>l.paiements?.some(p=>p.id===m.id&&p.validation))?c.liste.flatMap(l=>l.paiements||[]).find(p=>p.id===m.id)!.validation:undefined}))}
    lien={()=>lienCoffre({nom:c.nom,modele:c.modele,ouverture,code:c.code,lieux:c.lieux,objectif:c.objectif,paye:payeObjectif(c),preservation:k.preservation,niveau,emplacements:emplacements.map(e=>({compteId:e.compteId,nom:e.nom,valeur:e.valeur})),liste:liste.map(l=>({id:l.id,libelle:l.libelle,montant:l.montant,paye:l.paye,reste:l.reste,paiements:l.paiements.map(p=>({montant:p.montant,dateISO:p.dateISO}))}))},window.location.origin)}
    onCommande={commande} onQuitter={onClose}/>}/>;
}
