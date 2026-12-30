import React,{createContext,useContext,useEffect,useRef,useState} from 'react';
import {Platform,ScrollView,StyleSheet,Text,View} from 'react-native';
import Pressable from './PulseBouton';
import {useAppStore} from '../store/useAppStore';
import {Colors} from '../constants/theme';
import {Ionicons} from '@expo/vector-icons';
import {PulsePortail} from './PulsePortail';

export interface MessagePulse {
 /** Lecture du plan, reformulée par la fenêtre Saisir. */ horsPlan?:boolean;echeanceISO?:string;
 id:string;titre:string;resume:string;details?:string[];alerte?:boolean;
 /** Les chiffres sous la phrase. */ precision?:string;
 choix?:{id:string;label:string;detail?:string;selectionne?:boolean;onPress:()=>void}[];
 action?:{label:string;onPress:()=>void};onAnnuler?:()=>void;liens?:{label:string;onPress:()=>void}[];
}
/** Dans Saisir, bnk Pulse a sa place fixe : aucune capsule flottante ne recouvre l’écran. */
export const PulseEnLigne=createContext<boolean|'compact'>(false);
/** Les applications natives conservent leurs dialogues. Ce premier hôte flottant
 * est destiné au site/PWA : il n'ouvre pas de Modal et conserve le clavier natif. */
export function usePulseActif(disponible=true){const s=useAppStore();return disponible&&Platform.OS==='web'&&s.preferencesSaisie?.bnkPulse!==false;}

