/** Parcours guidé · diagnostic : trois repères commentés, puis leur résumé. */
import React from 'react';
import {ScrollView,StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {useAppStore} from '../store/useAppStore';
import {totalEntreesNormalise,formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import MontantAnime from '../components/MontantAnime';
import {Colors} from '../constants/theme';
import {Bouton,g} from './Guides';

export type Repere='train'|'isf'|'jours'|'bilan';
export const pourcent=(v:number|null)=>v===null?'à préciser':Math.round(v)+' %';
/** Les trois mesures, telles que F4 les calcule déjà. */
export function useReperes(){
 const r=useResultatsFinanciers(),store=useAppStore(),d=r.diagnostic;
 const revenus=totalEntreesNormalise(store.entrees,'mois');
 const train=d.trainDeVie===null?null:d.trainDeVie*100,isf=d.isfCalculable===false?null:d.isf;
 // La tendance n’existe qu’à partir d’un diagnostic déjà conservé.
 const passe=(store.diagnosticsPlan||[]).filter(x=>x.contexte==='personnel').slice(-1)[0]?.resultats?.diagnostic;
 const tendance=isf===null||!passe||passe.isfCalculable===false?null:isf-passe.isf;
 return {r,d,revenus,train,isf,tendance,jours:d.serie.filter(j=>j.solde<0).length,risque:r.analyse.dateRisqueISO,manque:r.analyse.manque};
}

export default function DiagnosticGuide({repere,onSuite,onVoir}:{repere:Repere;onSuite:()=>void;onVoir:(r:Exclude<Repere,'bilan'>)=>void}){
 const x=useReperes(),{d,r}=x;
 const rang={train:1,isf:2,jours:3,bilan:0}[repere];
 const carte=(valeur:string,texte:string,rouge=false)=><View style={s.carte}><Text style={[s.gros,rouge&&{color:Colors.negative}]}>{valeur}</Text><Text style={g.texte}>{texte}</Text></View>;
 const commentaire=(texte:string)=><View style={s.carte}><Text style={g.texte}>💬 {texte}</Text></View>;
 const causes=r.diagnostic.serie.find(j=>j.solde<0)?.details.filter(c=>c.type!=='entree').sort((a,b)=>b.montant-a.montant).slice(0,3)||[];
 let corps:React.ReactNode,titre='',bouton='';
 if(repere==='train'){titre='Votre train de vie';bouton='Voir l’ISF';corps=<>{carte(pourcent(x.train),x.train===null?d.trainDeVieExplication:'Sur 100 F reçus, '+Math.round(x.train)+' F partent dans vos habitudes.')}
  {x.train===null?null:<View style={s.carte}><Text style={g.texte}>Revenus par mois</Text><MontantAnime valeur={x.revenus} identite="guide-revenus" style={s.montant}/><Text style={g.texte}>Habitudes : {formatMontant(x.revenus*x.train/100)}</Text></View>}
  {commentaire(x.train===null?'Ajoutez vos revenus pour comparer.':d.trainDeVieAppreciation+'. '+d.trainDeVieExplication)}</>;}
 else if(repere==='isf'){titre='Votre sécurité (ISF)';bouton='Voir les jours difficiles';corps=<>{carte(pourcent(x.isf),x.isf===null?'Ajoutez un revenu pour le calculer.':d.isfAppreciation)}
  {commentaire(d.isfExplication.replace(/\d{4}-\d{2}-\d{2}/g,x=>formaterDate(x)))}<View style={s.carte}><Text style={g.meta}>{x.tendance===null?'Premier diagnostic : la tendance apparaîtra au prochain.':'Depuis le dernier diagnostic : '+(x.tendance>=0?'+ ':'− ')+Math.abs(x.tendance).toFixed(1)+' point(s).'}</Text></View></>;}
 else if(repere==='jours'){titre='Vos jours difficiles';bouton='Voir le résumé des trois';
  const serie=d.serie.slice(0,21),max=Math.max(1,...serie.map(j=>Math.abs(j.solde)));
  corps=<><View style={s.carte}><Text style={[s.gros,{color:x.risque?Colors.negative:Colors.positive}]}>{x.risque?formaterDate(x.risque):'Aucun'}</Text><Text style={g.texte}>{x.risque?'Il manquera jusqu’à '+formatMontant(x.manque)+'.':'Votre solde reste positif sur la période.'}</Text>
   <View style={s.barres}>{serie.map(j=><View key={j.iso} style={{flex:1,borderRadius:3,height:6+Math.abs(j.solde)/max*66,backgroundColor:j.solde<0?Colors.negative:Colors.positive}}/>)}</View></View>
   {x.risque&&causes.length?commentaire(causes.map(c=>c.libelle+' ('+formatMontant(c.montant)+')').join(', ')+' : votre argent ne suffit plus avant la prochaine entrée.'):null}</>;}
 else{titre=x.risque?'Une difficulté se prépare':r.analyse.etat==='incomplet'?'Des informations restent à préciser':'Votre période est couverte';bouton='Dessiner / Ajuster';
  const lignes:[Exclude<Repere,'bilan'>,string,string,boolean][]=[['jours','Jours difficiles',x.risque?x.jours+' · '+formaterDate(x.risque):'Aucun',!!x.risque],['isf','ISF',pourcent(x.isf),false],['train','Train de vie',pourcent(x.train),false]];
  corps=<>{lignes.map(([k,label,valeur,rouge])=><TouchableOpacity key={k} accessibilityRole="button" accessibilityLabel={'Revoir : '+label} onPress={()=>onVoir(k)} style={g.resume}><View><Text style={g.resumeLabel}>{label}</Text><Text style={g.meta}>Toucher pour revoir</Text></View><Text style={[g.resumeValeur,rouge&&{color:Colors.negative}]}>{valeur}</Text></TouchableOpacity>)}
   <View style={g.suite}><Text style={g.suiteTitre}>Ensuite : l’ajustement</Text><Text style={g.texte}>{x.risque?'On commence par le plus urgent : Tenir.':'Rien d’urgent : Tenir est acquis, on passe à Sécuriser.'}</Text></View></>;}
 return <View style={{flex:1}}><ScrollView contentContainerStyle={{padding:16,gap:12}}><Text style={g.sur}>{rang?'REPÈRE '+rang+' / 3':'RÉSUMÉ DU DIAGNOSTIC'}</Text><Text style={g.titre}>{titre}</Text>{corps}</ScrollView><View style={{padding:16}}><Bouton label={bouton} onPress={onSuite}/></View></View>;
}
const s=StyleSheet.create({carte:{borderRadius:18,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,padding:14,gap:6},gros:{color:Colors.accent,fontSize:38,fontWeight:'800'},montant:{color:Colors.ink,fontSize:26,fontWeight:'700'},barres:{flexDirection:'row',alignItems:'flex-end',gap:3,height:76,marginTop:8}});
