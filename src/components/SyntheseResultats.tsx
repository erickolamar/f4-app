import EspaceExplication from './EspaceExplication';
import BilanEcheances from './BilanEcheances';
import React,{useState} from 'react';
import {View,Text,TouchableOpacity,StyleSheet,TextInput} from 'react-native';
import {Colors} from '../constants/theme';
import {useAppStore} from '../store/useAppStore';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {type ResultatsFinanciers,type EtatResultat} from '../domain/resultats';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {jourISO,dateValide} from '../programmes/finance';
import FicheInfo from './FicheInfo';

export const couleurResultat=(etat:EtatResultat)=>etat==='risque'?Colors.negative:etat==='fragile'?Colors.caution:etat==='incomplet'?Colors.inkSoft:Colors.positive;
export function ChoixHorizon(){
 const store=useAppStore();const [personnalise,setPersonnalise]=useState(!!store.horizonResultats?.finISO),[date,setDate]=useState(store.horizonResultats?.finISO||'');
 if(store.contexteMini)return null;
 return <View nativeID="f4-horizon" style={s.horizon}>
  {([1,3,6] as const).map(m=><TouchableOpacity key={m} accessibilityRole="button" accessibilityState={{selected:!personnalise&&(store.horizonResultats?.mois||1)===m}} onPress={()=>{setPersonnalise(false);store.setHorizonResultats({mode:'mobile',mois:m});}} style={s.choix}><Text style={s.texte}>{m} mois</Text></TouchableOpacity>)}
  <TouchableOpacity accessibilityRole="button" onPress={()=>setPersonnalise(v=>!v)} style={s.choix}><Text style={s.texte}>Période</Text></TouchableOpacity>
  {personnalise&&<View style={{width:'100%',gap:8}}><Text style={s.meta}>Fin de projection (AAAA-MM-JJ)</Text><TextInput accessibilityLabel="Fin de projection" placeholder="AAAA-MM-JJ" value={date} onChangeText={v=>{setDate(v);if(dateValide(v)&&v>=jourISO())store.setHorizonResultats({mode:'fixe',mois:store.horizonResultats?.mois||1,finISO:v});}} style={s.champ}/>{date&&(!dateValide(date)||date<jourISO())?<Text style={s.meta}>Choisissez une date à venir.</Text>:null}</View>}
 </View>;
}
/** Lecture progressive des mêmes résultats dans Focus, Suivi et le diagnostic. */
export default function SyntheseResultats({resultats,avecHorizon=false,onAjuster}:{resultats?:ResultatsFinanciers;avecHorizon?:boolean;onAjuster?:()=>void}){
 const communs=useResultatsFinanciers(),r=resultats||communs;
 const [echeance,setEcheance]=useState<string>();
 const [detail,setDetail]=useState<'sante'|'plan'|'imprevus'|null>(null);
 const d=r.diagnostic,soldeFinal=d.serie[d.serie.length-1]?.solde??d.soldeInitial;
 const details=detail==='sante'?[
  {label:'Période',valeur:formaterDate(r.referenceISO)+' → '+formaterDate(r.finISO)},
  {label:'ISF · formule F4 conservée',valeur:d.isfCalculable===false?'Non calculable':d.isf.toFixed(1)+' %'},
  {label:'Solde final projeté',valeur:formatMontant(soldeFinal)},
  {label:'Solde minimum projeté',valeur:formatMontant(d.soldeMin)},
  {label:'Jours avec un solde négatif',valeur:String(d.serie.filter(j=>j.solde<0).length)},
  {label:'Premier jour difficile',valeur:d.serie.find(j=>j.solde<0)?formaterDate(d.serie.find(j=>j.solde<0)!.iso):'Aucun dans la projection'},
  ...r.causes.map(c=>({label:c.libelle+' · '+formaterDate(c.dateISO),valeur:formatMontant(c.montant)})),
  ...r.qualite.map(q=>({label:'À préciser',valeur:q})),
 ]:detail==='plan'?[
  {label:'Reste à payer · dates connues',valeur:formatMontant(r.plan.resteDu)},
  {label:'Dont échéances échues',valeur:formatMontant(r.plan.impayes)},
  {label:'Économies confirmées',valeur:formatMontant(r.plan.economies)},
  {label:'Échéances reportées',valeur:String(r.plan.reports)},
  ...r.plan.echeances.filter(e=>e.reste>0).slice(0,12).map(e=>({label:e.libelle+' · '+formaterDate(e.dateISO)+' · '+e.statut,valeur:formatMontant(e.reste),onPress:()=>{setDetail(null);setEcheance(e.cle);}})),
 ]:[
  {label:'Dépenses imprévues observées',valeur:r.imprevus.nombre+' · '+formatMontant(r.imprevus.montant)},
  {label:'Économies confirmées',valeur:formatMontant(r.imprevus.economies)},
  {label:'Imprévus moins économies',valeur:formatMontant(r.imprevus.degradationNette)},
  {label:'Jours déclarés complets',valeur:String(r.imprevus.joursObserves)},
  ...r.imprevus.scenarios.map(sc=>({label:sc.nom+' · hypothèse, minimum projeté',valeur:formatMontant(sc.soldeMinimum)})),
 ];
 return <View nativeID="f4-results" style={s.zone}>
  {avecHorizon&&<ChoixHorizon/>}
  <TouchableOpacity style={s.ligne} accessibilityRole="button" onPress={()=>setDetail('sante')}><View style={{flex:1}}><Text style={s.meta}>Santé financière · jusqu’au {formaterDate(r.finISO)}</Text><Text style={[s.texte,{color:couleurResultat(r.sante.etat)}]}>{r.sante.conclusion}</Text></View><Text style={s.meta}>›</Text></TouchableOpacity>
  <TouchableOpacity style={s.ligne} accessibilityRole="button" onPress={()=>setDetail('plan')}><View style={{flex:1}}><Text style={s.meta}>Tenue du plan</Text><Text style={[s.texte,{color:couleurResultat(r.plan.etat)}]}>{r.plan.conclusion}</Text></View><Text style={s.meta}>›</Text></TouchableOpacity>
  <TouchableOpacity style={s.ligne} accessibilityRole="button" onPress={()=>setDetail('imprevus')}><View style={{flex:1}}><Text style={s.meta}>Imprévus constatés · historique observé</Text><Text style={s.texte}>{formatMontant(r.imprevus.montant)} · comprendre les écarts</Text></View><Text style={s.meta}>›</Text></TouchableOpacity>
  {onAjuster&&<TouchableOpacity accessibilityRole="button" style={s.ligne} onPress={onAjuster}><Text style={[s.texte,{color:Colors.accent,flex:1}]}>{r.action} ›</Text></TouchableOpacity>}
  <BilanEcheances visible={!!echeance} initialCle={echeance} onClose={()=>setEcheance(undefined)} echeances={r.plan.echeances}/>
  {detail==='sante'?<EspaceExplication initial="isf" onClose={()=>setDetail(null)}/>:null}
  {detail==='imprevus'?<EspaceExplication initial="imprevus" onClose={()=>setDetail(null)}/>:null}
  <FicheInfo visible={!!detail&&detail==='plan'} onClose={()=>setDetail(null)} titre={detail==='sante'?'Santé financière':detail==='plan'?'Tenue du plan':'Résistance aux imprévus'} valeur={detail==='sante'?r.sante.conclusion:detail==='plan'?r.plan.conclusion:r.imprevus.fiable?'Hypothèses de risque':'Risque indéterminé'} unite="" explication={detail==='sante'?'La première difficulté prime sur un bon ISF global. Cette projection utilise le solde actuel et les flux certains datés.':detail==='plan'?'Les échéances sont rapprochées individuellement. Un impayé ou un report n’est pas une économie. Les dates non renseignées limitent la conclusion.':r.imprevus.message} details={details} actions={onAjuster?[{label:r.action,onPress:onAjuster,principale:true}]:undefined}/>
 </View>;
}
const s=StyleSheet.create({zone:{gap:0},ligne:{minHeight:56,paddingVertical:12,flexDirection:'row',alignItems:'center',gap:12,borderBottomWidth:1,borderColor:Colors.hairline},texte:{fontSize:16,lineHeight:23,color:Colors.ink,fontWeight:'500'},meta:{fontSize:13,lineHeight:19,color:Colors.inkSoft},horizon:{flexDirection:'row',flexWrap:'wrap',gap:8,paddingVertical:8},choix:{minHeight:48,minWidth:48,paddingHorizontal:12,borderWidth:1,borderColor:Colors.hairline,borderRadius:24,justifyContent:'center'},champ:{minHeight:48,color:Colors.ink,fontSize:16,borderWidth:1,borderColor:Colors.hairline,borderRadius:12,padding:12}});
