import React from 'react';
import {Text,View} from 'react-native';
import type {Classement,ChoixRangement} from '../../domain/rangement';
import {Puce,st,or} from './champs';

/** Ce que F4 a compris : la pastille de dates, l'endroit où la ligne ira, et le choix quand il n'est pas évident. */
export default function ApercuRangement({classement:c,choix,onChoix,sansDate}:{classement:Classement;choix?:ChoixRangement;onChoix:(c:ChoixRangement)=>void;sansDate?:boolean}){
 const aChoisir=c.rangement==='engagement'||c.rangement==='besoin'||c.rangement==='a_choisir';
 return <View testID="f4-apercu-rangement" accessibilityLiveRegion="polite">
  {c.pastille&&!sansDate?<View style={[st.rang,{marginTop:6}]}><View style={{borderWidth:1,borderColor:or,borderRadius:14,paddingHorizontal:10,paddingVertical:4}}><Text testID="f4-pastille-date" style={{color:or,fontSize:12,fontWeight:'700'}}>{c.pastille}</Text></View></View>:null}
  {c.erreur?<Text style={[st.note,{color:'#ff8095'}]}>{c.erreur}</Text>:<Text style={st.note}>{c.resume}</Text>}
  {aChoisir&&!c.recurrent&&c.echeances.length<2?<View style={st.rang}>{(['engagement','besoin'] as const).map(r=><Puce key={r} texte={r==='engagement'?'Engagement':'Besoin'} actif={(choix||c.rangement)===r} onPress={()=>onChoix(r)}/>)}</View>:null}
 </View>;
}
