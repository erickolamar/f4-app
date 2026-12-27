/** Ce que voit la personne qui reçoit le lien : chargement F4, présentation, puis la porte. */
import React,{useEffect,useRef,useState} from 'react';
import {Animated,Text,TouchableOpacity,View} from 'react-native';
import Svg,{Defs,LinearGradient,Path,Rect,Stop} from 'react-native-svg';
import {Colors} from '../../constants/theme';
import {lireLienCoffre} from '../../domain/partageCoffre';
import {montantLisible} from '../../domain/montants';
import PorteCoffre from './PorteCoffre';
import {LOGO_4,LOGO_F} from './logoTraces';

/** Le logo F4 choisi : lettres ivoire et or, vague dorée. */
export function LogoApplication({taille}:{taille:number}){
 return <Svg accessibilityLabel="F4" width={taille} height={taille} viewBox="68 -10 1019 1000">
  <Defs><LinearGradient id="f4fond" x1="0" y1="0" x2="0.7" y2="1"><Stop offset="0" stopColor="#1d3a5c"/><Stop offset="1" stopColor="#06182a"/></LinearGradient><LinearGradient id="f4or" x1="0" y1="1" x2="1" y2="0"><Stop offset="0" stopColor="#b4863c"/><Stop offset="0.5" stopColor="#f8d88e"/><Stop offset="1" stopColor="#f1c777"/></LinearGradient></Defs>
  <Rect x={88} y={8} width={979} height={960} rx={250} fill="url(#f4fond)"/>
  <Path d="M408 968C560 895 690 880 820 815C950 748 1030 640 1067 505V718C1067 870 970 968 817 968Z" fill="url(#f4or)"/>
  <Path d="M388 968C550 885 685 870 812 805C942 738 1025 635 1067 492" fill="none" stroke="#f6f5f1" strokeWidth={13}/>
  <Path d={LOGO_F} fill="#f6f5f1" fillRule="evenodd"/><Path d={LOGO_4} fill="url(#f4or)" fillRule="evenodd"/>
 </Svg>;
}
export default function CoffreRecu({hash}:{hash:string}){
 const [coffre]=useState(()=>lireLienCoffre(hash)),[etape,setEtape]=useState<'charge'|'presentation'|'porte'>('charge');
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.timing(a,{toValue:1,duration:2000,useNativeDriver:false}).start();const t=setTimeout(()=>setEtape('presentation'),2200);return()=>clearTimeout(t);},[]);
 const page={flex:1,backgroundColor:Colors.canvas,alignItems:'center' as const,justifyContent:'center' as const,padding:26};
 const texte=(t:string,taille=15,couleur=Colors.ink as string)=><Text style={{color:couleur,fontSize:taille,textAlign:'center',marginTop:12,maxWidth:360}}>{t}</Text>;
 const quitter=()=>{window.location.hash='';window.location.reload();};
 if(etape==='charge')return <View testID="f4-coffre-chargement" style={page}><LogoApplication taille={170}/><View style={{width:150,height:5,borderRadius:5,backgroundColor:Colors.gray200,marginTop:26,overflow:'hidden'}}><Animated.View style={{height:5,backgroundColor:Colors.accent,width:a.interpolate({inputRange:[0,1],outputRange:[0,150]})}}/></View></View>;
 if(!coffre)return <View style={page}><LogoApplication taille={96}/>{texte('Ce lien de coffre n’est pas lisible. Demandez qu’on vous le renvoie.')}</View>;
 if(etape==='presentation')return <View testID="f4-coffre-presentation" style={page}>
  <LogoApplication taille={96}/>
  <Text style={{color:Colors.ink,fontSize:21,fontWeight:'800',textAlign:'center',marginTop:16}}>Un coffre est partagé avec vous</Text>
  {texte('« '+coffre.nom+' »',17,Colors.accent)}
  {coffre.objectif?texte('Objectif : '+montantLisible(coffre.objectif.montant)+(coffre.objectif.libelle?' · '+coffre.objectif.libelle:''),17):null}
  {texte('Un coffre F4, c’est de l’argent mis de côté. Vous pouvez regarder, pas retirer. Il vous faut le code que la personne vous a donné.',13,Colors.inkMuted)}
  <TouchableOpacity accessibilityRole="button" onPress={()=>setEtape('porte')} style={{marginTop:24,minHeight:52,borderRadius:15,backgroundColor:Colors.accent,alignSelf:'stretch',maxWidth:360,alignItems:'center',justifyContent:'center'}}><Text style={{color:Colors.canvas,fontWeight:'800',fontSize:16}}>Continuer</Text></TouchableOpacity>
 </View>;
 const total=coffre.emplacements.reduce((n,e)=>n+e.valeur,0);
 return <View style={{flex:1,backgroundColor:'#041320'}}><PorteCoffre invite nom={coffre.nom} modele={coffre.modele} montant={montantLisible(total)} montantBrut={total} vide={!total} preservation={coffre.preservation} record={coffre.preservation} niveau={coffre.niveau}
  ouverture={coffre.ouverture} code={coffre.code} lieux={coffre.lieux} objectif={coffre.objectif} paye={coffre.paye} emplacements={coffre.emplacements} liste={coffre.liste} sources={[]} carnet={[]} onCommande={()=>'Lecture seule.'} onQuitter={quitter}/></View>;
}
