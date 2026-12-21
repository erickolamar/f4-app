import {MenuActionsDepense} from './ActionsDepense';
import ModaleCorrection,{OptionCorrection} from './ModaleCorrection';
import VuesCorrection,{type VueCorrection} from './VuesCorrection';
import {calculerResultats} from '../domain/resultats';
import {resultatCorrection} from '../domain/correctionJour';
import type {RessourceCorrection} from '../domain/ressourcesCorrection';
import {Choix} from '../programmes/ui';
import {syntheseCorrection} from '../domain/correctionJour';
import NouvelleRessourceCorrection from './NouvelleRessourceCorrection';
import type {ModificationPlan} from '../domain/ajustements';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,TouchableOpacity} from 'react-native';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import usePlanAjustement from '../hooks/usePlanAjustement';
import {programmeAjustement,selectionnerEpisodeProgramme,type EtapeProgramme} from '../domain/programmeAjustement';
import {fenetreExploration,fluxExplication,type CibleAjustement} from '../domain/exploration';
import {cibleConfig} from '../domain/ajustements';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Colors} from '../constants/theme';
import {Action,Message,u} from '../programmes/ui';
import {FiltreFiche,LienFiche,type FiltrePeriode} from './NavigationFiche';
import type {RacineExplication} from './ExplorationFinanciere';
import FicheInfo from './FicheInfo';
const noms:Record<EtapeProgramme,string>={tenir:'Tenir avec mon argent',avenir:'Mes prochaines difficultés',isf:'Améliorer ma sécurité',habitudes:'Améliorer mes habitudes'};
type Vue='depenses'|'solutions'|'resultat'|'confirmation'|'probleme'|'groupes'|'groupe'|'calcul'|'entrees'|'nouvelle-ressource'|'defi'|'postes'|'ressources'|'essais'|'etapes'|'details'|'acceptation'|'plus'|'abandon';
/** Un défi et une action au premier niveau. Les essais n'écrivent aucun mouvement réel. */
export default function ProgrammeAjustement({visible,onClose,onPoste,onRapport,onExplorer,onAjuster,onModifier,dateCible,vueInitiale='probleme'}:{dateCible?:string;visible:boolean;vueInitiale?:VueCorrection;onModifier:(m:ModificationPlan)=>void;onAjuster:(c:CibleAjustement)=>void;onClose:()=>void;onPoste:(c:CibleAjustement,simulation?:boolean)=>void;onRapport:(id:string)=>void;onExplorer:(type:RacineExplication,simulation?:boolean)=>void}){
 const [menuDepense,setMenuDepense]=useState<CibleAjustement>();
 const api=useRacineF4();
 const h=usePlanAjustement(),root=api.getState(),p=h.plan;
 const [vue,setVue]=useState<Vue>(vueInitiale),[page,setPage]=useState(0),[erreur,setErreur]=useState('');
 useEffect(()=>{h.commencer({mode:'complet'});h.elargir();},[]);
 const [filtreDepenses,setFiltreDepenses]=useState<FiltrePeriode>('periode');
 const [groupeChoisi,setGroupeChoisi]=useState(''),[mesureRessource,setMesureRessource]=useState<ModificationPlan>();
 const calc=useMemo(()=>{try{return p?{v:programmeAjustement(root,p),erreur:''}:{v:undefined,erreur:''};}catch(e){return{v:undefined,erreur:(e as Error).message};}},[root,p,h.erreur]);
 const [retourDetails,setRetourDetails]=useState<VueCorrection>('probleme'),[detailsSimules,setDetailsSimules]=useState(false),[natureRessource,setNatureRessource]=useState<RessourceCorrection['nature']>(),[retourRessource,setRetourRessource]=useState<VueCorrection>('solutions'),[accepteRisque,setAccepteRisque]=useState(false);
 const mesuresDepart=useRef<ModificationPlan[]|undefined>(undefined),vueDepart=useRef<Vue>('probleme');
 useEffect(()=>{if(!visible){mesuresDepart.current=p?.modifications;vueDepart.current=vue;return;}if(mesuresDepart.current&&p?.modifications!==mesuresDepart.current&&['depenses','groupe','resultat','solutions'].includes(vueDepart.current)){setVue('resultat');setPage(0);}},[visible]);
 const depart=useMemo(()=>{if(!calc.v||!p)return undefined;const r=calculerResultats(h.vueReelle,p.finISO,p.debutISO);const episode=dateCible?r.diagnostic.joursDifficiles.find(j=>j.debutISO<=dateCible&&j.finISO>=dateCible):undefined;
 const synthese=syntheseCorrection(h.vueReelle,r,root,episode?{debutISO:episode.debutISO,finISO:episode.finISO}:undefined);
 if(episode){synthese.manqueEpisode=episode.montantNecessaire;synthese.manque=episode.montantNecessaire;synthese.dateRisque=episode.debutISO;}
 return {r,s:synthese};},[p?.empreinte,p?.debutISO,p?.finISO,!!calc.v,dateCible]);
 const resultat=depart&&calc.v?resultatCorrection(depart.s,calc.v.vue,calc.v.r):undefined;
 const bornesDetails=depart&&p?{debutISO:detailsSimules&&retourDetails==='resultat'?p.debutISO:depart.s.debutISO,finISO:depart.s.finISO}:undefined;
 const correction=calc.v&&depart?syntheseCorrection(detailsSimules?calc.v.vue:h.vueReelle,detailsSimules?calc.v.r:depart.r,detailsSimules?calc.v.simulation.propose:root,bornesDetails):undefined;
 const bornesListe=p?fenetreExploration(filtreDepenses,depart?.s.debutISO||p.debutISO,{referenceISO:p.debutISO,finISO:p.finISO}):undefined;
 const listeDepenses=calc.v&&bornesListe?fluxExplication(calc.v.vue,calc.v.r).filter(f=>f.compartiment==='depenses'&&f.dateISO>=bornesListe.debutISO&&f.dateISO<=bornesListe.finISO):[];
 const v=calc.v,etape=p?.etape||'tenir',etapes:EtapeProgramme[]=h.vueReelle.contexteMini?['tenir','avenir','isf']:['tenir','avenir','isf','habitudes'];
 const episode=v&&p?selectionnerEpisodeProgramme(v.episodes,p):0,ep=v?.episodes[episode];
 const jusqua=etape==='tenir'?v?.risqueCourt?.iso||v?.finCourt:etape==='avenir'?ep?.courant?.debutISO||ep?.debutISO:p?.finISO;
 const pistes=(v?.pistes(jusqua||p?.finISO||'')||[]).filter(x=>etape!=='habitudes'||x.cible.type==='charge'&&cibleConfig(h.vueReelle,x.cible)?.periode!=='Ponctuel');
 const ressources=v?[...new Map(fluxExplication(v.vue,v.r).filter(f=>f.source&&['entree','epargne','investissement'].includes(f.source.type)).map(f=>[f.source!.type+'|'+f.source!.id,{cible:{...f.source!},libelle:f.libelle,montant:f.montant}])).values()]:[];
 const actuel=etape==='tenir'?v?.manqueCourt||0:etape==='avenir'?ep?.courant?.montantNecessaire||0:0;
 const avantCourt=p?.avant.soldesJournaliers.filter(([d])=>d<=(v?.finCourt||''))||[];
 const avantManque=etape==='tenir'?Math.max(0,-Math.min(p?.avant.soldeInitial||0,...avantCourt.map(([,s])=>s))):ep?.montantNecessaire||0;
 const montrer=(e:Vue)=>{setVue(e);setPage(0);setErreur('');};
 const avancer=(accepte=false)=>{try{
  if(!v||!p)return;
  if((etape==='tenir'||etape==='avenir')&&actuel>0&&!accepte){montrer('acceptation');return;}
  const accord=actuel>0?(etape==='tenir'?'tenir:'+v.finCourt+':'+actuel:'risque:'+ep?.debutISO+':'+ep?.courant?.finISO+':'+actuel):undefined;
  if(etape==='tenir')h.progresser('avenir',accord,v.episodes[0]?.debutISO);
  else if(etape==='avenir'&&episode+1<v.episodes.length)h.progresser('avenir',accord,v.episodes[episode+1].debutISO);
  else if(etape==='avenir')h.progresser('isf',accord);
  else if(etape==='isf'&&!h.vueReelle.contexteMini)h.progresser('habitudes');
  else {onRapport(p.id);return;}
  montrer('defi');
 }catch(e){setErreur((e as Error).message);}};
 const valeur=!v?'À vérifier':etape==='isf'?v.r.diagnostic.isfCalculable===false?'À préciser':v.r.diagnostic.isf.toFixed(1)+' %':etape==='habitudes'?v.apresHabitudes?.ratio==null?'À préciser':v.apresHabitudes.ratio.toFixed(1)+' %':formatMontant(actuel);
 const indication=etape==='tenir'||etape==='avenir'?actuel>0?'Manque à traiter le '+(jusqua?formaterDate(jusqua):'…'):etape==='avenir'&&!ep?'Aucun autre épisode difficile projeté.':'Aucun manque projeté sur cette étape.':etape==='isf'?'Sécurité sur la période affichée, après les essais.':'Charges régulières / revenus réguliers.';
 const titres:Partial<Record<Vue,string>>={probleme:'Comprendre la difficulté',groupes:'Dépenses de la période difficile',groupe:groupeChoisi,calcul:'Comment ce manque apparaît',entrees:'Entrées de la période difficile',postes:'Les postes concernés',ressources:'Entrées et programmations',essais:'Mes mesures préparées',etapes:'Les étapes du programme',details:'Comprendre ce défi',acceptation:'Poursuivre avec ce risque ?',plus:'Options du programme',abandon:'Terminer sans appliquer ?'};
 if(vue==='depenses'&&correction)return <ModaleCorrection visible={visible} titre="Choisir une dépense" sousTitre="Touchez la dépense à ajuster" icone="depense" etape="choisir-depense" onClose={onClose} onRetour={()=>montrer('solutions')} pied={null}>
 <FiltreFiche valeur={filtreDepenses} onChange={f=>{setFiltreDepenses(f);setPage(0);}}/>
 {listeDepenses.slice(page*6,page*6+6).map(f=><OptionCorrection onLongPress={f.source?()=>setMenuDepense(f.source):undefined} key={f.cle} label={f.libelle} detail={formatMontant(f.montant)+' · '+formaterDate(f.dateISO)} icone="depense" onPress={()=>f.source?onAjuster(f.source):onExplorer('depenses',true)}/>)}
 {!listeDepenses.length?<Text style={u.texte}>Aucune sortie dans cet épisode. Consultez les dépenses précédentes ou le solde de départ.</Text>:null}
 {page>0?<LienFiche label="Dépenses précédentes" onPress={()=>setPage(n=>n-1)}/>:null}{listeDepenses.length>(page+1)*6?<LienFiche label="Autres dépenses" onPress={()=>setPage(n=>n+1)}/>:null}
 <LienFiche label="Voir les dépenses regroupées" onPress={()=>montrer('groupes')}/>
 {menuDepense?<MenuActionsDepense cible={menuDepense} onClose={()=>setMenuDepense(undefined)}/>:null}</ModaleCorrection>;
 if(vue==='nouvelle-ressource')return visible?<NouvelleRessourceCorrection initial={mesureRessource} natureInitiale={natureRessource} onClose={()=>montrer(retourRessource)} onPrepare={()=>montrer(retourRessource)} onRapport={onRapport}/>:null;
 if(['probleme','solutions','resultat'].includes(vue)&&depart&&resultat&&p)return <VuesCorrection visible={visible} vue={vue as VueCorrection} initial={depart.s} diagnosticInitial={depart.r} diagnosticSimule={calc.v!.r} resultat={resultat} plan={p} onClose={onClose} onVue={montrer} onDepenses={sim=>{setRetourDetails(vue as VueCorrection);setDetailsSimules(sim);montrer(sim?'depenses':'groupes');}} onEntrees={sim=>{setRetourDetails(vue as VueCorrection);setDetailsSimules(sim);montrer('entrees');}} onCalcul={()=>{setRetourDetails(vue as VueCorrection);setDetailsSimules(vue!=='probleme');montrer('calcul');}} onRessource={nature=>{if(nature==='epargne'&&h.contexte!=='personnel'){setErreur('Cette Mini F4 ne possède pas de compte d’épargne distinct. Prévoyez une entrée pour un apport externe.');return;}setMesureRessource(undefined);setNatureRessource(nature);setRetourRessource('solutions');montrer('nouvelle-ressource');}} onMesure={m=>{if(m.ressource){setMesureRessource(m);setNatureRessource(undefined);setRetourRessource('resultat');montrer('nouvelle-ressource');}else onModifier(m);}} onRetirer={m=>{try{h.retirer(m.id);}catch(e){setErreur((e as Error).message);}}} onValider={()=>{setAccepteRisque(false);montrer('confirmation');}} onPlus={()=>montrer('plus')} erreur={erreur}/>;
 return <FicheInfo visible={visible} onClose={onClose} onRetour={vue==='probleme'?undefined:()=>montrer(vue==='confirmation'?'resultat':vue==='groupe'?'groupes':['groupes','calcul','entrees'].includes(vue)?retourDetails:'defi')} cleContenu={etape+'|'+vue+'|'+episode+'|'+page} titre={vue==='confirmation'?'Confirmer les corrections':titres[vue]||noms[etape]} valeur={vue==='probleme'&&correction?formatMontant(correction.manque):''} unite="" explication={vue==='probleme'&&correction?(correction.dateRisque?'À trouver avant le '+formaterDate(correction.dateRisque):'Aucune difficulté projetée sur cet horizon'):''} contenuAvant={<View style={{gap:8}}><Text style={u.meta}>{p?.titre||'Mon F4'} · {vue==='probleme'&&correction?'Période : '+formaterDate(correction.debutISO)+' → '+formaterDate(correction.finISO):p?'jusqu’au '+formaterDate(p.finISO):'Préparation…'}{vue==='defi'?' · étape '+(etapes.indexOf(etape)+1)+'/'+etapes.length:''}</Text>{vue==='defi'?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Comprendre ce défi" onPress={()=>montrer('details')} style={{minHeight:80,gap:5,justifyContent:'center'}}><View testID="f4-key-row" style={{flexDirection:'row',alignItems:'baseline'}}><Text testID="f4-key-value" style={{fontSize:38,lineHeight:47,fontWeight:'600',color:actuel>0?Colors.caution:Colors.ink}}>{valeur}</Text></View><Text style={u.texte}>{v?indication:'Le départ ou certaines mesures doivent être vérifiés.'} ›</Text></TouchableOpacity>:null}</View>} contenuApres={<View style={{gap:12}}>
 {erreur||calc.erreur?<Message erreur texte={erreur||calc.erreur}/>:null}
 {calc.erreur&&vue==='defi'?<LienFiche label="Revoir les mesures ou terminer" onPress={()=>montrer('plus')}/>:null}
 {calc.erreur?<Action label="Actualiser le départ du plan" onPress={()=>{try{h.actualiser();setErreur('');}catch(e){setErreur((e as Error).message);}}}/>:null}
 {correction&&vue==='probleme'?<>
  <LienFiche label="Dépenses prévues" detail={formatMontant(correction.totalDepenses)} onPress={()=>montrer('groupes')}/>
  <LienFiche label="Entrées prévues" detail={formatMontant(correction.entreesAnnoncees)+(correction.entreesAnnoncees!==correction.totalEntrees?' · '+formatMontant(correction.totalEntrees)+' mobilisables':'')} onPress={()=>montrer('entrees')}/>
  <Action label={correction.manque>0?'Examiner les dépenses':'Continuer mon programme'} onPress={()=>montrer(correction.manque>0?'groupes':'defi')}/>
  <LienFiche label="Trouver une entrée financière" onPress={()=>{setMesureRessource(undefined);montrer('nouvelle-ressource');}}/>
  <LienFiche label="Comprendre le calcul du manque" onPress={()=>montrer('calcul')}/>

 </>:null}
 {correction&&vue==='calcul'?<><Text style={u.texte}>Solde disponible au départ : {formatMontant(correction.soldeDisponible)}.</Text><Text style={u.texte}>Solde avant la période difficile : {formatMontant(correction.soldeAvant)}.{correction.soldeProjection!==correction.soldeDisponible?' La projection distingue aussi les fonds mobilisables du projet.':''}</Text><Text style={u.texte}>Le manque suit les mouvements jour par jour. Une entrée postérieure ne couvre pas rétroactivement un solde négatif.</Text><LienFiche label="Voir la projection et chaque mouvement" onPress={()=>onExplorer('projection')}/><LienFiche label="Reprendre les étapes du programme" onPress={()=>montrer('defi')}/></>:null}
 {correction&&vue==='groupes'?<>{correction.groupes.slice(page*3,page*3+3).map(g=><LienFiche key={g.id} label={g.libelle} detail={formatMontant(g.montant)} onPress={()=>{setGroupeChoisi(g.id);montrer('groupe');}}/>)}{!correction.groupes.length?<Text style={u.texte}>Aucune sortie datée dans cet épisode. Le déficit peut venir du solde de départ ou des jours précédents.</Text>:null}{page>0?<LienFiche label="Groupes précédents" onPress={()=>setPage(n=>n-1)}/>:null}{correction.groupes.length>(page+1)*3?<LienFiche label="Voir les autres groupes" onPress={()=>setPage(n=>n+1)}/>:null}<LienFiche label="Trouver une entrée financière" onPress={()=>{setMesureRessource(undefined);montrer('nouvelle-ressource');}}/></>:null}
 {correction&&vue==='groupe'?<>{correction.groupes.find(g=>g.id===groupeChoisi)?.flux.slice(page*3,page*3+3).map(f=><LienFiche key={f.cle} label={f.libelle} detail={formaterDate(f.dateISO)+' · '+formatMontant(f.montant)} onPress={()=>f.source?onPoste(f.source,detailsSimules):onExplorer('depenses',detailsSimules)}/>)}{page>0?<LienFiche label="Opérations précédentes du groupe" onPress={()=>setPage(n=>n-1)}/>:null}{(correction.groupes.find(g=>g.id===groupeChoisi)?.flux.length||0)>(page+1)*3?<LienFiche label="Voir les autres opérations du groupe" onPress={()=>setPage(n=>n+1)}/>:null}</>:null}
 {correction&&vue==='entrees'?<><Text style={u.meta}>Seules les entrées certaines et disponibles financent le diagnostic. Les ressources incertaines ou sans épargne disponible restent distinctes.</Text>{correction.entreesAExaminer.slice(page*3,page*3+3).map(f=><LienFiche key={f.id} label={f.libelle} detail={formaterDate(f.dateISO)+' · '+formatMontant(f.montant)+(f.certain?' · prévue':' · incertaine')} onPress={()=>f.source?onPoste(f.source,detailsSimules):onExplorer('entrees',detailsSimules)}/>)}{!correction.entreesAExaminer.length?<Text style={u.texte}>{correction.entreesAnnoncees>0?'Des entrées sont annoncées, mais aucune ne finance encore cette période.':'Aucune entrée prévue dans cette période.'}</Text>:null}{page>0?<LienFiche label="Entrées précédentes" onPress={()=>setPage(n=>n-1)}/>:null}{correction.entreesAExaminer.length>(page+1)*3?<LienFiche label="Voir les autres entrées" onPress={()=>setPage(n=>n+1)}/>:null}<LienFiche label="Trouver une entrée financière" onPress={()=>{setMesureRessource(undefined);montrer('nouvelle-ressource');}}/></>:null}
 {vue==='confirmation'&&resultat&&p&&depart?<><Text style={u.texte}>Ces corrections seront intégrées au plan. Aucun paiement, encaissement ni retrait d’épargne n’est effectué par cette validation.</Text><LienFiche label="Couverture de la période" detail={resultat.reste===0?'Période couverte':formatMontant(resultat.reste||0)+' restant à trouver'} onPress={()=>montrer('resultat')}/>{resultat.premiereDifficulteFuture?<Text style={u.texte}>Un risque reste le {formaterDate(resultat.premiereDifficulteFuture)}.</Text>:null}{(resultat.reste||0)>0||resultat.premiereDifficulteFuture?<Choix label="J’ai compris les risques qui restent dans ce scénario" actif={accepteRisque} onPress={()=>setAccepteRisque(!accepteRisque)}/>:null}<Action label="Confirmer les corrections" onPress={()=>{try{if(((resultat.reste||0)>0||resultat.premiereDifficulteFuture)&&!accepteRisque)throw Error('Confirmez avoir pris connaissance du risque restant.');if((resultat.reste||0)>0)h.progresser(p.etape||'tenir','risque:'+depart.s.debutISO+':'+depart.s.finISO+':'+resultat.reste);if(resultat.premiereDifficulteFuture)h.progresser(p.etape||'tenir','risque:'+resultat.premiereDifficulteFuture+':'+(resultat.risqueFinancementFutur?p.finISO:resultat.premiereDifficulteFuture)+':'+resultat.manqueFutur);h.terminer(p.id,true);onRapport(p.id);}catch(e){setErreur((e as Error).message);}}}/></>:null}
 {v&&vue==='defi'?<>
  {(etape==='tenir'||etape==='avenir')&&avantManque>0&&!!p?.modifications.length?<Text style={u.meta}>Manque initial {formatMontant(avantManque)} → {formatMontant(actuel)} · simulation</Text>:null}
  {etape==='tenir'?<Text style={u.meta}>{v.prochaine?'Prochaine entrée certaine : '+formaterDate(v.prochaine):'Aucune entrée certaine annoncée ; vérification jusqu’au '+formaterDate(v.finCourt)+'.'}</Text>:null}
  {etape==='avenir'&&ep?<Text style={u.meta}>Difficulté {episode+1}/{v.episodes.length}</Text>:null}
  {etape==='habitudes'?<Text style={u.meta}>{formatMontant(v.avantHabitudes?.sorties||0)} → {formatMontant(v.apresHabitudes?.sorties||0)} de charges mensuelles à la fin du plan.</Text>:null}
  <Action label={(etape==='tenir'||etape==='avenir')&&actuel===0?'Continuer mon programme':'Choisir une mesure'} onPress={()=>((etape==='tenir'||etape==='avenir')&&actuel===0)?avancer():montrer('postes')}/>
  {(etape==='tenir'||etape==='avenir')&&actuel>0?<LienFiche label="Continuer avec ce risque signalé" onPress={()=>avancer()}/>:null}
  {etape==='isf'||etape==='habitudes'?<LienFiche label={etape==='habitudes'||h.vueReelle.contexteMini?'Examiner le rapport du programme':'Passer aux habitudes'} onPress={()=>avancer()}/>:null}
  <LienFiche label="Plus d’options du programme" onPress={()=>montrer('plus')}/>
 </>:null}
 {v&&vue==='acceptation'?<><Text style={u.section}>{formatMontant(actuel)} restent à couvrir{jusqua?' le '+formaterDate(jusqua):''}.</Text><Text style={u.texte}>Le risque restera visible dans le rapport. Continuer ne le résout pas.</Text><Action label="Poursuivre avec ce risque" onPress={()=>avancer(true)}/><LienFiche label="Rechercher une autre mesure" onPress={()=>montrer('postes')}/></>:null}
 {p&&vue==='plus'?<><LienFiche label="Comprendre la difficulté actuelle" onPress={()=>montrer('probleme')}/><LienFiche label="Trouver une entrée financière" onPress={()=>{setMesureRessource(undefined);montrer('nouvelle-ressource');}}/>{v&&etape==='avenir'&&episode>0?<LienFiche label="Revoir la difficulté précédente" onPress={()=>{try{h.progresser('avenir',undefined,v.episodes[episode-1].debutISO);montrer('defi');}catch(e){setErreur((e as Error).message);}}}/>:null}<LienFiche label="Voir mes mesures préparées" detail={(p?.modifications.length||0)+' essai(s)'} onPress={()=>montrer('essais')}/><LienFiche label="Revenir à une autre étape" onPress={()=>montrer('etapes')}/><LienFiche label="Terminer et examiner le rapport" onPress={()=>p&&onRapport(p.id)}/><LienFiche label="Terminer sans appliquer" onPress={()=>montrer('abandon')}/></>:null}
 {vue==='abandon'?<><Text style={u.texte}>Le scénario et son rapport seront conservés. Vos prévisions ne seront pas modifiées.</Text><Action label="Confirmer la fin sans application" onPress={()=>{try{if(p){h.terminer(p.id,false);onRapport(p.id);}}catch(e){setErreur((e as Error).message);}}}/></>:null}
 {v&&vue==='postes'?<><Text style={u.meta}>Contributions simulées jusqu’au {jusqua?formaterDate(jusqua):'…'}. La fiche du poste consulte les références réelles.</Text>{pistes.slice(page*3,page*3+3).map(x=><LienFiche key={x.cible.type+'|'+x.cible.id} label={x.libelle} detail={formatMontant(x.montant)+' · '+x.raison} onPress={()=>onPoste(x.cible)}/>)}<LienFiche label="Revoir entrées, épargne et placements" onPress={()=>montrer('ressources')}/>{!pistes.length?<Text style={u.texte}>Aucune sortie ajustable identifiée. Complétez les données si nécessaire ; aucune recette ne sera inventée.</Text>:null}{page>0?<LienFiche label="Postes précédents" onPress={()=>setPage(n=>n-1)}/>:null}{pistes.length>(page+1)*3?<LienFiche label="Voir d’autres postes" onPress={()=>setPage(n=>n+1)}/>:null}</>:null}
 {vue==='ressources'?<>{ressources.slice(page*3,page*3+3).map(x=><LienFiche key={x.cible.type+'|'+x.cible.id} label={x.libelle} onPress={()=>onPoste(x.cible)}/>)}{!ressources.length?<Text style={u.texte}>Aucune programmation datée dans cet horizon.</Text>:null}{page>0?<LienFiche label="Ressources précédentes" onPress={()=>setPage(n=>n-1)}/>:null}{ressources.length>(page+1)*3?<LienFiche label="Voir les ressources suivantes" onPress={()=>setPage(n=>n+1)}/>:null}</>:null}
 {vue==='essais'?<>{p?.modifications.slice(page*3,page*3+3).map(m=><View key={m.id}><LienFiche label={m.libelle} detail={m.motif} onPress={()=>{if(m.ressource){setMesureRessource(m);montrer('nouvelle-ressource');}else onPoste(m.cible);}}/><LienFiche label={'Retirer cette mesure : '+m.libelle} onPress={()=>{try{h.retirer(m.id);}catch(e){setErreur((e as Error).message);}}}/></View>)}{page>0?<LienFiche label="Mesures précédentes" onPress={()=>setPage(n=>n-1)}/>:null}{(p?.modifications.length||0)>(page+1)*3?<LienFiche label="Voir les mesures suivantes" onPress={()=>setPage(n=>n+1)}/>:null}<Action label="Terminer et examiner le rapport" onPress={()=>p&&onRapport(p.id)}/></>:null}
 {vue==='etapes'?etapes.map(e=><LienFiche key={e} label={noms[e]} onPress={()=>{try{h.progresser(e,undefined,e==='avenir'?p?.episodeISO:undefined);montrer('defi');}catch(err){setErreur((err as Error).message);}}}/>):null}
 {v&&vue==='details'?<>
  <Text style={u.texte}>{etape==='isf'?'ISF initial : '+(p?.avant.isf===null?'non calculable':p?.avant.isf.toFixed(1)+' %')+'. La même période est comparée.':etape==='habitudes'?'Un report ou une baisse provisoire ne constitue pas une amélioration durable.':'Solde de départ : '+formatMontant(v.r.diagnostic.soldeInitial)+'. Seuls les flux certains déclarés financent cette projection.'}</Text>
  {v.r.qualite.slice(0,3).map(q=><Text key={q} style={u.meta}>{q}</Text>)}
  <LienFiche label="Explorer la projection et les sources" onPress={()=>onExplorer(etape==='isf'?'isf':'projection')}/>
 </>:null}
 </View>}/>;
}
