import React,{useRef,useState} from 'react';
import {ScrollView,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import type {OperationRapide} from '../domain/operationsRapides';
import {montantCourt,type DetailOccurrence,type PosteEpinglable,type ResultatEpingle} from '../domain/saisieCarnet';
import type {NatureSaisie} from '../domain/saisieRapide';
import {dateLocale,jourISO} from '../programmes/finance';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Action} from '../programmes/ui';
import {IconeCategorie} from './Icone';
import FeuilleSuivi from './FeuilleSuivi';

const nombre=(n:number)=>formatMontant(n).replace(/\s*FCFA$/,'');
/** L’année n’est écrite que si elle diffère de l’année en cours. */
export const dateCourte=(iso:string)=>formaterDate(iso).replace(new RegExp(' '+jourISO().slice(0,4)+'$'),'');
type Choix={id:string;facteur:number|null}|undefined;
export function Carte({r,detail,selection,onPress,onLongPress}:{r:OperationRapide;detail:DetailOccurrence;selection:Choix;onPress:()=>void;onLongPress:()=>void}){
 const actif=selection?.id===r.id,entame=!detail.budget&&detail.paye>0&&detail.reste>0;
 return <TouchableOpacity testID="f4-saisie-carte" accessibilityRole="button" accessibilityState={{selected:actif}} aria-pressed={actif} accessibilityLabel={'Raccourci '+r.libelle} accessibilityHint={(entame?'Reste ':'')+(r.budgetSoldeSeul?'montant libre':formatMontant(r.montant))+'. Appui long pour le détail.'} activeOpacity={.8} onPress={onPress} onLongPress={onLongPress} delayLongPress={450} style={[s.carte,actif&&{borderWidth:2,borderColor:Colors.accent}]}>
  {actif&&selection?.facteur?<View style={s.fois}><Text style={s.foisTexte}>×{selection.facteur}</Text></View>:null}
  <IconeCategorie categorie={r.categorie||r.libelle} taille={entame?17:20}/>
  <View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={s.nom}>{r.libelle}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={[s.montant,entame&&{fontSize:11.5}]}>{r.budgetSoldeSeul?'Libre':(entame?'Reste ':'')+nombre(r.montant)}</Text></View>
  {entame?<View style={s.jauge}><View style={[s.jaugeFond,{width:Math.round(Math.min(1,detail.paye/Math.max(detail.prevu,1))*100)+'%' as `${number}%`}]}/></View>:null}
 </TouchableOpacity>;
}
export interface PropsCartes {cartes:OperationRapide[];nature:NatureSaisie;dateISO:string;selection:Choix;detail:(r:OperationRapide)=>DetailOccurrence;repliees:boolean;onReplier:()=>void;onCarte:(r:OperationRapide)=>void;onLong:(r:OperationRapide)=>void;onTout:()=>void;
 epingles:PosteEpinglable[];onEpingle:(p:PosteEpinglable)=>void;onLongEpingle:(p:PosteEpinglable)=>void;chercher:(phrase:string)=>{resultats:ResultatEpingle[];deja?:string};onEpingler:(p:ResultatEpingle)=>void;onListe:()=>void;etroit:boolean;onRecherche:(ouverte:boolean)=>void}
