import React,{useRef,useState} from 'react';
import {Platform,StyleSheet,View,type GestureResponderEvent} from 'react-native';
import {Colors} from '../constants/theme';
/** Curseur simple, tactile et clavier. Il ne modifie que l’affichage de l’écran appelant. */
export default function CurseurF4({valeur,min=0,max,pas=1,label,texte,onChange}:{valeur:number;min?:number;max:number;pas?:number;label:string;texte:string;onChange:(n:number)=>void}){
 const [largeur,setLargeur]=useState(0),depart=useRef(0),borner=(n:number)=>Math.max(min,Math.min(max,Math.round((n-min)/pas)*pas+min)),part=max>min?(Math.max(min,Math.min(max,valeur))-min)/(max-min):0;
 const depuis=(x:number)=>{if(largeur>28)onChange(borner(min+(x-14)/(largeur-28)*(max-min)));};
 const debut=(e:GestureResponderEvent)=>{depart.current=e.nativeEvent.pageX-e.nativeEvent.locationX;depuis(e.nativeEvent.locationX);};
 const clavier=Platform.OS==='web'?{tabIndex:0,onKeyDown:(e:any)=>{const k=e.nativeEvent?.key||e.key,grand=Math.max(pas,Math.round((max-min)/10/pas)*pas),n=k==='ArrowRight'||k==='ArrowUp'?valeur+pas:k==='ArrowLeft'||k==='ArrowDown'?valeur-pas:k==='PageUp'?valeur+grand:k==='PageDown'?valeur-grand:k==='Home'?min:k==='End'?max:undefined;if(n!==undefined){e.preventDefault();onChange(borner(n));}}}:{};
 return <View testID="f4-curseur" accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{min,max,now:valeur,text:texte}} aria-valuemin={min} aria-valuemax={max} aria-valuenow={valeur} aria-valuetext={texte} accessibilityActions={[{name:'increment'},{name:'decrement'}]} onAccessibilityAction={e=>onChange(borner(valeur+(e.nativeEvent.actionName==='increment'?pas:-pas)))} onLayout={e=>setLargeur(e.nativeEvent.layout.width)} onStartShouldSetResponder={()=>true} onMoveShouldSetResponder={()=>true} onResponderTerminationRequest={()=>false} onResponderGrant={debut} onResponderMove={e=>depuis(e.nativeEvent.pageX-depart.current)} {...clavier as any} style={c.zone}>
  <View pointerEvents="none" style={c.piste}><View style={[c.plein,{width:(part*100)+'%' as any}]}/></View>
  <View pointerEvents="none" style={[c.bouton,{left:largeur>28?part*(largeur-28):0}]}/>
 </View>;
}
const c=StyleSheet.create({zone:{height:48,justifyContent:'center',...(Platform.OS==='web'?{cursor:'pointer',touchAction:'pan-y'} as any:{})},piste:{height:6,marginHorizontal:14,borderRadius:3,backgroundColor:Colors.gray300,overflow:'hidden'},plein:{height:6,backgroundColor:Colors.accent},bouton:{position:'absolute',top:10,width:28,height:28,borderRadius:14,backgroundColor:Colors.accent,borderWidth:3,borderColor:Colors.card}});
