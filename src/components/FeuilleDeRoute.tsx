import {balayage} from '../ui/effets';
import EspaceExplication from './EspaceExplication';
import React,{useMemo,useState} from 'react';
import {View,Text,ScrollView,TouchableOpacity} from 'react-native';
import Svg,{Circle,G,Path,Text as TexteSvg} from 'react-native-svg';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import useResultatsFinanciers,{useJourCourant} from '../hooks/useResultatsFinanciers';
import {calculerResultats} from '../domain/resultats';
import {resoudreHorizon} from '../domain/horizon';
import {simulerAjustement,terminerAjustement} from '../domain/ajustements';
import {diagnosticDuPlan} from '../domain/revisionPlan';
import {construireRoute,ecartsRecents,indiceMaitrise,proposerDecisions,brouillonDecisions,surHorizon,jourCourt,nomMois,type Proposition,type MoisRoute} from '../domain/feuilleRoute';
import {dateLocale,jourISO} from '../programmes/finance';
import {formatMontant} from '../utils/finance';
import {Colors} from '../constants/theme';
import {LienFiche} from './NavigationFiche';
import BilanEcheances from './BilanEcheances';
import {EtapeRoute} from '../screens/ParcoursScreen';
import {BottomSheet} from '../shared/UI';
import Meteo,{NOMS_IMP} from './route/Meteo';
import AnalyseEcarts from './route/AnalyseEcarts';
import {t,couleurSolde,ROUGE,VERT} from './route/styles';

/** Une ligne sans détail reste une simple ligne, sans paraître désactivée. */
function Rangee({nom,onPress,children}:{nom:string;onPress?:()=>void;children:React.ReactNode}){
 const style=[t.rangee,{minHeight:44}];
 return onPress?<TouchableOpacity accessibilityRole="button" accessibilityLabel={nom} onPress={onPress} style={style}>{children}</TouchableOpacity>:<View style={style}>{children}</View>;
}

