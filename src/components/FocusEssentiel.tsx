import React,{useState} from 'react';
import {View,Text,ScrollView,TouchableOpacity,StyleSheet} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {Colors} from '../constants/theme';
import {Icone,type NomIcone} from './Icone';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {modeHorizon} from '../domain/horizon';
import type {ResultatsFinanciers} from '../domain/resultats';
import {diagnosticProgramme} from '../programmes/projection';
import {useProgrammesNavigation} from '../programmes/navigation';
import FicheInfo from './FicheInfo';
import EspaceExplication,{HistoriqueAjustements} from './EspaceExplication';
import type {RacineExplication} from './ExplorationFinanciere';
import usePlanAjustement from '../hooks/usePlanAjustement';
import BilanEcheances from './BilanEcheances';
import RapprochementSolde from './RapprochementSolde';
import StudioAjustement from './StudioAjustement';
import Modal from '../jyo/FinancialModal';
import {Action} from '../programmes/ui';
import {EtapePeriode} from '../screens/ParcoursScreen';
type Props={resultats:ResultatsFinanciers;onGoConsultation:()=>void;onGoDeclaration:()=>void;onGoAnalyse:()=>void;onGoAjustement:()=>void;onGoSuivi:()=>void;onRefaireParcours?:()=>void};
type Detail='isf'|'projection'|'solde'|'jours'|'imprevus'|'economies'|'facteurs'|'court'|null;
/** Composition Essentiel : les fenêtres et les opérations F4 restent les mêmes. */
export default function FocusEssentiel({resultats:r,...actions}:Props){
 const h=usePlanAjustement();
 const [detailsVisibles,setDetailsVisibles]=useState(false);
 const [exploration,setExploration]=useState<RacineExplication|'imprevus'|'economies-reelles'>();
 const store=useAppStore(),nav=useProgrammesNavigation(),mini=store.contexteMini,d=r.diagnostic,a=r.analyse;
 const [periode,setPeriode]=useState(false),[detail,setDetail]=useState<Detail>(null),[jour,setJour]=useState<string>(),[plan,setPlan]=useState(false),[cle,setCle]=useState<string>(),[rapprocher,setRapprocher]=useState(false),[ajuster,setAjuster]=useState(false);
 const manquePremier=a.manquePremier,risque=!!a.dateRisqueISO,complet=a.etat!=='incomplet';
 const couleur=risque?Colors.negative:a.etat==='fragile'?Colors.caution:a.etat==='incomplet'?Colors.inkSoft:Colors.positive;
 const fin=formaterDate(r.finISO),plage=formaterDate(r.referenceISO)+' → '+fin;
 const jours=d.joursDifficiles,soldeFinal=d.soldeFinal;
 const reste=r.plan.echeances.filter(e=>e.reste>0),enRisque=reste.filter(e=>e.statut==='impayee'||d.serie.some(j=>j.iso===e.dateISO&&j.solde<0));
 const mode=store.horizonResultats?modeHorizon(store.horizonResultats):mini?'fixe':'mobile';
 const cloturee=!!(store.horizonResultats?.finISO&&store.horizonResultats.finISO<r.referenceISO||mini&&mini.finISO<r.referenceISO);
 const isfTexte=d.isfCalculable===false?'Non calculable':d.isf.toFixed(1)+' %';
 const appreciation=d.isfCalculable===false?'Sans ressources prévues':d.isf>=20?'Marge globale favorable':d.isf>=5?'Marge globale limitée':'Marge globale faible';
 const economiePeriode=r.plan.echeances.filter(e=>e.dateISO>=r.referenceISO&&e.dateISO<=r.finISO&&e.economie>0);
 const economies=r.imprevus.ecarts.economiesConfirmees;
 const imprevus=store.suiviFinancier.observation;
 const observation=imprevus?formaterDate(imprevus.debutISO)+' → '+formaterDate(imprevus.finISO):'Historique enregistré jusqu’au '+formaterDate(r.referenceISO);
 const ouvrirPlan=(selection?:string)=>{if(selection){setCle(selection);setPlan(true);}else setExploration('reste');};
 const ajustement=()=>setAjuster(true);
 const chargeCause=store.charges.find(c=>r.causes.some(x=>x.libelle===c.libelle))?.id;
 const titre:Record<Exclude<Detail,null>,string>={isf:'Indice de sécurité financière',projection:'Solde projeté',solde:'Solde disponible',jours:'Jours difficiles',imprevus:'Résistance aux imprévus',economies:'Économies confirmées',facteurs:'Facteurs de la projection',court:'Tenue à court terme'};
 const lignes=!detail?[]:detail==='isf'?[
  {label:'Période analysée',valeur:plage},
  {label:mini?'Ressources du projet':'Entrées certaines prévues',valeur:formatMontant(d.ressourcesMini??d.totalEntrees)},
  {label:'Dépenses prévues',valeur:formatMontant(d.totalSorties)},
  {label:'Épargne prévue',valeur:formatMontant(d.totalEpargne)},
  {label:'Placements prévus',valeur:formatMontant(d.totalPlacements)},
  {label:'Appréciation du score',valeur:appreciation},
  {label:'Trésorerie à une date',valeur:risque?'Difficulté le '+formaterDate(a.dateRisqueISO!):a.conclusion},
 ]:detail==='solde'||detail==='projection'?[
  {label:'Période de projection',valeur:plage},{label:'Solde disponible aujourd’hui',valeur:formatMontant(store.soldeActuel)},
  ...(mini?[{label:'Réserve F4 mobilisable',valeur:formatMontant(Math.max(0,d.soldeInitial-store.soldeActuel))}]:[]),
  {label:'Entrées certaines restantes',valeur:formatMontant(d.totalEntrees),onPress:()=>setExploration('entrees')},
  {label:'Dépenses restantes',valeur:formatMontant(d.totalSorties),onPress:()=>setExploration('depenses')},
  {label:'Épargne prévue',valeur:formatMontant(d.totalEpargne),onPress:()=>setExploration('epargne')},{label:'Placements prévus',valeur:formatMontant(d.totalPlacements),onPress:()=>setExploration('placements')},
  {label:'Solde projeté au '+fin,valeur:formatMontant(soldeFinal)},
  {label:'Solde minimum sur la période',valeur:formatMontant(d.soldeMin)},
  ...(mini?[{label:'Enveloppe fixée du projet',valeur:formatMontant(d.budgetMini||0)},{label:'Dépenses réalisées du projet',valeur:formatMontant(d.depensesMini||0)},{label:'Reste de l’enveloppe',valeur:formatMontant((d.budgetMini||0)-(d.depensesMini||0))}]:[]),
 ]:detail==='jours'?[
  {label:'Période analysée',valeur:plage},
  {label:'Manque maximal sur la période',valeur:formatMontant(a.manque)},
  ...jours.map(j=>({label:formaterDate(j.debutISO)+' → '+formaterDate(j.finISO),valeur:j.jours+' jour(s) · manque maximal '+formatMontant(j.montantNecessaire),onPress:()=>{setDetail(null);setJour(j.debutISO);}})),
  ...(!jours.length?[{label:risque?'Disponibilité du financement':'Trésorerie',valeur:risque?'À sécuriser le '+formaterDate(a.dateRisqueISO!):'Aucun jour négatif projeté'}]:[]),
 ]:detail==='imprevus'?[
  {label:'Projection des hypothèses',valeur:plage},{label:'Historique observé',valeur:observation},
  {label:'Imprévus constatés',valeur:r.imprevus.nombre+' · '+formatMontant(r.imprevus.montant)},
  {label:'Économies confirmées dans cet historique',valeur:formatMontant(r.imprevus.economies)},
  {label:'Jours déclarés complets',valeur:String(r.imprevus.joursObserves)},
  ...r.imprevus.observations.map(o=>({label:formaterDate(o.dateISO)+' · '+o.libelle+' · constaté',valeur:formatMontant(o.montant)})),
  ...r.imprevus.scenarios.map(sc=>({label:sc.nom+' · hypothèse future',valeur:formatMontant(sc.montant)+' · minimum '+formatMontant(sc.soldeMinimum)+(sc.premierRisqueISO?' · risque '+formaterDate(sc.premierRisqueISO):'')})),
 ]:detail==='economies'?[
  {label:'Échéances de la période',valeur:plage},
  ...economiePeriode.map(e=>({label:e.libelle+' · '+formaterDate(e.dateISO),valeur:formatMontant(e.economie),onPress:()=>{setDetail(null);ouvrirPlan(e.cle);}})),
  ...(!economiePeriode.length?[{label:'Économies confirmées',valeur:'Aucune sur les échéances de cette période'}]:[]),
 ]:detail==='court'?[
  {label:'Horizon court terme',valeur:formaterDate(r.referenceISO)+' → '+formaterDate(r.tenue.horizonISO)},
  {label:'Limite utilisée',valeur:r.tenue.revenuConnu?'Prochain revenu certain':mini?'Fin du projet':'Prochains 92 jours'},
  {label:'Minimum projeté',valeur:formatMontant(r.tenue.soldeMinimum)},
  {label:'Manque maximal',valeur:formatMontant(r.tenue.manque)},
 ]:[
  {label:'Période analysée',valeur:plage},
  ...d.serie.flatMap(j=>j.details.filter(x=>x.type==='entree'||x.type==='epargne'||x.type==='investissement').map(x=>({label:formaterDate(j.iso)+' · '+x.libelle,valeur:formatMontant(x.montant)}))),
  ...r.qualite.map(q=>({label:'À préciser',valeur:q})),
 ];
 const j=d.serie.find(j=>j.iso===jour),groupe=jours.find(g=>g.debutISO===jour);
 const detailsJour=[{label:'Période analysée',valeur:plage},...(jour===r.referenceISO?[{label:'Solde de départ avant les flux du jour',valeur:formatMontant(d.soldeInitial)}]:[]),{label:'Solde projeté ce jour',valeur:formatMontant(j?.solde??d.soldeInitial)},...(groupe?[{label:'Manque maximal de cet épisode',valeur:formatMontant(groupe.montantNecessaire)}]:[]),...(j?.details||[]).map(x=>({label:x.libelle+(x.type==='entree'?' · entrée':' · sortie'),valeur:formatMontant(x.montant)}))];
 const carte=(label:string,valeur:string,icone:NomIcone,onPress:()=>void,accessibilite:string,sousTitre?:string)=> <TouchableOpacity key={label} accessibilityRole="button" accessibilityLabel={accessibilite} style={s.indicateur} onPress={onPress}><Icone nom={icone} taille={25} couleur={Colors.accent}/><Text style={s.libelle}>{label}</Text><Text style={s.indice}>{valeur}</Text>{sousTitre?<Text style={s.petit}>{sousTitre}</Text>:null}</TouchableOpacity>;
 return <View nativeID="f4-focus" style={{flex:1,minHeight:0,backgroundColor:Colors.canvas}}>
  <ScrollView nativeID="f4-focus-scroll" contentContainerStyle={s.contenu} keyboardShouldPersistTaps="handled">
   <TouchableOpacity testID="f4-focus-period" accessibilityRole="button" accessibilityLabel="Modifier la période d’analyse" onPress={()=>setPeriode(true)} style={s.periode}><Text style={s.periodeTexte}>Jusqu’au {fin}</Text><Text style={s.petit}>⌄</Text></TouchableOpacity>
   <View nativeID="f4-focus-hero" style={s.hero}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Consulter le solde disponible" onPress={()=>setDetail('solde')} style={s.soldeBouton}><Text style={s.soldeLibelle}>SOLDE ACTUEL</Text><Text nativeID="f4-focus-balance" style={s.solde}>{store.soldeActuel.toLocaleString('fr-FR')}<Text style={s.devise}> FCFA</Text></Text></TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Comprendre la situation sur la période" style={s.verdict} onPress={()=>setDetail(risque?'jours':'isf')}><Text nativeID="f4-focus-verdict" style={[s.verdictTexte,{color:couleur}]}>{cloturee?'Période terminée · à actualiser':risque?'Risque le '+formaterDate(a.dateRisqueISO!)+(manquePremier>0?' · manque '+formatMontant(manquePremier):' · financement à sécuriser'):a.conclusion}</Text></TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={cloturee&&!mini?'Actualiser la période':complet?'Ajuster mon plan':'Compléter mes informations'} onPress={cloturee&&!mini?()=>setPeriode(true):complet?ajustement:actions.onGoDeclaration} style={s.action}><Text style={s.actionTexte}>{cloturee&&!mini?'Actualiser la période':!complet?'Compléter mes informations':risque?'Corriger mon plan':a.etat==='fragile'?'Renforcer ma marge':'Ajuster mon plan'}</Text><Icone nom="fleche" couleur={Colors.canvas}/></TouchableOpacity>
   </View>
   {h.plan?<Action secondaire label={'Reprendre mes '+h.plan.modifications.length+' ajustement(s) simulé(s)'} onPress={ajustement}/>:null}
   <View nativeID="f4-focus-kpis" style={s.indicateurs}>
    {carte('Reste à payer',formatMontant(r.plan.resteDu),'finances',()=>ouvrirPlan(),'Détailler le reste à payer','Sur la période')}
    {carte('Sécurité · ISF',isfTexte,'epargne',()=>setDetail('isf'),"Consulter l'indice de sécurité financière",d.isfCalculable===false?'À compléter':risque?'Risque daté à traiter':d.isf>=20?'Marge favorable':'Marge à renforcer')}
    {carte('Solde projeté',formatMontant(soldeFinal),'prevoir',()=>setDetail('projection'),'Consulter le solde projeté','Au '+fin)}
   </View>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Consulter la tenue du plan" onPress={()=>ouvrirPlan()} style={s.ligne}><View style={{flex:1}}><Text style={s.texte}>Tenue du plan</Text><Text style={s.petit}>{r.plan.conclusion}{enRisque.length?' · '+enRisque.length+' échéance(s) à examiner':''}</Text></View><Icone nom="fleche"/></TouchableOpacity>
   {cloturee?<Text style={s.texte}>La date de fin enregistrée est passée. Actualisez la période pour une nouvelle projection.</Text>:null}
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Explorer les imprévus et économies" onPress={()=>setExploration('imprevus')} style={s.ligne}><Text style={s.petit}>Imprévus {formatMontant(r.imprevus.montant)} · économies {formatMontant(economies)} · historique observé</Text><Icone nom="fleche"/></TouchableOpacity>
   <Action secondaire label={detailsVisibles?'Réduire les détails du Focus':'Explorer les jours difficiles et les facteurs'} onPress={()=>setDetailsVisibles(!detailsVisibles)}/>
   {detailsVisibles?<>
   <View style={s.section}><View style={s.entete}><Text style={s.titre}>Jours difficiles</Text><TouchableOpacity accessibilityRole="button" onPress={()=>setDetail('jours')} style={s.voir}><Text style={s.lien}>Tout voir ›</Text></TouchableOpacity></View>
    {jours.length?jours.slice(0,3).map(g=><TouchableOpacity key={g.debutISO} accessibilityRole="button" accessibilityLabel={'Détailler le jour difficile du '+formaterDate(g.debutISO)} onPress={()=>setJour(g.debutISO)} style={s.ligne}><View style={{flex:1}}><Text style={s.texte}>{formaterDate(g.debutISO)}{g.finISO!==g.debutISO?' → '+formaterDate(g.finISO):''}</Text><Text style={s.petit}>{g.libelle||'Solde négatif'} · {g.jours} jour(s)</Text></View><Text style={[s.montant,{color:Colors.negative}]}>{formatMontant(g.montantNecessaire)} ›</Text></TouchableOpacity>):<TouchableOpacity accessibilityRole="button" onPress={()=>setDetail('jours')} style={s.ligne}><Text style={s.texte}>{risque?'Financement à sécuriser : voir le détail ›':'Aucun solde négatif projeté sur la période ›'}</Text></TouchableOpacity>}
   </View>
   <View style={s.section}><Text style={s.titre}>Imprévus et économies</Text>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Détailler les imprévus et leurs hypothèses" onPress={()=>setExploration('imprevus')} style={s.ligne}><View style={{flex:1}}><Text style={s.texte}>Imprévus constatés · {formatMontant(r.imprevus.ecarts.imprevusGlobaux)}</Text><Text style={s.petit}>Hors plan et dépassements · historique observé</Text></View><Icone nom="fleche"/></TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Détailler les économies confirmées" onPress={()=>setExploration('economies-reelles')} style={s.ligne}><View style={{flex:1}}><Text style={s.texte}>Économies confirmées</Text><Text style={s.petit}>Décisions confirmées · historique observé</Text></View><Text style={s.montant}>{formatMontant(economies)} ›</Text></TouchableOpacity>
   </View>
   <View style={s.section}><Text style={s.titre}>Ce qui influence le résultat</Text><TouchableOpacity accessibilityRole="button" onPress={()=>setDetail('facteurs')} style={s.ligne}><Text style={[s.texte,{flex:1}]}>Entrées attendues, épargne et placements</Text><Icone nom="fleche"/></TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" onPress={()=>setDetail('court')} style={s.ligne}><Text style={[s.texte,{flex:1}]}>Tenir {r.tenue.revenuConnu?'jusqu’au prochain revenu':'à court terme'}</Text><Icone nom="fleche"/></TouchableOpacity>
    {r.qualite.map((q,i)=><TouchableOpacity key={i} accessibilityRole="button" style={s.ligne} onPress={actions.onGoDeclaration}><Text style={s.texte}>{q} ›</Text></TouchableOpacity>)}
   </View>
   {!mini&&store.programmes.items.length>0?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Ouvrir mes programmes" onPress={()=>nav.ouvrir()} style={s.ligne}><View style={{flex:1}}><Text style={s.texte}>Mes programmes</Text><Text style={s.petit}>{store.programmes.items.filter(p=>p.statut!=='termine').length} en cours · {store.programmes.items.filter(p=>p.statut!=='termine'&&diagnosticProgramme(store.programmes,p,store.soldeActuel,undefined,store).dateRisque).length} à surveiller</Text></View><Icone nom="fleche"/></TouchableOpacity>:null}
   <HistoriqueAjustements/>
   <View style={s.guide}>{[{label:'1 Déclarer',onPress:actions.onGoDeclaration},{label:'2 Comprendre',onPress:actions.onGoAnalyse},{label:'3 Ajuster',onPress:ajustement}].map(x=><TouchableOpacity key={x.label} accessibilityRole="button" onPress={x.onPress} style={s.etape}><Text style={s.lien}>{x.label}</Text></TouchableOpacity>)}</View>
   {actions.onRefaireParcours?<TouchableOpacity accessibilityRole="button" onPress={actions.onRefaireParcours} style={s.ligne}><Text style={s.texte}>Revoir ma consultation ›</Text></TouchableOpacity>:null}
   </>:null}
  </ScrollView>
  <Modal visible={periode} transparent animationType="slide" onRequestClose={()=>setPeriode(false)}><EtapePeriode compact onRetour={()=>setPeriode(false)} onLancer={(_debut,_fin,horizon)=>{store.setHorizonResultats(horizon);setPeriode(false);}}/></Modal>
  <FicheInfo visible={!!detail&&!['isf','projection','facteurs'].includes(detail)&&!exploration} onClose={()=>setDetail(null)} titre={detail?titre[detail]:''} valeur={detail==='isf'?isfTexte:detail==='solde'?formatMontant(store.soldeActuel):detail==='projection'?formatMontant(soldeFinal):detail==='economies'?formatMontant(economies):detail==='jours'?a.conclusion:detail==='court'?r.tenue.conclusion:detail==='imprevus'?r.imprevus.fiable?'Hypothèses distinctes du plan':'Risque indéterminé':'Sur la période analysée'} unite="" explication={detail==='isf'?'Le score conserve la formule F4. Une marge globale favorable peut coexister avec une difficulté de trésorerie à une date précise.':detail==='solde'?'Votre argent disponible aujourd’hui. La projection utilise ensuite les mouvements certains et datés ; elle ne reconstitue pas un ancien solde.':detail==='imprevus'?r.imprevus.message+' Les événements constatés appartiennent à l’historique indiqué ; les scénarios futurs couvrent la période analysée.':detail==='economies'?'Seuls les montants explicitement confirmés comme non dus sont retenus. Les impayés et reports ne sont pas des économies.':detail==='court'?'Ce repère court terme est distinct de la période principale affichée en haut du Focus.':'Résultat calculé à partir des informations déclarées, pour '+plage+'.'} details={lignes} courbe={detail==='solde'||detail==='projection'?d.serie.filter((_,i)=>i%Math.max(1,Math.floor(d.serie.length/90))===0||i===d.serie.length-1).map(j=>({iso:j.iso.slice(5),valeur:j.solde})):undefined} courbeTitre={'Projection jusqu’au '+fin} actions={detail==='solde'?[{label:mini?'Enregistrer une opération':'Mettre à jour mon solde',onPress:()=>mini?actions.onGoSuivi():setRapprocher(true),principale:true}]:detail==='jours'||detail==='court'?[{label:'Ajuster mon plan',onPress:ajustement,principale:true}]:undefined}/>
  <FicheInfo visible={!!jour} onClose={()=>setJour(undefined)} titre={'Difficulté du '+(jour?formaterDate(jour):'')} valeur={j&&j.solde<0?formatMontant(-j.solde):'Financement à vérifier'} unite="" explication="Le manque est celui de cette date. Le manque maximal de l’épisode peut être plus élevé. Les mouvements ci-dessous expliquent les entrées et sorties du jour." details={detailsJour} actions={[{label:'Ajuster mon plan',onPress:ajustement,principale:true}]}/>
  {(exploration||detail&&['isf','projection','facteurs'].includes(detail))?<EspaceExplication key={exploration||detail} initial={exploration||(detail==='isf'?'isf':detail==='projection'?'projection':'tous')} onClose={()=>exploration?setExploration(undefined):setDetail(null)}/>:null}
  <BilanEcheances visible={plan} onClose={()=>setPlan(false)} echeances={r.plan.echeances} initialCle={cle} periodeLabel={plage}/>
  {rapprocher?<RapprochementSolde visible onClose={()=>setRapprocher(false)}/>:null}
  {ajuster?<StudioAjustement chargeId={h.plan?undefined:chargeCause} visible onClose={()=>setAjuster(false)}/>:null}
 </View>;
}
const s=StyleSheet.create({
 contenu:{paddingHorizontal:16,paddingBottom:24,gap:16},periode:{minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},periodeTexte:{fontSize:16,lineHeight:23,color:Colors.inkSoft,fontWeight:'500',flexShrink:1},
 hero:{backgroundColor:Colors.darkSoft,borderRadius:20,borderWidth:1,borderColor:Colors.hairline,padding:18,gap:10},soldeBouton:{minHeight:72,justifyContent:'center',gap:2},soldeLibelle:{fontSize:14,lineHeight:20,color:Colors.inkSoft,fontWeight:'600',letterSpacing:1},solde:{fontSize:38,lineHeight:47,color:Colors.ink,fontWeight:'700',letterSpacing:-1},devise:{fontSize:20,fontWeight:'500',letterSpacing:0},verdict:{minHeight:48,justifyContent:'center'},verdictTexte:{fontSize:16,lineHeight:23,fontWeight:'500'},action:{minHeight:52,padding:12,borderRadius:14,backgroundColor:Colors.accent,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},actionTexte:{fontSize:17,lineHeight:24,fontWeight:'600',color:Colors.canvas,flexShrink:1},
 indicateurs:{flexDirection:'row',gap:8},indicateur:{flex:1,minWidth:0,minHeight:144,paddingVertical:14,paddingHorizontal:6,borderRadius:16,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,alignItems:'center',justifyContent:'center',gap:6},libelle:{fontSize:14,lineHeight:20,color:Colors.ink,fontWeight:'500',textAlign:'center'},indice:{fontSize:16,lineHeight:23,color:Colors.ink,fontWeight:'600',textAlign:'center'},petit:{fontSize:13,lineHeight:19,color:Colors.inkSoft},ligne:{minHeight:56,paddingVertical:12,borderBottomWidth:1,borderColor:Colors.hairline,flexDirection:'row',alignItems:'center',gap:12},texte:{fontSize:16,lineHeight:23,color:Colors.ink,flexShrink:1},montant:{fontSize:15,lineHeight:22,fontWeight:'500',color:Colors.accent,flexShrink:1,maxWidth:'45%',textAlign:'right'},titre:{fontSize:18,lineHeight:25,fontWeight:'600',color:Colors.ink},section:{gap:4,marginTop:8},entete:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},voir:{minHeight:48,minWidth:48,justifyContent:'center'},lien:{fontSize:14,lineHeight:21,color:Colors.accent,fontWeight:'500'},guide:{flexDirection:'row',flexWrap:'wrap',gap:8},etape:{minHeight:48,justifyContent:'center',paddingHorizontal:4}
});
