/** Bandeau du plan : valeurs interrogeables, échéances et couverture réelle. */
import React,{useState} from 'react';
import {StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import {Colors,Spacing,Weight} from '../constants/theme';
import {bornesPeriode,depensesPrevues} from '../domain/periode';
import {enumererEcheances} from '../domain/echeances';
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
 const store=useAppStore(),[composition,setComposition]=useState(false),[solde,setSolde]=useState(false),[couverture,setCouverture]=useState(false),[payeOuvert,setPayeOuvert]=useState(false),[resteSeul,setResteSeul]=useState(false),[rapprocher,setRapprocher]=useState(false);
 const bornes=periodeLibre??bornesPeriode(vue,new Date()),debut=jourISO(bornes.debut),fin=jourISO(bornes.fin);
 const resultat=useResultatsFinanciers(fin),suite=useResultatsFinanciers();
 const echeances=store.echeancesMini?.filter(e=>e.dateInitialeISO>=debut&&e.dateInitialeISO<=fin)??enumererEcheances(store,debut,fin);
 const reel=store.validations.filter(v=>v.date>=debut&&v.date<=fin).reduce((n,v)=>n+v.montantReel,0);
 const imprevu=store.validations.filter(v=>v.date>=debut&&v.date<=fin&&v.imprévu).reduce((n,v)=>n+v.montantReel,0);
 const montantRestant=echeances.reduce((n,e)=>n+e.reste,0);
 const prevu=echeances.reduce((n,e)=>n+e.prevu,0);
 const budgetProgramme=periodeLibre?Math.max(0,periodeLibre.total-montantRestant):depensesPrevues(store.charges,store.engagements,store.besoins,vue,new Date(),store.programmes).items.filter(i=>i.type==='programme').reduce((n,i)=>n+i.montant,0);
 const restant=montantRestant+budgetProgramme,total=prevu+budgetProgramme,payePlan=echeances.reduce((n,e)=>n+e.paye,0);
 const avancement=total>0?Math.min(1,payePlan/total):0,d=resultat.diagnostic,final=d.serie[d.serie.length-1]?.solde??store.soldeActuel;
 const alerteSuite=resultat.sante.etat!=='risque'&&suite.sante.etat==='risque';
 return <View style={s.carte} nativeID="f4-plan-summary">
  <View style={s.haut}><TouchableOpacity style={{flex:1}} accessibilityRole="button" accessibilityLabel="Consulter le solde disponible" onPress={()=>setSolde(true)}><Text style={s.cle}>SOLDE ACTUEL</Text><Text style={s.solde}>{formatMontant(store.soldeActuel)}</Text></TouchableOpacity><TouchableOpacity onPress={onOptions} style={s.options} accessibilityRole="button" accessibilityLabel="Options du plan"><Text style={s.optionsTexte}>⋯</Text></TouchableOpacity></View>
  <View nativeID="f4-plan-measures" style={s.mesures}>{[{label:'Prévu',montant:total},{label:'Payé',montant:reel},{label:'Reste',montant:restant}].map(v=><TouchableOpacity key={v.label} testID="f4-plan-measure" accessibilityRole="button" accessibilityLabel={'Détailler '+v.label.toLowerCase()} onPress={()=>{if(v.label==='Payé')setPayeOuvert(true);else{setResteSeul(v.label==='Reste');setComposition(true);}}} style={s.mesure}><Text style={s.libelle}>{v.label}</Text><Text style={[s.valeur,v.label==='Reste'&&{color:Colors.accent}]} nativeID={v.label==='Prévu'?'f4-plan-prevu':undefined}>{formatMontant(v.montant)}</Text></TouchableOpacity>)}</View>
  {total>0&&<View style={s.barre}><View style={[s.barreRemplissage,{width:(avancement*100)+'%' as any}]}/></View>}
  {imprevu>0&&<Text style={s.imprevu}>Dont imprévus payés : {formatMontant(imprevu)}</Text>}
  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Comprendre la couverture du plan" onPress={()=>setCouverture(true)}><Text style={[s.synthese,{color:couleurResultat(resultat.sante.etat)}]}>{resultat.sante.etat==='risque'?'Difficulté dans cette période':resultat.sante.etat==='incomplet'?'Plan à compléter':'Période couverte selon le plan'}{alerteSuite?' · Attention aux échéances suivantes':' · Détails ›'}</Text></TouchableOpacity>
  <BilanEcheances visible={composition} onClose={()=>setComposition(false)} echeances={resteSeul?echeances.filter(e=>e.reste>0):echeances}/>
  {solde?<SoldeDisponibleFenetre onClose={()=>setSolde(false)} onActualiser={()=>{setSolde(false);if(store.contexteMini)store.ouvrirOperationMini?.();else setRapprocher(true);}}/>:null}
  {rapprocher?<RapprochementSolde visible onClose={()=>setRapprocher(false)}/>:null}
  {payeOuvert?<EspaceExplication initial="depenses-reelles" periodeEcarts={{debutISO:debut,finISO:fin}} onClose={()=>setPayeOuvert(false)}/>:null}
  <FicheInfo visible={couverture} onClose={()=>setCouverture(false)} titre="Couverture du plan" valeur={resultat.sante.conclusion} unite="" explication="La période affichée et la suite du plan sont vérifiées séparément. Les flux incertains sont exclus. Un impayé connu est pris en compte ; une hypothèse d’imprévu reste distincte." details={[{label:'Période affichée',valeur:debut+' → '+fin},{label:'Solde après cette période',valeur:formatMontant(final)},{label:'Minimum sur cette période',valeur:formatMontant(d.soldeMin)},{label:'Suite du plan jusqu’au '+suite.finISO,valeur:suite.sante.conclusion},{label:'Tenue jusqu’au '+suite.tenue.horizonISO,valeur:suite.tenue.conclusion},...resultat.qualite.map(q=>({label:'À préciser',valeur:q}))]}/>
 </View>;
}
const s=StyleSheet.create({carte:{backgroundColor:Colors.darkSoft,paddingHorizontal:Spacing.md,paddingTop:4,paddingBottom:8,gap:4},haut:{flexDirection:'row',alignItems:'center',gap:12},cle:{fontSize:12,letterSpacing:1,fontWeight:Weight.heavy,color:Colors.inkSoft},solde:{fontSize:23,fontWeight:'600',color:Colors.white,letterSpacing:-.5},options:{width:44,height:44,alignItems:'center',justifyContent:'center'},optionsTexte:{fontSize:27,color:Colors.inkSoft},mesures:{flexDirection:'row',gap:12},mesure:{flex:1,minWidth:0,gap:1},libelle:{fontSize:12,color:Colors.inkSoft},valeur:{fontSize:15,fontWeight:Weight.heavy,color:Colors.ink},barre:{height:4,borderRadius:2,backgroundColor:'rgba(255,255,255,.18)',alignSelf:'stretch',overflow:'hidden'},barreRemplissage:{height:4,borderRadius:2,backgroundColor:Colors.accent},imprevu:{fontSize:12.5,fontWeight:'600',color:Colors.caution},synthese:{fontSize:12,color:Colors.inkSoft,lineHeight:18}});
