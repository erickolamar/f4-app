import {soldeLibre} from '../domain/coffre';
import React,{useState} from 'react';
import {Text,View} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {disponibleEpargneCompte} from '../domain/ressourcesCorrection';
import {formatMontant} from '../utils/finance';
import {Action,Champ,Message,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import FeuilleSuivi from './FeuilleSuivi';
import {jourISO} from '../programmes/finance';

const uid=(t:string)=>t+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
/** La dépense dépasse le compte : on demande d’où vient le reste, puis elle est enregistrée. */
export default function OrigineArgent({compteId,montant,dateISO,onRegle,onClose}:{compteId:string;montant:number;dateISO:string;onRegle:()=>void;onClose:()=>void}){
 const s=useAppStore(),[vue,setVue]=useState<'choix'|'comptes'|'solde'>('choix'),[vrai,setVrai]=useState(''),[erreur,setErreur]=useState('');
 const compte=s.comptabilite?.comptes.find(c=>c.id===compteId);if(!compte)return null;
 const trou=Math.round((montant-soldeLibre(s.comptabilite,compte))*100)/100;
 const autres=(s.comptabilite?.comptes||[]).filter(c=>c.id!==compteId&&!c.aAutrui&&(c.nature==='epargne'?disponibleEpargneCompte(s,c.id):soldeLibre(s.comptabilite,c))>=trou);
 const faire=(action:()=>void)=>{try{action();onRegle();}catch(e){setErreur((e as Error).message);}};
 const depuis=(de:string)=>faire(()=>useAppStore.getState().executerCompte({id:uid('appoint'),type:'transfert',de,vers:compteId,montant:trou,dateISO,note:'Complément d’une dépense'}));
 const emprunter=()=>faire(()=>{const etat=useAppStore.getState();etat.executerFinanciers([{id:uid('emprunt'),type:'encaisser',libelle:'Emprunt',montant:trou,dateISO,compteId}]);useAppStore.getState().addEngagement({libelle:'Rembourser l’emprunt',montant:trou,categorie:'Emprunt'});});
 const corriger=()=>{const n=Number(vrai.replace(/\s/g,'').replace(',','.'));if(!Number.isFinite(n)||n<montant){setErreur('Pour payer '+formatMontant(montant)+', '+compte.nom+' devait avoir au moins ce montant.');return;}faire(()=>useAppStore.getState().executerCompte({id:uid('solde-corrige'),type:'rapprocher',compteId,solde:n,motif:'Solde corrigé à la saisie',dateISO:jourISO()}));};
 return <FeuilleSuivi titre="D’où vient le reste ?" testID="f4-origine-argent" onClose={onClose} onRetour={vue==='choix'?undefined:()=>{setVue('choix');setErreur('');}}><View style={{gap:10}}>
  <Text style={u.texte}>{compte.nom} n’a que {formatMontant(soldeLibre(s.comptabilite,compte))}. Il manque {formatMontant(trou)}.</Text>
  {erreur?<Message erreur texte={erreur}/>:null}
  {vue==='choix'?<>{autres.length?<LienFiche label="Un autre compte" detail="Transfert, puis dépense" onPress={()=>setVue('comptes')}/>:null}<LienFiche label="Un emprunt" detail="Noté dans les rappels, à rendre" onPress={emprunter}/><LienFiche label="Corriger le solde" detail="Le compte avait plus : à justifier ensuite" onPress={()=>setVue('solde')}/></>
  :vue==='comptes'?autres.map(c=><LienFiche key={c.id} label={c.nom} detail={(c.nature==='epargne'?'Réserve · ':'')+formatMontant(soldeLibre(s.comptabilite,c))} onPress={()=>depuis(c.id)}/>)
  :<><Champ label={'Combien avait '+compte.nom+' ?'} value={vrai} onChange={setVrai} clavier="decimal-pad" onSubmit={corriger}/><Action label="Corriger et enregistrer" onPress={corriger}/></>}
 </View></FeuilleSuivi>;
}
