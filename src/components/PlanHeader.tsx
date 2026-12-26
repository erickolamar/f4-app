import AjusterChoix from './AjusterChoix';
import {depensesEligiblesBudget} from '../domain/passerEnBudget';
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
import FeuilleTuiles from './FeuilleTuiles';
import {montantLisible} from '../domain/montants';
import EntreesReelles from './EntreesReelles';
import {fluxExplication,type CibleAjustement} from '../domain/exploration';
export type PeriodePlan={debut:Date;fin:Date;total:number};
export default function PlanHeader({vue='jour',periodeLibre,reduit,onOuvrir}:{vue?:'jour'|'semaine'|'mois';periodeLibre?:PeriodePlan|null;reduit?:boolean;onOuvrir?:()=>void}){
 const [detail,setDetail]=useState(false),[faire,setFaire]=useState(false),[ajuster,setAjuster]=useState<{cible?:CibleAjustement}>(),[entree,setEntree]=useState(false),[budget,setBudget]=useState(false);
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
 // Verdict : l'argent suffit-il, et jusqu'à quand ?
 const serie=d.serie.filter(j=>j.iso<=fin),aujourdhui=jourISO(),passe=fin<aujourdhui;
 const pire=serie.reduce<{iso:string;solde:number}|undefined>((m,j)=>!m||j.solde<m.solde?j:m,undefined);
 const minimum=Math.min(store.soldeActuel,pire?pire.solde:store.soldeActuel),mini=d.dateRisqueMini&&d.dateRisqueMini<=fin?d.manqueMini||0:0;
 const manque=!passe&&(minimum<-.005||mini>.005),montantManque=Math.max(mini,-minimum);
 const jourManque=(store.soldeActuel<0?aujourdhui:serie.find(j=>j.solde<0)?.iso)||d.dateRisqueMini||fin;
 const jourLong=(iso:string)=>new Date(iso+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric'});
 const jourCourtISO=(iso:string)=>new Date(iso+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric'});
 const fermeture=periodeLibre||vue==='mois'?'au '+new Date(fin+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):vue==='semaine'?jourLong(fin):'ce soir';
 const veille=(iso:string)=>{const x=new Date(iso+'T12:00:00');x.setDate(x.getDate()-1);return jourISO(x);};
 const incomplet=resultat.sante.etat==='incomplet';
 const titre=passe?'SOLDE ACTUEL':manque?'IL MANQUERA · '+(pire&&minimum<0?jourLong(pire.iso):fermeture):'IL VOUS RESTERA · '+fermeture;
 const grandMontant=passe?store.soldeActuel:manque?montantManque:final;
 const attendu=fluxExplication(store,resultat).filter(f=>f.compartiment==='entrees'&&f.dateISO>=debut&&f.dateISO<=fin).reduce((n,f)=>n+f.montant,0);
 const phrase=incomplet&&!manque?'Couverture à vérifier':!manque?'✓ Tout est couvert'+(attendu?', entrées attendues comprises':''):jourManque>aujourdhui?'Couvert jusqu’à '+jourCourtISO(veille(jourManque)):'Pas couvert dès aujourd’hui';
 const causes=[...echeancesFutures].filter(e=>e.reste>0&&['charge','engagement','besoin'].includes(e.source.type)).sort((a,b)=>b.reste-a.reste).filter((e,i,t)=>t.findIndex(x=>x.source.id===e.source.id)===i).slice(0,2);
 const cible=(e:typeof causes[number]):CibleAjustement=>({type:e.source.type as CibleAjustement['type'],id:e.source.id,dateISO:e.dateISO});
 const barre=total>0?<View style={s.barre}><View style={[s.barreRemplissage,{width:(avancement*100)+'%' as any}]}/></View>:null;
 return <View style={[s.carte,mobile&&s.carteMobile,reduit&&{paddingTop:2,paddingBottom:2}]} nativeID="f4-plan-summary">
  {mobile?<ExpenseSurface solde/>:null}
  {reduit?<View style={{flexDirection:'row',alignItems:'center',gap:12}}><TouchableOpacity testID="f4-entete-reduit" accessibilityRole="button" accessibilityLabel="Rouvrir l’en-tête du plan" onPress={onOuvrir} style={{flex:1,flexDirection:'row',flexWrap:'wrap',alignItems:'center',alignContent:'center',justifyContent:'space-between',columnGap:6,minHeight:44}}><Text style={[s.meta,{fontSize:12}]}>{passe?'Solde':manque?'Manquera':'Restera'} <Text style={{fontSize:14,fontWeight:'700',color:manque?Colors.negative:Colors.white}}>{passe||!manque?formatMontant(grandMontant):montantLisible(grandMontant)}</Text>{manque&&pire&&minimum<0?' · '+jourCourtISO(pire.iso):''}</Text><Text style={[s.meta,{fontSize:12}]}>Reste <Text style={{fontSize:14,fontWeight:'700',color:Colors.accent}}>{montantLisible(restant)}</Text> ⌄</Text></TouchableOpacity></View>:<>
   <View style={s.haut}><TouchableOpacity style={{flex:1}} accessibilityRole="button" accessibilityLabel="Comprendre ce montant" onPress={()=>setDetail(true)}><Text style={[s.cle,{color:manque?Colors.negative:Colors.accent}]}>{titre.toUpperCase()}</Text><MontantAnime rouleau valeur={grandMontant} identite={(store.contexteMini?.id||'personnel')+(manque?'manque':'reste')} style={[s.solde,mobile&&{fontSize:largeur<360?26:34,lineHeight:largeur<360?35:42},manque&&{color:Colors.negative}]}/></TouchableOpacity></View>
   <View nativeID="f4-plan-measures" style={s.mesures}>{[{label:'Solde actuel',montant:store.soldeActuel},{label:'Déjà payé',montant:payePlan},{label:'Reste à payer',montant:restant}].map((v,i)=><TouchableOpacity key={v.label} testID="f4-plan-measure" accessibilityRole="button" accessibilityLabel={'Détailler '+v.label.toLowerCase()} onPress={()=>setDetail(true)} style={s.mesure}><Text style={s.meta}>{v.label}</Text><Text style={[s.gros,i===2&&{color:Colors.accent}]}>{montantLisible(v.montant)}</Text></TouchableOpacity>)}</View>
   <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',columnGap:8}}>
    <TouchableOpacity testID="f4-plan-coverage" accessibilityRole="button" accessibilityLabel="Comprendre la couverture du plan" onPress={()=>{setPlusCouverture(false);setCouverture(true);}} style={{minHeight:30,justifyContent:'center'}}><Text style={[s.synthese,{color:manque?Colors.inkSoft:incomplet?Colors.caution:Colors.positive}]}>{phrase}{manque?' ·':' ›'}</Text></TouchableOpacity>
    {manque?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Que faire ?" onPress={()=>setFaire(true)} style={{minHeight:30,justifyContent:'center'}}><Text style={{color:Colors.accent,fontSize:12,textDecorationLine:'underline'}}>Que faire ?</Text></TouchableOpacity>:null}
   </View>
  </>}
  {barre}
  {detail?<FeuilleTuiles titre="Le détail" onClose={()=>setDetail(false)} tuiles={[
    {label:'Prévu',valeur:formatMontant(total),ton:'blanc',onPress:()=>{setDetail(false);setResteSeul(false);setComposition(true);}},
    {label:'Déjà payé',valeur:formatMontant(payePlan),ton:'bien',onPress:()=>{setDetail(false);setPayeOuvert(true);}},
    {label:'Reste à payer',valeur:formatMontant(restant),ton:'or',onPress:()=>{setDetail(false);setResteSeul(true);setComposition(true);}},
    {label:'Solde actuel',valeur:formatMontant(store.soldeActuel),ton:'blanc',onPress:()=>{setDetail(false);setSolde(true);}},
    {label:'Entrées attendues',valeur:attendu?'+ '+formatMontant(attendu):'aucune',ton:'bien'},
    {label:manque?'Il manquera':'Il restera',valeur:formatMontant(passe?final:grandMontant),ton:manque?'manque':'or',onPress:()=>{setDetail(false);setCouverture(true);}},
  ]}/>:null}
  {faire?<FeuilleTuiles titre={'Il manquera '+formatMontant(montantManque)} onClose={()=>setFaire(false)} tuiles={[
    ...causes.map((e,i)=>({label:i?'Réduire un montant':'Reporter une dépense',valeur:e.libelle+' · '+formatMontant(e.reste),ton:(i?'blanc':'or') as 'blanc'|'or',onPress:()=>{setFaire(false);setAjuster({cible:cible(e)});}})),
    ...(causes.length?[]:[{label:'Ajuster mes dépenses',valeur:'Ouvrir ›',onPress:()=>{setFaire(false);setAjuster({});}}]),
    ...(!store.contexteMini&&depensesEligiblesBudget(store).length?[{label:'Passer en budget',valeur:depensesEligiblesBudget(store)[0].libelle,ton:'blanc' as const,onPress:()=>{setFaire(false);setBudget(true);}}]:[]),
    {label:'Ajouter une entrée d’argent',valeur:formatMontant(montantManque)+' au moins',ton:'bien' as const,onPress:()=>{setFaire(false);if(store.contexteMini)store.gererFondsMini?.();else setEntree(true);}},
  ]}/>:null}
  {budget?<AjusterChoix vueInitiale="budget" onClose={()=>setBudget(false)} onComme={()=>{setBudget(false);setAjuster({});}}/>:null}
  {ajuster?<EspaceExplication mode="ajuster" cible={ajuster.cible} onClose={()=>setAjuster(undefined)}/>:null}
  {entree?<EntreesReelles initialOuvert onClose={()=>setEntree(false)}/>:null}
  {imprevusOuverts?<EspaceExplication initial="imprevus" periodeEcarts={{debutISO:debut,finISO:fin}} onClose={()=>setImprevusOuverts(false)}/>:null}
  <BilanEcheances visible={composition} onClose={()=>setComposition(false)} echeances={resteSeul?echeancesFutures.filter(e=>e.reste>0):echeances}/>
  {solde?<SoldeDisponibleFenetre onClose={()=>setSolde(false)} onActualiser={()=>{setSolde(false);if(store.contexteMini)store.ouvrirOperationMini?.();else setRapprocher(true);}}/>:null}
  {rapprocher?<RapprochementSolde visible onClose={()=>setRapprocher(false)}/>:null}
  <BilanEcheances visible={payeOuvert} mesure="paye" echeances={echeances.filter(e=>e.paye>0)} periodeLabel="Part réglée des échéances sélectionnées" onClose={()=>setPayeOuvert(false)}/>
  <FicheInfo visible={couverture} onClose={()=>setCouverture(false)} titre="Couverture du plan" valeur={resultat.sante.etat==='risque'?'Période non couverte':resultat.sante.etat==='incomplet'?'Couverture à vérifier':'Période couverte'} unite="" explication={debut+' → '+fin} contenuApres={<View style={{gap:12}}><Action label="Voir les échéances de cette période" onPress={()=>{setCouverture(false);setResteSeul(false);setComposition(true);}}/>{imprevu>0?<LienFiche label="Voir les imprévus payés" detail={formatMontant(imprevu)} onPress={()=>{setCouverture(false);setImprevusOuverts(true);}}/>:null}<LienFiche label="Autres repères de couverture" onPress={()=>setPlusCouverture(!plusCouverture)}/>{plusCouverture?<><Text style={u.texte}>Solde après la période : {formatMontant(final)}</Text><Text style={u.texte}>Minimum : {formatMontant(d.soldeMin)}</Text><Text style={u.meta}>Suite jusqu’au {suite.finISO} : {suite.sante.conclusion}</Text><Text style={u.meta}>{suite.tenue.conclusion}</Text>{resultat.qualite.map((q,i)=><Text key={i} style={u.meta}>{q}</Text>)}</>:null}</View>}/>

 </View>;
}
const s=StyleSheet.create({meta:{fontSize:13,color:Colors.inkSoft},gros:{fontSize:19,lineHeight:24,fontWeight:'700',color:Colors.white},carteMobile:{paddingTop:4,paddingBottom:0,gap:2},carte:{backgroundColor:Colors.darkSoft,paddingHorizontal:Spacing.md,paddingTop:4,paddingBottom:8,gap:4},haut:{flexDirection:'row',alignItems:'center',gap:12},cle:{fontSize:12,letterSpacing:.5,fontWeight:Weight.heavy,color:Colors.inkSoft},solde:{fontSize:23,fontWeight:'600',color:Colors.white,letterSpacing:-.5},options:{width:44,height:44,alignItems:'center',justifyContent:'center'},optionsTexte:{fontSize:27,color:Colors.inkSoft},mesures:{flexDirection:'row',gap:8},mesure:{flex:1,minWidth:0,gap:1},libelle:{fontSize:12,color:Colors.inkSoft},valeur:{fontSize:15,fontWeight:Weight.heavy,color:Colors.ink},barre:{height:3,marginHorizontal:-16,backgroundColor:'rgba(255,255,255,.18)',alignSelf:'stretch',overflow:'hidden'},barreRemplissage:{height:3,backgroundColor:Colors.accent},imprevu:{fontSize:12.5,fontWeight:'600',color:Colors.caution},synthese:{fontSize:12,color:Colors.inkSoft,lineHeight:18}});
