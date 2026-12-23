import {AccesListe,type CibleListe} from './ListeDepenses';
import React,{useMemo,useState} from 'react';
import {ScrollView,StyleSheet,Text,TextInput,TouchableOpacity,View,useWindowDimensions} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import {useAppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from '../domain/resultats';
import type {ActiviteF4} from '../domain/historiqueOperations';
import type {CibleAjustement} from '../domain/exploration';
import {fluxExplication} from '../domain/exploration';
import {chronologieProjection,titreJour} from '../domain/chronologie';
import {bornesSuivi,correspondRecherche,dansBornes,filtresSuivi,grouperParJour,operationsEffectuees,type BornesSuivi,type FiltreSuivi,type OngletSuivi} from '../domain/fenetreSuivi';
import {dateLocale} from '../programmes/finance';
import DateProgramme from '../programmes/DateProgramme';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {TouchableDepense} from './ActionsDepense';
import CalendrierFocus from './CalendrierFocus';
import EspaceExplication from './EspaceExplication';
import FeuilleSuivi from './FeuilleSuivi';
import HistoriqueOperations,{typesLabels} from './HistoriqueOperations';
import {signeMontant} from './ChronologieFinanciere';

const PAS=14;
const court=(n:number)=>signeMontant(n).replace(/\s*FCFA$/,'');
const sansPlus=(n:number)=>signeMontant(n).replace(/^\+ /,'');
type Ligne={cle:string;titre:string;nom:string;detail:string;montant:number;solde?:number|null;cible?:CibleAjustement;liste?:CibleListe;mots?:string[];onPress:()=>void};
type Jour={dateISO:string;net:number;fin?:number;lignes:Ligne[]};

/** Historique et prévision côte à côte. Les fiches, soldes et statuts viennent des moteurs existants. */
export default function EspaceSuivi({r,onAnalyser}:{r:ResultatsFinanciers;onAnalyser:()=>void}){
 const store=useAppStore(),root=useAppStore.getState(),ctx=store.contexteMini?.id||'personnel',{width}=useWindowDimensions(),etroit=width<360;
 const [onglet,setOnglet]=useState<OngletSuivi>('historique'),[filtre,setFiltre]=useState<FiltreSuivi>('tous'),[choix,setChoix]=useState<BornesSuivi>();
 const [periodes,setPeriodes]=useState<Record<OngletSuivi,BornesSuivi>>({historique:{debutISO:r.referenceISO.slice(0,8)+'01',finISO:r.referenceISO},prevision:{debutISO:r.referenceISO,finISO:r.finISO}});
 const [rechercheOuverte,setRechercheOuverte]=useState(false),[recherche,setRecherche]=useState(''),[limite,setLimite]=useState(PAS),[calendrier,setCalendrier]=useState(false);
 const [activite,setActivite]=useState<ActiviteF4>(),[flux,setFlux]=useState<string>(),[tout,setTout]=useState<OngletSuivi>();
 const passe=onglet==='historique',periode=periodes[onglet],bornes=bornesSuivi(filtre,r.referenceISO,periode,choix);
 const activites=useMemo(()=>operationsEffectuees(root,ctx,r.referenceISO),[root,ctx,r.referenceISO]);
 const projection=useMemo(()=>passe?[]:chronologieProjection(fluxExplication(store,r),r.diagnostic.serie.map(j=>[j.iso,j.solde] as [string,number]),r.diagnostic.soldeInitial),[passe,store,r]);
 const jours=useMemo<Jour[]>(()=>{
  if(bornes===null)return[];
  if(passe)return grouperParJour(activites.filter(a=>dansBornes(a.dateISO,bornes))).map(([dateISO,ops])=>({dateISO,net:ops.reduce((n,a)=>n+a.effetSolde,0),lignes:ops.map(a=>{
   const categorie=root.detailsOperations?.[ctx+'|'+(a.operationId||a.source?.id||a.entreeId||a.id)]?.categorie||a.categorie;
   return{cle:a.id,titre:categorie||a.libelle,nom:a.libelle,detail:[categorie&&categorie.toLowerCase()!==a.libelle.toLowerCase()?a.libelle:'',a.type==='imprevu'?'Imprévu':typesLabels[a.type||'']||'',a.dejaRapprochee?'Déjà inclus dans le solde':a.destinationEpargne?'Reçu en épargne':''].filter(Boolean).join(' · '),montant:a.sens==='entree'?a.montant:-a.montant,solde:a.soldeApres,...(a.sens==='sortie'&&a.operationId?{liste:{operationId:a.operationId},mots:root.detailsOperations?.[ctx+'|'+a.operationId]?.details.flatMap(d=>[d.libelle,d.lien||''])}:{}),cible:a.sens==='sortie'?a.source:undefined,onPress:()=>setActivite(a)};
  })}));
  return projection.filter(j=>dansBornes(j.dateISO,bornes)&&j.lignes.length).map(j=>({dateISO:j.dateISO,net:j.variation,fin:j.soldeFinal,lignes:j.lignes.map(f=>({cle:f.cle,titre:f.libelle,nom:f.libelle,detail:f.categorie!==f.libelle?f.categorie:'',montant:f.sens==='entree'?f.montant:-f.montant,solde:f.soldeApres,liste:f.sens==='sortie'&&f.source?{source:f.source as CibleListe['source']}:undefined,cible:f.sens==='sortie'?f.source:undefined,onPress:()=>setFlux(f.cle)}))}));
 },[passe,activites,projection,root,ctx,filtre,bornes?.debutISO,bornes?.finISO,bornes===null]);
 const trouves=recherche.trim()?jours.map(j=>({...j,lignes:j.lignes.filter(l=>correspondRecherche(recherche,[l.titre,l.nom,l.detail,...(l.mots||[])],Math.abs(l.montant)))})).filter(j=>j.lignes.length):jours;
 const changerOnglet=(o:OngletSuivi)=>{setOnglet(o);setChoix(undefined);setLimite(PAS);};
 const choisirFiltre=(f:FiltreSuivi)=>{setFiltre(f);setChoix(undefined);setLimite(PAS);};
 const marge=etroit?14:20;
 // La liste garde sa place derrière une fiche, mais n’est plus annoncée tant que celle-ci est ouverte.
 return <><View testID="f4-espace-suivi" aria-hidden={!!(activite||flux||tout||calendrier)} style={s.racine}>
  <View style={{paddingHorizontal:marge}}>
   <View style={[s.haut,{gap:etroit?14:24}]}>
    <View accessibilityRole="tablist" accessibilityLabel="Suivi" style={{flexDirection:'row',gap:etroit?14:24}}>{(['historique','prevision'] as const).map(o=><TouchableOpacity key={o} testID={'f4-suivi-onglet-'+o} accessibilityRole="tab" accessibilityLabel={o==='historique'?'Historique':'Prévision'} accessibilityState={{selected:onglet===o}} aria-selected={onglet===o} onPress={()=>changerOnglet(o)} style={[s.onglet,onglet===o&&s.ongletActif]}><Text style={[s.ongletTexte,etroit&&{fontSize:18},onglet===o&&{color:Colors.ink}]}>{o==='historique'?'Historique':'Prévision'}</Text></TouchableOpacity>)}</View>
    <View style={s.actions}>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ouvrir le calendrier" onPress={()=>setCalendrier(true)} style={s.rond}><Ionicons name="calendar-outline" size={23} color={Colors.inkSoft}/></TouchableOpacity>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel="Analyser mon plan" onPress={onAnalyser} style={s.rond}><Svg width={25} height={25} viewBox="0 0 24 24" fill="none"><Path d="M18.5 10.5a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM16.3 16.3l5.2 5.2M7.2 13.5v-2M10.5 13.5V7.5M13.8 13.5V9.7" stroke={Colors.accent} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"/></Svg></TouchableOpacity>
    </View>
   </View>
   {rechercheOuverte?<View style={s.barre}><Ionicons name="search-outline" size={17} color={Colors.inkMuted}/><TextInput autoFocus accessibilityLabel="Rechercher une opération" placeholder="Nom, catégorie ou montant" placeholderTextColor={Colors.gray400} value={recherche} onChangeText={v=>{setRecherche(v);setLimite(PAS);}} returnKeyType="search" autoCorrect={false} style={s.champ}/><TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer la recherche" onPress={()=>{setRecherche('');setRechercheOuverte(false);}} style={[s.rond,{marginRight:-12}]}><Ionicons name="close" size={19} color={Colors.inkMuted}/></TouchableOpacity></View>
   :<View testID="f4-suivi-filtres" style={s.barre}>{filtresSuivi.map(([f,label])=>{const actif=!choix&&filtre===f;return <TouchableOpacity key={f} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected:actif}} aria-pressed={actif} onPress={()=>choisirFiltre(f)} style={s.filtre}><Text numberOfLines={1} style={[s.filtreTexte,etroit&&{fontSize:12},actif&&{color:Colors.accent}]}>{label}</Text></TouchableOpacity>;})}<TouchableOpacity accessibilityRole="button" accessibilityLabel="Rechercher une opération" onPress={()=>setRechercheOuverte(true)} style={[s.rond,{marginRight:-12}]}><Ionicons name="search-outline" size={19} color={Colors.inkMuted}/></TouchableOpacity></View>}
   {choix?<TouchableOpacity testID="f4-suivi-choix" accessibilityRole="button" accessibilityLabel="Retirer la date choisie au calendrier" onPress={()=>setChoix(undefined)} style={s.choix}><Text style={s.choixTexte}>{choix.debutISO===choix.finISO?dateLocale(choix.debutISO).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}):formaterDate(choix.debutISO)+' → '+formaterDate(choix.finISO)}</Text><Ionicons name="close" size={16} color={Colors.accentDark}/></TouchableOpacity>
   :filtre==='periode'?<View><View style={s.dates}><View style={s.date}><DateProgramme label="Du" value={periode.debutISO} onChange={v=>setPeriodes(p=>({...p,[onglet]:{...p[onglet],debutISO:v}}))}/></View><View style={s.date}><DateProgramme label="Au" value={periode.finISO} onChange={v=>setPeriodes(p=>({...p,[onglet]:{...p[onglet],finISO:v}}))}/></View></View>{bornes===null?<Text accessibilityRole="alert" style={s.erreur}>La date de fin doit suivre la date de début.</Text>:null}</View>:null}
  </View>
  <ScrollView key={onglet} testID="f4-suivi-liste" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:marge,paddingTop:6,paddingBottom:24}}>
   {trouves.slice(0,limite).map(j=><View key={j.dateISO} testID="f4-suivi-jour" style={s.jour}>
    <View style={s.num}>{j.dateISO?<><Text style={s.numero}>{dateLocale(j.dateISO).getDate()}</Text><Text style={s.moisCourt}>{dateLocale(j.dateISO).toLocaleDateString('fr-FR',{month:'short'})}</Text>{j.dateISO.slice(0,4)!==r.referenceISO.slice(0,4)?<Text style={s.moisCourt}>{j.dateISO.slice(0,4)}</Text>:null}</>:<Text style={s.numero}>–</Text>}<View style={s.fil}/></View>
    <View style={{flex:1,minWidth:0}}>
     <View style={s.ligne}><Text numberOfLines={1} style={[s.jourNom,{flexShrink:1}]}>{majuscule(titreJour(j.dateISO,r.referenceISO))}</Text><Text numberOfLines={1} style={s.net}>{recherche.trim()?j.lignes.length+(j.lignes.length>1?' résultats':' résultat'):signeMontant(j.net)}</Text></View>
     {j.lignes.map(l=><TouchableDepense key={l.cle} cible={l.cible} operation={!l.cible&&l.montant<0?{libelle:l.nom,montant:-l.montant}:undefined} testID="f4-suivi-operation" accessibilityRole="button" accessibilityLabel={l.nom} onPress={l.onPress} style={[s.op,{flexDirection:'row',alignItems:'center'}]}>
      <View style={{flex:1,minWidth:0}}><View style={s.ligne}><Text numberOfLines={1} style={s.opNom}>{l.titre}</Text><Text style={[s.opMontant,l.montant>0&&{color:Colors.positive}]}>{court(l.montant)}</Text></View>
      <View style={s.ligne}><Text numberOfLines={1} style={[s.opDetail,{flexShrink:1}]}>{l.detail}</Text>{typeof l.solde==='number'?<Text style={[s.opDetail,l.solde<0&&{color:Colors.negative}]}>Solde {court(l.solde).replace(/^\+ /,'')}</Text>:null}</View></View>{l.liste?<AccesListe contexte={ctx} cible={l.liste} style={{width:32,height:44,marginRight:-8}}/>:null}
     </TouchableDepense>)}
     {j.fin!==undefined&&!recherche.trim()?<View style={[s.ligne,s.fin]}><Text style={s.finTexte}>Solde fin de journée</Text><Text style={[s.finMontant,j.fin<0&&{color:Colors.negative}]}>{sansPlus(j.fin)}</Text></View>:null}
    </View>
   </View>)}
   {!trouves.length?<Text style={s.vide}>{bornes===null?'Corrigez la période pour voir les opérations.':recherche.trim()?'Aucune opération trouvée.':passe?(activites.length?'Aucune opération à cette date.':'Vos opérations effectuées apparaîtront ici.'):projection.some(j=>j.lignes.length)?'Aucun mouvement prévu à cette date.':'Aucun mouvement prévu d’ici au '+formaterDate(r.finISO)+'.'}</Text>:null}
   {trouves.length>limite?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Voir les dates suivantes" onPress={()=>setLimite(n=>n+PAS)} style={s.suite}><Text style={s.suiteTexte}>Voir les dates suivantes</Text></TouchableOpacity>:null}
   {!passe&&trouves.length>0&&trouves.length<=limite&&!bornes&&!recherche.trim()?<Text style={s.horizon}>Prévision jusqu’au {formaterDate(r.finISO)}</Text>:null}
   <TouchableOpacity accessibilityRole="button" accessibilityLabel={passe?'Explorer tout l’historique':'Explorer toute la prévision'} onPress={()=>setTout(onglet)} style={s.suite}><Text style={s.explorer}>{passe?'Autres filtres et catégories':'Comprendre la prévision'} ›</Text></TouchableOpacity>
  </ScrollView>
 </View>
  {calendrier?<FeuilleSuivi titre="Calendrier" testID="f4-suivi-calendrier" onClose={()=>setCalendrier(false)}><CalendrierFocus r={r} futurInitial={!passe} onChoisir={(c,futur)=>{setOnglet(futur?'prevision':'historique');setChoix({debutISO:c.debutISO,finISO:c.finISO});setLimite(PAS);setCalendrier(false);}}/></FeuilleSuivi>:null}
  {activite?<HistoriqueOperations activiteInitiale={activite} onClose={()=>setActivite(undefined)}/>:null}
  {tout==='historique'?<HistoriqueOperations onClose={()=>setTout(undefined)}/>:null}
  {flux?<EspaceExplication initial="projection" fluxInitial={flux} onClose={()=>setFlux(undefined)}/>:null}
  {tout==='prevision'?<EspaceExplication initial="projection" onClose={()=>setTout(undefined)}/>:null}
 </>;
}
const majuscule=(t:string)=>t.charAt(0).toUpperCase()+t.slice(1);
const chiffres={fontVariant:['tabular-nums' as const]};
const s=StyleSheet.create({
 racine:{flex:1,minHeight:0,width:'100%',maxWidth:900,alignSelf:'center'},
 haut:{flexDirection:'row',alignItems:'flex-end',borderBottomWidth:1,borderBottomColor:Colors.gray200,paddingTop:8},
 onglet:{height:46,justifyContent:'center',borderBottomWidth:2,borderBottomColor:'transparent',marginBottom:-1},ongletActif:{borderBottomColor:Colors.accent},
 ongletTexte:{fontSize:21,fontWeight:'600',letterSpacing:-.45,color:Colors.gray400},
 actions:{flexDirection:'row',marginLeft:'auto',marginRight:-10},rond:{width:44,height:44,alignItems:'center',justifyContent:'center'},
 barre:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:50},filtre:{minHeight:44,justifyContent:'center',paddingHorizontal:2},filtreTexte:{fontSize:13,fontWeight:'500',color:Colors.inkMuted},
 champ:{flex:1,minWidth:0,height:44,marginLeft:10,fontSize:16,color:Colors.ink,borderWidth:0,backgroundColor:'transparent'},
 choix:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:44,borderBottomWidth:1,borderBottomColor:Colors.gray200},choixTexte:{fontSize:13,fontWeight:'500',color:Colors.accentDark},
 dates:{flexDirection:'row',gap:12},date:{flex:1,minWidth:0},erreur:{fontSize:13,lineHeight:19,color:Colors.negative,paddingBottom:8},
 jour:{flexDirection:'row',gap:14,paddingTop:12,paddingBottom:14},num:{width:42},numero:{fontSize:28,lineHeight:30,fontWeight:'500',letterSpacing:-.8,color:Colors.accent,...chiffres},moisCourt:{fontSize:12.5,lineHeight:18,color:Colors.inkMuted},fil:{flex:1,width:1,marginTop:8,marginLeft:15,backgroundColor:Colors.gray200},
 ligne:{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',gap:10},jourNom:{fontSize:13,lineHeight:30,color:Colors.inkSoft},net:{fontSize:13,lineHeight:30,fontWeight:'600',color:Colors.accentDark,...chiffres},
 op:{paddingVertical:11,borderTopWidth:1,borderTopColor:Colors.hairline},opNom:{flexShrink:1,minWidth:0,fontSize:15.5,lineHeight:23,fontWeight:'500',color:Colors.ink},opMontant:{fontSize:15.5,lineHeight:23,fontWeight:'600',color:Colors.ink,...chiffres},opDetail:{fontSize:12.5,lineHeight:19,color:Colors.inkMuted,...chiffres},
 fin:{paddingTop:9,borderTopWidth:1,borderTopColor:Colors.gray300},finTexte:{fontSize:13,lineHeight:20,color:Colors.inkSoft},finMontant:{fontSize:13,lineHeight:20,fontWeight:'600',color:Colors.ink,...chiffres},
 vide:{marginVertical:32,textAlign:'center',fontSize:14,lineHeight:21,color:Colors.inkMuted},horizon:{textAlign:'center',fontSize:12.5,lineHeight:19,color:Colors.inkMuted,paddingTop:8},
 suite:{minHeight:48,alignItems:'center',justifyContent:'center'},suiteTexte:{fontSize:14,fontWeight:'600',color:Colors.accent},explorer:{fontSize:13,color:Colors.inkMuted}
});
