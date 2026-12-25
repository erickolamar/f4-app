/** Mon compte (maquette validée) : adresse connectée et déconnexion confirmée. */
import React,{useState} from 'react';
import {Text,TouchableOpacity,View,StyleSheet} from 'react-native';
import ModaleCorrection,{ActionCorrection,OptionCorrection} from '../components/ModaleCorrection';
import Icone from '../components/Icone';
import {Colors} from '../constants/theme';
import {deconnecter,type Compte} from './session';

export default function MonCompte({compte,onClose,onSauvegarder}:{compte:Compte;onClose:()=>void;onSauvegarder:()=>void}){
 const [sur,setSur]=useState(false);
 return <ModaleCorrection visible hauteurMax={sur?384:300} titre={sur?'Se déconnecter ?':'Mon compte'} sousTitre="" icone="compte" etape={sur?'deconnexion':'compte'} onClose={onClose} onRetour={sur?()=>setSur(false):undefined}
  pied={sur?<><TouchableOpacity accessibilityRole="button" accessibilityLabel="Se déconnecter" onPress={()=>{deconnecter();}} style={[s.rouge,s.centre]}><Text style={s.texteRouge}>Se déconnecter</Text></TouchableOpacity><ActionCorrection label="Rester connecté" icone="valider" onPress={onClose}/></>:null}>
  {sur?<>
   <Text style={s.texte}>Vous reviendrez à la fenêtre de connexion. Vos données restent sur cet appareil.</Text>
   <OptionCorrection label="Sauvegarder mon F4 avant" detail="Conseillé si vous changez d’appareil" icone="fiche" onPress={onSauvegarder}/>
  </>:<>
   <View style={s.identite}><View style={s.rond}><Text style={s.lettre}>{(compte.nom||compte.email).slice(0,1).toUpperCase()}</Text></View><View style={{flex:1,minWidth:0}}>{compte.nom?<Text style={s.nom}>{compte.nom}</Text>:null}<Text style={s.email}>{compte.email}</Text></View></View>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Se déconnecter" onPress={()=>setSur(true)} style={s.rouge}><Icone nom="sortie" decorative taille={24} couleur={Colors.negative}/><View style={{flex:1}}><Text style={s.nom}>Se déconnecter</Text><Text style={s.detail}>Revenir à la fenêtre de connexion</Text></View><Text style={s.chevron}>›</Text></TouchableOpacity>
  </>}
 </ModaleCorrection>;
}
const s=StyleSheet.create({
 identite:{flexDirection:'row',alignItems:'center',gap:14,padding:14,borderRadius:18,borderWidth:1,borderColor:Colors.accent+'55',backgroundColor:Colors.accentSoft},
 rond:{width:48,height:48,borderRadius:24,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center'},lettre:{fontSize:20,fontWeight:'700',color:Colors.canvas},
 nom:{fontSize:17,lineHeight:23,fontWeight:'600',color:Colors.ink},email:{fontSize:14,lineHeight:20,color:Colors.accentDark},detail:{fontSize:14,lineHeight:20,color:Colors.inkSoft},
 rouge:{minHeight:56,flexDirection:'row',alignItems:'center',gap:12,padding:12,borderRadius:18,borderWidth:1,borderColor:Colors.negative+'66',backgroundColor:Colors.negativeSoft},centre:{justifyContent:'center'},texteRouge:{fontSize:16,lineHeight:22,fontWeight:'600',color:Colors.negative},
 texte:{fontSize:16,lineHeight:24,color:Colors.inkSoft},chevron:{fontSize:23,color:Colors.inkSoft}
});
