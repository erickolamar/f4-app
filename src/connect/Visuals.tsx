import React from 'react';
import {Text,TouchableOpacity,View,StyleSheet} from 'react-native';
import Svg,{Circle,Path,Rect} from 'react-native-svg';
import {Ionicons} from '@expo/vector-icons';
import {Colors as C} from '../constants/theme';
import {u} from '../programmes/ui';
import {formatMontant} from '../utils/finance';
type SymbolName=React.ComponentProps<typeof Ionicons>['name'];

export function Glyph({name,size=22,color=C.accent}:{name:SymbolName;size?:number;color?:string}){
 return <Ionicons name={name} size={size} color={color}/>;
}
export function LineButton({icon,title,sub,end,onPress,active=false,ratio}:{icon:SymbolName;title:string;sub?:string;end?:string;onPress:()=>void;active?:boolean;ratio?:number}){
 return <TouchableOpacity accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={[v.row,active&&v.active]}>
  <View style={v.tile}><Glyph name={icon}/></View>
  <View style={{flex:1,gap:2}}>
   <Text style={[v.bold,active&&{color:C.accent}]}>{title}</Text>
   {!!sub&&<Text style={u.meta}>{sub}</Text>}
   {!!end&&<Text style={v.gold}>{end}</Text>}
   {ratio!=null&&<View style={v.track}><View style={{backgroundColor:C.accent,height:5,width:(Math.min(100,ratio*100)+'%') as any}}/></View>}
  </View><Glyph name="chevron-forward" color={C.inkSoft} size={17}/>
 </TouchableOpacity>;
}
export function Money({label,n}:{label:string;n:number}){
 return <View style={{gap:3}}><Text style={u.meta}>{label}</Text><Text adjustsFontSizeToFit numberOfLines={1} style={[u.solde,{fontWeight:'700',letterSpacing:-1,color:n<0?C.negative:C.ink}]}>{formatMontant(n)}</Text></View>;
}
export function Detail({label,value,color=C.ink}:{label:string;value:string;color?:string}){
 return <View style={[u.ligne,{flexWrap:'wrap',gap:5}]}><Text style={u.meta}>{label}</Text><Text style={[v.bold,{color}]}>{value}</Text></View>;
}
export function NightHouse(){
 return <View pointerEvents="none" style={{position:'absolute',right:-18,top:-15,opacity:.79}}>
  <Svg width={135} height={116} viewBox="0 0 140 120">
   <Circle cx="99" cy="32" r="30" fill="#fcd587" opacity=".08"/><Circle cx="99" cy="32" r="21" fill="#fcd587" opacity=".15"/><Circle cx="99" cy="32" r="14" fill="#ffe2a0"/>
   <Path d="M0 80Q38 32 77 56T140 46V115H0" fill="#28516a"/>
   <Path d="M0 93Q30 60 72 74T140 60V115H0" fill="#1a4059"/>
   <Path d="M7 100L50 70 78 102H118V115H4" fill="#0e293c"/>
   <Path d="M23 111V72l38-26 39 26v39" fill="#31546a"/>
   <Path d="M60 45l40 26v40H60" fill="#1b394f"/>
   <Path d="M12 75l49-33 49 33H98L61 50 24 75z" fill="#0a2135"/>
   <Path d="M16 71l45-30 45 31" fill="none" stroke="#86aabb" strokeWidth="1.5"/>
   <Path d="M31 77h16v18H31zM71 77h16v18H71z" fill="#f8c878"/>
   <Path d="M39 77v18m40-18v18M31 86h16m24 0h16" stroke="#30495a" strokeWidth={2}/>
   <Path d="M0 115l13-35 13 33 19-7 12-6 18 11 21-13 8-19 5 7 9-38 17 62 5-12v22H0" fill="#102b3e"/>
   <Rect x={24} y={19} width={2} height={2} fill="#d1e6e8"/><Circle cx={54} cy={29} r="1" fill="#d1e6e8"/>
  </Svg>
 </View>;
}
export const v=StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center',padding:12,gap:11,minHeight:62,borderWidth:1,borderColor:C.hairline,borderRadius:17,backgroundColor:C.card},
 active:{borderColor:C.accent,backgroundColor:C.accentSoft},
 tile:{backgroundColor:C.darkSoft,borderRadius:14,borderWidth:1,borderColor:C.hairline,width:42,height:42,alignItems:'center',justifyContent:'center'},
 bold:{fontSize:16,fontWeight:'600',color:C.ink},gold:{fontSize:14,fontWeight:'600',color:C.accent},
 track:{backgroundColor:C.hairline,borderRadius:6,height:5,overflow:'hidden',marginTop:6},
 header:{flexDirection:'row',alignItems:'center',paddingHorizontal:12,minHeight:62,borderBottomWidth:1,borderColor:C.hairline,gap:6},
 icon:{minHeight:44,minWidth:44,justifyContent:'center',alignItems:'center'},
 link:{minHeight:44,justifyContent:'center',paddingHorizontal:6},stack:{gap:10},
 nav:{flexDirection:'row',backgroundColor:C.card,borderTopColor:C.hairline,borderTopWidth:1,paddingVertical:6},
 tab:{alignItems:'center',gap:3,flex:1,minHeight:50,justifyContent:'center'},
});