/** Présentation seule : aucune écriture financière et aucune validation au balayage. */
export default function BnkPulse({message:proposition,session,prioritaire=false,masquer=false,onClassique,replie=false,relevement=0,tenir=false}:{replie?:boolean;/** Remonte la pastille au-dessus d’un bouton de l’écran. */relevement?:number;/** La capsule reste ouverte jusqu’au ✕. */tenir?:boolean;message?:MessagePulse;session:string;prioritaire?:boolean;masquer?:boolean;onClassique?:()=>void}){
 const enLigne=useContext(PulseEnLigne),[accueil,setAccueil]=useState(false);
 const message=proposition||(accueil?{id:'aide-pulse',titre:'Aide facultative',resume:'Je vous accompagne pendant la saisie.',details:['Les choix effectués ici restent dans votre brouillon. Rien n’est enregistré pendant la frappe.']}:undefined);
 const [reduit,setReduit]=useState(replie),[details,setDetails]=useState(false),[page,setPage]=useState(0),[pageDetails,setPageDetails]=useState(0);
 const interaction=useRef(false),glisse=useRef(false);
 useEffect(()=>{setReduit(replie);setDetails(false);setPage(0);setAccueil(false);},[session]);
 useEffect(()=>{setDetails(false);setPage(0);setPageDetails(0);},[message?.id]);
 // Replié, il n'intervient que pour une question, une alerte ou une priorité, puis redevient une pastille.
 const important=!!(proposition?.choix?.length||proposition?.alerte||prioritaire);
 useEffect(()=>{if(replie)setReduit(!important);},[important,important?proposition?.id:'']);
 // Un changement de texte ne réaffiche jamais une capsule balayée.
 useEffect(()=>{if(enLigne||!message||message.choix?.length||message.action||prioritaire||tenir||details)return;const timer=setTimeout(()=>{if(!interaction.current)setReduit(true);},6500);return()=>clearTimeout(timer);},[session,!!message,!!message?.choix?.length,!!message?.action,prioritaire,tenir,details,reduit]);
 if(Platform.OS!=='web'||masquer&&!enLigne)return null;
 const afficher=()=>{if(glisse.current)return;setReduit(false);setDetails(v=>!v);};
 const options=message?.choix||[],maxPage=Math.max(0,Math.ceil(options.length/3)-1),courante=enLigne?Math.min(page,Math.max(0,Math.ceil(options.length/4)-1)):Math.min(page,maxPage);
 if(enLigne){
  if(!message)return null;
  const question=!details&&options.length>0,titre=message.titre?'bnk Pulse · '+message.titre:'bnk Pulse';
  return <View testID="bnk-pulse" style={[l.cadre,message.alerte&&{borderColor:Colors.negative}]}><View testID="bnk-pulse-capsule" style={{gap:7}}>
   <Pressable accessibilityRole="button" accessibilityLabel="Détailler BNK Pulse" accessibilityState={{expanded:details}} onPress={()=>setDetails(v=>!v)} style={[l.tete,enLigne==='compact'&&{minHeight:26}]}><Ionicons name={message.alerte?'alert-circle-outline':'pulse-outline'} size={21} color={message.alerte?Colors.negative:Colors.accent}/><View style={{flex:1,minWidth:0}}><Text style={l.marque}>{titre}</Text>{question?null:<Text accessibilityLiveRegion="polite" style={l.resume}>{message.resume}</Text>}</View></Pressable>
   {details?<ScrollView testID="bnk-pulse-contenu" keyboardShouldPersistTaps="always" style={{maxHeight:210}} contentContainerStyle={{gap:8}}><>{options.length?<Text style={s.detail}>{message.resume}</Text>:null}{message.details?.map((texte,i)=><Text key={i} style={s.detail}>{texte}</Text>)}{message.liens?.map(x=><Pressable key={x.label} accessibilityRole="button" accessibilityLabel={x.label} onPress={x.onPress} style={s.option}><Text style={s.detail}>{x.label}</Text></Pressable>)}<Pressable accessibilityRole="button" accessibilityLabel="Utiliser les validations habituelles" onPress={onClassique||(()=>useAppStore.getState().setPreferencesSaisie({bnkPulse:false}))} style={s.option}><Text style={s.detail}>Utiliser les validations habituelles</Text></Pressable></></ScrollView>:null}
   {question?<View testID="bnk-pulse-choix" style={l.choix}>{options.slice(courante*4,courante*4+4).map(o=><Pressable key={o.id} accessibilityRole={message.onAnnuler?'button':'radio'} accessibilityLabel={o.label} aria-checked={message.onAnnuler?undefined:!!o.selectionne} onPress={o.onPress} style={[l.reponse,enLigne==='compact'&&{minHeight:44,paddingVertical:3}]}><View style={{flex:1,minWidth:0}}><Text style={l.reponseTexte}>{o.label}</Text>{o.detail&&enLigne!=='compact'?<Text style={l.reponseDetail}>{o.detail}</Text>:null}</View></Pressable>)}</View>:null}
   {question&&options.length>4?<Pressable accessibilityRole="button" accessibilityLabel="Autres choix Pulse" onPress={()=>setPage(n=>(n+1)%Math.ceil(options.length/4))} style={s.lien}><Text style={s.detail}>Autres choix ›</Text></Pressable>:null}
   {!details&&message.action?<Pressable accessibilityRole="button" accessibilityLabel={message.action.label} onPress={message.action.onPress} style={s.action}><Text style={s.actionTexte}>{message.action.label}</Text></Pressable>:null}
   {message.onAnnuler?<Pressable accessibilityRole="button" accessibilityLabel="Revenir à ma saisie" onPress={message.onAnnuler} style={l.retour}><Text style={s.detail}>Revenir à ma saisie</Text></Pressable>:null}
  </View></View>;
 }
 return <PulsePortail prioritaire={prioritaire} identite={session+'|'+(prioritaire?message?.id:'lecture')} onBalayage={()=>{glisse.current=true;setReduit(true);setDetails(false);setTimeout(()=>{glisse.current=false;},0);}}>
  <View testID="bnk-pulse" pointerEvents="box-none" style={[s.ancrage,!!relevement&&{marginBottom:relevement}]}>
   {reduit||!message?<Pressable accessibilityRole="button" accessibilityLabel="Ouvrir BNK Pulse" onPress={()=>{setReduit(false);setDetails(false);setAccueil(true);}} style={s.pastille}><Ionicons name="pulse-outline" size={20} color={Colors.accent}/><Text style={s.marque}>bnk Pulse</Text>{prioritaire?<View style={s.point}/>:null}</Pressable>:<View testID="bnk-pulse-capsule" style={[s.capsule,message.alerte&&{borderColor:Colors.negative}]} onTouchStart={()=>{interaction.current=true;}} onTouchEnd={()=>{interaction.current=false;}}>
    <View testID="bnk-pulse-entete" style={[s.entete,Platform.OS==='web'&&({touchAction:'pan-y'} as any)]}>
     <Pressable accessibilityRole="button" accessibilityLabel="Détailler BNK Pulse" accessibilityState={{expanded:details}} onPress={afficher} style={s.contenu}>
      <Ionicons name={message.alerte?'alert-circle-outline':'pulse-outline'} size={22} color={message.alerte?Colors.negative:Colors.accent}/><View style={{flex:1,minWidth:0,gap:2}}><Text style={s.marque}>bnk Pulse · {message.titre}</Text><Text accessibilityLiveRegion={message.alerte?'polite':undefined} style={s.resume}>{message.resume}</Text>{message.precision?<Text style={s.detail}>{message.precision}</Text>:null}</View>
     </Pressable><Pressable accessibilityRole="button" accessibilityLabel="Masquer BNK Pulse" onPress={()=>{setReduit(true);setDetails(false);}} style={s.fermer}><Ionicons name="close" size={20} color={Colors.inkSoft}/></Pressable>
    </View>
    <ScrollView testID="bnk-pulse-contenu" keyboardShouldPersistTaps="always" style={{maxHeight:details?210:154}} contentContainerStyle={{gap:8}}>
     {details?<View style={{gap:8}}>{message.details?.slice(pageDetails*3,pageDetails*3+3).map((texte,i)=><Text key={i} style={s.detail}>{texte}</Text>)}{(message.details?.length||0)>3?<View style={s.pagination}>{pageDetails>0?<Pressable accessibilityRole="button" accessibilityLabel="Explications Pulse précédentes" onPress={()=>setPageDetails(n=>n-1)} style={s.lien}><Text style={s.detail}>‹ Précédentes</Text></Pressable>:null}{(message.details?.length||0)>(pageDetails+1)*3?<Pressable accessibilityRole="button" accessibilityLabel="Suite des explications Pulse" onPress={()=>setPageDetails(n=>n+1)} style={s.lien}><Text style={s.detail}>Voir plus ›</Text></Pressable>:null}</View>:null}{message.liens?.map(l=><Pressable key={l.label} accessibilityRole="button" accessibilityLabel={l.label} onPress={l.onPress} style={s.option}><Text style={s.detail}>{l.label}</Text></Pressable>)}<Pressable accessibilityRole="button" accessibilityLabel="Utiliser les validations habituelles" onPress={onClassique||(()=>useAppStore.getState().setPreferencesSaisie({bnkPulse:false}))} style={s.option}><Text style={s.detail}>Utiliser les validations habituelles</Text></Pressable></View>:options.slice(courante*3,courante*3+3).map(o=><Pressable key={o.id} accessibilityRole={message.onAnnuler?"button":"radio"} accessibilityLabel={o.label} aria-checked={message.onAnnuler?undefined:!!o.selectionne} onPress={o.onPress} style={[s.option,o.selectionne&&{borderColor:Colors.accent,backgroundColor:Colors.accentSoft}]}><Ionicons name={o.selectionne?'radio-button-on':'radio-button-off'} size={19} color={Colors.accent}/><View style={{flex:1,minWidth:0}}><Text style={s.choix}>{o.label}</Text>{o.detail?<Text style={s.detail}>{o.detail}</Text>:null}</View></Pressable>)}
     {!details&&maxPage>0?<View style={s.pagination}>{courante>0?<Pressable accessibilityRole="button" accessibilityLabel="Choix Pulse précédents" onPress={()=>setPage(n=>n-1)} style={s.lien}><Text style={s.detail}>‹ Précédents</Text></Pressable>:null}{courante<maxPage?<Pressable accessibilityRole="button" accessibilityLabel="Autres choix Pulse" onPress={()=>setPage(n=>n+1)} style={s.lien}><Text style={s.detail}>Autres choix ›</Text></Pressable>:null}</View>:null}
    </ScrollView>
    {!details&&message.action?<Pressable accessibilityRole="button" accessibilityLabel={message.action.label} onPress={message.action.onPress} style={s.action}><Text style={s.actionTexte}>{message.action.label}</Text></Pressable>:null}
    {details&&message.onAnnuler?<Pressable accessibilityRole="button" accessibilityLabel="Revenir à ma saisie" onPress={message.onAnnuler} style={s.lien}><Text style={s.detail}>Revenir à ma saisie</Text></Pressable>:null}
   </View>}
  </View>
 </PulsePortail>;
}
const s=StyleSheet.create({
 ancrage:{alignItems:'flex-end',width:'100%',paddingHorizontal:12},
 capsule:{width:'100%',maxWidth:460,backgroundColor:Colors.card,borderWidth:1,borderColor:Colors.hairline,borderRadius:20,padding:10,gap:8,boxShadow:'0 8px 28px rgba(0,0,0,.28)'},
 entete:{flexDirection:'row',alignItems:'center',gap:4},contenu:{flex:1,minWidth:0,minHeight:48,flexDirection:'row',alignItems:'center',gap:9},
 marque:{color:Colors.accent,fontSize:12,lineHeight:17,fontWeight:'600'},resume:{color:Colors.ink,fontSize:16,lineHeight:22},detail:{color:Colors.inkSoft,fontSize:14,lineHeight:20},
 fermer:{minWidth:44,minHeight:48,alignItems:'center',justifyContent:'center'},option:{minHeight:48,padding:9,borderRadius:12,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,flexDirection:'row',alignItems:'center',gap:8},choix:{color:Colors.ink,fontSize:16,lineHeight:22},
 action:{minHeight:48,padding:10,borderRadius:13,backgroundColor:Colors.accent,justifyContent:'center',alignItems:'center'},actionTexte:{color:Colors.canvas,fontSize:16,lineHeight:22,fontWeight:'600',textAlign:'center'},
 pastille:{minHeight:48,paddingHorizontal:12,borderRadius:24,backgroundColor:Colors.card,borderWidth:1,borderColor:Colors.hairline,flexDirection:'row',alignItems:'center',gap:8},point:{width:7,height:7,borderRadius:4,backgroundColor:Colors.accent},pagination:{flexDirection:'row',justifyContent:'space-between'},lien:{minHeight:48,justifyContent:'center',paddingHorizontal:4},
});
const l=StyleSheet.create({
 cadre:{width:'100%',borderRadius:16,borderWidth:1,borderColor:'#8a7446',backgroundColor:'#2b2a22',paddingVertical:6,paddingHorizontal:12},
 tete:{minHeight:38,flexDirection:'row',alignItems:'center',gap:11},marque:{color:Colors.accent,fontSize:12.5,lineHeight:17,fontWeight:'600'},resume:{color:Colors.ink,fontSize:13,lineHeight:18},
 choix:{flexDirection:'row',flexWrap:'wrap',gap:8,paddingBottom:4},reponse:{flexGrow:1,flexShrink:1,flexBasis:'40%',minHeight:50,paddingHorizontal:10,paddingVertical:6,borderRadius:12,backgroundColor:'#1a2a33',flexDirection:'row',alignItems:'center'},reponseTexte:{color:Colors.ink,fontSize:13.5,lineHeight:18},reponseDetail:{color:Colors.inkSoft,fontSize:12,lineHeight:16},retour:{minHeight:40,justifyContent:'center',alignItems:'center'},
});
