import React,{useEffect,useState} from 'react';
import {View,Text,Platform,Share} from 'react-native';
import {etatOuverture,suivreOuverture,lireSauvegardeBrute} from '../store/stockageSur';
import {useAppStore} from '../store/useAppStore';
import {Colors} from '../constants/theme';
import {Action,Message,u} from '../programmes/ui';
/** Jamais de réinitialisation automatique, ni d’ouverture sur un faux état vide. */
export default function EcranOuverture(){
 const [etat,setEtat]=useState(etatOuverture),[long,setLong]=useState(false),[info,setInfo]=useState('');
 useEffect(()=>{const stop=suivreOuverture(()=>setEtat(etatOuverture()));const timer=setTimeout(()=>setLong(true),8000);setEtat(etatOuverture());return()=>{stop();clearTimeout(timer);};},[]);
 const exporter=async()=>{try{const brut=await lireSauvegardeBrute();if(Platform.OS==='web'){const url=URL.createObjectURL(new Blob([brut],{type:'application/json'})),lien=document.createElement('a');lien.href=url;lien.download='f4-sauvegarde-brute.json';lien.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}else await Share.share({message:brut});setInfo('Copie brute préparée sans modifier les données.');}catch{setInfo('Le navigateur refuse aussi la lecture pour l’export. Vos données n’ont pas été effacées.');}};
 const reessayer=()=>{setInfo('');setLong(false);Promise.resolve(useAppStore.persist.rehydrate()).catch(()=>setLong(true));};
 return <View testID="f4-ouverture" style={{flex:1,backgroundColor:Colors.canvas,justifyContent:'center',padding:24}}><View style={{width:'100%',maxWidth:440,alignSelf:'center',gap:20}}><Text style={{fontSize:32,color:Colors.accent,fontWeight:'600',textAlign:'center'}}>F4</Text>{etat.statut==='erreur'||long?<><Text style={u.section}>Vos données restent conservées</Text><Text style={u.texte}>{etat.message||'L’ouverture prend plus de temps que prévu. Vous pouvez relancer la lecture sans réinitialiser votre F4.'}</Text>{info?<Message texte={info}/>:null}<Action label="Réessayer l’ouverture" onPress={reessayer}/><Action secondaire label="Exporter une copie brute de mes données" onPress={exporter}/></>:<Text accessibilityLiveRegion="polite" style={[u.meta,{textAlign:'center'}]}>Ouverture de vos données…</Text>}</View></View>;
}
