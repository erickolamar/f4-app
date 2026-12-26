/** Accompagnement du parcours guidé : introduction de chaque étape, démonstration animée, résumé et annonce. */
import React,{useEffect,useRef,useState} from 'react';
import {Animated,ScrollView,StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import {Colors} from '../constants/theme';

export type CleGuide='soldes'|'depenses'|'dettes'|'entrees'|'diagnostic'|'tenir'|'securiser'|'equilibrer'|'route';
type Guide={sur:string;titre:string;texte:string;points:string[];demo:[string,string][]};
export const GUIDES:Record<CleGuide,Guide>={
 soldes:{sur:'CONSULTATION · 1 / 4',titre:'Ce que vous avez',texte:'Tout part de votre argent d’aujourd’hui. Sans lui, les prévisions seraient fausses.',points:['Courant : l’argent que F4 utilise','Réserve : tout le reste'],
  demo:[['Écrivez où est l’argent et combien.','poche 8000'],['Appuyez sur Entrée : le total se met à jour.','poche 8000  ⏎'],['Touchez une ligne : Courant ou Réserve.','Courant ⇄ Réserve']]},
 depenses:{sur:'CONSULTATION · 2 / 4',titre:'Vos dépenses habituelles',texte:'Ce qui revient : F4 s’en sert pour voir venir les jours difficiles.',points:['Écrivez comme vous parlez','Appuyez sur Entrée'],
  demo:[['Écrivez le nom, le montant et le rythme.','marché 15000 chaque samedi'],['Entrée valide, sans autre bouton.','loyer 50000 le 5  ⏎'],['L’icône à droite détaille en liste.','☰']]},
 dettes:{sur:'CONSULTATION · 3 / 4',titre:'Dettes, engagements et besoins',texte:'Ce que vous devez aux autres, puis ce que vous vous devez à vous-même.',points:['Un nom, un montant, une date','Sans date : « à planifier »'],
  demo:[['Une dette : à qui, combien, avant quand.','Paul 20000 le 15'],['Un besoin : ce que vous voulez acheter.','frigo 150000'],['Sans date, il attend dans « à planifier ».','permis 80000  ⏎']]},
 entrees:{sur:'CONSULTATION · 4 / 4',titre:'Vos entrées d’argent',texte:'Ce qui rentre, et quand. C’est ce qui couvre vos sorties.',points:['Salaire, ventes, aides','Certaines ou incertaines'],
  demo:[['Le nom, le montant, le jour.','salaire 180000 le 5'],['Les étoiles : F4 a compris.','✦'],['Entrée pour valider.','salaire 180000 le 5  ⏎']]},
 diagnostic:{sur:'ÉTAPE 2 · DIAGNOSTIC',titre:'Regardons devant',texte:'F4 déroule vos jours un par un, puis vous explique trois repères.',points:['Train de vie','Indice de sécurité financière (ISF)','Jours difficiles'],
  demo:[['Choisissez jusqu’où regarder.','1 mois'],['F4 calcule votre solde chaque soir.','■ ■ ■ □ □'],['Puis il explique, fenêtre après fenêtre.','1 · 2 · 3']]},
 tenir:{sur:'AJUSTEMENT · 1 / 3 · LE PLUS URGENT',titre:'Tenir',texte:'Éviter les jours où votre argent ne suffit plus, jusqu’à la prochaine entrée.',points:['Chaque choix montre son effet','Vous pouvez en combiner plusieurs'],
  demo:[['Le montant en rouge est ce qu’il manque.','− 16 000'],['Touchez un choix : le manque diminue.','Reporter'],['Retouchez-le pour annuler.','Annuler']]},
 securiser:{sur:'AJUSTEMENT · 2 / 3',titre:'Sécuriser',texte:'Améliorer votre ISF : garder une marge en cas d’imprévu.',points:['Votre marge aujourd’hui','Des choix pour l’élargir'],
  demo:[['La marge est ce qui reste après les sorties.','ISF'],['Touchez un choix et voyez le chiffre monter.','Réduire'],['Rien n’est définitif.','Annuler']]},
 equilibrer:{sur:'AJUSTEMENT · 3 / 3',titre:'Équilibrer',texte:'Revoir votre train de vie : la part de vos revenus qui part en habitudes.',points:['Sur toute la période','Vous choisissez jusqu’où aller'],
  demo:[['Sur 100 F reçus, combien partent en habitudes ?','82 %'],['Essayez un nouveau montant.','13000  ⏎'],['Gardez seulement ce que vous tiendrez.','Valider']]},
 route:{sur:'ÉTAPE 4 · FEUILLE DE ROUTE',titre:'Vos décisions, datées',texte:'Ce qu’il reste à faire, jour par jour.',points:['Vos choix d’ajustement','Vos prochaines échéances'],
  demo:[['Chaque ligne a sa date.','sam. 2 janv.'],['Au jour venu, vous l’effectuez ou la reportez.','Effectuer'],['Le parcours peut être relancé.','↻']]},
};

export function Bouton({label,onPress,disabled=false}:{label:string;onPress:()=>void;disabled?:boolean}){
 return <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[g.go,disabled&&{opacity:.4}]}><Text style={g.goTexte}>{label}</Text></TouchableOpacity>;
}
export function Lien({label,onPress}:{label:string;onPress:()=>void}){return <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={g.lien}><Text style={g.lienTexte}>{label}</Text></TouchableOpacity>;}

