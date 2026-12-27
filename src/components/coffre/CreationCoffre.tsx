// Version d'application native : mêmes choix essentiels, sans le décor animé (réservé au web).
import React,{useState} from 'react';
import {ScrollView,Text,TextInput,TouchableOpacity} from 'react-native';
import {Colors} from '../../constants/theme';
import {lireObjectif,type ModeleCoffre} from '../../domain/coffre';
import type {CreationProps} from './creationTypes';
export default function CreationCoffre(p:CreationProps){
 const [nom,setNom]=useState(p.nom),[modele,setModele]=useState<ModeleCoffre>('royal'),[objectif,setObjectif]=useState(''),[montant,setMontant]=useState(''),[source,setSource]=useState(p.sources[0]?.id),[erreur,setErreur]=useState('');
 const bouton=(label:string,onPress:()=>void)=><TouchableOpacity key={label} accessibilityRole="button" onPress={onPress} style={{minHeight:52,borderWidth:1,borderColor:Colors.gray200,borderRadius:15,alignItems:'center',justifyContent:'center',marginTop:8}}><Text style={{color:Colors.ink,fontWeight:'600'}}>{label}</Text></TouchableOpacity>;
 const champ=(label:string,v:string,change:(t:string)=>void)=><TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={Colors.inkMuted} value={v} onChangeText={change} style={{minHeight:52,borderWidth:1,borderColor:Colors.gray200,borderRadius:15,color:Colors.ink,paddingHorizontal:14,marginTop:8}}/>;
 return <ScrollView style={{backgroundColor:Colors.canvas}} contentContainerStyle={{padding:22,paddingTop:60}}>
  {champ('Nom du coffre',nom,setNom)}{bouton('Porte : '+(modele==='royal'?'Royal':'Titan'),()=>setModele(modele==='royal'?'titan':'royal'))}
  {champ('Objectif (facultatif)',objectif,setObjectif)}{champ('Montant à mettre au coffre (facultatif)',montant,setMontant)}
  {montant.trim()?p.sources.map(x=>bouton((source===x.id?'✓ ':'')+x.nom,()=>setSource(x.id))):null}
  {erreur?<Text style={{color:Colors.negative,marginTop:8}}>{erreur}</Text>:null}
  {bouton('Créer ce coffre',()=>setErreur(p.onCreer({nom,modele,ouverture:'sans',objectif:lireObjectif(objectif),compteId:montant.trim()?source:undefined,montant:Number(montant.replace(/\s/g,'').replace(',','.'))||0})||''))}
  {bouton('Retour',p.onRetour)}
 </ScrollView>;
}
