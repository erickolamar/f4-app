import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Platform,StyleSheet,Text,TextInput,TouchableOpacity,View,type ViewStyle} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import {IconeCategorie} from './Icone';

type NomIcone=React.ComponentProps<typeof Ionicons>['name'];
/** Une pastille qui s’élargit un peu sur place : ses voisines restent visibles. */
export const ChampDiscret=React.forwardRef<View,{testID:string;label:string;indication:string;icone?:NomIcone;valeur:string;maxLength?:number;fermer:string;onChange:(v:string)=>void;onValider:()=>void;onFermer:()=>void;style?:ViewStyle}>(function ChampDiscret({testID,label,indication,icone,valeur,maxLength,fermer,onChange,onValider,onFermer,style},ref){
 const champ=useRef<TextInput>(null),fin=useRef(onFermer);fin.current=onFermer;
 return <View ref={ref} testID={testID} style={[s.champ,style]}>{icone?<Ionicons name={icone} size={14} color={Colors.accent}/>:null}<TextInput ref={champ} autoFocus accessibilityLabel={label} value={valeur} maxLength={maxLength} onChangeText={onChange} returnKeyType="done" blurOnSubmit={false} onSubmitEditing={onValider} onKeyPress={e=>{if(e.nativeEvent.key==='Escape')onFermer();}} onBlur={()=>{setTimeout(()=>{if(champ.current&&!champ.current.isFocused())fin.current();},120);}} placeholder={indication} placeholderTextColor={Colors.gray400} style={s.saisie}/><TouchableOpacity accessibilityRole="button" accessibilityLabel={fermer} onPress={onFermer} hitSlop={{top:4,bottom:4,right:6}} style={s.croix}><Ionicons name="close" size={16} color={Colors.inkMuted}/></TouchableOpacity></View>;
});
export interface LigneFlottante {cle:string;testID:string;label:string;nom:string;montant?:string;icone?:NomIcone;categorie?:string;onPress:()=>void}
/** Trois lignes au plus, posées par-dessus l’écran : aucun autre élément ne bouge. */
export function ListeFlottante({racine,ancre,auDessus,largeur,lignes,entree,aide}:{racine:React.RefObject<View|null>;ancre:React.RefObject<View|null>;auDessus:boolean;largeur:number;lignes:LigneFlottante[];entree:boolean;aide?:string}){
 const [place,setPlace]=useState<{left:number;top?:number;bottom?:number}>(),[,relire]=useState(0);
 const mesurer=()=>{
  const poser=(x:number,y:number,h:number,rx:number,ry:number,rl:number,rh:number)=>{const left=Math.round(Math.max(12,Math.min(x-rx,rl-largeur-12))),n=auDessus?{left,bottom:Math.round(rh-(y-ry)+6)}:{left,top:Math.round(y-ry+h+6)};setPlace(p=>p&&p.left===n.left&&p.top===n.top&&p.bottom===n.bottom?p:n);};
  const a=ancre.current,r=racine.current;if(!a||!r)return;
  if(Platform.OS==='web'){const p=(a as unknown as HTMLElement).getBoundingClientRect(),q=(r as unknown as HTMLElement).getBoundingClientRect();poser(p.left,p.top,p.height,q.left,q.top,q.width,q.height);}
  else a.measureInWindow((x,y,_l,h)=>r.measureInWindow((rx,ry,rl,rh)=>poser(x,y,h,rx,ry,rl,rh)));
 };
 useLayoutEffect(mesurer);
 // Le clavier et le défilement déplacent le champ : la liste le suit.
 useEffect(()=>{if(Platform.OS!=='web')return;let image=0;const suivre=()=>{cancelAnimationFrame(image);image=requestAnimationFrame(()=>relire(n=>n+1));};document.addEventListener('scroll',suivre,true);window.visualViewport?.addEventListener('resize',suivre);const fin=setTimeout(suivre,350);return()=>{cancelAnimationFrame(image);clearTimeout(fin);document.removeEventListener('scroll',suivre,true);window.visualViewport?.removeEventListener('resize',suivre);};},[]);
 if(!lignes.length&&!aide)return null;
 return <View testID="f4-liste-flottante" style={[s.liste,{width:largeur},place||{opacity:0}]}>{lignes.map((l,i)=>{const or=entree&&!i;return <TouchableOpacity key={l.cle} testID={l.testID} accessibilityRole="button" accessibilityLabel={l.label} onPress={l.onPress} style={[s.ligne,or&&{backgroundColor:Colors.accentSoft}]}>{l.icone?<Ionicons name={l.icone} size={17} color={Colors.accent}/>:<IconeCategorie categorie={l.categorie||l.nom} taille={17}/>}<Text numberOfLines={1} style={s.nom}>{l.nom}</Text>{l.montant?<Text style={s.montant}>{l.montant}</Text>:null}{or?<Ionicons name="return-down-back" size={14} color={Colors.accent}/>:null}</TouchableOpacity>;})}{!lignes.length&&aide?<Text accessibilityLiveRegion="polite" style={s.aide}>{aide}</Text>:null}</View>;
}
const s=StyleSheet.create({
 champ:{minWidth:0,height:44,flexDirection:'row',alignItems:'center',gap:5,paddingLeft:11,borderRadius:22,borderWidth:1.5,borderColor:Colors.accent,backgroundColor:Colors.darkSoft},
 saisie:{flex:1,width:0,minWidth:0,height:40,padding:0,fontSize:16,color:Colors.ink,borderWidth:0,backgroundColor:'transparent',...({outlineStyle:'none'} as object)},croix:{width:28,height:40,alignItems:'center',justifyContent:'center'},
 liste:{position:'absolute',zIndex:20,padding:4,borderRadius:16,borderWidth:1,borderColor:Colors.gray300,backgroundColor:Colors.darkSoft,...({boxShadow:'0 14px 30px #000a'} as object)},
 ligne:{height:42,flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:10,borderRadius:12},nom:{flex:1,minWidth:0,fontSize:14.5,lineHeight:20,color:Colors.ink},montant:{fontSize:12.5,lineHeight:18,color:Colors.inkMuted},aide:{fontSize:13,lineHeight:19,color:Colors.inkMuted,padding:10},
});