export function Entete({partie,part,titre,onRetour,onAide}:{partie:number;part:number;titre:string;onRetour?:()=>void;onAide:()=>void}){
 return <View style={g.entete}><View style={g.ligne}>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Revenir à l’étape précédente" disabled={!onRetour} onPress={onRetour} style={[g.rond,!onRetour&&{opacity:0}]}><Text style={g.fleche}>‹</Text></TouchableOpacity>
  <View style={g.piste}>{[0,1,2,3].map(i=><View key={i} style={g.segment}><View style={{height:6,borderRadius:3,backgroundColor:Colors.accent,width:(i<partie?'100%':i===partie?Math.round(part*100)+'%':'0%') as `${number}%`}}/></View>)}</View>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Comment faire" onPress={onAide} style={[g.rond,{borderColor:Colors.accent}]}><Text style={g.i}>i</Text></TouchableOpacity>
 </View><View style={g.sous}><Text style={g.meta}>Étape {partie+1} sur 4</Text><Text style={g.meta}>{titre}</Text></View></View>;
}

function Feuille({children}:{children:React.ReactNode}){
 const a=useRef(new Animated.Value(0)).current;
 useEffect(()=>{Animated.timing(a,{toValue:1,duration:320,useNativeDriver:false}).start();},[a]);
 return <View style={g.voile} accessibilityViewIsModal><Animated.View style={[g.feuille,{opacity:a,transform:[{translateY:a.interpolate({inputRange:[0,1],outputRange:[30,0]})}]}]}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:18,gap:10}}>{children}</ScrollView></Animated.View></View>;
}

function Demo({cle,onFin}:{cle:CleGuide;onFin:()=>void}){
 const d=GUIDES[cle].demo;const [i,setI]=useState(0),[n,setN]=useState(0),doigt=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const t=setInterval(()=>{setN(0);setI(x=>(x+1)%d.length);},3000);return()=>clearInterval(t);},[d.length]);
 useEffect(()=>{const t=setInterval(()=>setN(x=>Math.min(x+1,d[i][1].length)),45);return()=>clearInterval(t);},[i,d]);
 useEffect(()=>{Animated.timing(doigt,{toValue:i,duration:700,useNativeDriver:false}).start();},[i,doigt]);
 return <Feuille><Text style={g.sur}>COMMENT FAIRE</Text><Text style={g.titre2}>{GUIDES[cle].titre}</Text>
  <View style={g.demo}><View style={g.zoneDemo}><Text style={g.zoneTexte}>{d[i][1].slice(0,n)}</Text></View><Animated.View style={[g.doigt,{left:doigt.interpolate({inputRange:[0,1,2],outputRange:['52%','76%','26%']}),top:doigt.interpolate({inputRange:[0,1,2],outputRange:[46,112,132]})}]}/></View>
  <Text style={g.commentaire}>{d[i][0]}</Text><View style={g.points}>{d.map((_,k)=><View key={k} style={[g.point,k===i&&g.pointActif]}/>)}</View>
  <Bouton label="J’ai compris" onPress={onFin}/></Feuille>;
}

/** L’introduction d’une étape, avec sa démonstration à la demande (bouton « i » compris). */
export function Introduction({cle,aide,onAide,onFermer}:{cle:CleGuide;aide:boolean;onAide:(ouverte:boolean)=>void;onFermer:()=>void}){
 const i=GUIDES[cle];
 if(aide)return <Demo cle={cle} onFin={()=>onAide(false)}/>;
 return <Feuille><Text style={g.sur}>{i.sur}</Text><Text style={g.titre}>{i.titre}</Text><Text style={g.texte}>{i.texte}</Text>
  {i.points.map((x,k)=><View key={x} style={g.pas}><View style={g.numero}><Text style={g.numeroTexte}>{k+1}</Text></View><Text style={g.pasTexte}>{x}</Text></View>)}
  <Bouton label="Commencer" onPress={onFermer}/><Lien label="ⓘ Montrez-moi comment faire" onPress={()=>onAide(true)}/></Feuille>;
}

