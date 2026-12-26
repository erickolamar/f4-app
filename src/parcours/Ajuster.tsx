/** Parcours guidé · ajustement : Tenir, Sécuriser, Équilibrer. L’effet de chaque choix est montré avant de le prendre. */
import React,{useEffect,useMemo,useState} from 'react';
import {ScrollView,StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import ZoneSaisie from '../components/ZoneSaisie';
import MontantAnime from '../components/MontantAnime';
import usePlanAjustement from '../hooks/usePlanAjustement';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {useAppStore} from '../store/useAppStore';
import {simulerAjustement,type ModificationPlan,type PlanAjustement} from '../domain/ajustements';
import {choixDuVolet,mesuresChoisies,TITRES_R,type Choix,type Volet} from '../domain/parcoursGuide';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Colors} from '../constants/theme';
import {Bouton,g,type LigneResume} from './Guides';
import {pourcent} from './Diagnostic';

export interface MesureVolet {manque:number;jours:number;premier:string|null;isf:number|null;train:number|null}
/** Ce que donne le plan avec ces mesures ; `null` si le moteur les refuse. */
export function essayer(plan:PlanAjustement,mesures:ModificationPlan[]):MesureVolet|string{
 try{const {resultats:r}=simulerAjustement(useAppStore.getState(),{...plan,modifications:mesures});const d=r.diagnostic;
  return {manque:r.analyse.manque,jours:d.serie.filter(j=>j.solde<0).length,premier:r.analyse.dateRisqueISO,isf:d.isfCalculable===false?null:d.isf,train:d.trainDeVie===null?null:d.trainDeVie*100};}
 catch(e){return (e as Error).message;}
}
const effet=(v:Volet,m:MesureVolet,avant:MesureVolet)=>v==='tenir'?(avant.manque&&!m.manque?'Règle tout':avant.manque>m.manque?'Règle '+formatMontant(avant.manque-m.manque):'Sans effet ici'):v==='securiser'?'ISF '+pourcent(avant.isf)+' → '+pourcent(m.isf):'Train de vie '+pourcent(avant.train)+' → '+pourcent(m.train);
export const resumeVolet=(v:Volet,avant:MesureVolet,apres:MesureVolet):{titre:string;lignes:LigneResume[]}=>v==='tenir'
 ?{titre:apres.manque?'Il reste '+formatMontant(apres.manque)+' à trouver':'Vous tenez jusqu’à la prochaine entrée',lignes:[{label:'Jours difficiles',valeur:avant.jours+' → '+apres.jours},{label:'Manque',valeur:formatMontant(avant.manque)+' → '+formatMontant(apres.manque)}]}
 :v==='securiser'?{titre:'Votre marge : '+pourcent(apres.isf),lignes:[{label:'ISF',valeur:pourcent(avant.isf)+' → '+pourcent(apres.isf)},{label:'Jours difficiles',valeur:String(apres.jours)}]}
 :{titre:'Votre train de vie : '+pourcent(apres.train),lignes:[{label:'Part des revenus',valeur:pourcent(avant.train)+' → '+pourcent(apres.train)},{label:'Jours difficiles',valeur:String(apres.jours)}]};

