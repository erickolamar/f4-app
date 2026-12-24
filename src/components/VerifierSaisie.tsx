import React,{useState} from 'react';
import {Platform,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import FeuilleSuivi from './FeuilleSuivi';
import DateProgramme from '../programmes/DateProgramme';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';

type Cle='date'|'heure'|'libelle'|'categorie'|'montant'|'quantite'|'compte'|'commentaire';
const nombre=(n:number)=>formatMontant(n).replace(/\s*FCFA$/,'');

/** Tout ce qui sera enregistré, en lecture sur deux colonnes : un toucher met une seule information en modification. Rien n’est écrit ici. */
export default function VerifierSaisie(p:{
 date:string;dateLue:string;heure:string;libelle:string;categorie:string;montant:number;quantite:number;
 comptes:{id:string;nom:string}[];compteId?:string;compteNom:string;commentaire:string;sens:string;etat:string;prevision:boolean;lignes:number;
 categories:string[];
 onDate:(iso:string)=>void;onHeure:(v:string)=>void;onLibelle:(v:string)=>void;onCategorie:(v:string)=>void;onMontant:(v:string)=>void;onQuantite:(n:number)=>void;
 onCompte:(id:string)=>void;onCommentaire:(v:string)=>void;onSens:()=>void;onEtat:()=>void;onListe?:()=>void;onClose:()=>void;
}){
 const [edit,setEdit]=useState<Cle>(),[brut,setBrut]=useState(''),[autre,setAutre]=useState('');
 const ouvrir=(k:Cle,v='')=>{setBrut(v);setAutre('');setEdit(k);},finir=()=>setEdit(undefined);
 const unite=p.quantite>1&&p.montant>0?p.quantite+' × '+nombre(Math.round(p.montant/p.quantite))+(Math.abs(p.montant/p.quantite-Math.round(p.montant/p.quantite))>0.001?' environ':''):'';
 const saisie=(label:string,valeur:string,change:(v:string)=>void,num=false,gros=false)=><TextInput accessibilityLabel={label} autoFocus selectTextOnFocus value={valeur} onChangeText={change} onSubmitEditing={finir} returnKeyType="done" keyboardType={num?'numeric':'default'} inputMode={num?'numeric':'text'} style={[s.entree,gros&&s.gros,Platform.OS==='web'&&({outlineStyle:'none'} as never)]}/>;
 const caseInfo=(k:Cle,label:string,contenu:React.ReactNode,valeur='',sous='')=>{const actif=edit===k;const corps=<><Text style={s.label}>{label}</Text>{contenu}{sous?<Text style={s.sous}>{sous}</Text>:null}</>;
  // En modification, le cadre n’est plus un bouton : les touches vont au champ.
  return actif&&!['date','categorie','compte'].includes(k)?<View testID={'f4-verif-'+k} style={[s.case,s.actif]}>{corps}</View>:<TouchableOpacity testID={'f4-verif-'+k} accessibilityRole="button" accessibilityLabel={'Modifier '+label.toLowerCase()} accessibilityState={{expanded:actif}} onPress={()=>actif?finir():ouvrir(k,valeur)} style={[s.case,actif&&s.actif]}>{corps}</TouchableOpacity>;};
 const texte=(v:string,vide='Ajouter')=><Text numberOfLines={2} style={[s.val,!v&&{color:Colors.inkMuted,fontWeight:'400'}]}>{v||vide}</Text>;
 const puce=(label:string,actif:boolean,onPress:()=>void,cle=label)=><TouchableOpacity key={cle} accessibilityRole="button" accessibilityState={{selected:actif}} onPress={onPress} style={[s.puce,actif&&s.puceActive]}><Text style={[s.puceTexte,actif&&{color:Colors.accentDark}]}>{label}</Text></TouchableOpacity>;
 return <FeuilleSuivi titre="Vérifier ma saisie" testID="f4-verifier-saisie" onClose={p.onClose} actions={p.onListe?<TouchableOpacity testID="f4-verif-liste" accessibilityRole="button" accessibilityLabel={p.lignes?'Ouvrir le détail':'Ajouter le détail'} onPress={p.onListe} style={s.icone}><Ionicons name="list-outline" size={23} color={Colors.accent}/>{p.lignes?<View style={s.badge}><Text style={s.badgeTexte}>{p.lignes}</Text></View>:null}</TouchableOpacity>:undefined}>
  <View style={s.rang}>
   {caseInfo('date','Date',texte(p.dateLue))}
   {caseInfo('heure','Heure',edit==='heure'?(Platform.OS==='web'?React.createElement('input',{type:'time',autoFocus:true,value:p.heure,'aria-label':'Heure',onChange:(e:{target:{value:string}})=>{if(e.target.value)p.onHeure(e.target.value);},onKeyDown:(e:{key:string})=>{if(e.key==='Enter')finir();},style:{background:'transparent',border:0,outline:'none',padding:0,minWidth:0,width:'100%',color:Colors.ink,colorScheme:'dark',fontSize:17,fontWeight:600,fontFamily:'inherit'}}):saisie('Heure',brut,v=>{setBrut(v);if(/^([01]?\d|2[0-3]):[0-5]\d$/.test(v))p.onHeure(v.padStart(5,'0'));})):texte(p.heure),p.heure)}
  </View>
  {edit==='date'?<View style={s.pleine}><DateProgramme label="Date de l’opération" value={p.date} onChange={d=>{p.onDate(d);finir();}} raccourcis={p.prevision?'prevision':'reel'}/></View>:null}
  <View style={s.rang}>
   {caseInfo('libelle','Libellé',edit==='libelle'?saisie('Libellé',brut,v=>{setBrut(v);p.onLibelle(v);}):texte(p.libelle),p.libelle)}
   {caseInfo('categorie','Catégorie',texte(p.categorie))}
  </View>
  {edit==='categorie'?<View style={s.choix}>{p.categories.slice(0,6).map(c=>puce(c,c===p.categorie,()=>{p.onCategorie(c);finir();}))}<TextInput accessibilityLabel="Autre catégorie" value={autre} onChangeText={setAutre} onSubmitEditing={()=>{if(autre.trim())p.onCategorie(autre);finir();}} returnKeyType="done" placeholder="Autre…" placeholderTextColor={Colors.inkMuted} style={s.autre}/></View>:null}
  <View style={s.rang}>
   {caseInfo('montant','Montant',edit==='montant'?saisie('Montant (FCFA)',brut,v=>{setBrut(v);p.onMontant(v);},true,true):<Text style={[s.val,s.gros,!(p.montant>0)&&{color:Colors.inkMuted}]} numberOfLines={1} adjustsFontSizeToFit>{p.montant>0?formatMontant(p.montant):'— FCFA'}</Text>,p.montant>0?String(p.montant):'',unite)}
   {caseInfo('quantite','Quantité',edit==='quantite'?saisie('Quantité',brut,v=>{setBrut(v);const n=Math.round(Number(v));p.onQuantite(n>0&&n<100000?n:1);},true):texte(String(p.quantite)),String(p.quantite))}
  </View>
  <View style={s.rang}>
   {p.comptes.length>1?caseInfo('compte','Compte',texte(p.compteNom)):<View testID="f4-verif-compte" style={s.case}><Text style={s.label}>Compte</Text>{texte(p.compteNom)}</View>}
   {caseInfo('commentaire','Commentaire',edit==='commentaire'?saisie('Commentaire',p.commentaire,p.onCommentaire):<View style={{flexDirection:'row',alignItems:'center',gap:7}}><Ionicons name="chatbox-ellipses-outline" size={18} color={p.commentaire?Colors.accent:Colors.inkSoft}/><Text numberOfLines={1} style={{flexShrink:1,fontSize:14,lineHeight:22,color:p.commentaire?Colors.accentDark:Colors.inkSoft}}>{p.commentaire||'Ajouter'}</Text></View>)}
  </View>
  {edit==='compte'?<View style={s.choix}>{p.comptes.map(c=>puce(c.nom,c.id===p.compteId,()=>{p.onCompte(c.id);finir();},c.id))}</View>:null}
  <View style={s.bascules}>{puce(p.sens+' ⇄',true,()=>{finir();p.onSens();},'sens')}{puce(p.etat+' ⇄',false,()=>{finir();p.onEtat();},'etat')}</View>
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Garder" onPress={p.onClose} style={s.garder}><Text style={s.garderTexte}>Garder</Text></TouchableOpacity>
 </FeuilleSuivi>;
}
const s=StyleSheet.create({
 rang:{flexDirection:'row',gap:10},
 case:{flex:1,flexBasis:0,minWidth:0,minHeight:62,paddingVertical:8,paddingHorizontal:10,borderWidth:1,borderColor:'transparent',borderBottomColor:'rgba(255,255,255,.07)',borderRadius:12,marginBottom:4},
 actif:{borderColor:'rgba(241,199,119,.66)',borderBottomColor:'rgba(241,199,119,.66)',backgroundColor:Colors.canvas},
 label:{fontSize:12,lineHeight:17,color:Colors.inkMuted,marginBottom:2},
 val:{fontSize:17,lineHeight:23,fontWeight:'600',color:Colors.ink},gros:{fontSize:22,lineHeight:28,color:Colors.accent},
 sous:{fontSize:12,lineHeight:17,color:Colors.inkMuted},
 entree:{width:'100%',minWidth:0,padding:0,fontSize:17,lineHeight:23,fontWeight:'600',color:Colors.ink},
 pleine:{paddingVertical:6},
 choix:{flexDirection:'row',flexWrap:'wrap',gap:8,paddingTop:4,paddingBottom:8,alignItems:'center'},
 puce:{minHeight:40,justifyContent:'center',borderWidth:1,borderColor:'rgba(255,255,255,.14)',borderRadius:20,paddingHorizontal:14},
 puceActive:{borderColor:Colors.accent,backgroundColor:'rgba(241,199,119,.08)'},puceTexte:{fontSize:14,lineHeight:20,color:Colors.ink},
 autre:{width:130,minHeight:40,fontSize:16,color:Colors.ink,borderBottomWidth:1,borderBottomColor:'rgba(255,255,255,.2)'},
 bascules:{flexDirection:'row',gap:10,marginVertical:12},
 garder:{minHeight:52,borderRadius:16,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center'},
 garderTexte:{fontSize:16,lineHeight:22,fontWeight:'700',color:'#1b1406'},
 icone:{width:44,height:44,alignItems:'center',justifyContent:'center'},
 badge:{position:'absolute',top:3,right:2,minWidth:17,height:17,borderRadius:9,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center',paddingHorizontal:4},
 badgeTexte:{fontSize:11,lineHeight:15,fontWeight:'700',color:'#1b1406'},
});
