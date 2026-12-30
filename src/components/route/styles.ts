import {StyleSheet} from 'react-native';
import {Colors} from '../../constants/theme';
export const ROUGE='#ff929e',AMBRE='#f0b45a',VERT='#6fd0a0';
export const couleurSolde=(v:number)=>v<0?ROUGE:v<30000?AMBRE:Colors.accent;
export const t=StyleSheet.create({
 page:{padding:14,gap:8,paddingBottom:60,width:'100%',maxWidth:460,alignSelf:'center'},
 entete:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},h1:{color:Colors.ink,fontSize:19,fontWeight:'700'},petit:{color:Colors.inkSoft,fontSize:12,lineHeight:17},
 puce:{minHeight:44,minWidth:44,paddingHorizontal:12,borderRadius:14,borderWidth:1,borderColor:Colors.hairline,alignItems:'center',justifyContent:'center'},puceTexte:{color:Colors.accent,fontWeight:'700'},
 carte:{backgroundColor:Colors.card,borderRadius:20,borderWidth:1,borderColor:Colors.hairline,padding:14},
 but:{color:Colors.inkSoft,fontSize:13,lineHeight:19},verdict:{fontSize:22,lineHeight:29,fontWeight:'700',marginVertical:2},
 sur:{color:Colors.accent,fontSize:12,fontWeight:'700',letterSpacing:1,marginTop:10},
 rangee:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},pousse:{flex:1,minWidth:0},
 texte:{color:Colors.ink,fontSize:15,lineHeight:21},gras:{color:Colors.ink,fontSize:15,fontWeight:'700'},
 lien:{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},or:{color:Colors.accent,fontSize:14,flexShrink:1},
 bouton:{minHeight:46,borderRadius:23,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center',marginTop:8,paddingHorizontal:16},boutonTexte:{color:Colors.canvas,fontWeight:'700',fontSize:15},
 maint:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:Colors.card,borderRadius:16,paddingHorizontal:12,paddingVertical:8},
 rond:{width:30,height:30,borderRadius:15,borderWidth:2,borderColor:Colors.accent},
 bloc:{borderWidth:1,borderColor:Colors.hairline,borderRadius:16},blocOuvert:{borderColor:Colors.accent},
 tete:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,minHeight:56,paddingHorizontal:12,paddingVertical:8},
 corps:{paddingHorizontal:12,paddingBottom:10},ligne:{flexDirection:'row',justifyContent:'space-between',gap:8,paddingVertical:4},
 deux:{flexDirection:'row',flexWrap:'wrap',columnGap:12},moitie:{width:'47%',flexGrow:1},
 borne:{position:'absolute',left:-27,top:19,width:17,height:17,borderRadius:9,borderWidth:4,backgroundColor:Colors.canvas},
 choix:{flexDirection:'row',alignItems:'center',gap:10,borderWidth:1,borderColor:Colors.hairline,borderRadius:16,paddingHorizontal:12,paddingVertical:10,marginTop:8},choixOn:{borderColor:Colors.accent,backgroundColor:Colors.accentSoft},
 sousCarte:{borderWidth:1,borderColor:Colors.hairline,borderRadius:14,padding:10},
});
