import React,{useMemo,useState} from 'react';
import {View,Text,TouchableOpacity,StyleSheet,useWindowDimensions} from 'react-native';
import {Colors} from '../constants/theme';
import {useAppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from '../domain/resultats';
import {calendrierPeriodes,historiqueCalendrier,futurCalendrier,type CaseCalendrier,type StatutCalendrier} from '../domain/calendrierFocus';
import {dateLocale,jourISO} from '../programmes/finance';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import type {PeriodeVue} from '../domain/periode';
import FicheInfo from './FicheInfo';
import {Action} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import EspaceExplication from './EspaceExplication';
import {calculerEcartsPeriode} from '../domain/ecarts';
import usePlanAjustement from '../hooks/usePlanAjustement';

const vues:PeriodeVue[]=['jour','semaine','mois'];
const noms={jour:'Jour',semaine:'Semaine',mois:'Mois'};
const couleurs={bon:Colors.positive,partiel:Colors.accent,danger:Colors.negative,neutre:Colors.inkMuted,inconnu:Colors.inkMuted};
const fonds={bon:Colors.positiveSoft,partiel:Colors.accentSoft,danger:Colors.negativeSoft,neutre:Colors.canvas,inconnu:Colors.canvas};
const symbole=(statut:StatutCalendrier,futur:boolean)=>({bon:'✓',partiel:'◐',danger:futur?'!':'×',neutre:'·',inconnu:''}[statut]);
const nom=(statut:StatutCalendrier,futur:boolean)=>({bon:futur?'Couvert':'Validé',partiel:futur?'Risque':'Partiel',danger:futur?'Danger':'Raté',neutre:futur?'Sans engagement':'Sans mouvement',inconnu:'Non évalué'}[statut]);
const pct=(n:number|null)=>n===null?'Non applicable':n.toLocaleString('fr-FR',{maximumFractionDigits:2})+' %';

/** Le même calendrier sert l’accueil et le Suivi. Avec `onChoisir`, toucher une case
 * filtre la liste appelante au lieu d’ouvrir la fiche du jour. */
export default function CalendrierFocus({r,futurInitial=false,onChoisir}:{r:ResultatsFinanciers;futurInitial?:boolean;onChoisir?:(c:CaseCalendrier,futur:boolean)=>void}){
 const store=useAppStore(),h=usePlanAjustement(),{width}=useWindowDimensions();
 const [futur,setFutur]=useState(futurInitial),[vue,setVue]=useState<PeriodeVue>('jour'),[ancre,setAncre]=useState(r.referenceISO.slice(0,7)+'-01');
 const [selection,setSelection]=useState<CaseCalendrier>(),[plus,setPlus]=useState(false),[simulation,setSimulation]=useState(false);
 const [destination,setDestination]=useState<'historique'|'projection'|'solution'|'imprevus'|'prevu'>();
 const sim=simulation&&!!h.plan?.modifications.length&&h.simulation?.resultats;
 const resultats=sim||r;
 const cases=useMemo(()=>calendrierPeriodes(ancre,vue),[ancre,vue]);
 const donnees=useMemo(()=>{
  const debut=cases[0].debutISO,fin=cases[cases.length-1].finISO;
  const source=!futur&&debut<=r.referenceISO?calculerEcartsPeriode(store,debut,fin<r.referenceISO?fin:r.referenceISO):undefined;
  return cases.map(c=>futur?futurCalendrier(resultats,c):historiqueCalendrier(store,c,r.referenceISO,source));
 },[cases,futur,resultats,store,r.referenceISO]);
 const historique=selection&&!futur?historiqueCalendrier(store,selection,r.referenceISO):undefined;
 const projection=selection&&futur?futurCalendrier(resultats,selection):undefined;
 const statut=historique?.statut||projection?.statut||'inconnu';
 const critique=projection?.critique;
 const colonnes=vue==='jour'?7:vue==='semaine'?2:3;
 const decalage=vue==='jour'?(dateLocale(cases[0].debutISO).getDay()+6)%7:0;
 const naviguer=(sens:number)=>{const date=dateLocale(ancre);if(vue==='mois')date.setFullYear(date.getFullYear()+sens);else date.setMonth(date.getMonth()+sens,1);setAncre(jourISO(date));};
 const fermer=()=>{setSelection(undefined);setPlus(false);setDestination(undefined);};
 const ouvrir=(c:CaseCalendrier)=>{if(onChoisir){onChoisir(c,futur);return;}setSelection(c);setPlus(false);};
 const dateTitre=selection?(selection.debutISO===selection.finISO?formaterDate(selection.debutISO):formaterDate(selection.debutISO)+' → '+formaterDate(selection.finISO)):'';
 const details=statut==='inconnu'?[]:historique?[
  {label:'Prévu de référence',valeur:formatMontant(historique.prevu),onPress:()=>setDestination('prevu')},
  {label:'Dépenses réalisées',valeur:formatMontant(historique.reel),onPress:()=>setDestination('historique')},
  {label:'Imprévus payés',valeur:formatMontant(historique.imprevu),onPress:()=>setDestination('imprevus')},
  {label:'Taux d’imprévu',valeur:pct(historique.taux),onPress:()=>setDestination('imprevus')}
 ]:critique?[{label:'Disponible à cette date',valeur:formatMontant(critique.disponible),onPress:()=>setDestination('projection')},{label:'À couvrir ce jour',valeur:formatMontant(critique.sorties),onPress:()=>setDestination('projection')},{label:critique.manque?'Manque ce jour':'Solde restant',valeur:formatMontant(critique.manque||critique.solde),couleur:critique.manque?Colors.negative:undefined,onPress:()=>setDestination('projection')}]:[];
 return <View testID="f4-calendrier-focus" {...((onChoisir?{}:{dataSet:{f4cadre:'oui'}}) as object)} style={[s.carte,onChoisir&&s.nu,!onChoisir&&width<=360&&{marginHorizontal:-12,paddingHorizontal:4}]}>
  <View style={s.commandes}>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Basculer entre historique et futur" onPress={()=>{setFutur(v=>!v);fermer();}} style={s.mode}><Text style={s.modeTexte}>{futur?'Futur':'Historique'} ⇄</Text></TouchableOpacity>
   <View style={s.filtres}>{vues.map(v=><TouchableOpacity key={v} accessibilityRole="button" accessibilityLabel={'Calendrier '+noms[v]} accessibilityState={{selected:vue===v}} onPress={()=>setVue(v)} style={[s.filtre,vue===v&&s.actif]}><Text style={[s.petit,vue===v&&{color:Colors.accent}]}>{noms[v]}</Text></TouchableOpacity>)}</View>
  </View>

  <View style={s.commandes}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Calendrier période précédente" onPress={()=>naviguer(-1)} style={s.fleche}><Text style={s.flecheTexte}>‹</Text></TouchableOpacity><Text style={s.mois}>{vue==='mois'?ancre.slice(0,4):dateLocale(ancre).toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Calendrier période suivante" onPress={()=>naviguer(1)} style={s.fleche}><Text style={s.flecheTexte}>›</Text></TouchableOpacity></View>
  {futur&&!onChoisir&&h.plan?.modifications.length&&h.simulation?<TouchableOpacity accessibilityRole="button" onPress={()=>setSimulation(!simulation)} style={s.mode}><Text style={s.modeTexte}>{sim?'Simulation · revenir au plan réel':'Voir le calendrier simulé'}</Text></TouchableOpacity>:null}
  {vue==='jour'?<View style={s.entetes}>{['L','M','M','J','V','S','D'].map((j,i)=><Text key={i} style={s.entete}>{j}</Text>)}</View>:null}
  <View style={s.grille}>
   {Array.from({length:decalage},(_,i)=><View key={'vide'+i} style={{width:(100/colonnes)+'%' as any}}/>)}
   {cases.map((c,i)=>{const d=donnees[i],today=c.debutISO<=r.referenceISO&&c.finISO>=r.referenceISO;return <View key={c.debutISO} style={{width:(100/colonnes)+'%' as any,padding:1.5}}>
    <TouchableOpacity testID={'f4-calendrier-'+c.debutISO} accessibilityRole="button" accessibilityLabel={c.label+' · '+nom(d.statut,futur)+(today&&!futur?' · provisoire':'')} onPress={()=>ouvrir(c)} style={[s.case,vue!=='jour'&&{minHeight:72},{backgroundColor:fonds[d.statut],borderColor:d.statut==='inconnu'||d.statut==='neutre'?Colors.hairline:couleurs[d.statut]+'99'},today&&{borderWidth:2,borderColor:Colors.inkSoft},!futur&&today&&{borderStyle:'dashed'}]}>
     <Text style={[s.numero,d.statut==='inconnu'&&{color:Colors.inkMuted}]}>{c.label}</Text>{c.intervalle?<Text style={s.intervalle}>{c.intervalle}</Text>:null}<Text style={[s.symbole,{color:couleurs[d.statut]}]}>{symbole(d.statut,futur)}</Text>
    </TouchableOpacity></View>;})}
  </View>
  <View style={s.legende}>{(['bon','partiel','danger'] as const).map(x=><Text key={x} style={[s.petit,{color:couleurs[x]}]}>{symbole(x,futur)} {nom(x,futur)}</Text>)}</View>
  <Text style={s.note}>{futur?'Projection jusqu’au '+formaterDate(resultats.finISO):'Aujourd’hui provisoire · cases grises non évaluées'}</Text>
  {selection&&!destination?<FicheInfo visible onClose={fermer} titre={dateTitre} valeur={nom(statut,futur)} natureValeur="texte" unite="" explication={statut==='inconnu'?'Données insuffisantes ou date hors période.':historique?(historique.provisoire?'Journée en cours. ':'')+(historique.partiel?'Portion historique uniquement.':''):critique?'Jour de référence : '+formaterDate(critique.dateISO)+(projection?.partiel?' · période partielle':''):''} details={details} contenuApres={statut!=='inconnu'?<View><LienFiche label={plus?'Réduire les explications':'Comprendre le calcul'} onPress={()=>setPlus(!plus)}/>{plus?<Text style={s.explication}>{historique?'Réalisé : '+formatMontant(historique.reel)+' · '+historique.impayes+' échéance(s) non tenue(s). Imprévus ÷ prévu de référence × 100.':critique?'Marge : '+pct(critique.marge)+' · la période conserve le jour le plus défavorable.':''}</Text>:null}{vue!=='jour'?<LienFiche label="Voir les jours" onPress={()=>{setAncre((critique?.dateISO||historique?.debutISO||selection.debutISO).slice(0,7)+'-01');setVue('jour');fermer();}}/>:null}</View>:undefined} pied={statut==='inconnu'?undefined:<View style={{gap:8}}><Action label={historique?'Consulter les opérations':'Voir les mouvements'} secondaire={!historique&&statut==='danger'} onPress={()=>setDestination(historique?'historique':'projection')}/>{!historique&&statut==='danger'?<Action label="Trouver une solution" onPress={()=>setDestination('solution')}/>:null}</View>}/>:null}
  {(destination==='historique'||destination==='imprevus'||destination==='prevu')&&historique?<EspaceExplication initial={destination==='imprevus'?'imprevus':destination==='prevu'?'prevu-reel':'depenses-reelles'} periodeEcarts={{debutISO:historique.debutISO,finISO:historique.finISO}} onClose={()=>setDestination(undefined)}/>:null}
  {destination==='projection'&&critique?<EspaceExplication initial="projection" simulationInitiale={!!sim} dateInitiale={critique.dateISO} onClose={()=>setDestination(undefined)}/>:null}
  {destination==='solution'?<EspaceExplication mode="plan" dateInitiale={critique?.dateISO} onClose={()=>setDestination(undefined)}/>:null}
 </View>;
}
const s=StyleSheet.create({
 carte:{backgroundColor:Colors.card,borderWidth:1,borderColor:Colors.hairline,borderRadius:20,padding:12,gap:6,marginTop:12},
 nu:{borderWidth:0,padding:0,marginTop:0,borderRadius:0,backgroundColor:'transparent'},
 commandes:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:4},
 mode:{minHeight:44,justifyContent:'center',paddingHorizontal:4},modeTexte:{color:Colors.accent,fontSize:13,fontWeight:'500'},
 filtres:{flexDirection:'row',flexShrink:1},filtre:{minHeight:44,justifyContent:'center',paddingHorizontal:6,borderBottomWidth:2,borderBottomColor:'transparent'},actif:{borderBottomColor:Colors.accent},
 petit:{fontSize:12,color:Colors.inkSoft},fleche:{minHeight:44,minWidth:36,alignItems:'center',justifyContent:'center'},flecheTexte:{color:Colors.inkSoft,fontSize:24},mois:{fontSize:14,fontWeight:'600',color:Colors.ink,textAlign:'center',flex:1},
 entetes:{flexDirection:'row'},entete:{flex:1,textAlign:'center',color:Colors.inkMuted,fontSize:11},grille:{flexDirection:'row',flexWrap:'wrap'},
 case:{minHeight:44,borderWidth:1,borderRadius:9,alignItems:'center',justifyContent:'center'},numero:{fontSize:12,color:Colors.ink,fontWeight:'500'},intervalle:{fontSize:11,color:Colors.inkSoft,textAlign:'center'},symbole:{fontSize:16,lineHeight:19,fontWeight:'600'},
 legende:{flexDirection:'row',justifyContent:'space-between',gap:3},note:{color:Colors.inkMuted,fontSize:11,lineHeight:17},explication:{color:Colors.inkSoft,fontSize:14,lineHeight:21}
});
