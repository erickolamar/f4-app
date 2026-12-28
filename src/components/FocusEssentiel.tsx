import {rappelsEmprunts} from '../domain/rappelsEmprunts';
import RappelsEmprunts from './RappelsEmprunts';
import {useRacineF4} from '../store/useAppStore';
import {alertesCartes} from '../domain/correctionJour';
import MontantAnime,{TexteMontantAnime} from './MontantAnime';
import React,{useEffect,useState} from 'react';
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
import SoldeDisponibleFenetre from './SoldeDisponibleFenetre';
import ReperesFocus from './ReperesFocus';
import ProgresFinanciers from './ProgresFinanciers';
import {LienFiche} from './NavigationFiche';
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
 const h=usePlanAjustement(),api=useRacineF4(),[rappels,setRappels]=useState(false);
 const rappelsActifs=rappelsEmprunts(api.getState(),useAppStore().contexteMini?.id).filter(e=>e.actif);
 const [progres,setProgres]=useState(false),[pageEspaces,setPageEspaces]=useState(0);
 const [detailsVisibles,setDetailsVisibles]=useState(false),[autres,setAutres]=useState(false),[historique,setHistorique]=useState(false),[tousJours,setTousJours]=useState(false);
 const [pageJours,setPageJours]=useState(0),[pageJour,setPageJour]=useState(0),[plusJour,setPlusJour]=useState(false);
 const [exploration,setExploration]=useState<RacineExplication|'imprevus'|'economies-reelles'>();
 const store=useAppStore(),nav=useProgrammesNavigation(),mini=store.contexteMini,d=r.diagnostic,a=r.analyse;
 const [periode,setPeriode]=useState(false),[detail,setDetail]=useState<Detail>(null),[jour,setJour]=useState<string>(),[plan,setPlan]=useState(false),[cle,setCle]=useState<string>(),[rapprocher,setRapprocher]=useState(false),[ajuster,setAjuster]=useState(false);
 useEffect(()=>{if(detail==='jours'){setTousJours(false);setPageJours(0);}},[detail]);
 useEffect(()=>{setPlusJour(false);setPageJour(0);},[jour]);
 const manquePremier=a.manquePremier,risque=!!a.dateRisqueISO,complet=a.etat!=='incomplet',retourRisque=!mini&&r.restitutionsARevoir?.[0];
 const alertes=alertesCartes(r);
 const delaiRisque=a.dateRisqueISO?Math.max(0,Math.round((Date.parse(a.dateRisqueISO+'T12:00:00Z')-Date.parse(r.referenceISO+'T12:00:00Z'))/86400000)):null;
 const couleur=risque?Colors.negative:a.etat==='fragile'?Colors.caution:a.etat==='incomplet'?Colors.inkSoft:Colors.positive;
 const baseISF=d.baseISF;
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
  {label:mini?'Ressources du projet':'Entrées certaines prévues',valeur:formatMontant(baseISF?.entrees??d.ressourcesMini??d.totalEntrees)},
  {label:'Dépenses prévues',valeur:formatMontant(baseISF?.depenses??d.totalSorties)},
  {label:'Épargne prévue',valeur:formatMontant(baseISF?.epargne??d.totalEpargne)},
  {label:'Placements prévus',valeur:formatMontant(baseISF?.placements??d.totalPlacements)},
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
 ]:detail==='jours'?tousJours?jours.slice(pageJours*3,pageJours*3+3).map(j=>({label:formaterDate(j.debutISO)+' → '+formaterDate(j.finISO),valeur:j.jours+' jour(s) · manque maximal '+formatMontant(j.montantNecessaire),onPress:()=>{setDetail(null);setJour(j.debutISO);}})):[
  {label:'Premier manque',valeur:risque?formaterDate(a.dateRisqueISO!)+' · '+formatMontant(manquePremier):'Aucun solde négatif projeté',...(risque?{onPress:()=>{setDetail(null);setJour(a.dateRisqueISO!);}}:{})},
  {label:'Manque maximal sur la période',valeur:formatMontant(a.manque)},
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
 const tousDetailsJour=[{label:'Période analysée',valeur:plage},...(jour===r.referenceISO?[{label:'Solde de départ avant les flux du jour',valeur:formatMontant(d.soldeInitial)}]:[]),{label:'Solde projeté ce jour',valeur:formatMontant(j?.solde??d.soldeInitial)},...(groupe?[{label:'Manque maximal de cet épisode',valeur:formatMontant(groupe.montantNecessaire)}]:[]),...(j?.details||[]).map(x=>({label:x.libelle+(x.type==='entree'?' · entrée':' · sortie'),valeur:formatMontant(x.montant)}))];
 const detailsJour=plusJour?tousDetailsJour.slice(pageJour*3,pageJour*3+3):tousDetailsJour.filter(x=>x.label!=='Période analysée'&&x.label!=='Solde de départ avant les flux du jour').slice(0,3);
 const carte=(label:string,valeur:string,icone:NomIcone,onPress:()=>void,accessibilite:string,sousTitre?:string)=> <TouchableOpacity key={label} accessibilityRole="button" accessibilityLabel={accessibilite} testID={label==='Sécurité'?'f4-securite-card':label==='Horizon'?'f4-horizon-card':undefined} style={[s.indicateur,(label==='Sécurité'&&alertes.securite||label==='Horizon'&&alertes.horizon)&&{backgroundColor:Colors.negativeSoft,borderColor:Colors.negative+'66'}]} onPress={onPress}><Icone nom={icone} taille={25} couleur={Colors.accent}/><Text style={s.libelle}>{label}</Text><TexteMontantAnime valeur={valeur} identite={(mini?.id||'personnel')+label} style={s.indice}/>{sousTitre?<Text style={s.petit}>{sousTitre}</Text>:null}</TouchableOpacity>;
 return <View nativeID="f4-focus" style={{flex:1,minHeight:0,backgroundColor:Colors.canvas}}>
  <ScrollView nativeID="f4-focus-scroll" contentContainerStyle={s.contenu} keyboardShouldPersistTaps="handled">
   <TouchableOpacity testID="f4-focus-period" accessibilityRole="button" accessibilityLabel="Modifier la période d’analyse" onPress={()=>setPeriode(true)} style={s.periode}><Text style={s.periodeTexte}>Jusqu’au {fin}</Text><Text style={s.petit}>⌄</Text></TouchableOpacity>
   <View nativeID="f4-focus-hero" {...({dataSet:{f4cadre:'oui'}} as object)} style={s.hero}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Consulter le solde disponible" onPress={()=>setDetail('solde')} style={s.soldeBouton}><Text style={s.soldeLibelle}>SOLDE ACTUEL</Text><MontantAnime nativeID="f4-focus-balance" valeur={store.soldeActuel} identite={mini?.id||'personnel'} accessibilityLabel={formatMontant(store.soldeActuel)} format={n=>Math.round(n).toLocaleString('fr-FR')} style={s.solde}><Text style={s.devise}> FCFA</Text></MontantAnime></TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Comprendre la situation sur la période" style={s.verdict} onPress={()=>risque?setDetail('jours'):retourRisque?nav.ouvrir(retourRisque.programmeId,'fonds'):setDetail('isf')}><Text nativeID="f4-focus-verdict" style={[s.verdictTexte,{color:couleur}]}>{cloturee?'Période terminée · à actualiser':risque?'Risque le '+formaterDate(a.dateRisqueISO!)+(manquePremier>0?' · manque '+formatMontant(manquePremier):' · financement à sécuriser'):a.conclusion}</Text>{risque&&!cloturee&&delaiRisque!==null?<View testID="f4-risk-countdown" accessibilityLabel={delaiRisque===0?'Difficulté aujourd’hui':'Première difficulté dans '+delaiRisque+' jours'} style={s.delai}><Icone nom="alerte" essentielle taille={15} couleur={Colors.inkSoft}/><Text style={s.delaiTexte}>{delaiRisque===0?'Aujourd’hui':'−'+delaiRisque+' jrs'}</Text></View>:null}</TouchableOpacity>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={cloturee&&!mini?'Actualiser la période':!risque&&retourRisque?'Vérifier le retour de '+retourRisque.titre:complet?'Ajuster mon plan':'Compléter mes informations'} onPress={cloturee&&!mini?()=>setPeriode(true):!risque&&retourRisque?()=>nav.ouvrir(retourRisque.programmeId,'fonds'):complet?ajustement:actions.onGoDeclaration} style={s.action}><Text style={s.actionTexte}>{cloturee&&!mini?'Actualiser la période':!risque&&retourRisque?'Vérifier le retour du projet':!complet?'Compléter mes informations':risque?(manquePremier>0?'Corriger : trouver '+formatMontant(manquePremier):'Sécuriser le financement'):a.etat==='fragile'?'Renforcer ma marge':'Ajuster mon plan'}</Text><Icone nom="fleche" couleur={Colors.canvas}/></TouchableOpacity>
   </View>
   {h.plan?<Action secondaire label={'Reprendre mes '+h.plan.modifications.length+' ajustement(s) simulé(s)'} onPress={ajustement}/>:null}
   <View nativeID="f4-focus-kpis" style={s.indicateurs}>
    {carte('À payer',formatMontant(r.plan.resteDu),'finances',()=>ouvrirPlan(),'Détailler le reste à payer','Sur la période')}
    {carte('Sécurité',isfTexte,'epargne',()=>setDetail('isf'),"Consulter l'indice de sécurité financière",d.isfCalculable===false?'À compléter':retourRisque?'À confirmer':risque?'Risque daté à traiter':d.isf>=20?'Marge favorable':'Marge à renforcer')}
    {carte('Horizon',formatMontant(soldeFinal),'prevoir',()=>setDetail('projection'),'Consulter le solde projeté',retourRisque?'Retour à vérifier':'Au '+fin)}
   </View>
   <ReperesFocus avecProgres={!mini} r={r} onPlan={()=>ouvrirPlan()} onProjection={()=>setDetail('projection')} onImprevus={()=>setExploration('imprevus')} onEconomies={()=>setExploration('economies-reelles')} onProgres={()=>{if(mini)nav.ouvrir(mini.id);else setProgres(true);}} onExplorer={()=>{setAutres(false);setDetailsVisibles(true);}} programmes={mini?0:store.programmes.items.filter(p=>p.statut!=='termine').length} onProgrammes={()=>nav.ouvrir()}/>
   {rappelsActifs.length?<LienFiche label={rappelsActifs.length+' remboursement(s) à préparer'} onPress={()=>setRappels(true)}/>:null}
  </ScrollView>{rappels?<RappelsEmprunts onClose={()=>setRappels(false)}/>:null}
  <Modal visible={periode} transparent animationType="slide" onRequestClose={()=>setPeriode(false)}><EtapePeriode compact onRetour={()=>setPeriode(false)} onLancer={(_debut,_fin,horizon)=>{store.setHorizonResultats(horizon);setPeriode(false);}}/></Modal>
  <FicheInfo visible={!!detail&&!['isf','projection','facteurs','solde'].includes(detail)&&!exploration} onClose={()=>setDetail(null)} titre={detail?titre[detail]:''} valeur={detail==='isf'?isfTexte:detail==='solde'?formatMontant(store.soldeActuel):detail==='projection'?formatMontant(soldeFinal):detail==='economies'?formatMontant(economies):detail==='jours'?a.conclusion:detail==='court'?r.tenue.conclusion:detail==='imprevus'?r.imprevus.fiable?'Hypothèses distinctes du plan':'Risque indéterminé':'Sur la période analysée'} unite="" explication={detail==='isf'?'Le score conserve la formule F4. Une marge globale favorable peut coexister avec une difficulté de trésorerie à une date précise.':detail==='solde'?'Votre argent disponible aujourd’hui. La projection utilise ensuite les mouvements certains et datés ; elle ne reconstitue pas un ancien solde.':detail==='imprevus'?r.imprevus.message+' Les événements constatés appartiennent à l’historique indiqué ; les scénarios futurs couvrent la période analysée.':detail==='economies'?'Seuls les montants explicitement confirmés comme non dus sont retenus. Les impayés et reports ne sont pas des économies.':detail==='court'?'Ce repère court terme est distinct de la période principale affichée en haut du Focus.':'Résultat calculé à partir des informations déclarées, pour '+plage+'.'} details={lignes} contenuApres={detail==='jours'&&jours.length?<><LienFiche label={tousJours?'Réduire la liste des difficultés':'Voir toutes les périodes difficiles'} onPress={()=>{setTousJours(!tousJours);setPageJours(0);}}/>{tousJours&&pageJours>0?<LienFiche label="Difficultés précédentes" onPress={()=>setPageJours(n=>n-1)}/>:null}{tousJours&&jours.length>(pageJours+1)*3?<LienFiche label="Difficultés suivantes" onPress={()=>setPageJours(n=>n+1)}/>:null}</>:undefined} courbe={detail==='solde'||detail==='projection'?d.serie.filter((_,i)=>i%Math.max(1,Math.floor(d.serie.length/90))===0||i===d.serie.length-1).map(j=>({iso:j.iso.slice(5),valeur:j.solde})):undefined} courbeTitre={'Projection jusqu’au '+fin} actions={detail==='solde'?[{label:mini?'Enregistrer une opération':'Mettre à jour mon solde',onPress:()=>mini?actions.onGoSuivi():setRapprocher(true),principale:true}]:detail==='jours'||detail==='court'?[{label:'Ajuster mon plan',onPress:ajustement,principale:true}]:undefined}/>
  <FicheInfo visible={!!jour&&!exploration} onClose={()=>setJour(undefined)} titre={'Difficulté du '+(jour?formaterDate(jour):'')} valeur={j&&j.solde<0?formatMontant(-j.solde):'Financement à vérifier'} unite="" explication="Le manque est celui de cette date. Le manque maximal de l’épisode peut être plus élevé. Les mouvements ci-dessous expliquent les entrées et sorties du jour." details={detailsJour} contenuApres={<View><LienFiche label={plusJour?'Réduire les explications de ce jour':'Voir les mouvements et le calcul de ce jour'} onPress={()=>{setPlusJour(!plusJour);setPageJour(0);}}/>{plusJour&&pageJour>0?<LienFiche label="Explications précédentes" onPress={()=>setPageJour(n=>n-1)}/>:null}{plusJour&&tousDetailsJour.length>(pageJour+1)*3?<LienFiche label="Explications suivantes" onPress={()=>setPageJour(n=>n+1)}/>:null}<LienFiche label="Explorer les sources de ce jour" onPress={()=>setExploration('tous')}/></View>} actions={[{label:'Ajuster mon plan',onPress:ajustement,principale:true}]}/>
  {(exploration||detail&&['isf','projection','facteurs'].includes(detail))?<EspaceExplication dateInitiale={jour} key={exploration||detail} initial={exploration||(detail==='isf'?'isf':detail==='projection'?'projection':'tous')} onClose={()=>exploration?setExploration(undefined):setDetail(null)}/>:null}
  <FicheInfo visible={detailsVisibles} onClose={()=>setDetailsVisibles(false)} onRetour={autres?()=>setAutres(false):undefined} titre={autres?'Mes autres espaces':'Explorer ma situation'} valeur="" unite="" explication="" contenuApres={<View>{!autres?<>
   <LienFiche label="Voir les jours difficiles" detail={jours.length?jours.length+' période(s) à examiner':'Aucun solde négatif projeté'} onPress={()=>{setDetailsVisibles(false);setDetail('jours');}}/>
   <LienFiche label="Tenir jusqu’au prochain revenu" detail={r.tenue.conclusion} onPress={()=>{setDetailsVisibles(false);setDetail('court');}}/>
   <LienFiche label="Mes postes et autres espaces" onPress={()=>{setPageEspaces(0);setAutres(true);}}/>
  </>:<>
   {pageEspaces===0?<>
<LienFiche label="Entrées, épargne et placements" onPress={()=>{setDetailsVisibles(false);setDetail('facteurs');}}/>
   <LienFiche label="Économies confirmées" onPress={()=>{setDetailsVisibles(false);setExploration('economies-reelles');}}/>
   {!mini?<LienFiche label="Mes programmes" onPress={()=>{setDetailsVisibles(false);nav.ouvrir();}}/>:null}
   </>:pageEspaces===1?<>
   <LienFiche label="Rapports d’ajustement" onPress={()=>{setDetailsVisibles(false);setExploration(undefined);setHistorique(true);}}/>
   <LienFiche label="Voir mon diagnostic" onPress={()=>{setDetailsVisibles(false);actions.onGoAnalyse();}}/>
   <LienFiche label="Revoir mes déclarations" onPress={()=>{setDetailsVisibles(false);actions.onGoDeclaration();}}/>
   </>:<>
   {actions.onRefaireParcours?<LienFiche label="Revoir ma consultation et mon diagnostic" onPress={()=>{setDetailsVisibles(false);actions.onRefaireParcours?.();}}/>:null}
   </>}
   {pageEspaces<2?<LienFiche label="Autres accès" onPress={()=>setPageEspaces(p=>p+1)}/>:null}
   {pageEspaces>0?<LienFiche label="Accès précédents" onPress={()=>setPageEspaces(p=>p-1)}/>:null}
  </>}</View>}/>
  {progres?<ProgresFinanciers onClose={()=>setProgres(false)}/>:null}
  {historique?<EspaceExplication mode="historique" onClose={()=>setHistorique(false)}/>:null}
  {detail==='solde'?<SoldeDisponibleFenetre onClose={()=>setDetail(null)} onActualiser={()=>{setDetail(null);mini?actions.onGoSuivi():setRapprocher(true);}}/>:null}
  <BilanEcheances visible={plan} onClose={()=>setPlan(false)} echeances={r.plan.echeances} initialCle={cle} periodeLabel={plage}/>
  {rapprocher?<RapprochementSolde visible onClose={()=>setRapprocher(false)}/>:null}
  {ajuster?<StudioAjustement avecChoix visible onClose={()=>setAjuster(false)}/>:null}
 </View>;
}
const s=StyleSheet.create({
 contenu:{paddingHorizontal:16,paddingBottom:24,gap:16},periode:{minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},periodeTexte:{fontSize:16,lineHeight:23,color:Colors.inkSoft,fontWeight:'500',flexShrink:1},
 hero:{backgroundColor:Colors.darkSoft,borderRadius:20,borderWidth:1,borderColor:Colors.hairline,padding:18,gap:10},soldeBouton:{minHeight:72,justifyContent:'center',gap:2},soldeLibelle:{fontSize:14,lineHeight:20,color:Colors.inkSoft,fontWeight:'600',letterSpacing:1},solde:{fontSize:38,lineHeight:47,color:Colors.ink,fontWeight:'700',letterSpacing:-1},devise:{fontSize:20,fontWeight:'500',letterSpacing:0},verdict:{minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},verdictTexte:{fontSize:16,lineHeight:23,fontWeight:'500',flex:1},delai:{flexDirection:'row',alignItems:'center',gap:3,flexShrink:0},delaiTexte:{fontSize:12,lineHeight:18,color:Colors.inkSoft,fontVariant:['tabular-nums']},action:{minHeight:52,padding:12,borderRadius:14,backgroundColor:Colors.accent,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},actionTexte:{fontSize:17,lineHeight:24,fontWeight:'600',color:Colors.canvas,flexShrink:1},
 indicateurs:{flexDirection:'row',gap:8},indicateur:{flex:1,minWidth:0,minHeight:144,paddingVertical:14,paddingHorizontal:6,borderRadius:16,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,alignItems:'center',justifyContent:'center',gap:6},libelle:{fontSize:14,lineHeight:20,color:Colors.ink,fontWeight:'500',textAlign:'center'},indice:{fontSize:16,lineHeight:23,color:Colors.ink,fontWeight:'600',textAlign:'center'},petit:{fontSize:13,lineHeight:19,color:Colors.inkSoft},ligne:{minHeight:56,paddingVertical:12,borderBottomWidth:1,borderColor:Colors.hairline,flexDirection:'row',alignItems:'center',gap:12},texte:{fontSize:16,lineHeight:23,color:Colors.ink,flexShrink:1},montant:{fontSize:15,lineHeight:22,fontWeight:'500',color:Colors.accent,flexShrink:1,maxWidth:'45%',textAlign:'right'},titre:{fontSize:18,lineHeight:25,fontWeight:'600',color:Colors.ink},section:{gap:4,marginTop:8},entete:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},voir:{minHeight:48,minWidth:48,justifyContent:'center'},lien:{fontSize:14,lineHeight:21,color:Colors.accent,fontWeight:'500'},guide:{flexDirection:'row',flexWrap:'wrap',gap:8},etape:{minHeight:48,justifyContent:'center',paddingHorizontal:4}
});