/** Les opérations du jour en deux lignes, puis les épingles, plus petites. */
export default function CartesRapides({cartes,nature,dateISO,selection,detail,repliees,onReplier,onCarte,onLong,onTout,epingles,onEpingle,onLongEpingle,chercher,onEpingler,onListe,etroit,onRecherche}:PropsCartes){
 const [recherche,setRecherche]=useState<string>(),[aide,setAide]=useState(''),champ=useRef<TextInput>(null);
 const ouvrir=(v:boolean)=>{setRecherche(v?'':undefined);setAide('');onRecherche(v);};
 const position=cartes.findIndex(c=>c.id===selection?.id),six=position>5?[...cartes.slice(0,5),cartes[position]]:cartes.slice(0,6),jour=dateISO===jourISO()?'aujourd’hui':'le '+dateCourte(dateISO);
 const {resultats,deja}=recherche===undefined?{resultats:[],deja:undefined}:chercher(recherche),unique=!!recherche?.trim()&&resultats.length===1;
 const poser=(p:ResultatEpingle)=>{onEpingler(p);ouvrir(false);};
 return <View testID="f4-saisie-cartes">
  <View style={s.tete}><TouchableOpacity accessibilityRole="button" accessibilityLabel={repliees?'Dérouler les opérations rapides':'Masquer les opérations rapides'} accessibilityState={{expanded:!repliees}} onPress={onReplier} style={{flexShrink:1,minHeight:44,justifyContent:'center'}}><View><View style={{flexDirection:'row',alignItems:'center',gap:5}}><Text numberOfLines={1} style={[s.titre,etroit&&{fontSize:14.5}]}>Mes opérations rapides</Text><Ionicons name={repliees?'chevron-forward':'chevron-down'} size={15} color={Colors.ink}/></View><Text style={s.sous}>{nature==='entree'?'À recevoir ':'Prévues '}{jour}{repliees&&cartes.length?' · '+cartes.length+' · '+montantCourt(cartes.reduce((n,c)=>n+c.montant,0)):''}</Text></View></TouchableOpacity>
   {!repliees&&cartes.length>6?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Voir toutes les cartes rapides" onPress={onTout} style={{minHeight:44,justifyContent:'center'}}><Text style={s.tout}>Voir tout ({cartes.length}) ›</Text></TouchableOpacity>:null}</View>
  {repliees?null:<>
   {cartes.length?<View style={s.grille}>{six.map(r=><View key={r.id} style={s.case}><Carte r={r} detail={detail(r)} selection={selection} onPress={()=>onCarte(r)} onLongPress={()=>onLong(r)}/></View>)}</View>:<Text testID="f4-operations-rapides-vides" style={s.vide}>{nature==='entree'?'Aucune entrée prévue à recevoir à cette date.':'Aucune dépense prévue à régler à cette date.'}</Text>}
   {recherche===undefined?<ScrollView testID="f4-saisie-epingles" horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={s.epingles}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Épingler" accessibilityHint="Appui long pour voir toute la liste" onPress={()=>ouvrir(true)} onLongPress={onListe} delayLongPress={450} style={[s.epingle,{borderStyle:'dashed',borderColor:Colors.gray300}]}><Ionicons name="pin-outline" size={13} color={Colors.accent}/><Text style={[s.epingleTexte,{color:Colors.accent}]}>Épingler</Text></TouchableOpacity>
    {epingles.map(p=>{const carte=cartes.find(c=>c.posteId===p.posteId),montant=carte?.budgetSoldeSeul?0:carte?.montant??p.montant,actif=selection?.id==='epingle|'+p.cle||!!carte&&selection?.id===carte.id;return <TouchableOpacity key={p.cle} testID="f4-saisie-epingle" accessibilityRole="button" accessibilityLabel={'Épingle '+p.libelle} aria-pressed={actif} accessibilityState={{selected:actif}} onPress={()=>onEpingle(p)} onLongPress={()=>onLongEpingle(p)} delayLongPress={450} style={[s.epingle,actif&&{borderColor:Colors.accent}]}><Text style={s.epingleTexte}>{p.libelle}</Text><Text style={s.epingleMontant}>{montant?nombre(montant):'libre'}{actif&&selection?.id.startsWith('epingle|')&&(selection.facteur||0)>1?' ×'+selection.facteur:''}</Text></TouchableOpacity>;})}
   </ScrollView>:<View testID="f4-saisie-recherche-epingle">
    <View style={s.champ}><Ionicons name="pin-outline" size={16} color={Colors.accent}/><TextInput ref={champ} autoFocus accessibilityLabel="Chercher une opération à épingler" value={recherche} onChangeText={v=>{setRecherche(v);setAide('');}} returnKeyType="done" blurOnSubmit={false} onSubmitEditing={()=>{if(unique)poser(resultats[0]);else if(recherche.trim()&&resultats.length>1)setAide('Plusieurs opérations : touchez la bonne.');}} placeholder="Écrivez pour épingler" placeholderTextColor={Colors.gray400} style={s.saisie}/><TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer la recherche" onPress={()=>ouvrir(false)} style={s.croix}><Ionicons name="close" size={18} color={Colors.inkMuted}/></TouchableOpacity></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={s.epingles}>{resultats.slice(0,12).map(p=><TouchableOpacity key={p.cle} testID="f4-saisie-resultat-epingle" accessibilityRole="button" accessibilityLabel={'Épingler '+p.libelle} onPress={()=>poser(p)} style={[s.epingle,unique&&{borderColor:Colors.accent,backgroundColor:Colors.accentSoft}]}><Text style={s.epingleTexte}>{p.libelle}</Text><Text style={s.epingleMontant}>{p.montant?nombre(p.montant):'libre'}</Text>{unique?<Ionicons name="return-down-back" size={13} color={Colors.accent}/>:null}</TouchableOpacity>)}{!resultats.length?<Text accessibilityLiveRegion="polite" style={[s.vide,{lineHeight:36}]}>{deja?deja+' est déjà épinglée.':recherche.trim()?'Écrivez un nom.':'Rien à épingler pour l’instant.'}</Text>:null}</ScrollView>
    {aide?<Text accessibilityLiveRegion="polite" style={s.vide}>{aide}</Text>:null}
   </View>}
  </>}
 </View>;
}
const Ligne=({icone,label,onPress}:{icone:React.ComponentProps<typeof Ionicons>['name'];label:string;onPress:()=>void})=><TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.ligne}><Ionicons name={icone} size={20} color={Colors.accent}/><Text style={s.ligneTexte}>{label}</Text></TouchableOpacity>;
/** Appui long : l’occurrence choisie, ce qu’il en reste, et toujours l’accès à la fiche. */
export function FenetreOccurrence({libelle,categorie,nature,dateISO,detail,montant,onSaisir,onFiche,epinglee,onEpingler,onMasquer,onActions,onClose}:{libelle:string;categorie?:string;nature:NatureSaisie;dateISO?:string;detail?:DetailOccurrence;montant:number;onSaisir:()=>void;onFiche?:()=>void;epinglee:boolean;onEpingler:()=>void;onMasquer?:()=>void;onActions?:()=>void;onClose:()=>void}){
 const entree=nature==='entree',paye=detail?.paye||0,quand=dateISO?dateLocale(dateISO).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}):'';
 const mesure=(nom:string,n:number,or=false)=><View style={{flex:1}}><Text style={s.sous}>{nom}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={[s.valeur,or&&{color:Colors.accent}]}>{nombre(n)}</Text></View>;
 return <FeuilleSuivi titre={libelle} testID="f4-occurrence" detail={(quand?(detail?.budget?'Budget au ':'Occurrence du ')+quand:'Aucune occurrence prévue à cette date')+(categorie?' · '+categorie:'')} onClose={onClose}>
  {detail&&detail.prevu>0?<><View testID="f4-occurrence-mesures" style={s.mesures}>{mesure(entree?'Attendu':detail.budget?'Enveloppe':'Prévu',detail.prevu)}{mesure(entree?'Déjà reçu':'Déjà payé',paye)}{mesure('Reste',detail.reste,true)}</View><View style={s.grandeJauge}><View style={[s.jaugeFond,{width:Math.round(Math.min(1,paye/detail.prevu)*100)+'%' as `${number}%`}]}/></View>
   {detail.versements.map(v=><View key={v.id} style={s.versement}><Text style={s.sous}>{entree?'Reçu':'Payé'} {v.dateISO===jourISO()?'':'le '+dateCourte(v.dateISO)+' '}{v.instant&&jourISO(new Date(v.instant))===v.dateISO?'à '+new Date(v.instant).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):''}</Text><Text style={s.sous}>{nombre(v.montant)}</Text></View>)}</>:null}
  <View style={{marginVertical:12}}><Action label={!montant?'Écrire le montant':paye>0&&!detail?.budget?(entree?'Recevoir':'Payer')+' le reste · '+nombre(montant):'Saisir · '+nombre(montant)} onPress={onSaisir}/></View>
  {onFiche?<Ligne icone="document-text-outline" label={entree?'Voir la fiche de l’entrée':'Voir la fiche de la dépense'} onPress={onFiche}/>:null}
  {onActions?<Ligne icone="options-outline" label="Modifier ou décaler" onPress={onActions}/>:null}
  <Ligne icone="pin-outline" label={epinglee?'Désépingler':'Épingler'} onPress={onEpingler}/>
  {onMasquer?<Ligne icone="eye-off-outline" label="Masquer cette carte" onPress={onMasquer}/>:null}
 </FeuilleSuivi>;
}
export function FenetreEpingles({postes,actives,onBasculer,onClose}:{postes:PosteEpinglable[];actives:PosteEpinglable[];onBasculer:(p:PosteEpinglable)=>void;onClose:()=>void}){
 const cles=new Set(actives.map(a=>a.cle)),tous=[...actives,...postes.filter(p=>!cles.has(p.cle))];
 return <FeuilleSuivi titre="Épingler une opération" detail="Vos épingles restent sous les cartes, même si rien n’est prévu ce jour-là." testID="f4-epingles" part={.75} onClose={onClose}>{tous.length?tous.map(p=>{const oui=cles.has(p.cle);return <TouchableOpacity key={p.cle} accessibilityRole="button" accessibilityLabel={(oui?'Désépingler ':'Épingler ')+p.libelle} aria-pressed={oui} accessibilityState={{selected:oui}} onPress={()=>onBasculer(p)} style={s.ligne}><IconeCategorie categorie={p.categorie||p.libelle} taille={20}/><Text numberOfLines={1} style={[s.ligneTexte,oui&&{color:Colors.accent}]}>{p.libelle}</Text><Text style={s.sous}>{p.montant?nombre(p.montant):'libre'}</Text><Ionicons name={oui?'checkmark':'add'} size={18} color={Colors.accent}/></TouchableOpacity>;}):<Text style={s.vide}>Aucune opération dans votre plan pour ce type.</Text>}</FeuilleSuivi>;
}
export function FenetreCartes({cartes,detail,selection,onCarte,onLong,onClose}:Pick<PropsCartes,'cartes'|'detail'|'selection'|'onCarte'|'onLong'>&{onClose:()=>void}){
 return <FeuilleSuivi titre="Mes opérations rapides" testID="f4-toutes-cartes" onClose={onClose}><View style={[s.grille,{paddingBottom:8}]}>{cartes.map(r=><View key={r.id} style={s.case}><Carte r={r} detail={detail(r)} selection={selection} onPress={()=>onCarte(r)} onLongPress={()=>onLong(r)}/></View>)}</View></FeuilleSuivi>;
}
const s=StyleSheet.create({
 tete:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10,marginBottom:4},titre:{fontSize:16,lineHeight:21,fontWeight:'600',color:Colors.ink,flexShrink:1},sous:{fontSize:12.5,lineHeight:18,color:Colors.inkMuted},tout:{fontSize:13.5,lineHeight:19,color:Colors.accent},vide:{fontSize:13,lineHeight:19,color:Colors.inkMuted,paddingVertical:4},
 grille:{flexDirection:'row',flexWrap:'wrap',marginHorizontal:-4},case:{width:'33.333%',padding:4},
 carte:{height:56,flexDirection:'row',alignItems:'center',gap:8,paddingLeft:9,paddingRight:5,borderRadius:15,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.card,overflow:'hidden'},nom:{fontSize:13.5,lineHeight:18,fontWeight:'600',color:Colors.ink},montant:{fontSize:13,lineHeight:18,color:Colors.inkSoft},
 fois:{position:'absolute',top:0,right:0,paddingHorizontal:7,borderBottomLeftRadius:10,backgroundColor:Colors.accent},foisTexte:{fontSize:12,lineHeight:17,fontWeight:'700',color:Colors.canvas},
 jauge:{position:'absolute',left:10,right:10,bottom:4,height:2.5,borderRadius:2,backgroundColor:Colors.gray300,overflow:'hidden'},jaugeFond:{height:'100%',backgroundColor:Colors.accent},grandeJauge:{height:5,borderRadius:3,backgroundColor:Colors.gray300,overflow:'hidden',marginTop:10,marginBottom:6},
 epingles:{gap:7,paddingVertical:8,alignItems:'center'},epingle:{height:36,flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:11,borderRadius:18,borderWidth:1,borderColor:Colors.hairline},epingleTexte:{fontSize:12.5,lineHeight:18,color:Colors.inkSoft},epingleMontant:{fontSize:12,lineHeight:18,color:Colors.inkMuted},
 champ:{height:46,marginTop:8,flexDirection:'row',alignItems:'center',gap:8,paddingLeft:13,borderRadius:15,borderWidth:1.5,borderColor:Colors.accent,backgroundColor:Colors.darkSoft},saisie:{flex:1,minWidth:0,height:42,padding:0,fontSize:16,color:Colors.ink,borderWidth:0,...({outlineStyle:'none'} as object)},croix:{width:44,height:44,alignItems:'center',justifyContent:'center'},
 ligne:{minHeight:52,flexDirection:'row',alignItems:'center',gap:12,borderTopWidth:1,borderColor:Colors.hairline},ligneTexte:{flex:1,fontSize:15,lineHeight:21,fontWeight:'500',color:Colors.ink},
 mesures:{flexDirection:'row',gap:10,borderTopWidth:1,borderColor:Colors.hairline,paddingTop:10,marginTop:4},valeur:{fontSize:18,lineHeight:26,fontWeight:'600',color:Colors.ink},versement:{flexDirection:'row',justifyContent:'space-between'},
});
