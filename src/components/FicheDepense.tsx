import {AccesListe} from './ListeDepenses';
import FicheListe,{type VueClassique} from './FicheListe';
import {trouverListe} from '../domain/listes';
import {libelleSuiviEcheance} from '../domain/suiviEcheances';
import FicheBudget from './FicheBudget';
import {bornesBudget,type ChargeBudget} from '../domain/budgets';
import {parametrerDepense} from '../domain/revisionNavigation';
import {libelleRegleMensuelle} from '../domain/charges';
import {MenuActionsDepense} from './ActionsDepense';
import ModaleCorrection,{mc,ActionCorrection} from './ModaleCorrection';
import {configurationChargePourDate} from '../domain/echeances';
import {IconeCategorie} from './Icone';
import usePlanAjustement from '../hooks/usePlanAjustement';
import React,{useMemo,useState} from 'react';
import {Text,View,TouchableOpacity} from 'react-native';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {ficheDepense,posteDepense} from '../domain/ficheDepense';
import type {CibleAjustement} from '../domain/exploration';
import type {ReferenceEcheance} from '../domain/resultatsTypes';
import {Colors} from '../constants/theme';
import {bornesPeriode} from '../domain/periode';
import {jourISO} from '../programmes/finance';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {Action,Champ,u} from '../programmes/ui';
import {FiltreFiche,LienFiche,type FiltrePeriode} from './NavigationFiche';
import FicheInfo from './FicheInfo';

