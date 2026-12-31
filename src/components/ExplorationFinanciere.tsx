import OnMeDoit from './OnMeDoit';
import {pretsEnCours} from '../domain/motifPret';
import {useAppStore} from '../store/useAppStore';
import ProjectionChronologique from './ProjectionChronologique';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import {Colors} from '../constants/theme';
import FicheInfo from './FicheInfo';
import {FiltreFiche,LienFiche} from './NavigationFiche';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import usePlanAjustement from '../hooks/usePlanAjustement';
import {arbreExplication,fluxExplication,fluxReste,lireArchiveFlux,fenetreExploration,type CibleAjustement,type NoeudExplication} from '../domain/exploration';
import {type PlanAjustement} from '../domain/ajustements';
import {dateLocale,jourISO} from '../programmes/finance';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Action,u} from '../programmes/ui';
export type RacineExplication='isf'|'depenses'|'entrees'|'epargne'|'placements'|'tous'|'projection'|'reste';
export type ArchiveExplication={plan:PlanAjustement;cote:'avant'|'apres'};
export default function ExplorationFinanciere({planISF=false,cheminInitial,visible=true,initial='isf',archive,simulation=false,dateInitiale,fluxInitial,onClose,onSimuler,onEcheance,onProgramme}:{planISF?:boolean;cheminInitial?:string[];dateInitiale?:string;fluxInitial?:string;visible?:boolean;initial?:RacineExplication;archive?:ArchiveExplication;simulation?:boolean;onClose:()=>void;onSimuler:(cible?:CibleAjustement)=>void;onEcheance:(cle:string)=>void;onProgramme:(id:string)=>void}){
 const [doit,setDoit]=useState(false);
 const [basePlanVisible,setBasePlanVisible]=useState(initial==='isf'||planISF);
 const [compositionVisible,setCompositionVisible]=useState(!['isf','projection'].includes(initial));
 const live=useResultatsFinanciers(),h=usePlanAjustement(),r=simulation&&h.simulation?h.simulation.resultats:live,vue=simulation&&h.simulation?h.simulation.vue:h.vueReelle;
 const [choixAjustement,setChoixAjustement]=useState(false);
 const [paiementsFuturs,setPaiementsFuturs]=useState(false);
 const [options,setOptions]=useState(false),[methode,setMethode]=useState(false);
 const [racine,setRacine]=useState<RacineExplication>(initial),[chemin,setChemin]=useState<string[]>(cheminInitial||[]),[filtre,setFiltre]=useState<'jour'|'semaine'|'mois'|'periode'>(dateInitiale?'jour':'periode'),[reference,setReference]=useState(dateInitiale||archive?.plan.debutISO||r.referenceISO);
 const [pages,setPages]=useState<Record<string,number>>({});
 const positions=useRef<Record<string,number>>({});
 const mesures=archive?(archive.cote==='avant'?archive.plan.avant:archive.plan.rapport!.apres):undefined;
 const baseArchive=useMemo(()=>mesures?.baseISF?{...mesures.baseISF,flux:lireArchiveFlux(mesures.baseISF.composition)}:undefined,[mesures]);
 const basePlan=basePlanVisible?(baseArchive||(!archive?r.diagnostic.baseISF:undefined)):undefined;
 const periode=basePlan?{referenceISO:basePlan.debutISO,finISO:basePlan.finISO}:archive?{referenceISO:archive.plan.debutISO,finISO:archive.plan.finISO}:r;
 useEffect(()=>{if(!archive)setReference(ref=>ref<periode.referenceISO?periode.referenceISO:ref>periode.finISO?periode.finISO:ref);},[periode.referenceISO,periode.finISO]);
 const flux=useMemo(()=>basePlan?basePlan.flux:archive?lireArchiveFlux(archive.cote==='avant'?archive.plan.composition:archive.plan.rapport!.composition):initial==='reste'?fluxReste(vue,r):fluxExplication(vue,r),[archive,vue,r,initial,basePlan]);
 const bornes=fenetreExploration(filtre,reference,periode),selection=flux.filter(f=>f.dateISO>=bornes.debutISO&&f.dateISO<=bornes.finISO);
 const type=racine==='isf'||racine==='projection'?'tous':racine==='reste'?'depenses':racine;
 const arbre=arbreExplication(selection,type);if(racine==='reste')arbre.titre='Reste à payer';let noeud:NoeudExplication=arbre;for(const id of chemin){const n=noeud.enfants.find(n=>n.id===id);if(n)noeud=n;else break;}
 const sommet=!chemin.length&&(racine==='isf'||racine==='projection');
 const isf=mesures?mesures.isf:r.diagnostic.isfCalculable===false?null:r.diagnostic.isf;
 const titre=sommet?(racine==='isf'?'Indice de sécurité financière':'Solde projeté') :!noeud.enfants.length&&noeud.flux[0]?formaterDate(noeud.flux[0].dateISO):noeud.titre;
 const cleBase=racine+'|'+chemin.join('/')+'|'+filtre+'|'+reference,page=pages[cleBase]||0;
 const cle=racine+'|'+choixAjustement+'|'+compositionVisible+'|'+chemin.join('/')+'|'+filtre+'|'+reference+'|'+page;
 const aller=(type:RacineExplication)=>{if(type==='isf')setBasePlanVisible(true);else if(type==='projection')setBasePlanVisible(false);setRacine(type);setChemin([]);setOptions(false);setMethode(false);setCompositionVisible(!['isf','projection'].includes(type));};
 const ouvrir=(n:NoeudExplication)=>{if(choixAjustement&&n.source&&['charge','besoin','engagement'].includes(n.source.type)){onSimuler(n.source);return;}setChemin([...chemin,n.id]);};
 const avance=(sens:number)=>{const d=dateLocale(reference);if(filtre==='mois')d.setMonth(d.getMonth()+sens,1);else d.setDate(d.getDate()+sens*(filtre==='semaine'?7:1));const iso=jourISO(d);const cible=iso<periode.referenceISO?periode.referenceISO:iso;if(cible<=periode.finISO)setReference(cible);};
 const expliquer=(label:string,valeur:number,type:RacineExplication)=>({label,valeur:formatMontant(valeur),onPress:()=>aller(type)});
 const sommes=(type:RacineExplication)=>arbreExplication(selection,type==='isf'||type==='projection'?'tous':type==='reste'?'depenses':type).montant;
 const soldes=mesures?.soldesJournaliers||r.diagnostic.serie.map(j=>[j.iso,j.solde] as [string,number]);
 const rangJour=soldes.findIndex(([iso])=>iso===reference),soldeDebut=rangJour>0?soldes[rangJour-1][1]:mesures?.soldeInitial??r.diagnostic.soldeInitial;
 const projet=archive?archive.plan.contexte!=='personnel':!!vue.contexteMini;
 const syntheseISF=sommet&&racine==='isf'&&!compositionVisible,syntheseProjection=sommet&&racine==='projection'&&!compositionVisible;
 const premierRisque=soldes.find(([,v])=>v<0);
 const details=(syntheseISF?[{label:'Jours difficiles sur l’horizon',valeur:String(mesures?.joursDifficiles??r.diagnostic.serie.filter(j=>j.solde<0).length),onPress:()=>aller('projection')}]:syntheseProjection?[{label:'Minimum sur la période',valeur:formatMontant(mesures?.minimum??r.diagnostic.soldeMin)},{label:'Première difficulté',valeur:premierRisque?formaterDate(premierRisque[0])+' · '+formatMontant(-premierRisque[1])+' manquants':'Aucun solde négatif projeté',...(premierRisque?{onPress:()=>{setFiltre('jour');setReference(premierRisque[0]);aller('tous');}}:{})}]:sommet?[
  ...(racine==='projection'?[{label:'Solde minimum sur toute la période',valeur:formatMontant(mesures?.minimum??r.diagnostic.soldeMin)},...soldes.filter(([iso,solde])=>solde<0&&iso>=bornes.debutISO&&iso<=bornes.finISO).map(([iso,solde])=>({label:'Difficulté du '+formaterDate(iso),valeur:formatMontant(solde),onPress:()=>{setFiltre('jour');setReference(iso);aller('tous');}}))]:[]),
  expliquer('Dépenses',sommes('depenses'),'depenses'),expliquer(basePlan?'Ressources du plan':'Entrées certaines',sommes('entrees'),'entrees'),expliquer('Épargne prévue',sommes('epargne'),'epargne'),expliquer('Placements et financements',sommes('placements'),'placements'),
  ...(racine==='projection'?[{label:'Solde au départ de la projection',valeur:formatMontant(mesures?.soldeInitial??r.diagnostic.soldeInitial),onPress:()=>aller('tous')}]:[]),
 ]:noeud.enfants.length?noeud.enfants.map(n=>({cible:!archive&&n.source&&['charge','besoin','engagement'].includes(n.source.type)?n.source:undefined,label:n.enfants.length?n.titre+(noeud.montant>0?' · '+(100*n.montant/noeud.montant).toFixed(1)+' % du groupe':''):formaterDate(n.flux[0].dateISO),valeur:formatMontant(n.montant),onPress:()=>ouvrir(n)})):[
  {label:'Origine du montant',valeur:noeud.flux[0]?.libelle||'Poste déclaré'},
  {label:'Date prévue',valeur:noeud.flux[0]?formaterDate(noeud.flux[0].dateISO):'Voir la période'},
  {label:'Nature',valeur:noeud.flux[0]?.sens==='entree'?'Entrée attendue':'Dépense prévue'},
 ]).concat(!basePlan&&filtre==='jour'&&rangJour>=0?[{label:'Solde au début du jour',valeur:formatMontant(soldeDebut),...(rangJour>0?{onPress:()=>{setReference(soldes[rangJour-1][0]);aller('tous');}}:{})},{label:'Solde à la fin du jour',valeur:formatMontant(soldes[rangJour][1])}]:[]);
 const source=noeud.source,feuille=!sommet&&!noeud.enfants.length;
 const cheminTexte=(racine!==initial?(initial==='isf'?'ISF › ':initial==='projection'?'Projection › ':''):'')+(racine==='isf'?'ISF':racine==='projection'?'Projection':arbre.titre)+(chemin.length?' › '+chemin.map(id=>{const chercher=(n:NoeudExplication):string|undefined=>n.id===id?n.titre:n.enfants.map(chercher).find(Boolean);return chercher(arbre)||id;}).join(' › '):'');
 if(syntheseProjection)return <ProjectionChronologique visible={visible} flux={flux} soldes={soldes} initial={mesures?.soldeInitial??r.diagnostic.soldeInitial} debutISO={periode.referenceISO} finISO={periode.finISO} dateInitiale={dateInitiale} fluxInitial={fluxInitial} archive={!!archive} simulation={simulation} onClose={onClose} onComprendre={()=>setCompositionVisible(true)} onEcheance={onEcheance} onProgramme={onProgramme} onAjuster={f=>onSimuler(f.source)}/>;
 return <FicheInfo visible={visible} onClose={onClose} onRetour={choixAjustement&&!chemin.length?()=>setChoixAjustement(false):chemin.length?()=>setChemin(chemin.slice(0,-1)):racine!==initial?()=>aller(initial):racine==='isf'&&compositionVisible?()=>setCompositionVisible(false):undefined} cleContenu={cle} positionDefilement={positions.current[cle]||0} onDefilement={y=>positions.current[cle]=y}
  pied={!archive&&source&&['charge','besoin','engagement'].includes(source.type)?<Action label="Ajuster cette dépense" onPress={()=>onSimuler(source)}/>:!archive&&type==='depenses'&&!choixAjustement&&noeud.enfants.length?<Action label="Ajuster une dépense" onPress={()=>setChoixAjustement(true)}/>:undefined}
  titre={choixAjustement?'Choisir une dépense':titre} valeur={choixAjustement?'':sommet?racine==='isf'?isf===null?'Non calculable':isf.toFixed(1)+' %':formatMontant(mesures?.soldeFinal??r.diagnostic.soldeFinal):formatMontant(noeud.montant)} unite=""
  explication={choixAjustement?'Choisissez le poste à modifier. Les groupes servent seulement à le retrouver.':syntheseISF?isf===null?'Les ressources renseignées ne permettent pas encore de calculer cet indice.':mesures?.etat||r.sante.conclusion:syntheseProjection?'Ce qui resterait à la fin de la période, avec les mouvements certains déjà déclarés.':sommet?racine==='isf'?projet?'L’ISF du projet compare les dépenses prévues au solde mobilisable et aux entrées certaines. Un bon score ne supprime pas une difficulté à une date précise.':'L’ISF mesure la part des entrées certaines restant après les dépenses, l’épargne et les placements sur toute la période. Le solde disponible et le calendrier se vérifient séparément.':'Le solde projeté résulte du solde de départ, des entrées et des sorties datées.':feuille?noeud.flux[0]?.explication||'Détail du mouvement daté.':'Touchez un groupe pour comprendre sa composition, puis un poste pour retrouver ses échéances.'}
  details={details.slice(page*3,page*3+3)} contenuAvant={<View style={{gap:12}}>
   {racine==='entrees'&&!chemin.length&&pretsEnCours(useAppStore.getState()).length?<><LienFiche label={'On me doit · '+formatMontant(pretsEnCours(useAppStore.getState()).reduce((n,x)=>n+x.reste,0))} detail={'Restes et prêts à récupérer · '+pretsEnCours(useAppStore.getState()).length} onPress={()=>setDoit(true)}/>{doit?<OnMeDoit onClose={()=>setDoit(false)}/>:null}</>:null}
   {chemin.length||racine!==initial?<Text style={u.meta}>{cheminTexte.replace(/\d{4}-\d{2}-\d{2}/g,d=>formaterDate(d))}</Text>:null}<Text style={u.meta}>{archive?'Rapport figé · '+archive.cote:basePlan?'Plan · réalisé et restant':'Période globale'} : {formaterDate(periode.referenceISO)} → {formaterDate(periode.finISO)}</Text>
   {!choixAjustement&&!archive&&simulation&&h.plan&&h.plan.modifications.length>0?<View style={s.bandeau}><Text style={u.texte}>{h.erreur?'Essais à actualiser':'Simulation en cours'} · {h.plan.modifications.length} ajustement(s)</Text><Action secondaire label="Voir mon plan d’ajustement" onPress={()=>onSimuler()}/></View>:null}
   {!syntheseISF&&!syntheseProjection?<><FiltreFiche valeur={filtre} onChange={setFiltre}/>
   {filtre!=='periode'?<View style={u.ligne}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Période précédente" onPress={()=>avance(-1)} style={s.fleche}><Text style={u.texte}>‹</Text></TouchableOpacity><Text style={[u.meta,{flex:1,textAlign:'center'}]}>{bornes.debutISO===bornes.finISO?formaterDate(bornes.debutISO):formaterDate(bornes.debutISO)+' → '+formaterDate(bornes.finISO)}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Période suivante" onPress={()=>avance(1)} style={s.fleche}><Text style={u.texte}>›</Text></TouchableOpacity></View>:null}</>:null}
  </View>} contenuApres={<View style={{gap:12}}>
   {page>0?<LienFiche label="Groupes précédents" onPress={()=>setPages(p=>({...p,[cleBase]:page-1}))}/>:null}{details.length>(page+1)*3?<LienFiche label="Voir les groupes suivants" onPress={()=>setPages(p=>({...p,[cleBase]:page+1}))}/>:null}
   {basePlan&&filtre!=='periode'?<Text style={u.meta}>L’ISF porte sur le plan entier. Ce filtre détaille les montants.</Text>:null}{syntheseISF?<LienFiche label="Comprendre l’indice" detail="Voir les montants qui composent ce résultat" onPress={()=>setCompositionVisible(true)}/>:null}
   {syntheseProjection?<LienFiche label="Voir les mouvements prévus" onPress={()=>setCompositionVisible(true)}/>:null}
   {racine==='projection'&&!archive&&!simulation&&r.plan.echeances.some(e=>e.paye>0&&e.dateISO>=r.referenceISO)?<><LienFiche label="Voir les échéances déjà couvertes par mes paiements" onPress={()=>setPaiementsFuturs(!paiementsFuturs)}/>{paiementsFuturs?r.plan.echeances.filter(e=>e.paye>0&&e.dateISO>=r.referenceISO).map(e=><LienFiche key={e.cle} label={e.libelle+' · '+formaterDate(e.dateISO)} detail={'Payé '+formatMontant(e.paye)+' · Reste '+formatMontant(e.reste)} onPress={()=>onEcheance(e.cle)}/>):null}</>:null}
   {options&&sommet&&racine==='isf'?<><LienFiche label="Comment l’ISF est-il calculé ?" onPress={()=>setMethode(!methode)}/>{methode?<Text style={u.meta}>{projet?'Le moteur du projet rapporte la marge à ses ressources mobilisables.':'L’ISF compare les ressources du plan à ses dépenses, son épargne et ses placements. Un règlement ou une réception conformes ne changent pas cet indice. Les imprévus, économies confirmées et ajustements le font évoluer.'} Un bon indice ne supprime pas une difficulté de trésorerie à une date précise.</Text>:null}</>:null}
   {!sommet&&noeud.enfants.length>0?<Text style={u.meta}>Total expliqué : {noeud.enfants.length} groupe(s) · {formatMontant(noeud.enfants.reduce((n,x)=>n+x.montant,0))}</Text>:null}
   {!selection.length&&!syntheseISF&&!syntheseProjection?<Text style={u.texte}>Aucun mouvement daté dans cette partie de la période.</Text>:null}
   {feuille&&noeud.cleEcheance&&!archive?<LienFiche label="Voir les opérations et actions de cette échéance" onPress={()=>onEcheance(noeud.cleEcheance!)}/>:null}
   {source?.type==='programme'&&!archive?<LienFiche label="Ouvrir la Mini F4 concernée" onPress={()=>onProgramme(source.id)}/>:null}
   {archive?<Text style={u.meta}>Rapport conservé à la fin du plan. Les finances actuelles ne remplacent pas cet historique.</Text>:<><LienFiche label="Plus d’options" onPress={()=>setOptions(!options)}/>{options&&!(source&&['charge','besoin','engagement'].includes(source.type))?<LienFiche label={source?'Tester un ajustement sur ce poste':'Commencer ou reprendre un ajustement'} onPress={()=>onSimuler(source)}/>:null}</>}
  </View>}/>;
}
const s=StyleSheet.create({bandeau:{backgroundColor:Colors.accentSoft,borderRadius:12,padding:12,gap:8},filtre:{minHeight:48,paddingHorizontal:12,justifyContent:'center',borderRadius:24,borderWidth:1,borderColor:Colors.hairline},actif:{backgroundColor:Colors.accentSoft,borderColor:Colors.accent},filtreTexte:{fontSize:14,color:Colors.ink},fleche:{minWidth:48,minHeight:48,alignItems:'center',justifyContent:'center'}});
