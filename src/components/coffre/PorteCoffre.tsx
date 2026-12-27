// Version d'application native : mêmes informations, sans la mécanique animée (réservée au web).
import React,{useState} from 'react';
import {ScrollView,Text,TouchableOpacity} from 'react-native';
import {Colors} from '../../constants/theme';
import type {PorteProps} from './types';
export default function PorteCoffre(p:PorteProps){
 const [ouvert,setOuvert]=useState(false);
 const bouton=(label:string,onPress:()=>void)=><TouchableOpacity accessibilityRole="button" onPress={onPress} style={{minHeight:52,borderWidth:1,borderColor:Colors.gray200,borderRadius:15,alignItems:'center',justifyContent:'center',marginTop:8}}><Text style={{color:Colors.ink,fontWeight:'600'}}>{label}</Text></TouchableOpacity>;
 const texte=(t:string,i?:number)=><Text key={i} style={{color:Colors.ink,textAlign:'center',paddingVertical:4}}>{t}</Text>;
 return <ScrollView style={{backgroundColor:Colors.canvas}} contentContainerStyle={{padding:22,paddingTop:60}}>
  {texte(p.nom)}{ouvert?<>{texte(p.montant+' FCFA')}{texte(p.preservation+' j de préservation · '+p.niveau)}{p.alerte?texte(p.alerte):null}
   {p.emplacements.map((x,i)=>texte(x.nom+' · '+x.montant,i))}{p.carnet.map((x,i)=>texte(x.libelle+' · '+x.valeur,i))}
   {bouton('Alimenter',p.onAlimenter)}{p.vide?bouton('Archiver ce coffre vide',p.onArchiver):bouton('Retirer',p.onRetirer)}{bouton('Refermer le coffre',()=>setOuvert(false))}</>:bouton('Ouvrir le coffre',()=>setOuvert(true))}
  {bouton('Retour',p.onQuitter)}
 </ScrollView>;
}
