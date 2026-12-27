import React from 'react';
import PleinEcran from './coffre/PleinEcran';
import {useAppStore} from '../store/useAppStore';
import PorteCoffre from './coffre/PorteCoffre';
import {formatMontant} from '../utils/finance';
import {montantLisible} from '../domain/montants';
import {disponibleEpargneCompte} from '../domain/ressourcesCorrection';
import {compteursCoffre,montantCoffre,payeObjectif,protegeSur,soldeLibre} from '../domain/coffre';
import {lienCoffre} from '../domain/partageCoffre';
import {jourISO} from '../programmes/finance';
import type {CommandeCompte} from '../domain/comptes';

const uid=()=>'coffre-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export default function CoffreFenetre({coffreId,onClose}:{coffreId:string;onClose:()=>void}){
 const s=useAppStore(),b=s.comptabilite,c=b?.coffres?.find(c=>c.id===coffreId&&!c.archive);
 if(!b||!c)return null;
 const nom=(id?:string)=>b.comptes.find(a=>a.id===id)?.nom||'Compte';
 const k=compteursCoffre(c,jourISO()),total=montantCoffre(c),niveau='NIVEAU '+k.niveau.toUpperCase()+(k.suivant?' · '+k.suivant.nom+' dans '+k.suivant.dans+(k.suivant.dans>1?' jours':' jour'):'');
 // Un compte qui ne couvre plus ce qu'il protège : F4 le signale sans inventer de mouvement.
 const manque=c.affectations.map(a=>b.comptes.find(x=>x.id===a.compteId)!).filter(a=>protegeSur(b,a.id)>a.solde);
 const libre=(id:string)=>{const a=b.comptes.find(a=>a.id===id)!;return a.nature==='epargne'?disponibleEpargneCompte(s,id):Math.max(0,soldeLibre(b,a));};
 const emplacements=c.affectations.map(a=>({compteId:a.compteId,nom:nom(a.compteId),valeur:a.montant}));
 const liste=(c.liste||[]).map(l=>({id:l.id,libelle:l.libelle,montant:l.montant,paye:!!l.payeLe}));
 const commande=(x:Record<string,unknown>)=>{try{useAppStore.getState().executerCompte({...x,id:uid(),coffreId} as CommandeCompte);return null;}catch(e){return (e as Error).message;}};
 const ouverture=c.ouverture||'points';
 return <PleinEcran onClose={onClose} porte={
   <PorteCoffre nom={c.nom} modele={c.modele} montant={montantLisible(total)} montantBrut={total} vide={!total}
    preservation={k.preservation} record={k.record} niveau={niveau}
    alerte={manque.length?'À régulariser : '+manque.map(a=>a.nom+' ne couvre plus '+formatMontant(protegeSur(b,a.id)-a.solde)).join(' · '):undefined}
    ouverture={ouverture} code={c.code} lieux={c.lieux} objectif={c.objectif} paye={payeObjectif(c)} emplacements={emplacements} liste={liste}
    sources={b.comptes.filter(a=>!a.aAutrui&&libre(a.id)>0).map(a=>({id:a.id,nom:a.nom,max:libre(a.id)}))}
    carnet={[...c.mouvements].reverse().map(m=>({libelle:new Date(m.dateISO.slice(0,10)+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'})+' · '+(m.type==='creation'?'Création':m.type==='depot'?'Dépôt':m.motif?'Pour l’objectif':'Retrait')+(m.compteId?' · '+nom(m.compteId):''),valeur:(m.type==='depot'?'+ ':m.type==='retrait'?'− ':'')+montantLisible(m.montant)}))}
    lien={()=>lienCoffre({nom:c.nom,modele:c.modele,ouverture,code:c.code,lieux:c.lieux,objectif:c.objectif,paye:payeObjectif(c),preservation:k.preservation,niveau,emplacements,liste},window.location.origin)}
    onCommande={commande} onQuitter={onClose}/>}/>;
}
