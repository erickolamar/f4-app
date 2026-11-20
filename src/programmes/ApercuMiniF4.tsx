import React,{useState} from 'react';
import {View,Text} from 'react-native';
import FicheInfo from '../components/FicheInfo';
import {LienFiche} from '../components/NavigationFiche';
import {useAppStore} from '../store/useAppStore';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {diagnosticProgramme} from './projection';
import {montantAffecteSource} from './liaison';
import {Action,u} from './ui';
export default function ApercuMiniF4({id,onClose,onOuvrir}:{id?:string;onClose:()=>void;onOuvrir:(id:string)=>void}){
 const root=useAppStore(),p=root.programmes.items.find(p=>p.id===id),d=p?diagnosticProgramme(root.programmes,p,root.soldeActuel,undefined,root):null,[details,setDetails]=useState(false);
 return <FicheInfo visible={!!p} titre={p?.titre||'Mini F4'} valeur={d?formatMontant(d.fonds):''} unite="" explication="Disponible dans le projet" onClose={()=>{setDetails(false);onClose();}} contenuAvant={p?<Text style={u.meta}>{p.source?'Lié à mon F4':'Indépendant'} · jusqu’au {formaterDate(p.finISO)}</Text>:undefined} contenuApres={p&&d?<View style={{gap:16}}><Text style={u.section}>{d.verdict}</Text>{d.dateRisque?<Text style={u.texte}>Difficulté prévue le {formaterDate(d.dateRisque)}</Text>:null}<Action label="Ouvrir la Mini-F4" onPress={()=>{setDetails(false);onOuvrir(p.id);}}/><LienFiche label="Comprendre le budget et la sécurité du projet" onPress={()=>setDetails(!details)}/>{details?<><LienFiche label="Dépenses réalisées" detail={formatMontant(d.depense)} onPress={()=>onOuvrir(p.id)}/><LienFiche label="Enveloppe" detail={formatMontant(p.budget)} onPress={()=>onOuvrir(p.id)}/><LienFiche label="ISF du projet" detail={d.isf===null?'Non calculable':d.isf.toFixed(1)+' %'} onPress={()=>onOuvrir(p.id)}/>{p.source?<Text style={u.texte}>{formatMontant(montantAffecteSource(root.programmes,p))} affectés depuis la ligne F4. Les dépenses du projet ne débitent pas une seconde fois le solde personnel.</Text>:null}</>:null}<LienFiche label="Revenir à mon F4" onPress={onClose}/></View>:undefined}/>;
}
