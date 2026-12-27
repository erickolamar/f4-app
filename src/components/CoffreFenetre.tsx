import React,{useState} from 'react';
import {Text,View} from 'react-native';
import PleinEcran from './coffre/PleinEcran';
import {useAppStore} from '../store/useAppStore';
import PorteCoffre from './coffre/PorteCoffre';
import FeuilleGuidee from './FeuilleGuidee';
import {ActionCorrection,OptionCorrection} from './ModaleCorrection';
import {Champ,Message,u} from '../programmes/ui';
import {formatMontant} from '../utils/finance';
import {montantLisible} from '../domain/montants';
import {disponibleEpargneCompte} from '../domain/ressourcesCorrection';
import {compteursCoffre,montantCoffre,protegeSur,soldeLibre} from '../domain/coffre';
import {jourISO} from '../programmes/finance';
import type {CommandeCompte} from '../domain/comptes';

const uid=()=>'coffre-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export default function CoffreFenetre({coffreId,onClose}:{coffreId:string;onClose:()=>void}){
 const s=useAppStore(),b=s.comptabilite,c=b?.coffres?.find(c=>c.id===coffreId&&!c.archive);
 const [vue,setVue]=useState<'alimenter'|'retirer'|'archiver'>(),[compteId,setCompteId]=useState(''),[montant,setMontant]=useState(''),[erreur,setErreur]=useState('');
 if(!b||!c)return null;
 const nom=(id?:string)=>b.comptes.find(a=>a.id===id)?.nom||'Compte';
 const k=compteursCoffre(c,jourISO()),total=montantCoffre(c);
 // Un compte qui ne couvre plus ce qu'il protège : F4 le signale sans inventer de mouvement.
 const manque=c.affectations.map(a=>b.comptes.find(x=>x.id===a.compteId)!).filter(a=>protegeSur(b,a.id)>a.solde);
 const libre=(id:string)=>{const a=b.comptes.find(a=>a.id===id)!;return a.nature==='epargne'?disponibleEpargneCompte(s,id):Math.max(0,soldeLibre(b,a));};
 const choix=vue==='alimenter'?b.comptes.filter(a=>!a.aAutrui&&libre(a.id)>0).map(a=>({id:a.id,nom:a.nom,max:libre(a.id)})):c.affectations.map(a=>({id:a.compteId,nom:nom(a.compteId),max:a.montant}));
 const ouvrir=(v:'alimenter'|'retirer')=>{setVue(v);setCompteId('');setMontant('');setErreur('');};
 const fermer=()=>{setVue(undefined);setErreur('');};
 const executer=(commande:CommandeCompte)=>{try{s.executerCompte(commande);fermer();}catch(e){setErreur((e as Error).message);}};
 const choisi=choix.find(x=>x.id===compteId)||(choix.length===1?choix[0]:undefined);
 const valider=()=>{if(!choisi){setErreur('Choisissez un compte.');return;}executer({id:uid(),type:vue==='alimenter'?'coffre_alimenter':'coffre_retirer',coffreId,compteId:choisi.id,montant:Number(montant.replace(/\s/g,'').replace(',','.'))});};
 const jour=(d:string)=>new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
 return <PleinEcran onClose={onClose} porte={
   <PorteCoffre nom={c.nom} modele={c.modele} montant={montantLisible(total)} montantBrut={total} vide={!total}
    preservation={k.preservation} record={k.record} niveau={'NIVEAU '+k.niveau.toUpperCase()+(k.suivant?' · '+k.suivant.nom+' dans '+k.suivant.dans+(k.suivant.dans>1?' jours':' jour'):'')}
    alerte={manque.length?'À régulariser : '+manque.map(a=>a.nom+' ne couvre plus '+formatMontant(protegeSur(b,a.id)-a.solde)).join(' · '):undefined}
    emplacements={c.affectations.map(a=>({nom:nom(a.compteId),montant:montantLisible(a.montant)}))}
    carnet={[...c.mouvements].reverse().map(m=>({libelle:jour(m.dateISO)+' · '+(m.type==='creation'?'Création':m.type==='depot'?'Dépôt':'Retrait')+(m.compteId?' · '+nom(m.compteId):''),valeur:(m.type==='depot'?'+ ':m.type==='retrait'?'− ':'')+montantLisible(m.montant)}))}
    onModele={modele=>executer({id:uid(),type:'coffre_modele',coffreId,modele})} onQuitter={onClose} onAlimenter={()=>ouvrir('alimenter')} onRetirer={()=>ouvrir('retirer')} onArchiver={()=>{setVue('archiver');setErreur('');}}/>}>
  {vue==='archiver'?<FeuilleGuidee visible titre="Archiver ce coffre ?" icone="finances" valeur="" explication="Il disparaît de vos coffres. Ses mouvements restent dans votre historique." onClose={fermer} contenuApres={erreur?<Message erreur texte={erreur}/>:null} pied={<ActionCorrection label="Archiver" icone="valider" onPress={()=>{try{s.executerCompte({id:uid(),type:'coffre_archiver',coffreId});onClose();}catch(e){setErreur((e as Error).message);}}}/>}/>
  :vue?<FeuilleGuidee visible titre={vue==='alimenter'?'Mettre au coffre':'Retirer du coffre'} icone="finances" valeur="" explication="" onClose={fermer} cleContenu={vue} contenuApres={<View style={{gap:14}}>
    {erreur?<Message erreur texte={erreur}/>:null}
    <Champ label="Montant" value={montant} onChange={setMontant} clavier="decimal-pad"/>
    <Text style={u.meta}>{vue==='alimenter'?'Depuis quel compte ? L’argent y reste, mais il sort de votre disponible.':'De quel compte ? La somme redevient disponible.'}</Text>
    {choix.map(x=><OptionCorrection key={x.id} label={x.nom} detail={(choisi?.id===x.id?'Choisi · ':'')+formatMontant(x.max)} icone="finances" onPress={()=>setCompteId(x.id)}/>)}
    {!choix.length?<Text style={u.texte}>Aucun compte n’a d’argent libre.</Text>:<ActionCorrection label={vue==='alimenter'?'Mettre au coffre':'Retirer'} icone="valider" onPress={valider}/>}
   </View>}/>:null}
 </PleinEcran>;
}