/** Une décision confirmée reste une prévision jusqu’à son exécution réelle. */
export default function FeuilleDeRoute({onTerminer}:{onTerminer:()=>void}){
 const store=useAppStore(),racine=useRacineF4(),aujourdhui=useJourCourant(),mini=store.contexteMini;
 const [duree,setDuree]=useState<3|6>(6);
 const d0=dateLocale(aujourdhui),finVue=mini?resoudreHorizon(store.horizonResultats,aujourdhui,mini.finISO):jourISO(new Date(d0.getFullYear(),d0.getMonth()+duree+1,0));
 const r=useResultatsFinanciers(finVue),route=useMemo(()=>construireRoute(r),[r]);
 const ecarts=useMemo(()=>ecartsRecents(store,r.referenceISO),[store,r.referenceISO]);
 const imp=useMemo(()=>indiceMaitrise(store,r,mini?.id||'personnel'),[store,r,mini?.id]);
 const [ouverts,setOuverts]=useState<string[]>(()=>[]),[groupes,setGroupes]=useState<string[]>([]),[ecartOuvert,setEcartOuvert]=useState(false),[onglet,setOnglet]=useState<number>(),[impOuvert,setImpOuvert]=useState(false),[ajuster,setAjuster]=useState(false);
 const [composition,setComposition]=useState(false),[cle,setCle]=useState<string>(),[decisions,setDecisions]=useState(false),[impression,setImpression]=useState(false),[erreur,setErreur]=useState('');
 const [annulable,setAnnulable]=useState<{avant:Record<string,unknown>;apres:Record<string,unknown>;nombre:number}>();
 const propositions=useMemo(()=>onglet===undefined?[]:proposerDecisions(store,r),[onglet===undefined,store,r]);
 const bascule=(l:string[],k:string)=>l.includes(k)?l.filter(x=>x!==k):[...l,k];
 const demain=jourISO(new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+1));
 const prochains=r.plan.echeances.filter(e=>e.reste>0&&!e.dateInactive).sort((a,b)=>a.dateISO.localeCompare(b.dateISO));
 const maintenant=prochains.filter(e=>e.dateISO<=demain).slice(0,5);
 const plan=(store.plansAjustement||[]).filter(p=>p.contexte===(mini?.id||'personnel')&&p.phase==='applique').slice(-1)[0];
 const liste=React.useRef<View>(null),avant=React.useRef<string[]|undefined>(undefined),cles=prochains.map(e=>e.cle);
 React.useEffect(()=>{if(avant.current?.some(k=>!cles.includes(k)))balayage(liste.current);avant.current=cles;},[cles.join('|')]);
 if(impression)return <EtapeRoute onTerminer={()=>setImpression(false)}/>;
 const tient=route.pire>=0,finMois=route.mois.length?route.mois[route.mois.length-1].nom.toLowerCase():'';
 const verdict=(choix:Proposition[])=>{let res=route;if(choix.length){try{res=construireRoute(simulerAjustement(surHorizon(racine.getState(),r.finISO),brouillonDecisions(racine.getState(),r.finISO,choix),new Date().toISOString()).resultats);}catch(e){return {ok:false,texte:e instanceof Error?e.message:'Ces choix ne vont pas ensemble.'};}}return {ok:res.pire>=0,texte:res.pire>=0?'La route tient':'Il manquera jusqu’à '+formatMontant(-res.pire)};};
 const appliquer=(choix:Proposition[])=>{try{
   const base=racine.getState(),now=new Date().toISOString(),p=brouillonDecisions(base,r.finISO,choix,now);
   const depart=imp.reference?base.diagnosticsPlan:[...(base.diagnosticsPlan||[]),diagnosticDuPlan(base,'personnel','rapide',now,r.finISO)];
   const patch={...terminerAjustement({...surHorizon(base,r.finISO),plansAjustement:[...(base.plansAjustement||[]),p]},p.id,true,now)};
   if(patch.horizonResultats)patch.horizonResultats=base.horizonResultats;
   const tout={...patch,diagnosticsPlan:depart} as Record<string,unknown>;
   const ancien=Object.fromEntries(Object.keys(tout).map(k=>[k,(base as unknown as Record<string,unknown>)[k]]));
   racine.setState(tout as never);setAnnulable({avant:ancien,apres:tout,nombre:choix.length});setOnglet(undefined);setEcartOuvert(false);setErreur('');
  }catch(e){setOnglet(undefined);setErreur(e instanceof Error?e.message:'Ces décisions ne peuvent pas être appliquées.');}};
 // On n'annule que si rien d'autre n'a changé depuis.
 const annuler=()=>{if(!annulable)return;const s=racine.getState() as unknown as Record<string,unknown>;
  if(Object.keys(annulable.apres).every(k=>s[k]===annulable.apres[k])){racine.setState(annulable.avant as never);setErreur('');}else setErreur('Vos finances ont changé depuis : annulez plutôt depuis l’ajustement de votre plan.');
  setAnnulable(undefined);};
 const n=route.mois.length,xs=Array.from({length:n+1},(_,i)=>18+i*350/Math.max(1,n)),ys=[62,40,58,24,54,30,50,36,56].slice(0,n+1),h=175/Math.max(1,n);
 const chemin='M'+xs[0]+' '+ys[0]+xs.slice(1).map((x,i)=>' C'+(xs[i]+h)+' '+ys[i]+' '+(x-h)+' '+ys[i+1]+' '+x+' '+ys[i+1]).join('');
 const aller=(c:string)=>setOuverts([c]);
 const mois=(m:MoisRoute)=>{const o=ouverts.includes(m.cle),negatif=m.bas<0,marques=m.groupes.filter(g=>g.jours.length===1&&g.total>=Math.max(20000,m.sorties*.15)).map(g=>g.libelle).slice(0,2).join(' · ')||'Mois courant';
  return <View key={m.cle}><View style={[t.borne,{borderColor:couleurSolde(negatif?-1:m.fin)}]}/><View style={[t.bloc,o&&t.blocOuvert]}>
   <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:o}} accessibilityLabel={m.nom} onPress={()=>setOuverts(bascule(ouverts,m.cle))} style={t.tete}><View style={t.pousse}><Text style={t.gras}>{m.nom}</Text><Text style={t.petit} numberOfLines={1}>{marques}</Text></View><View style={{alignItems:'flex-end'}}><Text style={[t.gras,{color:couleurSolde(m.fin)}]}>{formatMontant(m.fin)}</Text><Text style={t.petit}>{m.fin<0?'manque':'reste à la fin'}</Text></View></TouchableOpacity>
   {o?<View style={t.corps}>{negatif?<Text style={[t.petit,{color:ROUGE,paddingBottom:4}]}>⚠ Au plus bas du mois : {formatMontant(m.bas)}</Text>:null}
    {!m.groupes.length?<Text style={t.but}>Rien de prévu sur ce mois.</Text>:null}
    {m.groupes.map(g=>{const k=m.cle+g.cle,dep=groupes.includes(k),plusieurs=g.jours.length>1;return <View key={g.cle} style={{borderTopWidth:1,borderColor:Colors.hairline}}>
     <Rangee nom={g.libelle} onPress={plusieurs?()=>setGroupes(bascule(groupes,k)):undefined}><Text style={{width:18,color:Colors.accent}}>{g.entree?'↓':plusieurs?(dep?'▾':'▸'):'•'}</Text><Text style={[t.texte,t.pousse]} numberOfLines={1}>{g.libelle}{plusieurs?' × '+g.jours.length:' · '+jourCourt(g.jours[0].iso)}</Text><Text style={[t.gras,{color:g.entree?VERT:Colors.ink}]}>{g.entree?'+ ':''}{formatMontant(g.total)}</Text></Rangee>
     {dep?<View style={[t.deux,{paddingLeft:26,paddingBottom:6}]}>{g.jours.map((j,i)=><View key={j.iso+i} style={[t.ligne,t.moitie]}><Text style={t.petit}>{jourCourt(j.iso)}</Text><Text style={t.petit}>{formatMontant(j.montant)}</Text></View>)}</View>:null}
    </View>;})}
   </View>:null}</View></View>;};
 const passe=r.plan.echeances.filter(e=>e.dateISO.slice(0,7)===r.referenceISO.slice(0,7)&&e.dateISO<r.referenceISO&&e.reste===0).length;
 const totalEcart=ecarts?ecarts.imprevusGlobaux:0;
 return <View style={{flex:1,backgroundColor:Colors.canvas,minHeight:0}} nativeID="f4-route"><ScrollView contentContainerStyle={t.page}>
  <View style={t.entete}><View style={t.pousse}><Text style={t.h1}>Ma feuille de route</Text><Text style={t.petit}>{jourCourt(r.referenceISO)} → {jourCourt(r.finISO)} {r.finISO.slice(0,4)}</Text></View>
   {!mini?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Changer la durée" onPress={()=>setDuree(duree===6?3:6)} style={t.puce}><Text style={t.puceTexte}>{duree} mois</Text></TouchableOpacity>:null}
   <TouchableOpacity accessibilityRole="button" accessibilityLabel={ouverts.length>=n?'Tout plier':'Tout déplier'} onPress={()=>setOuverts(ouverts.length>=n?[]:route.mois.map(m=>m.cle))} style={t.puce}><Text style={t.puceTexte}>⇕</Text></TouchableOpacity></View>
  <View style={t.carte}>
   <View style={{paddingRight:62}}><Text style={t.but}>Mon cap : tenir jusqu’à fin {finMois}</Text><Text style={[t.verdict,{color:tient?VERT:ROUGE}]}>{tient?'Vous êtes sur la route':'Il manquera jusqu’à '+formatMontant(-route.pire).replace(/ /g,'\u00a0')}</Text></View>
   <Text style={t.but}>{tient?'Il devrait rester '+formatMontant(route.arrivee)+' à l’arrivée':route.premierRisque?'Premier jour difficile : '+jourCourt(route.premierRisque):'Votre solde de départ est négatif.'}</Text>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Maîtrise du plan : '+NOMS_IMP[imp.niveau]} onPress={()=>setImpOuvert(true)} style={[t.puce,{position:'absolute',right:10,top:8,width:52,height:52,paddingHorizontal:0}]}><Meteo niveau={imp.niveau}/></TouchableOpacity>
   <Svg width="100%" height={96} viewBox="0 0 386 96"><Path d={chemin} fill="none" stroke={Colors.hairline} strokeWidth={7} strokeLinecap="round"/><Path d={chemin} fill="none" stroke={Colors.accent} strokeWidth={1.5} strokeDasharray="4 6"/>
    <Circle cx={xs[0]} cy={ys[0]} r={8} fill={Colors.card} stroke={Colors.accent} strokeWidth={4}/><TexteSvg x={xs[0]} y={ys[0]+26} textAnchor="middle" fill={Colors.inkSoft} fontSize={11}>Ici</TexteSvg>
    {route.mois.map((m,i)=>{const x=xs[i+1],y=ys[i+1],fin=i===n-1,c=couleurSolde(m.bas<0?-1:m.fin);return <G key={m.cle} onPress={()=>aller(m.cle)}>
     <Circle cx={x} cy={y} r={20} fill="transparent"/>{fin?<Path d={'M'+x+' '+y+'v-22l15 6-15 6'} fill={tient?VERT:ROUGE} stroke={tient?VERT:ROUGE} strokeWidth={2}/>:<Circle cx={x} cy={y} r={ouverts.includes(m.cle)?11:8} fill={Colors.card} stroke={c} strokeWidth={4}/>}
     <TexteSvg x={x} y={y+26} textAnchor="middle" fill={Colors.inkSoft} fontSize={11}>{m.court}</TexteSvg></G>;})}
   </Svg>
   {annulable?<TouchableOpacity accessibilityRole="button" onPress={annuler} style={t.lien}><Text style={t.or}>{annulable.nombre} décision(s) appliquée(s)</Text><Text style={t.or}>Annuler</Text></TouchableOpacity>
   :ecarts&&totalEcart>0?<View><TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:ecartOuvert}} onPress={()=>setEcartOuvert(!ecartOuvert)} style={t.lien}><Text style={t.or}>Écart constaté en {nomMois(ecarts.debutISO).toLowerCase()} : {formatMontant(totalEcart)}</Text><Text style={t.or}>{ecartOuvert?'▴':'▾'}</Text></TouchableOpacity>
     {ecartOuvert?<View>{ecarts.horsPlan>0?<TouchableOpacity accessibilityRole="button" onPress={()=>setOnglet(0)} style={t.lien}><Text style={t.but}>Dépenses non prévues</Text><Text style={t.gras}>{formatMontant(ecarts.horsPlan)} ›</Text></TouchableOpacity>:null}{ecarts.depassements>0?<TouchableOpacity accessibilityRole="button" onPress={()=>setOnglet(0)} style={t.lien}><Text style={t.but}>Au-dessus du prévu</Text><Text style={t.gras}>{formatMontant(ecarts.depassements)} ›</Text></TouchableOpacity>:null}<TouchableOpacity accessibilityRole="button" onPress={()=>setOnglet(2)} style={t.bouton}><Text style={t.boutonTexte}>Revoir mon plan</Text></TouchableOpacity></View>:null}</View>
   :!tient?<TouchableOpacity accessibilityRole="button" onPress={()=>setOnglet(2)} style={t.bouton}><Text style={t.boutonTexte}>Revoir mon plan</Text></TouchableOpacity>:null}
   {erreur?<Text accessibilityRole="alert" style={[t.petit,{color:ROUGE}]}>{erreur}</Text>:null}
  </View>
  <Text style={t.sur}>MAINTENANT</Text>
  <View ref={liste} style={{gap:8}}>{maintenant.map(e=><TouchableOpacity key={e.cle} accessibilityRole="button" accessibilityLabel={'Régler '+e.libelle} onPress={()=>{setCle(e.cle);setComposition(true);}} style={t.maint}><View style={t.rond}/><View style={t.pousse}><Text style={t.texte}>{e.libelle}</Text><Text style={t.petit}>{e.dateISO<r.referenceISO?'En retard · '+jourCourt(e.dateISO):e.dateISO===r.referenceISO?'Aujourd’hui':'Demain, '+jourCourt(e.dateISO)}</Text></View><Text style={t.gras}>{formatMontant(e.reste)}</Text></TouchableOpacity>)}
   {!maintenant.length?<Text style={t.but}>Rien à payer aujourd’hui ni demain.</Text>:null}</View>
  <Text style={t.sur}>LE CHEMIN</Text>
  <View style={{paddingLeft:30,gap:8}}><View style={{position:'absolute',left:10,top:6,bottom:6,width:3,borderRadius:2,backgroundColor:Colors.accent,opacity:.45}}/>
   <View><View style={[t.borne,{borderColor:Colors.accent,backgroundColor:Colors.accent}]}/><View style={[t.bloc,ouverts.includes('passe')&&t.blocOuvert]}><TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:ouverts.includes('passe')}} accessibilityLabel="Déjà parcouru" onPress={()=>setOuverts(bascule(ouverts,'passe'))} style={t.tete}><Text style={t.gras}>Déjà parcouru</Text><Text style={{color:Colors.accent}}>{ouverts.includes('passe')?'▴':'▾'}</Text></TouchableOpacity>
    {ouverts.includes('passe')?<View style={t.corps}><View style={t.ligne}><Text style={t.but}>Réglé ce mois</Text><Text style={t.gras}>{passe} dépense(s)</Text></View>{totalEcart>0?<TouchableOpacity accessibilityRole="button" onPress={()=>setOnglet(0)} style={t.lien}><Text style={t.but}>Écart constaté</Text><Text style={t.gras}>{formatMontant(totalEcart)} ›</Text></TouchableOpacity>:null}</View>:null}</View></View>
   {route.mois.map(mois)}
  </View>
  <LienFiche label="Vérifier toutes les échéances" detail={prochains.length+' encore à gérer'} onPress={()=>{setCle(undefined);setComposition(true);}}/>
  {plan?<LienFiche label="Mes dernières décisions confirmées" detail={plan.modifications.length+' ajustement(s)'} onPress={()=>setDecisions(!decisions)}/>:null}
  <LienFiche label="Version imprimable des charges sur 7 jours" onPress={()=>setImpression(true)}/>
  <LienFiche label="Terminer" onPress={onTerminer}/>
 </ScrollView>
 <BilanEcheances visible={composition} echeances={r.plan.echeances} initialCle={cle} onClose={()=>setComposition(false)}/>
 {decisions&&plan?<EspaceExplication mode="plan" planId={plan.id} onClose={()=>setDecisions(false)}/>:null}
 {onglet!==undefined?<AnalyseEcarts ecarts={ecarts} onglet={onglet} setOnglet={setOnglet} propositions={propositions} verdict={verdict} onAppliquer={appliquer} onAjuster={()=>{setOnglet(undefined);setAjuster(true);}} onClose={()=>setOnglet(undefined)}/>:null}
 {ajuster?<EspaceExplication mode="plan" onClose={()=>setAjuster(false)} onTermine={()=>setAjuster(false)}/>:null}
 {impOuvert?<BottomSheet visible title="IMP · Maîtrise du plan" onClose={()=>setImpOuvert(false)}><View style={{alignItems:'center',gap:8}}><Meteo niveau={imp.niveau} taille={120}/><Text style={[t.verdict,{color:Colors.ink}]}>{NOMS_IMP[imp.niveau]}</Text>
   <Text style={[t.texte,{textAlign:'center'}]}>{!imp.reference?'Votre plan de départ est celui d’aujourd’hui.':imp.sorties<0?'Vos dépenses prévues ont baissé de '+formatMontant(-imp.sorties)+'.':imp.sorties>0?'Vos dépenses prévues ont augmenté de '+formatMontant(imp.sorties)+'.':'Vos dépenses prévues sont restées pareilles.'}</Text>
   {imp.manque?<Text style={[t.texte,{color:ROUGE,textAlign:'center'}]}>⚠ Il manque encore de l’argent sur la période.</Text>:null}
   <View style={{flexDirection:'row',gap:6}}>{NOMS_IMP.map((nom,i)=><View key={nom} accessibilityLabel={nom} style={{padding:3,borderRadius:12,borderWidth:1,borderColor:i===imp.niveau?Colors.accent:'transparent',opacity:i===imp.niveau?1:.3}}><Meteo niveau={i} taille={46}/></View>)}</View>
   <Text style={t.but}>L’IMP regarde si vos changements renforcent ou fragilisent le plan de départ. Les dépenses imprévues sont dans les écarts.</Text>
   {imp.manque?<TouchableOpacity accessibilityRole="button" onPress={()=>{setImpOuvert(false);setOnglet(2);}} style={[t.bouton,{alignSelf:'stretch'}]}><Text style={t.boutonTexte}>Revoir mon plan</Text></TouchableOpacity>:null}
  </View></BottomSheet>:null}
 </View>;
}
