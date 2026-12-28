import React,{useEffect,useState} from 'react';
import {StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Colors} from '../constants/theme';
import {useConsommationStore} from '../store/useConsommationStore';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {calculerEcartsPeriode} from '../domain/ecarts';
import {bornesPeriode,type PeriodeVue} from '../domain/periode';
import {fluxExplication} from '../domain/exploration';
import {jourISO} from '../programmes/finance';
import {formatMontant} from '../utils/finance';
import {montantLisible} from '../domain/montants';
import FeuilleTuiles from './FeuilleTuiles';
import EspaceExplication from './EspaceExplication';
import EntreesPlan from './EntreesPlan';
import type {PeriodePlan} from './PlanHeader';

const CLE='f4-plan-detail-masque';
/** Tout ce qui suit la dernière dépense : masquable, chaque ligne dans un cadre, puis Éco. */
export default function BasDuPlan({vue,periodeLibre,children}:{vue:PeriodeVue;periodeLibre?:PeriodePlan|null;children?:React.ReactNode}){
 const [masque,setMasque]=useState(false),[fiche,setFiche]=useState<'solde'|'eco'>(),[imprevus,setImprevus]=useState(false);
 useEffect(()=>{AsyncStorage.getItem(CLE).then(v=>setMasque(v==='1')).catch(()=>{});},[]);
 const basculer=()=>{setMasque(!masque);AsyncStorage.setItem(CLE,masque?'':'1').catch(()=>{});};
 const store=useConsommationStore(),bornes=periodeLibre??bornesPeriode(vue,new Date()),debut=jourISO(bornes.debut),fin=jourISO(bornes.fin);
 const r=useResultatsFinanciers(fin),serie=r.diagnostic.serie.filter(j=>j.iso<=fin),final=serie.length?serie[serie.length-1].solde:store.soldeActuel;
 const attendu=fluxExplication(store,r).filter(f=>f.compartiment==='entrees'&&f.dateISO>=debut&&f.dateISO<=fin).reduce((n,f)=>n+f.montant,0);
 const ecarts=calculerEcartsPeriode(store,debut,fin),paye=ecarts.depensesReelles,imprevu=ecarts.imprevusGlobaux,net=ecarts.economiesConfirmees-imprevu;
 const prevu=Math.max(0,paye-imprevu),part=paye>0?Math.round(prevu/paye*100):0,taux=paye>0?Math.round(net/paye*100):null,signe=net<0?'−':'+';
 const jour=bornes.fin.toLocaleDateString('fr-FR',vue==='semaine'&&!periodeLibre?{weekday:'long',day:'numeric'}:{day:'numeric',month:'short'});
 const couleurFin=final<0?Colors.negative:Colors.white;
 return <View testID="f4-bas-du-plan" style={{gap:6,marginTop:6,paddingBottom:8}}>
  <TouchableOpacity testID="f4-masquer-detail" accessibilityRole="button" accessibilityLabel={masque?'Afficher le détail':'Masquer le détail'} accessibilityState={{expanded:!masque}} onPress={basculer} style={s.masquer}>
   <Text style={{color:Colors.accent,fontSize:13}}>{masque?'Afficher le détail ▾':'Masquer le détail ▴'}</Text>
   {masque?<Text style={s.petit}>Solde prévu <Text style={{fontWeight:'700',color:couleurFin}}>{formatMontant(final)}</Text></Text>:null}
  </TouchableOpacity>
  {masque?null:<>
   {children}
   <View style={s.cadre}><EntreesPlan vue={vue} periodeLibre={periodeLibre} cadre/></View>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Imprévus payés" onPress={()=>setImprevus(true)} style={[s.cadre,s.ligne]}><Text style={s.texte}>Imprévus payés</Text><Text style={[s.valeur,imprevu>0&&{color:Colors.negative}]}>{imprevu>0?montantLisible(imprevu):'aucun'}  ›</Text></TouchableOpacity>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Solde prévu" {...({dataSet:{f4repere:'carte'}} as object)} onPress={()=>setFiche('solde')} style={[s.cadre,s.ligne]}><Text style={s.texte}>Solde prévu{'\n'}<Text style={s.petit}>{jour}</Text></Text><Text style={[s.valeur,{fontSize:19,color:couleurFin}]}>{formatMontant(final)}</Text></TouchableOpacity>
   <TouchableOpacity testID="f4-plan-eco" accessibilityRole="button" accessibilityLabel="Éco" onPress={()=>setFiche('eco')} style={[s.cadre,{paddingHorizontal:14,paddingVertical:10,gap:6}]}>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={s.petit}>Éco</Text><Text style={{fontSize:18,fontWeight:'700',color:taux===null?Colors.inkSoft:net<0?Colors.negative:Colors.positive}}>{taux===null?'–':signe+Math.abs(taux)+' % · '+signe+' '+formatMontant(Math.abs(net))}</Text></View>
    {paye>0?<><View style={s.barre}><View style={{width:(part+'%') as `${number}%`,backgroundColor:Colors.accent}}/><View style={{width:((100-part)+'%') as `${number}%`,backgroundColor:Colors.negative}}/></View><Text style={s.petit}>Prévu {formatMontant(prevu)} ({part} %) · Imprévu {formatMontant(imprevu)} ({100-part} %)</Text></>:<Text style={s.petit}>Rien de réglé sur cette période.</Text>}
   </TouchableOpacity>
  </>}
  {fiche==='solde'?<FeuilleTuiles titre="Solde prévu" onClose={()=>setFiche(undefined)} tuiles={[{label:'Solde actuel',valeur:formatMontant(store.soldeActuel),ton:'blanc'},{label:'Entrées attendues',valeur:attendu?'+ '+formatMontant(attendu):'aucune',ton:'bien'},{label:'Solde prévu',valeur:formatMontant(final),ton:final<0?'manque':'or'}]}/>:null}
  {fiche==='eco'?<FeuilleTuiles titre="Éco" onClose={()=>setFiche(undefined)} tuiles={[{label:'Réglé',valeur:formatMontant(paye),ton:'blanc'},{label:'Prévu réglé',valeur:formatMontant(prevu),ton:'or'},{label:'Imprévu',valeur:formatMontant(imprevu),ton:'manque'},{label:'Économies confirmées',valeur:formatMontant(ecarts.economiesConfirmees),ton:'bien'},{label:'Éco',valeur:taux===null?'–':signe+' '+formatMontant(Math.abs(net)),ton:net<0?'manque':'bien'}]}/>:null}
  {imprevus?<EspaceExplication initial="imprevus" periodeEcarts={{debutISO:debut,finISO:fin}} onClose={()=>setImprevus(false)}/>:null}
 </View>;
}
const s=StyleSheet.create({
 masquer:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,minHeight:44,paddingHorizontal:14,borderWidth:1,borderStyle:'dashed',borderColor:'#ffffff30',borderRadius:14},
 cadre:{borderWidth:1,borderColor:'#ffffff26',borderRadius:14},ligne:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10,minHeight:40,paddingHorizontal:14,paddingVertical:6},
 texte:{fontSize:14,color:Colors.inkSoft},petit:{fontSize:12.5,color:Colors.inkSoft},valeur:{fontSize:15,fontWeight:'700',color:Colors.white},barre:{flexDirection:'row',height:5,borderRadius:3,overflow:'hidden',backgroundColor:Colors.hairline},
});
