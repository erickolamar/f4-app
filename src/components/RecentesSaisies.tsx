import {AccesListe} from './ListeDepenses';
import React,{useMemo,useState} from 'react';
import {ScrollView,StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import type {AppStore} from '../store/useAppStore';
import {filtrerRecentes,filtreRecentesDefaut,jourSaisie,montantCourt,statistiquesRecentes,type FiltreRecentes,type SaisieRecente,type StatistiquesRecentes} from '../domain/saisieCarnet';
import {grouperParJour} from '../domain/fenetreSuivi';
import {dateLocale,jourISO} from '../programmes/finance';
import {dateCourte} from './CartesRapides';
import {formatMontant} from '../utils/finance';
import {IconeCategorie} from './Icone';
import FeuilleSuivi from './FeuilleSuivi';

const PAS=30;
const nombre=(n:number)=>formatMontant(n).replace(/\s*FCFA$/,'');
const signe=(a:SaisieRecente)=>(a.neutre?'⇄ ':a.sens==='entree'?'+ ':'− ')+nombre(a.montant);
const heure=(iso:string)=>new Date(iso).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const eco=(n:number|null)=>n===null?'–':(n>0?'+':n<0?'−':'')+Math.abs(n)+' %';
const couleurEco=(n:number|null)=>n===null||n===0?Colors.ink:n>0?Colors.positive:Colors.negative;
const hier=(ref:string)=>{const d=dateLocale(ref);d.setDate(d.getDate()-1);return jourISO(d);};
const quand=(a:SaisieRecente,ref:string)=>a.prevision?'prévu le '+dateCourte(a.prevueLe||a.dateISO):a.dateISO===ref?a.heure||heure(a.enregistreLe):a.dateISO===hier(ref)?'hier':dateCourte(a.dateISO);
const titreJour=(iso:string,ref:string)=>{if(iso===ref)return'Aujourd’hui';if(iso===hier(ref))return'Hier';const t=dateLocale(iso).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:iso.slice(0,4)===ref.slice(0,4)?undefined:'numeric'});return t.charAt(0).toUpperCase()+t.slice(1);};
const accessible=(a:SaisieRecente,ref:string)=>a.libelle+', '+(a.sens==='entree'?'entrée de ':'')+formatMontant(a.montant)+', '+quand(a,ref);

