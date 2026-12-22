import React,{useEffect,useState} from 'react';
import {KeyboardAvoidingView,Platform} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useAppStore} from '../store/useAppStore';
import BibliothequeMiniF4 from './BibliothequeMiniF4';
import EspaceMiniF4 from './EspaceMiniF4';
import {paiementSource,montantAffecteSource} from './liaison';
import type {BrouillonProgramme} from './navigation';
import {u} from './ui';
import ConnectScreen from '../connect/ConnectScreen';
export default function ProgrammesScreen({onClose,initialId,intention,brouillon}:{onClose:()=>void;initialId?:string;intention?:'operation'|'fonds'|'connect';brouillon?:BrouillonProgramme}) {
 const root=useAppStore(),insets=useSafeAreaInsets(),[selection,setSelection]=useState(initialId),[configuration,setConfiguration]=useState(false),[initial,setInitial]=useState(brouillon);
 const [partageDirect,setPartageDirect]=useState<string>();
 const [connect,setConnect]=useState(intention==='connect');
 const p=root.programmes.items.find(p=>p.id===selection);
 useEffect(()=>{if(p?.source&&p.statut!=='termine'&&paiementSource(root,p).montant>montantAffecteSource(root.programmes,p))root.executerProgramme({id:'sync-source-'+p.id+'-'+paiementSource(root,p).montant,programmeId:p.id,type:'synchroniser_source'});},[p,root.reglements,root.validations,root.besoins,root.charges]);
 return <KeyboardAvoidingView nativeID="f4-programmes-frame" behavior={Platform.OS==='ios'?'padding':undefined} style={[u.racine,{paddingTop:insets.top,paddingBottom:insets.bottom}]}>{connect?<ConnectScreen program={partageDirect?root.programmes.items.find(item=>item.id===partageDirect):p} onClose={intention==='connect'?onClose:()=>{setPartageDirect(undefined);setConnect(false)}}/>:p?<EspaceMiniF4 onShare={()=>setConnect(true)} key={p.id} p={p} configuration={configuration} intention={intention==='connect'?undefined:intention} onClose={onClose} onBibliotheque={()=>{setSelection(undefined);setConfiguration(false);setInitial(undefined);}}/>:<BibliothequeMiniF4 onShare={id=>{setPartageDirect(id);setConnect(true)}} onConnect={()=>setConnect(true)} onClose={onClose} initial={initial} onOuvrir={id=>{setSelection(id);setConfiguration(false);}} onCree={id=>{setSelection(id);setConfiguration(true);setInitial(undefined);}}/>}</KeyboardAvoidingView>;
}
