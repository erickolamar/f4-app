import React,{useState} from 'react';
import {Text,TextInput,TouchableOpacity,View} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import FicheInfo from './FicheInfo';
import {Colors} from '../constants/theme';
import {Action,Message,u} from '../programmes/ui';

/** Dans la fiche d’une dépense : le motif facultatif, et le commentaire s’il y en a un. */
export default function MotifOperation({id,contexte}:{id:string;contexte?:string}){
 const s=useAppStore(),ctx=contexte||s.contexteMini?.id||'personnel',meta=s.detailsOperations?.[ctx+'|'+id];
 const [ouvert,setOuvert]=useState(false),[texte,setTexte]=useState(''),[erreur,setErreur]=useState('');
 const garder=()=>{try{s.sauverDetailsOperation({...(meta||{contexte:ctx,operationId:id,details:[]}),motif:texte.trim()||undefined});setOuvert(false);}catch(e){setErreur((e as Error).message);}};
 return <View style={{gap:8}}>
  <TouchableOpacity testID="f4-fiche-motif" accessibilityRole="button" accessibilityLabel={meta?.motif?'Modifier le motif':'Ajouter un motif'} onPress={()=>{setTexte(meta?.motif||'');setErreur('');setOuvert(true);}} style={ligne}><Text style={u.meta}>Motif</Text><Text numberOfLines={2} style={[valeur,!meta?.motif&&{color:Colors.accent}]}>{meta?.motif||'Ajouter (facultatif)'}</Text></TouchableOpacity>
  {meta?.commentaire?<View testID="f4-fiche-commentaire" style={ligne}><Text style={u.meta}>Commentaire</Text><Text style={valeur}>{meta.commentaire}</Text></View>:null}
  <FicheInfo visible={ouvert} onClose={()=>setOuvert(false)} titre="Motif facultatif" valeur="" unite="" explication="" contenuApres={<View style={{gap:12}}>{erreur?<Message erreur texte={erreur}/>:null}<TextInput accessibilityLabel="Motif de l’opération" multiline value={texte} onChangeText={setTexte} placeholder="Pour quoi ? Si vous le souhaitez…" placeholderTextColor={Colors.inkMuted} style={[u.champ,{minHeight:80,textAlignVertical:'top'}]}/><Action label="Garder le motif" onPress={garder}/></View>}/>
 </View>;
}
const ligne={flexDirection:'row' as const,justifyContent:'space-between' as const,alignItems:'center' as const,gap:12,minHeight:44,borderWidth:1,borderColor:Colors.gray200,borderRadius:13,paddingHorizontal:12,paddingVertical:8};
const valeur={flex:1,textAlign:'right' as const,fontSize:15,color:Colors.ink};
