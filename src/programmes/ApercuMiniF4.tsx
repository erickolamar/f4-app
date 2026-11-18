import React from 'react';
import {View,Text,ScrollView} from 'react-native';
import Modal from '../jyo/FinancialModal';
import {useAppStore} from '../store/useAppStore';
import {formatMontant} from '../utils/finance';
import {diagnosticProgramme} from './projection';
import {montantAffecteSource} from './liaison';
import {Action,Mesure,u} from './ui';
export default function ApercuMiniF4({id,onClose,onOuvrir}:{id?:string;onClose:()=>void;onOuvrir:(id:string)=>void}) {
 const root=useAppStore(),p=root.programmes.items.find(p=>p.id===id),d=p?diagnosticProgramme(root.programmes,p,root.soldeActuel,undefined,root):null;
 return <Modal visible={!!p} transparent animationType="slide" onRequestClose={onClose}><View style={{padding:20,gap:16}}>{p&&d&&<ScrollView contentContainerStyle={{gap:16}}><Text style={u.petit}>{p.source?'LIÉ À MON F4':'INDÉPENDANT'}</Text><Text style={u.titre}>{p.titre}</Text><Text style={u.texte}>{d.verdict}</Text><View style={u.wrap}><Mesure label="Disponible dans le projet" valeur={formatMontant(d.fonds)}/><Mesure label="Dépenses réalisées" valeur={formatMontant(d.depense)}/><Mesure label="Enveloppe" valeur={formatMontant(p.budget)}/><Mesure label="ISF" valeur={d.isf===null?'À financer':d.isf.toFixed(1)+' %'}/></View>{p.source&&<Text style={u.meta}>{formatMontant(montantAffecteSource(root.programmes,p))} affectés depuis la ligne F4. Les dépenses internes ne débitent pas une seconde fois votre solde personnel.</Text>}{d.dateRisque&&<Text style={u.meta}>Difficulté prévue : {d.dateRisque}</Text>}<Action label="Ouvrir la Mini-F4" onPress={()=>onOuvrir(p.id)}/><Action secondaire label="Revenir à mon F4" onPress={onClose}/></ScrollView>}</View></Modal>;
}
