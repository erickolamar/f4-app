import React,{useState} from 'react';
import {Text,View} from 'react-native';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {rappelsEmprunts} from '../domain/rappelsEmprunts';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {Choix,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import FicheInfo from './FicheInfo';
/** Rappels consultables dans F4 ; aucune notification système n'est promise. */
export default function RappelsEmprunts({onClose}:{onClose:()=>void}){
 const s=useAppStore(),api=useRacineF4(),root=api.getState(),[options,setOptions]=useState(false),[page,setPage]=useState(0),[id,setId]=useState<string>();
 const lignes=rappelsEmprunts(root,s.contexteMini?.id),selection=lignes.find(e=>e.id===id);
 return <FicheInfo visible onClose={onClose} onRetour={options||id?()=>{setOptions(false);setId(undefined);}:undefined} titre={options?'Préférences des rappels':selection?'Remboursement prévu':'Rappels d’emprunt'} valeur="" unite="" explication="" contenuApres={<View style={{gap:12}}>
  {options?<><Choix label="Afficher les rappels d’emprunt dans F4" actif={root.preferencesAlertes?.emprunts!==false} onPress={()=>api.setState(r=>({preferencesAlertes:{...r.preferencesAlertes,emprunts:r.preferencesAlertes?.emprunts===false}}))}/><Text style={u.meta}>Les dates restent enregistrées quand les rappels sont désactivés. Ces rappels apparaissent dans F4 ; ils ne sont pas des notifications système.</Text></>:selection?<><Text style={u.texte}>{selection.preteur||selection.libelle} · {formatMontant(selection.reste)} restant prévus.</Text><Text style={u.texte}>Remboursement : {formaterDate(selection.remboursementISO)}</Text>{selection.alerteISO?<Text style={u.texte}>Rappel prévu : {formaterDate(selection.alerteISO)}</Text>:null}</>:<>{lignes.slice(page*3,page*3+3).map(e=><LienFiche key={e.id} label={e.libelle} detail={formaterDate(e.remboursementISO)+' · '+formatMontant(e.reste)+(e.actif?' · à préparer':'')} onPress={()=>setId(e.id)}/>)}{!lignes.length?<Text style={u.texte}>Aucun remboursement d’emprunt à préparer.</Text>:null}{page>0?<LienFiche label="Rappels précédents" onPress={()=>setPage(n=>n-1)}/>:null}{lignes.length>(page+1)*3?<LienFiche label="Autres rappels" onPress={()=>setPage(n=>n+1)}/>:null}<LienFiche label="Préférences des rappels" onPress={()=>setOptions(true)}/></>}
 </View>}/>;
}