const cibleListe=(a:SaisieRecente)=>a.prevision?{posteId:a.id.replace('prevision|','')}:{operationId:a.operationId};
export function LigneJour({stats,onPress}:{stats:StatistiquesRecentes;onPress:()=>void}){
 return <TouchableOpacity testID="f4-saisie-jour" accessibilityRole="button" accessibilityLabel={'Aujourd’hui : '+stats.lignes+' lignes, '+formatMontant(stats.depense)+' dépensés, éco '+eco(stats.eco)+'. Ouvrir les récentes saisies'} onPress={onPress} hitSlop={{top:8,bottom:8}} style={s.jour}><Text numberOfLines={1} style={s.jourTexte}><Text style={{color:Colors.inkSoft,fontWeight:'600'}}>Aujourd’hui</Text>  {stats.lignes} ligne{stats.lignes>1?'s':''}  ·  {montantCourt(stats.depense)}  ·  Éco <Text style={{color:couleurEco(stats.eco)}}>{eco(stats.eco)}</Text></Text></TouchableOpacity>;
}
/** Quelques lignes à plat, pour confirmer. Un toucher ouvre la fenêtre, un glissement montre les plus anciennes. */
export default function RecentesSaisies({liste,frais,repliee,onReplier,onOuvrir,stats,hauteur,note,onAnnuler,action,sansJour}:{action?:{label:string;onPress:()=>void};sansJour?:boolean;note?:string;onAnnuler?:()=>void;liste:SaisieRecente[];frais?:string;repliee:boolean;onReplier:()=>void;onOuvrir:()=>void;stats:StatistiquesRecentes;hauteur:number}){
 const ref=jourISO();
 return <View testID="f4-saisie-recentes">
  <TouchableOpacity accessibilityRole="button" accessibilityLabel={repliee?'Dérouler les récentes saisies':'Masquer les récentes saisies'} accessibilityState={{expanded:!repliee}} onPress={onReplier} style={s.titre}><Text style={s.titreTexte}>Récentes saisies</Text><Ionicons name={repliee?'chevron-forward':'chevron-down'} size={14} color={Colors.inkMuted}/></TouchableOpacity>
  {repliee?null:!liste.length?<Text style={[s.vide,{minHeight:hauteur}]}>Vos dernières saisies apparaîtront ici.</Text>:<ScrollView testID="f4-saisie-recentes-liste" nestedScrollEnabled showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{height:hauteur}}>
   <TouchableOpacity activeOpacity={.7} accessibilityRole="button" accessibilityLabel="Ouvrir les récentes saisies" onPress={onOuvrir}><View>{liste.slice(0,PAS).map((a,i)=>{const neuve=!!frais&&a.operationId===frais||!!frais&&a.id==='prevision|'+frais;return <View key={a.id} testID="f4-saisie-recente" style={[s.ligne,{height:hauteur===66?22:hauteur/5,opacity:neuve?1:Math.max(.62,1-i*.09)}]}>{neuve?<Ionicons name="checkmark" size={16} color={Colors.positive}/>:<IconeCategorie categorie={a.categorie||a.libelle} taille={15}/>}<Text numberOfLines={1} style={[s.nom,neuve&&{color:Colors.ink}]}>{a.libelle}</Text><Text numberOfLines={1} style={s.quand}>{quand(a,ref)}</Text><Text style={[s.montant,a.sens==='entree'&&!a.prevision&&{color:Colors.positive},a.prevision&&{color:Colors.inkMuted},neuve&&{fontWeight:'600'}]}>{signe(a)}</Text>{a.sens==='sortie'?<AccesListe cible={cibleListe(a)} style={{height:20,marginLeft:-4}}/>:null}</View>;})}</View></TouchableOpacity>
  </ScrollView>}
  {note?<View testID="f4-saisie-confirmation" style={s.note}><Ionicons name="checkmark-circle-outline" size={15} color={Colors.positive}/><Text accessibilityLiveRegion="polite" numberOfLines={2} style={s.noteTexte}>{note}</Text>{onAnnuler?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Annuler cette opération" onPress={onAnnuler} hitSlop={{top:8,bottom:10,left:10}} style={{height:30,justifyContent:'center'}}><Text style={s.lienTexte}>Annuler</Text></TouchableOpacity>:null}{action?<TouchableOpacity accessibilityRole="button" accessibilityLabel={action.label} onPress={action.onPress} hitSlop={{top:8,bottom:10}} style={{height:30,justifyContent:'center'}}><Text style={s.lienTexte}>{action.label}</Text></TouchableOpacity>:null}</View>:sansJour?null:<LigneJour stats={stats} onPress={onOuvrir}/>}
 </View>;
}
const periodes=[['jour','Aujourd’hui'],['semaine','7 jours'],['tout','Tout']] as const,types=[['sortie','Sorties'],['entree','Entrées'],['prevue','Prévues']] as const;
/** Fenêtre à 75 % au plus : filtres et statistiques fixes, lignes qui défilent. Le filtre est retrouvé à la prochaine ouverture. */
export function FenetreRecentes({root,contexte,liste,filtre,onFiltre,derniere,onAnnuler,onCorriger,onDetail,onClose}:{root:AppStore;contexte:string;liste:SaisieRecente[];filtre:FiltreRecentes;onFiltre:(f:FiltreRecentes)=>void;derniere?:string;onAnnuler:(a:SaisieRecente)=>void;onCorriger:(a:SaisieRecente)=>void;onDetail:(a:SaisieRecente)=>void;onClose:()=>void}){
 const ref=jourISO(),[plein,setPlein]=useState(false),[limite,setLimite]=useState(60);
 const lignes=useMemo(()=>filtrerRecentes(liste,filtre,ref),[liste,filtre,ref]),stats=useMemo(()=>statistiquesRecentes(root,contexte,lignes),[root,contexte,lignes]);
 const groupes=grouperParJour(lignes.slice(0,limite).map(a=>({...a,op:a.dateISO,dateISO:jourSaisie(a)}))).sort((a,b)=>b[0].localeCompare(a[0]));
 const Puce=({actif,label,onPress}:{actif:boolean;label:string;onPress:()=>void})=><TouchableOpacity accessibilityRole="button" accessibilityLabel={'Filtrer : '+label} accessibilityState={{selected:actif}} aria-pressed={actif} onPress={onPress} style={s.puce}><Text style={[s.puceTexte,actif&&{color:Colors.accent,fontWeight:'600'}]}>{label}</Text></TouchableOpacity>;
 const mesure=(nom:string,valeur:string,couleur:string=Colors.ink)=><View key={nom} style={{flexGrow:1,flexShrink:1}}><Text style={s.statNom}>{nom}</Text><Text numberOfLines={1} style={[s.statValeur,{color:couleur}]}>{valeur}</Text></View>;
 return <FeuilleSuivi titre="Récentes saisies" testID="f4-recentes" part={.75} plein={plein} onClose={onClose} actions={<TouchableOpacity accessibilityRole="button" accessibilityLabel={plein?'Réduire la fenêtre':'Afficher en plein écran'} aria-pressed={plein} onPress={()=>setPlein(v=>!v)} style={s.rond}><Ionicons name={plein?'contract-outline':'expand-outline'} size={20} color={Colors.inkSoft}/></TouchableOpacity>} fixe={<View>
  <View style={s.filtres}><View style={s.groupe}>{periodes.map(([k,l])=><Puce key={k} label={l} actif={filtre.periode===k} onPress={()=>onFiltre({...filtre,periode:k})}/>)}</View><View style={s.groupe}>{types.map(([k,l])=><Puce key={k} label={l} actif={filtre.type===k} onPress={()=>onFiltre({...filtre,type:filtre.type===k?filtreRecentesDefaut.type:k})}/>)}</View></View>
  <View testID="f4-recentes-stats" style={s.stats}>{mesure('Lignes',String(stats.lignes))}{mesure('Dépensé',nombre(stats.depense))}{mesure('Reçu',nombre(stats.recu))}{mesure('Éco',eco(stats.eco),couleurEco(stats.eco))}</View>
  {stats.categorie?<Text style={s.surtout}>Surtout {stats.categorie.nom}, {stats.categorie.part} % des dépenses</Text>:null}
 </View>}>
  {!lignes.length?<Text style={[s.vide,{paddingVertical:18}]}>Aucune saisie pour ce filtre.</Text>:null}
  {groupes.map(([jour,l])=><View key={jour}><Text style={s.sousTitre}>{titreJour(jour,ref)}</Text>{l.map(a=><View key={a.id}><TouchableOpacity testID="f4-recentes-ligne" accessibilityRole="button" accessibilityLabel={accessible({...a,dateISO:a.op},ref)} disabled={!a.activite} onPress={()=>onDetail(a)} style={s.op}><IconeCategorie categorie={a.categorie||a.libelle} taille={21}/><View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={s.opNom}>{a.libelle}</Text><Text numberOfLines={1} style={s.opDetail}>{[jourISO(new Date(a.enregistreLe))===jour&&!a.activite?.coffre&&!a.activite?.cotisation?heure(a.enregistreLe):'',a.activite?.coffre?'Payé avec le coffre « '+a.activite.coffre+' »':a.activite?.cotisation?'Payé avec la cotisation « '+a.activite.cotisation+' »':a.categorie||'Non classé',a.prevision?'prévu le '+dateCourte(a.op):''].filter(Boolean).join(' · ')}</Text></View><View><Text style={[s.opMontant,a.prevision?{color:Colors.inkMuted}:a.sens==='entree'&&{color:Colors.positive}]}>{signe(a)}</Text><Text style={[s.opDetail,{textAlign:'right'}]}>{a.prevision?'Solde inchangé':a.soldeApres===undefined?'':'Solde '+nombre(a.soldeApres)}</Text></View>{a.sens==='sortie'?<AccesListe contexte={contexte} cible={cibleListe(a)} style={{height:44,width:32,marginHorizontal:-6}}/>:null}</TouchableOpacity>
   {derniere&&a.operationId===derniere?<View style={s.juste}><TouchableOpacity accessibilityRole="button" accessibilityLabel={'Annuler '+a.libelle} onPress={()=>onAnnuler(a)} style={s.lien}><Text style={s.lienTexte}>Annuler</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel={'Corriger '+a.libelle} onPress={()=>onCorriger(a)} style={s.lien}><Text style={s.lienTexte}>Corriger</Text></TouchableOpacity></View>:null}</View>)}</View>)}
  {lignes.length>limite?<TouchableOpacity accessibilityRole="button" onPress={()=>setLimite(n=>n+60)} style={[s.lien,{alignItems:'center'}]}><Text style={s.lienTexte}>Voir les plus anciennes</Text></TouchableOpacity>:null}
 </FeuilleSuivi>;
}
const s=StyleSheet.create({
 titre:{height:32,flexDirection:'row',alignItems:'center',gap:5,alignSelf:'flex-start',paddingRight:12},titreTexte:{fontSize:12.5,lineHeight:18,fontWeight:'600',color:Colors.inkMuted},
 ligne:{flexDirection:'row',alignItems:'center',gap:8},nom:{flexShrink:1,fontSize:13,lineHeight:19,color:Colors.inkSoft},quand:{flexGrow:1,fontSize:12,lineHeight:18,color:Colors.inkMuted},montant:{fontSize:13,lineHeight:19,fontWeight:'500',color:Colors.inkSoft,fontVariant:['tabular-nums']},
 note:{minHeight:30,marginTop:4,flexDirection:'row',alignItems:'center',gap:7},noteTexte:{flex:1,fontSize:12.5,lineHeight:16,color:Colors.ink},
 jour:{height:30,justifyContent:'center',marginTop:4,paddingHorizontal:11,borderRadius:11,borderWidth:1,borderColor:Colors.hairline},jourTexte:{fontSize:12.5,lineHeight:18,color:Colors.inkMuted},vide:{fontSize:13,lineHeight:19,color:Colors.inkMuted},
 rond:{width:44,height:44,alignItems:'center',justifyContent:'center'},filtres:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',marginHorizontal:-5},groupe:{flexDirection:'row'},puce:{height:44,justifyContent:'center',paddingHorizontal:5},puceTexte:{fontSize:12.5,lineHeight:18,color:Colors.inkMuted},
 stats:{flexDirection:'row',gap:10,borderTopWidth:1,borderColor:Colors.hairline,paddingTop:8,paddingBottom:4},statNom:{fontSize:11.5,lineHeight:16,color:Colors.inkMuted},statValeur:{fontSize:14,lineHeight:20,fontWeight:'600',fontVariant:['tabular-nums']},surtout:{fontSize:12,lineHeight:17,color:Colors.inkMuted,paddingBottom:7},
 sousTitre:{fontSize:12.5,lineHeight:18,fontWeight:'600',color:Colors.inkMuted,paddingTop:10,paddingBottom:6},op:{minHeight:54,flexDirection:'row',alignItems:'center',gap:12,borderTopWidth:1,borderColor:Colors.hairline},opNom:{fontSize:15,lineHeight:21,fontWeight:'500',color:Colors.ink},opDetail:{fontSize:12.5,lineHeight:18,color:Colors.inkMuted},opMontant:{fontSize:15,lineHeight:21,fontWeight:'600',color:Colors.ink,textAlign:'right',fontVariant:['tabular-nums']},
 juste:{flexDirection:'row',gap:22,paddingLeft:33,marginTop:-6},lien:{minHeight:44,justifyContent:'center'},lienTexte:{fontSize:13.5,lineHeight:19,fontWeight:'600',color:Colors.accent},
});
