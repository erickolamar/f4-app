import React,{useEffect,useRef} from 'react';
import {StyleSheet,TouchableOpacity,View,type StyleProp,type TextInput,type ViewStyle} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import TextInputIntelligent,{type PropsInputIntelligent} from './TextInputIntelligent';
import {Colors} from '../constants/theme';
import {etoiles} from '../ui/effets';

/** La zone de saisie de F4 : on écrit une phrase, Entrée valide, l’icône à droite ouvre la liste.
 * Chaque écran ne change que le texte d’exemple et ce qu’il fait de la phrase. */
type Props=Omit<PropsInputIntelligent,'style'>&{
 /** Ouvre la liste. Sans cette action, l’étoile reste un repère. */
 onListe?:()=>void;libelleListe?:string;testListe?:string;
 /** `false` : ni étoile ni liste (épargne, investissements). */
 etoile?:boolean;
 /** La phrase est comprise : quelques étoiles, une fois. */
 compris?:boolean;
 /** Accompagnement : la zone à remplir maintenant. */
 halo?:boolean;cadre?:StyleProp<ViewStyle>;
};
export default React.forwardRef<TextInput,Props>(function ZoneSaisie({onListe,libelleListe='Ouvrir la liste',testListe,etoile=true,compris,halo,cadre,...champ},ref){
 const zone=useRef<View>(null),deja=useRef(!!compris);
 useEffect(()=>{if(compris&&!deja.current)etoiles(zone.current);deja.current=!!compris;},[compris]);
 const marque=<Ionicons name="sparkles-outline" size={24} color={Colors.accent}/>;
 return <View ref={zone} {...({dataSet:halo?{f4zone:'1',f4halo:'1'}:{f4zone:'1'}} as object)} style={[s.zone,cadre]}>
  <TextInputIntelligent ref={ref} returnKeyType="done" blurOnSubmit={false} placeholderTextColor={Colors.gray400} {...champ} style={s.saisie}/>
  {!etoile?null:onListe?<TouchableOpacity testID={testListe} accessibilityRole="button" accessibilityLabel={libelleListe} onPress={onListe} style={s.icone}>{marque}</TouchableOpacity>:<View style={s.icone}>{marque}</View>}
 </View>;
});
const s=StyleSheet.create({
 zone:{flexDirection:'row',alignItems:'center',gap:8,borderRadius:19,borderWidth:2,borderColor:Colors.accent,paddingHorizontal:14,backgroundColor:Colors.darkSoft},
 saisie:{flex:1,minWidth:0,color:Colors.ink,fontSize:21,lineHeight:28,minHeight:62,paddingVertical:12,borderWidth:0,backgroundColor:'transparent',...({outlineStyle:'none'} as object)},
 icone:{width:44,height:48,marginRight:-8,alignItems:'center',justifyContent:'center'},
});
