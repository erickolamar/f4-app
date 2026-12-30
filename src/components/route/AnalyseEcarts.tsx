/** Analyse d'un écart en trois temps : comprendre, voir où, agir. */
import React,{useState} from 'react';
import {View,Text,TouchableOpacity,ScrollView} from 'react-native';
import {Colors} from '../../constants/theme';
import {formatMontant} from '../../utils/finance';
import {arbreEcarts,type EcartsPeriode} from '../../domain/ecarts';
import {COURT,jourCourt,joursRepetes,nomMois,type Proposition} from '../../domain/feuilleRoute';
import {dateLocale} from '../../programmes/finance';
import {BottomSheet} from '../../shared/UI';
import {t,ROUGE,VERT} from './styles';

const ONGLETS=['Comprendre','Voir où','Agir'];
export default function AnalyseEcarts({ecarts,onglet,setOnglet,propositions,verdict,onAppliquer,onAjuster,onClose}:{ecarts:EcartsPeriode|null;onglet:number;setOnglet:(n:number)=>void;propositions:Proposition[];verdict:(choix:Proposition[])=>{ok:boolean;texte:string};onAppliquer:(choix:Proposition[])=>void;onAjuster:()=>void;onClose:()=>void}){
 const [pli,setPli]=useState('n'),[choix,setChoix]=useState<string[]>([]);
 const coches=propositions.filter(p=>choix.includes(p.id)),v=verdict(coches);
 const e=ecarts,total=e?e.economiesConfirmees-e.horsPlan-e.depassements:0,mois=e?nomMois(e.debutISO).toLowerCase():'';
 const marches=e?[{cle:'n',nom:'Non prévu',v:-e.horsPlan,q:e.observations.filter(o=>o.horsPlan>0).length+' achat(s)'},{cle:'t',nom:'Dépassements',v:-e.depassements,q:e.observations.filter(o=>o.depassement>0).length+' fois'},{cle:'r',nom:'Économies',v:e.economiesConfirmees,q:e.economies.length+' fois'}].filter(m=>m.v!==0):[];
 let cumul=0;const pas=marches.map(m=>{const debut=cumul;cumul+=m.v;return {...m,debut,fin:cumul};});
 const bornes=[0,...pas.map(p=>p.fin)],bas=Math.min(...bornes),etendue=Math.max(...bornes)-bas||1;
 const barre=(de:number,a:number,couleur:string)=><View style={{width:'34%',height:22}}><View style={{position:'absolute',height:22,borderRadius:6,left:`${(Math.min(de,a)-bas)/etendue*100}%`,width:`${Math.abs(a-de)/etendue*100}%`,backgroundColor:couleur}}/></View>;
 const signe=(n:number)=>(n<0?'− ':'+ ')+formatMontant(Math.abs(n));
 const comprendre=()=>!e?<Text style={t.texte}>Aucun écart constaté pour le moment.</Text>:<View>
  <Text style={[t.texte,{marginBottom:10}]}>En {mois}, {total<0?'vous avez dépensé '+formatMontant(-total)+' de plus que prévu':'vous avez gardé '+formatMontant(total)+' par rapport au prévu'}.</Text>
  {pas.map(m=><TouchableOpacity key={m.cle} accessibilityRole="button" accessibilityLabel={'Voir : '+m.nom} onPress={()=>{setPli(m.cle);setOnglet(1);}} style={[t.rangee,{minHeight:58,borderTopWidth:1,borderColor:Colors.hairline}]}><View style={{width:96}}><Text style={t.texte}>{m.nom}</Text><Text style={t.petit}>{m.q}</Text></View>{barre(m.debut,m.fin,m.v<0?ROUGE:VERT)}<Text style={[t.gras,{color:m.v<0?ROUGE:VERT,flex:1,textAlign:'right'}]}>{signe(m.v)}</Text></TouchableOpacity>)}
  <View style={[t.rangee,{minHeight:58,borderTopWidth:2,borderColor:Colors.accent}]}><Text style={[t.gras,{width:96}]}>Écart de {mois}</Text>{barre(0,total,total<0?ROUGE:VERT)}<Text style={[t.gras,{color:total<0?ROUGE:VERT,flex:1,textAlign:'right'}]}>{signe(total)}</Text></View>
  <Text style={[t.but,{textAlign:'center'}]}>Touchez une marche pour voir le détail.</Text></View>;
 const bloc=(cle:string,titre:string,montant:string,couleur:string,corps:React.ReactNode)=><View key={cle} style={[t.bloc,pli===cle&&t.blocOuvert,{marginBottom:8}]}><TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:pli===cle}} accessibilityLabel={titre} onPress={()=>setPli(pli===cle?'':cle)} style={t.tete}><Text style={[t.texte,t.pousse]}>{titre}</Text><Text style={[t.gras,{color:couleur}]}>{montant}</Text><Text style={{color:Colors.accent}}>{pli===cle?'▴':'▾'}</Text></TouchableOpacity>{pli===cle?<View style={t.corps}>{corps}</View>:null}</View>;
 const voirOu=()=>{if(!e)return <Text style={t.texte}>Rien à montrer pour le moment.</Text>;
  const horsPlan=e.observations.filter(o=>o.horsPlan>0),dep=arbreEcarts(e,'depassements').enfants;
  return <View>
   {horsPlan.length?bloc('n','Non prévu','− '+formatMontant(e.horsPlan),ROUGE,<View style={t.deux}>{horsPlan.map(o=><View key={o.id} style={[t.sousCarte,t.moitie,{marginBottom:8}]}><Text style={t.texte}>{o.libelle}</Text><Text style={[t.gras,{color:ROUGE}]}>− {formatMontant(o.horsPlan)}</Text><Text style={t.petit}>{jourCourt(o.dateISO)}</Text></View>)}</View>):null}
   {dep.length?bloc('t','Dépassements','− '+formatMontant(e.depassements),ROUGE,<View>{dep.map(n=>{
    const obs=(n.enfants.length?n.enfants.map(x=>x.observation!):[n.observation!]).filter(Boolean),dates=obs.map(o=>o.dateISO),premier=dateLocale(e.debutISO),nb=new Date(premier.getFullYear(),premier.getMonth()+1,0).getDate(),decalage=(premier.getDay()+6)%7,repete=joursRepetes(dates);
    return <View key={n.id} style={{marginBottom:10}}><View style={t.ligne}><Text style={t.texte}>{n.titre}</Text><Text style={[t.gras,{color:ROUGE}]}>− {formatMontant(n.montant)}</Text></View>
     <View style={{flexDirection:'row',flexWrap:'wrap'}}>{['L','M','M','J','V','S','D'].map((j,i)=><Text key={'e'+i} style={{width:'14.28%',textAlign:'center',color:Colors.accent,fontSize:11}}>{j}</Text>)}{Array.from({length:decalage},(_,i)=><View key={'v'+i} style={{width:'14.28%'}}/>)}{Array.from({length:nb},(_,i)=>{const marque=dates.some(d=>Number(d.slice(8))===i+1);return <View key={i} style={{width:'14.28%',padding:2}}><Text style={{textAlign:'center',fontSize:12,lineHeight:26,borderRadius:8,overflow:'hidden',backgroundColor:marque?ROUGE:'#ffffff0d',color:marque?Colors.canvas:Colors.inkSoft,fontWeight:marque?'700':'400'}}>{i+1}</Text></View>;})}</View>
     {repete?<Text style={[t.texte,{marginTop:8}]}>Toujours {repete}.</Text>:null}</View>;})}</View>):null}
   {e.economies.length?bloc('r','Économies','+ '+formatMontant(e.economiesConfirmees),VERT,<View>{e.economies.map(x=><View key={x.id} style={t.ligne}><Text style={[t.but,t.pousse]}>{x.motif} · {jourCourt(x.dateISO)}</Text><Text style={t.gras}>{formatMontant(x.montant)}</Text></View>)}</View>):null}
  </View>;};
 const agir=()=><View><Text style={[t.verdict,{color:v.ok?VERT:ROUGE}]}>{v.texte}</Text><Text style={t.but}>{propositions.length?'Touchez ce que vous acceptez.':'F4 n’a pas de proposition sûre à vous faire ici.'}</Text>
  {propositions.map(p=>{const on=choix.includes(p.id);return <TouchableOpacity key={p.id} accessibilityRole="button" accessibilityState={{selected:on}} accessibilityLabel={p.titre} onPress={()=>setChoix(on?choix.filter(x=>x!==p.id):[...choix,p.id])} style={[t.choix,on&&t.choixOn]}><Text style={{color:Colors.accent}}>{on?'●':'○'}</Text><View style={t.pousse}><Text style={t.texte}>{p.titre}</Text><Text style={t.petit}>{p.detail}</Text></View><Text style={t.gras}>{p.report?'report':p.gain>0?'+ '+formatMontant(p.gain):''}</Text></TouchableOpacity>;})}
  <TouchableOpacity accessibilityRole="button" onPress={onAjuster} style={[t.lien,{justifyContent:'center'}]}><Text style={t.or}>Ajuster moi-même</Text></TouchableOpacity></View>;
 return <BottomSheet visible fullScreen contenuFixe title={e?'Analyse de '+mois:'Revoir mon plan'} onClose={onClose}>
  <View style={{flex:1,minHeight:0}}>
   {e?<Text style={t.but}>{jourCourt(e.debutISO)} au {jourCourt(e.finISO)}</Text>:null}
   <View style={{flexDirection:'row',marginVertical:12}}>{ONGLETS.map((n,k)=><TouchableOpacity key={n} accessibilityRole="tab" accessibilityState={{selected:k===onglet}} accessibilityLabel={n} onPress={()=>setOnglet(k)} style={{flex:1,alignItems:'center',minHeight:52}}>
    <View style={{width:30,height:30,borderRadius:15,borderWidth:2,alignItems:'center',justifyContent:'center',borderColor:k<=onglet?Colors.accent:Colors.hairline,backgroundColor:k===onglet?Colors.accent:Colors.card}}><Text style={{color:k===onglet?Colors.canvas:k<onglet?Colors.accent:Colors.inkSoft}}>{k+1}</Text></View>
    <Text style={[t.petit,k===onglet&&{color:Colors.ink,fontWeight:'700'}]}>{n}</Text></TouchableOpacity>)}</View>
   <ScrollView style={{flex:1}} contentContainerStyle={{paddingBottom:12}}>{[comprendre,voirOu,agir][onglet]()}</ScrollView>
   {onglet<2?<TouchableOpacity accessibilityRole="button" onPress={()=>setOnglet(onglet+1)} style={t.bouton}><Text style={t.boutonTexte}>{onglet===0?'Voir où':'Que faire ?'}</Text></TouchableOpacity>
    :propositions.length?<TouchableOpacity accessibilityRole="button" accessibilityState={{disabled:!coches.length}} disabled={!coches.length} onPress={()=>onAppliquer(coches)} style={[t.bouton,!coches.length&&{opacity:.4}]}><Text style={t.boutonTexte}>Appliquer</Text></TouchableOpacity>:null}
  </View></BottomSheet>;
}