export default function FicheDepense(props:React.ComponentProps<typeof FicheDepenseClassique>){
 const s=useAppStore(),ctx=s.contexteMini?.id||'personnel',[classique,setClassique]=useState<VueClassique>();
 // Une dépense pointée ligne par ligne a sa propre fiche ; les détails du poste restent accessibles depuis elle.
 const racine=useRacineF4().getState(),liste=(['charge','besoin','engagement'].includes(props.cible.type)?(props.cible.dateISO?trouverListe(racine,ctx,{source:{type:props.cible.type as ReferenceEcheance['type'],id:props.cible.id,dateISO:props.cible.dateISO}}):undefined)||(!props.cible.dateISO||props.cible.type!=='charge'?trouverListe(racine,ctx,{posteId:props.cible.id}):undefined):undefined);
 if(liste?.pointage&&!classique&&!props.simulation)return <FicheListe contexte={ctx} listeId={liste.id} cible={props.cible} visible={props.visible} onClose={props.onClose} onClassique={setClassique} onPaiement={props.onPaiement} onAjuster={()=>props.onAjuster({...props.cible,dateISO:undefined})}/>;
 const c=props.cible.type==='charge'?configurationChargePourDate(s,props.cible.id,props.cible.dateISO||jourISO()):undefined;
 if(c?.budget&&!s.contexteMini)return <FicheBudget chargeId={c.id} periode={bornesBudget(c as ChargeBudget,props.cible.dateISO||jourISO())} visible={props.visible} simulation={props.simulation} onClose={props.onClose}/>;
 return <FicheDepenseClassique {...props} vueInitiale={classique} onClose={classique?()=>setClassique(undefined):props.onClose}/>;
}
function FicheDepenseClassique({vueInitiale,simulation=false,cible,visible,onClose,onAjuster,onEcheance,onPaiement,onModifier,onOptions,periodeInitiale}:{vueInitiale?:VueClassique;periodeInitiale?:{debutISO:string;finISO:string};simulation?:boolean;cible:CibleAjustement;visible:boolean;onClose:()=>void;onAjuster:(c:CibleAjustement,periode?:{debutISO:string;finISO:string})=>void;onEcheance:(s:ReferenceEcheance)=>void;onPaiement:(id:string)=>void;onModifier?:()=>void;onOptions?:()=>void}){
 const reel=useAppStore(),h=usePlanAjustement(),store=simulation&&h.simulation?h.simulation.vue:reel,poste=posteDepense(store,cible),ponctuel=cible.dateISO||(poste&&(cible.type==='charge'?('periode' in poste&&poste.periode==='Ponctuel'&&'dateSpecifique' in poste?poste.dateSpecifique:undefined):'datePrevue' in poste?poste.datePrevue:'datePrevueRemb' in poste?poste.datePrevueRemb:undefined));
 const [filtre,setFiltre]=useState<FiltrePeriode>(periodeInitiale||ponctuel&&ponctuel.slice(0,7)!==jourISO().slice(0,7)?'periode':'mois'),[du,setDu]=useState(periodeInitiale?.debutISO||ponctuel||jourISO()),[au,setAu]=useState(periodeInitiale?.finISO||ponctuel||jourISO()),[vue,setVue]=useState<'resume'|'restes'|'bilan'|'depassements'|'horsplan'|'economies'|'futur'|'actionsRapides'|'impact'|'tranches'|'dates'|'paiements'|'methode'|'parametres'|'exceptions'|'exclusions'|'regle'|'options'|'actions'>(vueInitiale||'resume'),[page,setPage]=useState(0);
 const [onglet,setOnglet]=useState<'situation'|'historique'|'parametres'>('situation');
 const [annee,setAnnee]=useState(false);
 const bornes=annee?{debut:new Date(new Date().getFullYear(),0,1),fin:new Date(new Date().getFullYear(),11,31)}:bornesPeriode(filtre==='periode'?'mois':filtre,new Date());
 const calcul=useMemo(()=>{try{return {f:ficheDepense(store,cible,!annee&&filtre==='periode'?du:jourISO(bornes.debut),!annee&&filtre==='periode'?au:jourISO(bornes.fin)),erreur:''};}catch(e){return {f:undefined,erreur:(e as Error).message};}},[store,cible.type,cible.id,filtre,du,au,annee]);
 const [regleChoisie,setRegleChoisie]=useState<any>();
 const cfg=(cible.type==='charge'?configurationChargePourDate(store,cible.id,cible.dateISO||jourISO())||poste:poste) as any;
 const parametres=[['Catégorie',cfg?.categorie],['Caisse',cfg?.caisse],['Observation',cfg?.commentaire],['Montant paramétré',cfg&&formatMontant(cfg.montant)],['Fréquence',cfg?.periode],['Après l’échéance',cfg?.suiviEcheance?libelleSuiviEcheance(cfg):undefined],['Type',cfg?.type],['Date prévue',cfg?.dateSpecifique||cfg?.datePrevue||cfg?.datePrevueRemb],['À partir du',cfg?.dateDebut||cfg?.dateEffet],['Jour du mois',cfg?.jourDuMois],['Moment',cfg?.moment],['Projet',store.contexteMini?.titre],['Prêteur',cfg?.preteur],['Date d’alerte',cfg?.dateAlerte]].filter(([,v])=>v!==undefined&&v!==null&&v!=='');
 const historique=!!cible.dateISO&&cible.dateISO<jourISO();
 const courant=poste as any;
 const enAttente=!historique&&courant?.dateEffet&&courant.dateEffet>jourISO()&&JSON.stringify(courant)!==JSON.stringify(cfg);
 const impact=!historique&&(simulation?h.simulation?.rapport.impactsPostes:h.plans.slice().reverse().filter(p=>p.phase==='applique').flatMap(p=>p.rapport?.impactsPostes||[]))?.find(i=>i.cible.type===cible.type&&i.cible.id===cible.id&&JSON.stringify(i.parametresApres)===JSON.stringify(poste));
 const regles=vue==='exceptions'?cfg?.periodesException:vue==='exclusions'?cfg?.periodesExclusion:undefined;
 const f=calcul.f,choisir=(v:typeof vue)=>{setVue(v);setPage(0);};
 const cibleAction=cible.dateISO&&f?.echeances.some(e=>e.source.dateISO===cible.dateISO&&e.reste>0&&e.paye===0&&e.dateISO>=jourISO())?cible:{...cible,dateISO:undefined};
 const pct=(n:number|null)=>n===null?'—':n.toLocaleString('fr-FR',{maximumFractionDigits:1})+' %';
 const bilan=f?.bilan;
 const lignes=vue==='restes'?f?.echeances.filter(e=>!e.dateInactive&&e.dateISO>=jourISO()&&e.reste>0):vue==='dates'?f?.echeances:vue==='paiements'?bilan?.observations:undefined;
 if(!poste&&vue!=='paiements')return <FicheInfo visible={visible} onClose={onClose} titre="Dépense archivée" valeur="" unite="" explication="Le paramétrage de ce poste n’est plus disponible. Les paiements et leurs traces restent conservés." contenuApres={f?.historique?<LienFiche label="Voir les paiements et leur provenance" onPress={()=>choisir('paiements')}/>:undefined}/>;
 if(vue==='actionsRapides')return <MenuActionsDepense cible={cible} onClose={()=>choisir('resume')} onVoirFiche={()=>choisir('resume')}/>;
 if(vue==='resume'&&poste){
  const prochaine=f?.echeances.filter(e=>e.dateISO>=jourISO()&&e.reste>0).sort((a,b)=>a.dateISO.localeCompare(b.dateISO))[0];
  const frequence=cfg?.periode&&cfg.periode!=='Ponctuel'?cfg.periode:undefined;
  const dateUnique=cfg?.dateSpecifique||cfg?.datePrevue||cfg?.datePrevueRemb;
  const tranches=cfg?.tranchesHebdo||[];
  const exceptions=cfg?.periodesException||[];
  const exclusions=cfg?.periodesExclusion||[];
  const lignes=[
   ...(frequence?[{label:'Fréquence',valeur:frequence==='Mensuel'?libelleRegleMensuelle(cfg):frequence}]:[]),
   ...(dateUnique?[{label:'Date prévue',valeur:formaterDate(dateUnique.slice(0,10))}]:[]),
   ...(prochaine&&frequence?[{label:'Prochaine échéance',valeur:formaterDate(prochaine.dateISO)}]:[]),
   ...(enAttente?[{label:'Modification à venir',valeur:formaterDate(courant.dateEffet)+' · '+formatMontant(courant.montant),action:()=>choisir('futur')}]:[]),
   ...(tranches.length?[{label:'Montants selon les jours',valeur:tranches.length+' règle(s)',action:()=>choisir('tranches')}]:[]),
   ...(exceptions.length?[{label:'Exceptions ('+exceptions.length+')',valeur:formaterDate(exceptions[0].dateDebut)+' → '+formaterDate(exceptions[0].dateFin),action:()=>choisir('exceptions')}]:[]),
   ...(exclusions.length?[{label:'Suspensions ('+exclusions.length+')',valeur:formaterDate(exclusions[0].dateDebut)+' → '+formaterDate(exclusions[0].dateFin),action:()=>choisir('exclusions')}]:[])
  ];
  return <ModaleCorrection compact hauteurMax={730} visible={visible} titre="Fiche de dépense" sousTitre="" icone="depense" embleme={<IconeCategorie categorie={cfg?.categorie||cfg?.libelle||''} taille={28}/>} onClose={onClose} etape="fiche-depense" pied={<ActionCorrection label="Ajuster et voir l’impact" accessibilityLabel="Ajuster cette dépense" icone="simulation" onPress={()=>onAjuster(cibleAction,f?{debutISO:f.du,finISO:f.au}:undefined)}/>}>
   <View testID="f4-depense-identite" style={[mc.carte,{flexDirection:'row',alignItems:'center',gap:12}]}>
    <IconeCategorie categorie={cfg?.categorie||cfg?.libelle||''} taille={30}/>
    <View style={{flex:1,minWidth:0}}><Text style={mc.section}>{cfg.libelle}</Text>{frequence?<Text style={u.meta}>Dépense récurrente</Text>:null}</View>
    <Text style={[mc.section,{flexShrink:1,textAlign:'right'}]}>{formatMontant(cfg.montant)}</Text>
   </View>
   {f?<Text style={u.meta}>{formaterDate(f.du)} → {formaterDate(f.au)}</Text>:null}
   <View style={{flexDirection:'row',gap:4}}>{(['situation','historique','parametres'] as const).map(v=><TouchableOpacity key={v} accessibilityRole="button" accessibilityState={{selected:onglet===v}} onPress={()=>{setOnglet(v);setPage(0);}} style={{flex:1,minHeight:44,alignItems:'center',justifyContent:'center',borderBottomWidth:2,borderBottomColor:onglet===v?Colors.accent:Colors.hairline}}><Text style={{color:onglet===v?Colors.accent:Colors.inkSoft,fontWeight:'600',fontSize:13}}>{v==='situation'?'Situation':v==='historique'?'Historique':'Paramètres'}</Text></TouchableOpacity>)}</View>
   {onglet!=='parametres'?<View style={{flexDirection:'row',flexWrap:'wrap',gap:4}}>{(['jour','semaine','mois','annee','periode'] as const).map(v=><TouchableOpacity key={v} accessibilityRole="button" accessibilityState={{selected:annee?v==='annee':filtre===v}} onPress={()=>{setAnnee(v==='annee');if(v==='periode'){choisir('methode');}else if(v!=='annee')setFiltre(v);setPage(0);}} style={{minHeight:44,paddingHorizontal:8,justifyContent:'center'}}><Text style={{color:(annee?v==='annee':filtre===v)?Colors.accent:Colors.inkSoft,fontSize:13}}>{v==='annee'?'Année':v==='periode'?'Période':v==='jour'?'Jour':v==='semaine'?'Semaine':'Mois'}</Text></TouchableOpacity>)}</View>:null}
   {f&&onglet==='situation'?<View style={mc.carte}>
    <TouchableOpacity accessibilityRole="button" onPress={()=>choisir('paiements')}><Text style={u.meta}>Dépensé ›</Text><Text style={mc.montant}>{formatMontant(bilan!.depenseDate)}</Text></TouchableOpacity>
    <View style={{flexDirection:'row',gap:12}}><TouchableOpacity style={{flex:1}} accessibilityRole="button" onPress={()=>choisir('dates')}><Text style={u.meta}>Prévu ›</Text><Text style={mc.section}>{formatMontant(f.prevu)}</Text></TouchableOpacity><TouchableOpacity style={{flex:1}} accessibilityRole="button" onPress={()=>choisir('restes')}><Text style={u.meta}>Reste à payer ›</Text><Text style={[mc.section,{color:Colors.accent}]}>{formatMontant(f.echeances.filter(e=>!e.dateInactive&&e.dateISO>=jourISO()).reduce((n,e)=>n+e.reste,0))}</Text></TouchableOpacity></View>
    <View style={{height:6,borderRadius:3,backgroundColor:Colors.hairline,overflow:'hidden'}}><View style={{height:6,backgroundColor:Colors.accent,width:(f.prevu?100*Math.max(0,Math.min(1,(f.prevu-f.reste)/f.prevu)):0)+'%' as any}}/></View>
    <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6}}><Text style={[u.meta,{flex:1,fontSize:12}]}>{f.echeances.filter(e=>e.reste===0).length} traitées · {f.echeances.filter(e=>e.reste>0&&e.dateISO>=jourISO()).length} restantes</Text><TouchableOpacity testID="f4-fiche-eco" accessibilityRole="button" accessibilityLabel="Comprendre les économies et imprévus" onPress={()=>choisir('bilan')} style={{minHeight:44,justifyContent:'center'}}><Text style={{fontSize:13,fontWeight:'600',color:bilan!.net<0?Colors.negative:bilan!.net>0?Colors.positive:Colors.inkSoft}}>● Éco : {pct(bilan!.tauxNet)} ›</Text></TouchableOpacity></View>
   </View>:null}
   {onglet==='historique'?<>{bilan?.observations.slice(page*5,page*5+5).map(v=><LienFiche key={v.id} label={v.libelle} detail={formaterDate(v.dateISO)+' · '+formatMontant(v.montant)} onPress={()=>onPaiement(v.validationId||v.imprevuId||v.id)}/>)}{!bilan?.observations.length?<Text style={u.meta}>Aucun paiement enregistré.</Text>:null}{page>0?<LienFiche label="Précédents" onPress={()=>setPage(n=>n-1)}/>:null}{(bilan?.observations.length||0)>(page+1)*5?<LienFiche label="Suivants" onPress={()=>setPage(n=>n+1)}/>:null}</>:null}
   {onglet==='parametres'?<LienFiche label="Voir les paramètres complets" onPress={()=>choisir('parametres')}/>:null}
   {onglet==='parametres'&&lignes.length?<View testID="f4-depense-parametres" style={mc.carte}>{lignes.slice(0,3).map(l=>l.action?<LienFiche key={l.label} label={l.label} detail={l.valeur} onPress={l.action}/>:<View key={l.label} style={{gap:3}}><Text style={u.meta}>{l.label}</Text><Text style={u.texte}>{l.valeur}</Text></View>)}{lignes.length>3?<LienFiche label="Voir les autres paramètres" onPress={()=>choisir('parametres')}/>:null}</View>:null}
   {onglet==='situation'&&impact?<View testID="f4-depense-impact" style={mc.carte}><LienFiche label="Impact actuel" detail={'Économie estimée · '+formatMontant(impact.avant-impact.apres)} onPress={()=>choisir('impact')}/><Text style={u.meta}>{formaterDate(impact.debutISO)} → {formaterDate(impact.finISO)}</Text></View>:null}
   {onglet==='situation'?<AccesListe lien cible={{posteId:cible.id}}/>:null}
   {onglet==='situation'?<LienFiche label="Voir les échéances restantes" onPress={()=>choisir('restes')}/>:null}
   <LienFiche label="Plus de détails sur cette dépense" onPress={()=>choisir('options')}/>
   <LienFiche label="Actions sur cette dépense" onPress={()=>choisir('actionsRapides')}/>
  </ModaleCorrection>;
 }
 return <FicheInfo visible={visible} onClose={onClose} onRetour={vue!=='resume'?()=>choisir(['depassements','horsplan','economies'].includes(vue)?'bilan':vue==='regle'?regleChoisie?.tranches?'exceptions':'exclusions':vue==='exceptions'||vue==='exclusions'?'parametres':['actions'].includes(vue)?'options':'resume'):undefined} cleContenu={vue+'|'+page+'|'+filtre} pied={poste&&['resume','parametres'].includes(vue)?<Action label="Ajuster cette dépense" onPress={()=>onAjuster(cibleAction,f?{debutISO:f.du,finISO:f.au}:undefined)}/>:undefined} titre={vue==='bilan'?'Économies et imprévus':vue==='depassements'?'Dépassements':vue==='horsplan'?'Dépenses non prévues':vue==='economies'?'Économies confirmées':vue==='futur'?'Modification à venir':vue==='impact'?'Impact de cette dépense':vue==='tranches'?'Montants selon les jours':vue==='restes'?'Échéances restant à payer':vue==='dates'?'Les échéances':vue==='paiements'?'Les paiements':vue==='methode'?'Comprendre la comparaison':vue==='parametres'?'Paramètres de cette dépense':vue==='exceptions'?'Exceptions paramétrées':vue==='exclusions'?'Exclusions paramétrées':vue==='options'?'Plus de détails':vue==='actions'?'Autres actions':vue==='regle'?'Règle paramétrée':poste?.libelle||'Fiche de dépense'} valeur="" unite="" explication="" contenuAvant={<View style={{gap:8}}>
  <Text style={u.meta}>{simulation?'Simulation · ':''}{store.contexteMini?.titre||'Mon F4'}{f?' · '+formaterDate(f.du)+' → '+formaterDate(f.au):''}</Text>
  {vue==='resume'&&cfg?.categorie?<View style={{flexDirection:'row',alignItems:'center',gap:8}}><IconeCategorie categorie={cfg.categorie} taille={24}/><Text style={u.meta}>{cfg.categorie}</Text></View>:null}
  {vue==='resume'?<FiltreFiche valeur={filtre} onChange={v=>{setFiltre(v);setPage(0);}}/>:null}
 </View>} contenuApres={<View style={{gap:16}}>
  {bilan&&vue==='bilan'?<View style={mc.carte}>
   <LienFiche label="Prévu à date" detail={formatMontant(bilan.prevuDate)} onPress={()=>choisir('dates')}/>
   <LienFiche label="Dépensé à date" detail={formatMontant(bilan.depenseDate)} onPress={()=>choisir('paiements')}/>
   <Text style={mc.section}>Imprévus · {formatMontant(bilan.imprevus)} · {pct(bilan.tauxImprevus)}</Text>
   <LienFiche label="Dépassements" detail={formatMontant(bilan.depassements)+' · '+pct(bilan.prevuDate>0?100*bilan.depassements/bilan.prevuDate:null)} onPress={()=>choisir('depassements')}/>
   <LienFiche label="Dépenses non prévues" detail={formatMontant(bilan.horsPlan)+' · '+pct(bilan.prevuDate>0?100*bilan.horsPlan/bilan.prevuDate:null)} onPress={()=>choisir('horsplan')}/>
   <LienFiche label="Économies confirmées" detail={formatMontant(bilan.economieConfirmee)+' · '+pct(bilan.tauxEconomies)} onPress={()=>choisir('economies')}/>
   <Text style={[mc.section,{color:bilan.net<0?Colors.negative:Colors.positive}]}>Éco nette · {formatMontant(bilan.net)} · {pct(bilan.tauxNet)}</Text>
   <Text style={u.meta}>Économies moins imprévus, rapportés aux plafonds des paiements et économies confirmées de la période.</Text>
  </View>:null}
  {bilan&&(vue==='depassements'||vue==='horsplan')?<>{bilan.observations.filter(o=>vue==='depassements'?o.depassement>0:o.horsPlan>0).map(o=><LienFiche key={o.id} label={o.libelle} detail={formaterDate(o.dateISO)+' · '+formatMontant(vue==='depassements'?o.depassement:o.horsPlan)} onPress={()=>onPaiement(o.validationId||o.imprevuId||o.id)}/>)}</>:null}
  {bilan&&vue==='economies'?bilan.economiesDetail.map(e=><LienFiche key={e.id} label={e.motif} detail={formaterDate(e.dateISO)+' · '+formatMontant(e.montant)} onPress={()=>onEcheance(e.source)}/>):null}
  {calcul.erreur?<Text style={u.texte}>{calcul.erreur}</Text>:null}
  {f&&vue==='resume'?<>
   <View style={{flexDirection:'row',gap:12,flexWrap:'wrap'}}>{[['Prévu',f.prevu],['Réalisé · affecté',f.realise],['Écart',f.ecart]].map(([label,n])=><View key={label} style={{flex:1,minWidth:85}}><Text style={u.meta}>{label}</Text><Text style={[u.section,{fontSize:21}]}>{formatMontant(Number(n))}</Text></View>)}</View>
   <LienFiche label="Voir les échéances" detail={f.echeances.length+' date(s) · '+formatMontant(f.reste)+' restant dus'} onPress={()=>choisir('dates')}/>
   <LienFiche label="Plus de détails sur cette dépense" onPress={()=>choisir('options')}/>

  </>:null}
  {vue==='futur'&&enAttente?<View style={mc.carte}><Text style={u.texte}>À partir du {formaterDate(courant.dateEffet)}</Text><Text style={u.section}>{formatMontant(courant.montant)}</Text><Text style={u.texte}>{courant.periode}</Text></View>:null}
  {vue==='impact'&&impact?<View style={mc.carte}><Text style={u.texte}>Prévisions avant · {formatMontant(impact.avant)}</Text><Text style={u.texte}>Prévisions après · {formatMontant(impact.apres)}</Text><Text style={u.section}>Économie estimée · {formatMontant(impact.avant-impact.apres)}</Text><Text style={u.meta}>{formaterDate(impact.debutISO)} → {formaterDate(impact.finISO)}</Text></View>:null}
  {vue==='tranches'?<>{(cfg?.tranchesHebdo||[]).slice(page*3,page*3+3).map((t:any)=><Text key={t.id} style={u.texte}>{t.jours} · {formatMontant(t.montant)}</Text>)}{(cfg?.tranchesHebdo?.length||0)>(page+1)*3?<LienFiche label="Autres montants par jour" onPress={()=>setPage(n=>n+1)}/>:null}{page>0?<LienFiche label="Montants précédents" onPress={()=>setPage(n=>n-1)}/>:null}</>:null}
  {vue==='options'?<>{[...(f?.historique&&!simulation?[{label:'Voir les paiements et leur provenance',vue:'paiements' as const}]:[]),{label:'Voir les paramètres de cette dépense',vue:'parametres' as const},{label:'Comprendre ou changer la comparaison',vue:'methode' as const},...(onModifier||onOptions?[{label:'Autres actions sur ce poste',vue:'actions' as const}]:[])].slice(page*3,page*3+3).map(o=><LienFiche key={o.vue} label={o.label} onPress={()=>choisir(o.vue)}/>)}{page>0?<LienFiche label="Options précédentes" onPress={()=>setPage(n=>n-1)}/>:null}{f?.historique&&!simulation&&(onModifier||onOptions)&&page===0?<LienFiche label="Autres options" onPress={()=>setPage(1)}/>:null}</>:null}
  {vue==='actions'?<>{onModifier?<LienFiche label="Modifier la planification du poste" onPress={onModifier}/>:null}{onOptions?<LienFiche label="Plus d’actions sur ce poste" onPress={onOptions}/>:null}</>:null}
  {vue==='parametres'?<><LienFiche label="Paramétrage complet dans la Consultation" detail="Modification des prochaines échéances" onPress={()=>{parametrerDepense(cible,reel.contexteMini?.id||'personnel');onClose();}}/>{cfg?.tranchesHebdo?.length?<LienFiche label="Voir les montants selon les jours" onPress={()=>choisir('tranches')}/>:null}{parametres.slice(page*3,page*3+3).map(([label,value])=><Text key={String(label)} style={u.texte}>{label} : {String(value).match(/^\d{4}-\d{2}-\d{2}/)?formaterDate(String(value).slice(0,10)):String(value)}</Text>)}{page>0?<LienFiche label="Paramètres précédents" onPress={()=>setPage(n=>n-1)}/>:null}{parametres.length>(page+1)*3?<LienFiche label="Autres paramètres" onPress={()=>setPage(n=>n+1)}/>:null}{cfg?.periodesException?.length?<LienFiche label="Voir les exceptions paramétrées" onPress={()=>choisir('exceptions')}/>:null}{cfg?.periodesExclusion?.length?<LienFiche label="Voir les exclusions paramétrées" onPress={()=>choisir('exclusions')}/>:null}</>:null}
  {regles?<>{regles.slice(page*3,page*3+3).map((g:any)=><LienFiche key={g.id} label={formaterDate(g.dateDebut)+' → '+formaterDate(g.dateFin)} detail={g.recurrentAnnuel?'Chaque année':undefined} onPress={()=>{setRegleChoisie(g);choisir('regle');}}/>)}{page>0?<LienFiche label="Règles précédentes" onPress={()=>setPage(n=>n-1)}/>:null}{regles.length>(page+1)*3?<LienFiche label="Autres règles" onPress={()=>setPage(n=>n+1)}/>:null}</>:null}
  {vue==='regle'&&regleChoisie?<><Text style={u.meta}>{formaterDate(regleChoisie.dateDebut)} → {formaterDate(regleChoisie.dateFin)} inclus</Text>{regleChoisie.remplacement?<Text style={u.texte}>Rythme temporaire · {regleChoisie.remplacement.periode}{regleChoisie.remplacement.jourDuMois?' · le '+regleChoisie.remplacement.jourDuMois:''}</Text>:null}{regleChoisie.tranches?.length?regleChoisie.tranches.slice(page*3,page*3+3).map((t:any)=><Text key={t.id} style={u.texte}>{regleChoisie.remplacement?'Par occurrence':t.jours} · {formatMontant(t.montant)}</Text>):<Text style={u.texte}>Cette période est exclue du planning.</Text>}{page>0?<LienFiche label="Tranches précédentes" onPress={()=>setPage(n=>n-1)}/>:null}{(regleChoisie.tranches?.length||0)>(page+1)*3?<LienFiche label="Autres tranches" onPress={()=>setPage(n=>n+1)}/>:null}</>:null}
  {f&&vue==='methode'?<>
   <Text style={u.texte}>Le prévu suit les règles applicables aux dates choisies. Le réalisé est affecté à ces mêmes échéances ; une avance peut avoir été payée à une autre date. L’écart n’est pas une économie confirmée.</Text>
   <Text style={u.texte}>Déboursé aux dates de paiement de cette période : {formatMontant(f.decaisse)}.</Text>
   {f.comparables?<Text style={u.meta}>{f.comparables} occurrence(s) réglée(s) et documentée(s) avant aujourd’hui · moyenne {formatMontant(f.moyenne!)} · maximum {formatMontant(f.maximum!)}.{f.incomplets?' '+f.incomplets+' occurrence(s) incomplète(s) exclue(s) de cette référence.':''}</Text>:null}
   {!f.complet?<Text style={u.meta}>Des paiements anciens n’ont pas de référence vérifiable ; aucune comparaison historique certaine n’est inventée.</Text>:null}
   <Champ label="Début de comparaison" value={du} onChange={setDu} date/><Champ label="Fin de comparaison" value={au} onChange={setAu} date/><Action label="Comparer ces dates" onPress={()=>{setAnnee(false);setFiltre('periode');choisir('resume');}}/>
  </>:null}
  {f&&(vue==='dates'||vue==='restes')?(vue==='restes'?f.echeances.filter(e=>!e.dateInactive&&e.dateISO>=jourISO()&&e.reste>0):f.echeances).slice(page*3,page*3+3).map(e=>simulation&&!reel.charges.some(x=>x.id===cible.id)&&!reel.engagements.some(x=>x.id===cible.id)&&!reel.besoins.some(x=>x.id===cible.id)?<Text key={e.cle} style={u.texte}>{formaterDate(e.dateISO)} · {formatMontant(e.reste)} prévus, aucun paiement créé.</Text>:<LienFiche cible={simulation?undefined:e.source} key={e.cle} label={formaterDate(e.dateISO)} detail={formatMontant(e.reste)+' dus · '+formatMontant(e.paye)+' réglés'} onPress={()=>onEcheance(e.source)}/>):null}
  {bilan&&vue==='paiements'?bilan.observations.slice(page*3,page*3+3).map(v=><LienFiche key={v.id} label={formaterDate(v.dateISO)+' · '+v.libelle} detail={formatMontant(v.montant)} onPress={()=>onPaiement(v.validationId||v.imprevuId||v.id)}/>):null}
  {lignes&&page>0?<LienFiche label="Les précédents" onPress={()=>setPage(n=>n-1)}/>:null}{lignes&&lignes.length>(page+1)*3?<LienFiche label="Voir les suivants" onPress={()=>setPage(n=>n+1)}/>:null}
 </View>}/>;
}