export interface LigneResume {label:string;valeur:string}
/** Fin d’étape : le résumé et, dans la même fenêtre, l’annonce de la suite. */
export function Resume({titre,lignes,suite,pourquoi,bouton='Passer à la suite',onSuite,onCorriger,erreur}:{titre:string;lignes:LigneResume[];suite:string;pourquoi:string;bouton?:string;onSuite:()=>void;onCorriger:()=>void;erreur?:string}){
 return <Feuille><Text style={g.sur}>RÉSUMÉ</Text><Text style={g.titre2}>{titre}</Text>
  {lignes.map(l=><View key={l.label} style={g.resume}><Text style={g.resumeLabel}>{l.label}</Text><Text style={g.resumeValeur}>{l.valeur}</Text></View>)}
  <View style={g.suite}><Text style={g.suiteTitre}>Ensuite : {suite}</Text><Text style={g.texte}>{pourquoi}</Text></View>
  {erreur?<Text accessibilityRole="alert" style={[g.texte,{color:Colors.negative}]}>{erreur}</Text>:null}
  <Bouton label={bouton} onPress={onSuite}/><Lien label="Revenir corriger" onPress={onCorriger}/></Feuille>;
}

export const g=StyleSheet.create({
 entete:{paddingHorizontal:14,paddingTop:10,paddingBottom:6},ligne:{flexDirection:'row',alignItems:'center',gap:10},sous:{flexDirection:'row',justifyContent:'space-between',marginTop:5},meta:{color:Colors.gray400,fontSize:13},
 rond:{width:44,height:44,borderRadius:22,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,alignItems:'center',justifyContent:'center'},fleche:{color:Colors.ink,fontSize:24,lineHeight:28},i:{color:Colors.accent,fontSize:23,fontWeight:'800',fontStyle:'italic'},
 piste:{flex:1,flexDirection:'row',gap:5},segment:{flex:1,height:6,borderRadius:3,backgroundColor:Colors.hairline,overflow:'hidden'},
 voile:{position:'absolute',left:0,right:0,top:0,bottom:0,backgroundColor:'#000000b0',justifyContent:'flex-end',zIndex:50},
 feuille:{maxHeight:'90%',width:'100%',maxWidth:720,alignSelf:'center',backgroundColor:Colors.darkSoft,borderTopLeftRadius:26,borderTopRightRadius:26,borderTopWidth:1,borderColor:Colors.accent},
 sur:{color:Colors.accent,fontSize:13,fontWeight:'700',letterSpacing:1},titre:{color:Colors.ink,fontSize:28,lineHeight:34,fontWeight:'800'},titre2:{color:Colors.ink,fontSize:22,lineHeight:28,fontWeight:'800'},texte:{color:Colors.gray400,fontSize:17,lineHeight:25},
 pas:{flexDirection:'row',gap:12,alignItems:'center'},numero:{width:30,height:30,borderRadius:15,borderWidth:1,borderColor:Colors.accent,alignItems:'center',justifyContent:'center'},numeroTexte:{color:Colors.accent,fontWeight:'700'},pasTexte:{color:Colors.ink,fontSize:17,flex:1},
 go:{minHeight:56,borderRadius:17,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center',paddingHorizontal:14},goTexte:{color:'#0b1824',fontSize:18,fontWeight:'700'},lien:{minHeight:46,alignItems:'center',justifyContent:'center'},lienTexte:{color:Colors.gray400,fontSize:16},
 demo:{height:200,borderRadius:18,backgroundColor:Colors.canvas,borderWidth:1,borderColor:Colors.hairline,padding:16,overflow:'hidden'},zoneDemo:{marginTop:20,minHeight:60,borderRadius:18,borderWidth:2,borderColor:Colors.accent,justifyContent:'center',paddingHorizontal:14},zoneTexte:{color:Colors.ink,fontSize:18},
 doigt:{position:'absolute',width:40,height:40,borderRadius:20,backgroundColor:'#ffffff55',borderWidth:2,borderColor:'#fff'},commentaire:{color:Colors.ink,fontSize:17,minHeight:48},
 points:{flexDirection:'row',gap:7,justifyContent:'center'},point:{width:8,height:8,borderRadius:4,backgroundColor:Colors.hairline},pointActif:{width:22,backgroundColor:Colors.accent},
 resume:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:10,minHeight:58,borderRadius:16,borderWidth:1,borderColor:Colors.hairline,paddingHorizontal:14,paddingVertical:8},resumeLabel:{color:Colors.ink,fontSize:18,flexShrink:1},resumeValeur:{color:Colors.accent,fontSize:19,fontWeight:'700',textAlign:'right',flexShrink:1},
 suite:{borderRadius:16,borderWidth:1,borderStyle:'dashed',borderColor:Colors.accent,padding:12,marginVertical:4},suiteTitre:{color:Colors.accent,fontSize:17,fontWeight:'700'},
});