export default function Ajuster({volet,onValider}:{volet:Volet;onValider:(avant:MesureVolet,apres:MesureVolet)=>void}){
 const h=usePlanAjustement(),r=useResultatsFinanciers(),plan=h.plan;
 const [montants,setMontants]=useState<Record<string,string>>({}),[erreur,setErreur]=useState('');
 // Un plan commencé avant une correction de données repart des finances actuelles.
 useEffect(()=>{try{if(!plan)h.commencer({mode:'complet'});else h.actualiser();}catch(e){setErreur((e as Error).message);}},[plan?.id]);
 const root=useAppStore();
 const calcul=useMemo(()=>{if(!plan)return null;
  const zero=essayer(plan,[]),actuel=essayer(plan,plan.modifications);if(typeof zero==='string'||typeof actuel==='string')return {erreur:String(typeof zero==='string'?zero:actuel)};
  // Le manque à couvrir en dernier recours se calcule sans la réserve elle-même.
  const sansReserve=essayer(plan,plan.modifications.filter(m=>m.ressource?.nature!=='epargne'));
  const choix=choixDuVolet(useAppStore.getState(),r,plan,volet,typeof sansReserve==='string'?0:sansReserve.manque);
  const prefixeVolet='guide-'+volet+'-',hors=plan.modifications.filter(m=>!m.id.startsWith(prefixeVolet));
  const depart=essayer(plan,hors);
  return {actuel,depart:typeof depart==='string'?zero:depart,choix};
 },[plan,root.charges,root.entrees,root.comptabilite,r,volet]);
 if(!plan||!calcul||'erreur' in calcul)return <View style={{padding:16}}><Text style={g.texte}>{erreur||(calcul&&'erreur' in calcul?calcul.erreur:'Préparation de vos choix…')}</Text></View>;
 const {actuel,depart,choix}=calcul;
 const nombre=(t:string)=>Number(t.replace(/[\s  ]/g,'').replace(',','.'));
 const mesuresDe=(c:Choix)=>c.saisie?(montants[c.id]!==undefined&&Number.isFinite(nombre(montants[c.id]))&&montants[c.id].trim()?c.saisie.mesures(nombre(montants[c.id])):undefined):c.mesures;
 const sans=(c:Choix)=>plan.modifications.filter(m=>!mesuresChoisies(plan,c.id).includes(m)&&!(c.r==='reporter'&&m.id===c.id.replace('reporter','repartir'))&&!(c.r==='repartir'&&m.id===c.id.replace('repartir','reporter')));
 const prendre=(c:Choix,mesures:ModificationPlan[])=>{const liste=[...sans(c),...mesures],essai=essayer(plan,liste);if(typeof essai==='string'){setErreur(essai);return;}
  try{for(const m of plan.modifications.filter(m=>!sans(c).includes(m)))h.retirer(m.id);h.ajouter(mesures);setErreur('');}catch(e){setErreur((e as Error).message);}};
 const annuler=(c:Choix)=>{for(const m of mesuresChoisies(plan,c.id))h.retirer(m.id);setErreur('');};
 const choisi=plan.modifications.some(m=>m.id.startsWith('guide-'+volet+'-'));
 return <View style={{flex:1}}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:10}}>
  <Text style={g.sur}>AJUSTEMENT · {volet==='tenir'?'1 / 3 · LE PLUS URGENT':volet==='securiser'?'2 / 3':'3 / 3'}</Text><Text style={g.titre}>{volet==='tenir'?'Tenir':volet==='securiser'?'Sécuriser':'Équilibrer'}</Text>
  <View style={s.carte}>{volet==='tenir'?<>{actuel.manque?<MontantAnime valeur={actuel.manque} identite="guide-manque" style={[s.gros,{color:Colors.negative}]}/>:<Text style={[s.gros,{color:Colors.positive}]}>Ça tient</Text>}<Text style={g.texte}>{actuel.manque?'à trouver · dès le '+(actuel.premier?formaterDate(actuel.premier):''):'Aucun jour difficile sur la période.'}</Text></>
   :<><Text style={s.gros}>{pourcent(volet==='securiser'?actuel.isf:actuel.train)}</Text><Text style={g.texte}>{volet==='securiser'?'Indice de sécurité financière':'de vos revenus partent en habitudes.'}</Text></>}</View>
  {erreur?<Text accessibilityRole="alert" style={[g.texte,{color:Colors.negative}]}>{erreur}</Text>:null}
  {choix.map(c=>{const pris=mesuresChoisies(plan,c.id),actif=pris.length>0,mesures=mesuresDe(c),essai=!actif&&mesures?essayer(plan,[...sans(c),...mesures]):undefined;
   if(!c.saisie&&!actif&&typeof essai==='string')return null;
   return <View key={c.id} style={[s.choix,actif&&s.actif]}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={c.titre} accessibilityState={{selected:actif}} disabled={!actif&&!mesures} style={{opacity:1}} onPress={()=>actif?annuler(c):prendre(c,mesures!)}>
     <Text style={s.titre}>{c.titre}</Text><Text style={g.meta}>{actif&&c.saisie?c.saisie.aide+' : '+formatMontant(pris[0].montant):c.detail}</Text>
     {actif?<Text style={s.effet}>✓ Choisi · toucher pour annuler</Text>:essai&&typeof essai!=='string'?<Text style={s.effet}>{effet(volet,essai,actuel)}{c.saisie?' · toucher pour choisir':''}</Text>:null}
     {typeof essai==='string'?<Text style={[g.meta,{color:Colors.negative}]}>{essai}</Text>:null}
    </TouchableOpacity>
    {c.saisie&&!actif?<ZoneSaisie zoneId={c.id} etoile={false} keyboardType="number-pad" accessibilityLabel={c.saisie.aide+' · '+c.titre} placeholder={c.saisie.aide} value={montants[c.id]||''} onChangeText={v=>setMontants(x=>({...x,[c.id]:v}))} onSubmitEditing={()=>{const m=mesuresDe(c);if(m)prendre(c,m);}} cadre={{marginTop:8}}/>:null}
   </View>;})}
  {!choix.length?<Text style={g.texte}>Rien de plus à ajuster ici.</Text>:null}
 </ScrollView><View style={{padding:16}}><Bouton label={choisi?'Valider mes choix':'Garder tel quel'} onPress={()=>onValider(depart,actuel)}/></View></View>;
}
const s=StyleSheet.create({carte:{borderRadius:18,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,padding:14,gap:4},gros:{color:Colors.accent,fontSize:42,fontWeight:'800'},
 choix:{borderRadius:16,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,padding:14},actif:{borderWidth:2,borderColor:Colors.positive},titre:{color:Colors.ink,fontSize:19,fontWeight:'700'},effet:{color:Colors.positive,fontSize:15,fontWeight:'700',marginTop:4}});
export {TITRES_R};
