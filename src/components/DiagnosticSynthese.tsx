/** Diagnostic en quatre temps : le plus urgent, la sécurité, le train de vie, puis le cap. */
import React,{useState} from 'react';
import {View,Text,ScrollView,TouchableOpacity} from 'react-native';
import Svg,{Circle,Line,Path} from 'react-native-svg';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {useAppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from '../domain/resultats';
import {formaterDate} from '../domain/diagnostic';
import {construireRoute,jourCourt,nomMois} from '../domain/feuilleRoute';
import {dateLocale} from '../programmes/finance';
import {formatMontant} from '../utils/finance';
import {Colors} from '../constants/theme';
import {LienFiche} from './NavigationFiche';
import EspaceExplication from './EspaceExplication';
import ProgresFinanciers from './ProgresFinanciers';
import FicheInfo from './FicheInfo';
import {EtapePeriode} from '../screens/ParcoursScreen';
import Modal from '../jyo/FinancialModal';
import {t,ROUGE,AMBRE,VERT} from './route/styles';
type Detail='isf'|'projection'|'imprevus'|'besoins'|'reserves'|'qualite';
export type Cap='tenir'|'securiser'|'equilibrer';
const NOMS=['Jours difficiles','Sécurité','Train de vie','Mon cap'];
/** Un résultat archivé n’explique jamais des données actuelles. */
export default function DiagnosticSynthese({onAjuster,onTerminer,onCompleter,onCap,etapeInitiale=0,resultatsFiges,lectureArchive=false,dateDiagnostic,onReevaluer,libelleRetour='Retrouver mon Focus'}:{onAjuster:()=>void;onTerminer:()=>void;onCompleter?:()=>void;/** Parcours guidé : le cap choisi ouvre l'ajustement correspondant. */onCap?:(c:Cap)=>void;etapeInitiale?:number;resultatsFiges?:ResultatsFinanciers;lectureArchive?:boolean;dateDiagnostic?:string;onReevaluer?:()=>void;libelleRetour?:string}){
 const live=useResultatsFinanciers(),r=resultatsFiges||live,store=useAppStore(),d=r.diagnostic,route=construireRoute(r);
 const [etape,setEtape]=useState(etapeInitiale),[pli,setPli]=useState(false),[cap,setCap]=useState<Cap>(r.analyse.dateRisqueISO?'tenir':'securiser');
 const [detail,setDetail]=useState<Detail>(),[progres,setProgres]=useState(false),[periode,setPeriode]=useState(false),[autres,setAutres]=useState(false),[page,setPage]=useState(0);
 const ouvrir=(k:Detail)=>{setPage(0);setDetail(k);},aller=(k:number)=>{setEtape(k);setPli(false);};
 const risque=r.analyse.dateRisqueISO,incomplet=r.analyse.etat==='incomplet';
 const lignes=detail==='qualite'?r.qualite.map(q=>({label:'À préciser',valeur:q})):detail==='besoins'?d.besoinsPlanifies.map(b=>({label:b.libelle,valeur:formatMontant(b.montant)+' · '+(b.dateAuPlusTotISO?formaterDate(b.dateAuPlusTotISO):'Date à préparer')})):detail==='isf'?[{label:'Entrées certaines de la période',valeur:formatMontant(d.baseISF?.entrees??d.totalEntrees)},{label:'Dépenses de la période',valeur:formatMontant(d.baseISF?.depenses??d.totalSorties)},{label:'Épargne prévue',valeur:formatMontant(d.baseISF?.epargne??d.totalEpargne)},{label:'Investissements prévus',valeur:formatMontant(d.baseISF?.placements??d.totalPlacements)}]:detail==='projection'?d.serie.map(j=>({label:formaterDate(j.iso),valeur:formatMontant(j.solde)})):detail==='imprevus'?[{label:'Imprévus constatés à la date du diagnostic',valeur:formatMontant(r.imprevus.montant)},{label:'Économies confirmées',valeur:formatMontant(r.imprevus.economies)},...r.imprevus.scenarios.map(s=>({label:s.nom+' · minimum projeté',valeur:formatMontant(s.soldeMinimum)}))]:[{label:'Train de vie',valeur:d.trainDeVie===null?'Non calculable':(d.trainDeVie*100).toFixed(1)+' %'},{label:'Épargne prévue',valeur:formatMontant(d.totalEpargne)},{label:'Investissements prévus',valeur:formatMontant(d.totalPlacements)}];
 const archiveDetail=lectureArchive||detail==='besoins'||detail==='qualite';
 const depliant=(titre:string,corps:React.ReactNode)=><View style={[t.bloc,pli&&t.blocOuvert,{marginTop:12}]}><TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:pli}} accessibilityLabel={titre} onPress={()=>setPli(!pli)} style={t.tete}><Text style={[t.texte,t.pousse]}>{titre}</Text><Text style={{color:Colors.accent}}>{pli?'▴':'▾'}</Text></TouchableOpacity>{pli?<View style={t.corps}>{corps}</View>:null}</View>;
 const ligne=(a:string,b:string)=><View key={a} style={t.ligne}><Text style={[t.but,t.pousse]}>{a}</Text><Text style={t.gras}>{b}</Text></View>;

 const difficiles=()=>{
  const repere=risque||r.referenceISO,mois=repere.slice(0,7),premier=dateLocale(mois+'-01'),nb=new Date(premier.getFullYear(),premier.getMonth()+1,0).getDate(),decalage=(premier.getDay()+6)%7;
  const soldes=new Map(d.serie.filter(j=>j.iso.startsWith(mois)).map(j=>[Number(j.iso.slice(8)),j.solde]));
  const causes=(d.serie.find(j=>j.iso===repere)?.details||[]).filter(x=>x.type!=='entree').sort((a,b)=>b.montant-a.montant).slice(0,3);
  return <View><Text style={t.sur}>LE PLUS URGENT</Text><Text style={{fontSize:30,fontWeight:'800',color:risque?ROUGE:VERT}}>{risque?jourCourt(risque):'Aucun'}</Text>
   <Text style={t.texte}>{risque?'À cette date, votre argent ne suffira plus si rien ne change. Il manquera '+formatMontant(r.analyse.manquePremier)+'.':'Aucun jour difficile prévu jusqu’au '+formaterDate(r.finISO)+'.'}</Text>
   <View style={{flexDirection:'row',flexWrap:'wrap',marginTop:12}}>{['L','M','M','J','V','S','D'].map((j,i)=><Text key={i} style={{width:'14.28%',textAlign:'center',color:Colors.accent,fontSize:11}}>{j}</Text>)}{Array.from({length:decalage},(_,i)=><View key={'v'+i} style={{width:'14.28%'}}/>)}{Array.from({length:nb},(_,i)=>{const s=soldes.get(i+1),rouge=s!==undefined&&s<0;return <View key={i} style={{width:'14.28%',padding:2}}><Text style={{textAlign:'center',fontSize:12,lineHeight:28,borderRadius:8,overflow:'hidden',backgroundColor:rouge?ROUGE:'#ffffff0d',color:rouge?Colors.canvas:s===undefined?'#ffffff44':Colors.inkSoft,fontWeight:rouge?'700':'400'}}>{i+1}</Text></View>;})}</View>
   <Text style={[t.petit,{marginTop:6}]}>{nomMois(repere)} : {risque?'les jours en rouge sont les jours difficiles.':'aucun jour en rouge.'}</Text>
   {risque&&causes.length?depliant('Pourquoi à cette date ?',causes.map(c=>ligne(c.libelle,formatMontant(c.montant)))):null}</View>;};
 const securite=()=>{
  const calculable=d.isfCalculable!==false,x=Math.max(-20,Math.min(40,d.isf)),p=(v:number,rayon=80)=>{const g=Math.PI*(1-(v+20)/60);return [100+Math.cos(g)*rayon,100-Math.sin(g)*rayon];},arc=(u:number,v:number,c:string)=><Path d={'M'+p(u).join(' ')+'A80 80 0 0 1 '+p(v).join(' ')} fill="none" stroke={c} strokeWidth={14}/>,aiguille=p(x,62);
  const entrees=d.baseISF?.entrees??d.totalEntrees,sorties=d.baseISF?d.baseISF.depenses+d.baseISF.epargne+d.baseISF.placements:d.totalSorties+d.totalEpargne+d.totalPlacements,pour100=Math.round(100-d.isf);
  const passe=(store.diagnosticsPlan||[]).filter(x=>x.contexte===(store.contexteMini?.id||'personnel')).slice(-1)[0]?.resultats?.diagnostic,tendance=resultatsFiges||!passe||passe.isfCalculable===false?null:d.isf-passe.isf;
  return <View><Text style={t.sur}>MA SÉCURITÉ FINANCIÈRE · ISF</Text>
   {!calculable?<Text style={[t.texte,{marginTop:8}]}>Ajoutez une entrée d’argent pour la calculer.</Text>:<View style={{alignItems:'center'}}>
    <Svg width={280} height={157} viewBox="0 0 200 112">{arc(-20,0,ROUGE)}{arc(0,20,AMBRE)}{arc(20,40,VERT)}<Line x1={100} y1={100} x2={aiguille[0]} y2={aiguille[1]} stroke={Colors.ink} strokeWidth={4} strokeLinecap="round"/><Circle cx={100} cy={100} r={6} fill={Colors.ink}/></Svg>
    <Text style={{fontSize:30,fontWeight:'800',color:d.isf<0?ROUGE:d.isf<20?AMBRE:VERT}}>{d.isf<0?'−':''}{Math.abs(Math.round(d.isf))} %</Text>
    <Text style={[t.texte,{textAlign:'center'}]}>Quand 100 entrent, {pour100} sortent.{d.isf<0?' Vous prenez sur ce que vous avez déjà.':''}</Text></View>}
   {calculable&&tendance!==null?<Text style={[t.petit,{textAlign:'center',marginTop:6}]}>Depuis le dernier diagnostic : {tendance>=0?'+ ':'− '}{Math.abs(tendance).toFixed(1).replace('.',',')} point(s).</Text>:null}
   {calculable?depliant('Comment c’est calculé ?',<View>{ligne('Ce qui entre sur la période',formatMontant(entrees))}{ligne('Ce qui sort',formatMontant(sorties))}{ligne('Différence',formatMontant(entrees-sorties))}<LienFiche label="Voir le détail" onPress={()=>ouvrir('isf')}/></View>):null}</View>;};
 const train=()=>{
  const g=new Map<string,number>();for(const m of route.mois)for(const x of m.groupes)if(!x.entree)g.set(x.libelle,(g.get(x.libelle)||0)+x.total);
  const tri=[...g].sort((a,b)=>b[1]-a[1]),total=tri.reduce((n,x)=>n+x[1],0),liste=tri.slice(0,6),reste=tri.slice(6).reduce((n,x)=>n+x[1],0);if(reste>0)liste.push(['Autres',reste]);
  const max=Math.max(1,...liste.map(x=>x[1])),part=(v:number)=>Math.round(v/(total||1)*100);
  return <View><Text style={t.sur}>MON TRAIN DE VIE</Text>
   {!total?<Text style={[t.texte,{marginTop:8}]}>Aucune dépense prévue sur la période.</Text>:<View><Text style={[t.texte,{marginVertical:8}]}>Sur 100 qui sortent, {liste.slice(0,2).reduce((n,x)=>n+part(x[1]),0)} vont à : {liste.slice(0,2).map(x=>x[0]).join(' et ')}.</Text>
    {liste.map(([n,v])=><View key={n} style={[t.rangee,{minHeight:34}]}><Text style={[t.texte,{width:96}]} numberOfLines={1}>{n}</Text><View style={{flex:1}}><View style={{height:14,borderRadius:7,backgroundColor:Colors.accent,width:`${v/max*100}%`}}/></View><Text style={[t.gras,{width:34,textAlign:'right'}]}>{part(v)}</Text></View>)}</View>}
   {total?depliant('En francs, sur la période',<View>{liste.map(([n,v])=>ligne(n,formatMontant(v)))}{d.trainDeVie===null?null:<Text style={[t.but,{marginTop:6}]}>Sur 100 F reçus, {Math.round(d.trainDeVie*100)} F partent dans vos habitudes.</Text>}</View>):null}</View>;};
 const moncap=()=>{
  const sorties=route.mois.reduce((n,m)=>n+m.sorties,0);
  const points:[string,string,string,number][]=[[risque?ROUGE:VERT,'Jours difficiles',risque?route.joursDifficiles+' jour(s), dès le '+jourCourt(risque):'Aucun',0],[d.isfCalculable===false?Colors.inkSoft:d.isf<0?ROUGE:d.isf<20?AMBRE:VERT,'Sécurité',d.isfCalculable===false?'À préciser':Math.round(d.isf)+' % · '+d.isfAppreciation,1],[AMBRE,'Train de vie',formatMontant(sorties)+' sur la période',2]];
  const caps:[Cap,string,string][]=[['tenir','Tenir',risque?'Passer le '+jourCourt(risque)+' sans manquer':'Rester sans jour difficile'],['securiser','Sécuriser','Garder une marge'],['equilibrer','Équilibrer','Revoir mon train de vie']];
  return <View><Text style={t.sur}>EN RÉSUMÉ</Text>{points.map(([c,n,v,k])=><TouchableOpacity key={n} accessibilityRole="button" accessibilityLabel={'Revoir : '+n} onPress={()=>aller(k)} style={t.choix}><View style={{width:14,height:14,borderRadius:7,backgroundColor:c}}/><View style={t.pousse}><Text style={t.texte}>{n}</Text><Text style={t.petit}>{v}</Text></View><Text style={{color:Colors.accent,fontSize:18}}>›</Text></TouchableOpacity>)}
   {onCap?<View><Text style={t.sur}>CHOISIR MON CAP</Text>{caps.map(([id,n,texte])=><TouchableOpacity key={id} accessibilityRole="button" accessibilityState={{selected:cap===id}} accessibilityLabel={n} onPress={()=>setCap(id)} style={[t.choix,cap===id&&t.choixOn]}><Text style={{color:Colors.accent}}>{cap===id?'●':'○'}</Text><View style={t.pousse}><Text style={t.texte}>{n}</Text><Text style={t.petit}>{texte}</Text></View>{id===(risque?'tenir':'securiser')?<Text style={[t.petit,{color:Colors.accent}]}>Conseillé</Text>:null}</TouchableOpacity>)}</View>:null}
   <LienFiche label="Autres repères de mon diagnostic" onPress={()=>setAutres(!autres)}/>
   {autres?<View>{!store.contexteMini?<LienFiche label="Mon train de vie et mes réserves" onPress={()=>lectureArchive?ouvrir('reserves'):setProgres(true)}/>:null}<LienFiche label="Ma résistance aux imprévus" detail={r.imprevus.fiable?'Hypothèses disponibles':'Historique à compléter'} onPress={()=>ouvrir('imprevus')}/><LienFiche label="Ma trajectoire jour par jour" onPress={()=>ouvrir('projection')}/>{d.besoinsPlanifies.length?<LienFiche label="Quand financer mes besoins ?" detail={d.besoinsPlanifies.length+' besoin(s)'} onPress={()=>ouvrir('besoins')}/>:null}{r.qualite.length?<LienFiche label="Ce qui reste à préciser" detail={r.qualite.length+' point(s)'} onPress={()=>ouvrir('qualite')}/>:null}<LienFiche label="Examiner un ajustement" onPress={onAjuster}/></View>:null}</View>;};

 const action=lectureArchive&&onReevaluer?{label:'Réévaluer ce plan',f:onReevaluer}:incomplet?{label:'Compléter mes informations',f:onCompleter||onTerminer}:onCap?{label:'Dessiner ma feuille de route',f:()=>onCap(cap)}:r.analyse.etat==='risque'?{label:'Préparer la solution',f:onAjuster}:{label:libelleRetour,f:onTerminer};
 return <View style={{flex:1,minHeight:0,backgroundColor:Colors.canvas}} nativeID="f4-diagnostic-synthese"><ScrollView contentContainerStyle={t.page}>
  {resultatsFiges?<Text style={t.petit}>Jusqu’au {formaterDate(r.finISO)}{dateDiagnostic?' · calculé le '+new Date(dateDiagnostic).toLocaleString('fr-FR'):''}</Text>:<LienFiche label={'Jusqu’au '+formaterDate(r.finISO)} detail="Période d’analyse · modifier" onPress={()=>setPeriode(true)}/>}
  <Text style={t.h1}>{lectureArchive?'Diagnostic conservé':'Mon point de départ'}</Text>
  <Text style={t.but}>{r.analyse.conclusion}</Text>
  <View style={{flexDirection:'row',marginTop:6}} testID="f4-diagnostic-portes">{NOMS.map((n,k)=><TouchableOpacity key={n} accessibilityRole="tab" accessibilityState={{selected:k===etape}} accessibilityLabel={n} onPress={()=>aller(k)} style={{flex:1,alignItems:'center',minHeight:58}}>
   <View style={{width:30,height:30,borderRadius:15,borderWidth:2,alignItems:'center',justifyContent:'center',borderColor:k<=etape?Colors.accent:Colors.hairline,backgroundColor:k===etape?Colors.accent:Colors.card}}><Text style={{color:k===etape?Colors.canvas:k<etape?Colors.accent:Colors.inkSoft}}>{k+1}</Text></View>
   <Text style={[t.petit,{textAlign:'center'},k===etape&&{color:Colors.ink,fontWeight:'700'}]}>{n}</Text></TouchableOpacity>)}</View>
  {[difficiles,securite,train,moncap][etape]()}
 </ScrollView>
 <View style={{paddingHorizontal:14,paddingBottom:14,width:'100%',maxWidth:460,alignSelf:'center'}}><TouchableOpacity accessibilityRole="button" onPress={etape<3?()=>aller(etape+1):action.f} style={t.bouton}><Text style={t.boutonTexte}>{etape<3?'Continuer':action.label}</Text></TouchableOpacity></View>
 {detail&&archiveDetail?<FicheInfo visible onClose={()=>setDetail(undefined)} cleContenu={detail+'|'+page} titre={detail==='qualite'?'Informations à préciser':detail==='besoins'?'Financer mes besoins':detail==='reserves'?'Train de vie et réserves':detail==='isf'?'Sécurité financière':detail==='projection'?'Trajectoire conservée':'Imprévus et économies'} valeur="" unite="" explication={lectureArchive?'Valeurs conservées avec ce diagnostic. Les opérations ultérieures ne les remplacent pas.':''} details={lignes.slice(page*3,page*3+3)} contenuApres={<>{page>0?<LienFiche label="Repères précédents" onPress={()=>setPage(p=>p-1)}/>:null}{lignes.length>(page+1)*3?<LienFiche label="Voir les autres repères" onPress={()=>setPage(p=>p+1)}/>:null}</>}/>:detail&&['isf','projection','imprevus'].includes(detail)?<EspaceExplication initial={detail as 'isf'|'projection'|'imprevus'} onClose={()=>setDetail(undefined)}/>:null}
 {progres?<ProgresFinanciers onClose={()=>setProgres(false)}/>:null}
 <Modal visible={periode} transparent onRequestClose={()=>setPeriode(false)}><EtapePeriode compact onRetour={()=>setPeriode(false)} onLancer={(_d,_f,h)=>{store.setHorizonResultats(h);setPeriode(false);}}/></Modal>
 </View>;
}
