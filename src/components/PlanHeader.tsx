import {ExpenseSurface} from '../shared/ExpenseList';
import {Action,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import {calculerEcartsPeriode} from '../domain/ecarts';
/** Bandeau du plan : valeurs interrogeables, échéances et couverture réelle. */
import MontantAnime from './MontantAnime';
import React,{useState} from 'react';
import {StyleSheet,Text,TouchableOpacity,View,useWindowDimensions} from 'react-native';
import {Colors,Spacing,Weight} from '../constants/theme';
import {bornesPeriode,depensesPrevues} from '../domain/periode';
import {enumererEcheances,montantPlanRegle} from '../domain/echeances';
import {jourISO} from '../programmes/finance';
import {formatMontant} from '../utils/finance';
import {useConsommationStore as useAppStore} from '../store/useConsommationStore';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {couleurResultat} from './SyntheseResultats';
import BilanEcheances from './BilanEcheances';
import FicheInfo from './FicheInfo';
import EspaceExplication from './EspaceExplication';
import SoldeDisponibleFenetre from './SoldeDisponibleFenetre';
import RapprochementSolde from './RapprochementSolde';
export type PeriodePlan={debut:Date;fin:Date;total:number};
export default function PlanHeader({vue='jour',periodeLibre,onOptions}:{vue?:'jour'|'semaine'|'mois';periodeLibre?:PeriodePlan|null;onOptions?:()=>void}){
 const largeur=useWindowDimensions().width,mobile=largeur<=480;
 const [imprevusOuverts,setImprevusOuverts]=useState(false),[plusCouverture,setPlusCouverture]=useState(false);
 const store=useAppStore(),[composition,setComposition]=useState(false),[solde,setSolde]=useState(false),[couverture,setCouverture]=useState(false),[payeOuvert,setPayeOuvert]=useState(false),[resteSeul,setResteSeul]=useState(false),[rapprocher,setRapprocher]=useState(false);
 const bornes=periodeLibre??bornesPeriode(vue,new Date()),debut=jourISO(bornes.debut),fin=jourISO(bornes.fin);
 const resultat=useResultatsFinanciers(fin),suite=useResultatsFinanciers();
 const echeances=store.echeancesMini?.filter(e=>e.dateInitialeISO>=debut&&e.dateInitialeISO<=fin)??enumererEcheances(store,debut,fin);
 const reel=store.validations.filter(v=>v.date>=debut&&v.date<=fin).reduce((n,v)=>n+v.montantReel,0);
 const imprevu=calculerEcartsPeriode(store,debut,fin).imprevusGlobaux;
 const echeancesFutures=echeances.filter(e=>!e.dateInactive&&e.dateISO>=jourISO()&&e.dateISO<=fin);
 const montantRestant=echeancesFutures.reduce((n,e)=>n+e.reste,0);
 const prevu=echeances.reduce((n,e)=>n+e.prevu,0);
 const budgetProgramme=periodeLibre?Math.max(0,periodeLibre.total-montantRestant):depensesPrevues(store.charges,store.engagements,store.besoins,vue,new Date(),store.programmes).items.filter(i=>i.type==='programme'&&i.dateISO>=jourISO()).reduce((n,i)=>n+i.montant,0);
 const restant=montantRestant+budgetProgramme,total=prevu+budgetProgramme,payePlan=montantPlanRegle(echeances);
 const avancement=total>0?Math.min(1,payePlan/total):0,d=resultat.diagnostic,final=d.serie[d.serie.length-1]?.solde??store.soldeActuel;
 const alerteSuite=resultat.sante.etat!=='risque'&&suite.sante.etat==='risque';
 return <View style={[s.carte,mobile&&s.carteMobile]} nativeID="f4-plan-summary">
  {mobile?<ExpenseSurface solde/>:null}
  <View style={s.haut}><TouchableOpacity style={{flex:1}} accessibilityRole="button" accessibilityLabel="Consulter le solde disponible" onPress={()=>setSolde(true)}><Text style={[s.cle,mobile&&{color:Colors.accent,fontSize:13}]}>SOLDE ACTUEL</Text><MontantAnime valeur={store.soldeActuel} identite={store.contexteMini?.id||'personnel'} style={[s.solde,mobile&&{fontSize:largeur<360?26:36,lineHeight:largeur<360?35:45}]}/></TouchableOpacity><TouchableOpacity onPress={onOptions} style={s.options} accessibilityRole="button" accessibilityLabel="Options du plan"><Text style={s.optionsTexte}>⋯</Text></TouchableOpacity></View>
  <View nativeID="f4-plan-measures" style={s.mesures}>{[{label:'Prévu',montant:total},{label:'Payé',montant:payePlan},{label:'Reste',montant:restant}].map(v=><TouchableOpacity key={v.label} testID="f4-plan-measure" accessibilityRole="button" accessibilityLabel={'Détailler '+v.label.toLowerCase()} onPress={()=>{if(v.label==='Payé')setPayeOuvert(true);else{setResteSeul(v.label==='Reste');setComposition(true);}}} style={s.mesure}><Text style={[s.libelle,mobile&&{fontSize:13}]}>{v.label}</Text><MontantAnime valeur={v.montant} identite={(store.contexteMini?.id||'personnel')+v.label} format={n=>mobile?formatMontant(n).replace(/\s*FCFA$/,''):formatMontant(n)} style={[s.valeur,mobile&&{fontSize:20,lineHeight:28},v.label==='Reste'&&{color:Colors.accent}]} nativeID={v.label==='Prévu'?'f4-plan-prevu':undefined}/></TouchableOpacity>)}</View>
  {total>0&&<View style={s.barre}><View style={[s.barreRemplissage,{width:(avancement*100)+'%' as any}]}/></View>}
  <TouchableOpacity testID="f4-plan-coverage" accessibilityRole="button" accessibilityLabel="Comprendre la couverture du plan" onPress={()=>{setPlusCouverture(false);setCouverture(true);}} style={{minHeight:48,justifyContent:'center'}}><Text style={[s.synthese,{color:resultat.sante.etat==='risque'?Colors.negative:resultat.sante.etat==='incomplet'?Colors.caution:Colors.inkSoft}]}>{imprevu>0?'Imprévus payés '+formatMontant(imprevu)+' · ':''}{resultat.sante.etat==='risque'?'Période non couverte':resultat.sante.etat==='incomplet'?'Couverture à vérifier':'Période couverte'} ›</Text></TouchableOpacity>
  {imprevusOuverts?<EspaceExplication initial="imprevus" periodeEcarts={{debutISO:debut,finISO:fin}} onClose={()=>setImprevusOuverts(false)}/>:null}
  <BilanEcheances visible={composition} onClose={()=>setComposition(false)} echeances={resteSeul?echeancesFutures.filter(e=>e.reste>0):echeances}/>
  {solde?<SoldeDisponibleFenetre onClose={()=>setSolde(false)} onActualiser={()=>{setSolde(false);if(store.contexteMini)store.ouvrirOperationMini?.();else setRapprocher(true);}}/>:null}
  {rapprocher?<RapprochementSolde visible onClose={()=>setRapprocher(false)}/>:null}
  <BilanEcheances visible={payeOuvert} mesure="paye" echeances={echeances.filter(e=>e.paye>0)} periodeLabel="Part réglée des échéances sélectionnées" onClose={()=>setPayeOuvert(false)}/>
  <FicheInfo visible={couverture} onClose={()=>setCouverture(false)} titre="Couverture du plan" valeur={resultat.sante.etat==='risque'?'Période non couverte':resultat.sante.etat==='incomplet'?'Couverture à vérifier':'Période couverte'} unite="" explication={debut+' → '+fin} contenuApres={<View style={{gap:12}}><Action label="Voir les échéances de cette période" onPress={()=>{setCouverture(false);setResteSeul(false);setComposition(true);}}/>{imprevu>0?<LienFiche label="Voir les imprévus payés" detail={formatMontant(imprevu)} onPress={()=>{setCouverture(false);setImprevusOuverts(true);}}/>:null}<LienFiche label="Autres repères de couverture" onPress={()=>setPlusCouverture(!plusCouverture)}/>{plusCouverture?<><Text style={u.texte}>Solde après la période : {formatMontant(final)}</Text><Text style={u.texte}>Minimum : {formatMontant(d.soldeMin)}</Text><Text style={u.meta}>Suite jusqu’au {suite.finISO} : {suite.sante.conclusion}</Text><Text style={u.meta}>{suite.tenue.conclusion}</Text>{resultat.qualite.map((q,i)=><Text key={i} style={u.meta}>{q}</Text>)}</>:null}</View>}/>

 </View>;
}
const s=StyleSheet.create({carteMobile:{paddingTop:8,paddingBottom:8,gap:3},carte:{backgroundColor:Colors.darkSoft,paddingHorizontal:Spacing.md,paddingTop:4,paddingBottom:8,gap:4},haut:{flexDirection:'row',alignItems:'center',gap:12},cle:{fontSize:12,letterSpacing:1,fontWeight:Weight.heavy,color:Colors.inkSoft},solde:{fontSize:23,fontWeight:'600',color:Colors.white,letterSpacing:-.5},options:{width:44,height:44,alignItems:'center',justifyContent:'center'},optionsTexte:{fontSize:27,color:Colors.inkSoft},mesures:{flexDirection:'row',gap:12},mesure:{flex:1,minWidth:0,gap:1},libelle:{fontSize:12,color:Colors.inkSoft},valeur:{fontSize:15,fontWeight:Weight.heavy,color:Colors.ink},barre:{height:4,borderRadius:2,backgroundColor:'rgba(255,255,255,.18)',alignSelf:'stretch',overflow:'hidden'},barreRemplissage:{height:4,borderRadius:2,backgroundColor:Colors.accent},imprevu:{fontSize:12.5,fontWeight:'600',color:Colors.caution},synthese:{fontSize:12,color:Colors.inkSoft,lineHeight:18}});
