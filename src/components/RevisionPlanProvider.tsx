import React,{useEffect,useMemo,useRef,useState} from 'react';
import {View,Text} from 'react-native';
import {useAppStore,copieF4,F4StoreContext,RacineF4Context,type AppStore} from '../store/useAppStore';
import type {StoreApi} from 'zustand/vanilla';
import {installerRevisionPlan,type DemandeRevision} from '../domain/revisionNavigation';
import {diagnosticDuPlan,confirmerRevision,changementsPlan} from '../domain/revisionPlan';
import {vueAjustement,terminerAjustement} from '../domain/ajustements';
import {jourISO} from '../programmes/finance';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Action,Message,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import FicheInfo from './FicheInfo';
import {BottomSheet} from '../shared/UI';
import DossierFinancier from './DossierFinancier';
import DiagnosticSynthese from './DiagnosticSynthese';
import StudioAjustement from './StudioAjustement';
import FeuilleDeRoute from './FeuilleDeRoute';
import {EtapePeriode} from '../screens/ParcoursScreen';

type Etape='choix'|'orientation'|'consultation'|'impact'|'diagnostic'|'ajustement'|'risque'|'termine'|'route'|'quitter'|'recommencer';
type Session={demande:DemandeRevision;base:AppStore;copie:StoreApi<AppStore>;commenceISO:string};
/** Copie des arguments qui garde les champs effacés (JSON les perdrait). */
const cloner=(v:any):any=>Array.isArray(v)?v.map(cloner):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,cloner(x)])):v;
/** Toutes les portes du planning rejoignent une copie isolée, le diagnostic et la confirmation finale. */
export default function RevisionPlanProvider({children}:{children:React.ReactNode}){
 const [session,setSession]=useState<Session>(),[etape,setEtape]=useState<Etape>('choix'),[format,setFormat]=useState<'rapide'|'complet'>('rapide'),[consultation,setConsultation]=useState<0|1|2>(0),[erreur,setErreur]=useState(''),[tick,setTick]=useState(0);
 const actif=useRef<Session|undefined>(undefined),file=useRef<DemandeRevision[]>([]),[finalContexte,setFinalContexte]=useState('personnel');
 const commencer=(d:DemandeRevision)=>{try{
  const root=useAppStore.getState(),base=copieF4(root).getState(),copie=copieF4(root);copie.setState({contexteRevision:true});
  if(d.methode!=='revoir'){const fn=(copie.getState() as any)[d.methode];if(typeof fn!=='function')throw Error('Cette mise à jour n’est pas disponible.');fn(...cloner(d.args));}
  const n={demande:d,base,copie,commenceISO:jourISO()};actif.current=n;setSession(n);setFormat(d.format||'rapide');setConsultation(0);setErreur('');setTick(t=>t+1);setEtape(d.methode==='revoir'?(d.format==='complet'?'consultation':d.format==='rapide'?'impact':'choix'):d.methode==='setHorizonResultats'||d.methode==='setHorizonMini'?'orientation':'impact');
 }catch(e){setErreur((e as Error).message);}};
 useEffect(()=>installerRevisionPlan(d=>{if(actif.current){if(JSON.stringify(actif.current.demande)!==JSON.stringify(d))file.current.push(d);return;}commencer(d);}),[]);
 useEffect(()=>session?.copie.subscribe(()=>setTick(t=>t+1)),[session]);
 const ctx=session?.demande.contexte||finalContexte;
 const travail=session?.copie.getState(),vue=travail?vueAjustement(travail,ctx):undefined;
 const apres=useMemo(()=>travail?diagnosticDuPlan(travail,ctx,format):undefined,[session,tick,format]);
 const avant=useMemo(()=>session&&apres?diagnosticDuPlan(session.base,ctx,format,undefined,apres.finISO):undefined,[session,apres?.finISO,format]);
 const fermer=()=>{actif.current=undefined;setSession(undefined);setErreur('');const suivant=file.current.shift();if(suivant)commencer(suivant);};
 const abandonner=()=>{if(session){const root=useAppStore.getState(),ajouts=[];for(const p of session.copie.getState().plansAjustement||[]){const ancien=session.base.plansAjustement?.find(a=>a.id===p.id);if(JSON.stringify(p)===JSON.stringify(ancien))continue;try{const temp=session.copie.getState(),ferme=(p.phase==='brouillon'?terminerAjustement(temp,p.id,false).plansAjustement?.find(a=>a.id===p.id):p);if(ferme)ajouts.push({...ferme,id:'revision-abandon-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6),phase:'abandonne' as const,titre:'Révision non confirmée · '+ferme.titre,rapport:ferme.rapport?{...ferme.rapport,conclusion:'Préparation abandonnée sans modification du plan réel. '+ferme.rapport.conclusion}:ferme.rapport});}catch{}}
  if(ajouts.length)useAppStore.setState({plansAjustement:[...(root.plansAjustement||[]),...ajouts]});}fermer();};
 const quitter=()=>{if(etape==='termine'||etape==='route')fermer();else setEtape('quitter');};
 const confirmer=(accepter=false)=>{try{if(!session||!apres)return;if(session.commenceISO!==jourISO())throw Error('Le jour a changé. Recommencez la préparation avec les données du jour.');if(apres.resultats.analyse.dateRisqueISO&&!accepter){setEtape('risque');return;}
  const patch=confirmerRevision(session.base,session.copie.getState(),useAppStore.getState(),ctx,format,session.demande.libelle||'Révision du plan',accepter);useAppStore.setState(patch);setFinalContexte(ctx);setEtape('termine');setErreur('');
 }catch(e){setErreur((e as Error).message);}};
 if(!session)return <>{children}{erreur?<FicheInfo visible onClose={()=>setErreur('')} titre="Mise à jour à vérifier" valeur="" unite="" explication={erreur}/>:null}</>;
 const titre=etape==='orientation'?'Nouvelle période, nouveau diagnostic':etape==='choix'?'Comment revoir mon plan ?':etape==='risque'?'Une difficulté reste signalée':etape==='quitter'?'Quitter la préparation ?':etape==='recommencer'?'Repartir des données actuelles ?':etape==='termine'?'Mon plan est à jour':'Comprendre cette mise à jour';
 const retour=()=>{setErreur('');setEtape(etape==='risque'?'impact':'choix');};
 const r=apres!.resultats,a=avant!.resultats,changes=changementsPlan(session.base,travail!,ctx),isf=(v:typeof r)=>v.diagnostic.isfCalculable===false?'Non calculable':v.diagnostic.isf.toFixed(1)+' %';
 const contenu=<>
  <FicheInfo visible={!['consultation','diagnostic','ajustement','route'].includes(etape)} onClose={quitter} onRetour={!['choix','orientation','termine','quitter','recommencer'].includes(etape)?retour:undefined} cleContenu={'revision|'+etape+'|'+format} titre={titre} valeur="" unite="" explication="" contenuAvant={<Text style={u.meta}>{ctx==='personnel'?'Mon F4':vue?.contexteMini?.titre} · jusqu’au {formaterDate(apres!.finISO)}</Text>} contenuApres={<View testID="f4-revision-plan" style={{gap:12}}>
  {erreur?<><Message erreur texte={erreur}/><Action label="Recommencer avec les données actuelles" onPress={()=>setEtape('recommencer')}/></>:null}
  {etape==='choix'||etape==='orientation'?<>
   <Action label="Diagnostic rapide avec mes informations" onPress={()=>{setFormat('rapide');setEtape('impact');}}/>
   <LienFiche label="Revoir ma consultation complète d’abord" onPress={()=>{setFormat('complet');setConsultation(0);setEtape('consultation');}}/>
   <LienFiche label="Abandonner cette préparation" onPress={()=>setEtape('quitter')}/>
  </>:etape==='quitter'?<>
   <Text style={u.texte}>Les changements non confirmés ne sont pas intégrés au plan. Les opérations réelles déjà enregistrées restent conservées.</Text><Action label="Reprendre ma préparation" onPress={()=>setEtape('impact')}/><LienFiche label="Abandonner sans modifier le plan" onPress={abandonner}/>
  </>:etape==='recommencer'?<>
   <Text style={u.texte}>Une nouvelle préparation repartira des données réelles actuelles. Les changements non confirmés de cette préparation seront abandonnés.</Text><Action label="Confirmer et recommencer" onPress={()=>{const d=session.demande;abandonner();commencer(d);}}/><LienFiche label="Garder ce brouillon ouvert" onPress={()=>setEtape('impact')}/>
  </>:etape==='risque'?<>
   <Text style={u.texte}>{r.analyse.dateRisqueISO?'Difficulté le '+formaterDate(r.analyse.dateRisqueISO)+' · manque '+formatMontant(r.analyse.manquePremier):r.analyse.conclusion}</Text><Action label="Revenir pour ajuster" onPress={()=>setEtape('ajustement')}/><LienFiche label="Confirmer la révision avec ce risque signalé" onPress={()=>confirmer(true)}/>
  </>:etape==='termine'?<>
   <Text style={u.texte}>Le diagnostic et la décision sont conservés. Votre feuille de route utilise maintenant les prévisions confirmées.</Text><Action label="Consulter ma feuille de route à jour" onPress={()=>setEtape('route')}/><LienFiche label="Terminer la mise à jour" onPress={fermer}/>
  </>:<>
   <Text style={u.section}>{r.analyse.conclusion}</Text>
   <Text style={u.texte}>{r.analyse.dateRisqueISO?'Manque maximal : '+formatMontant(a.analyse.manque)+' → '+formatMontant(r.analyse.manque):'Sécurité financière : '+isf(a)+' → '+isf(r)}</Text>
   <Text style={u.meta}>{changes.length?changes.length+' poste(s) ou réglage(s) révisé(s). ':''}Comparaison sur la même période. Rien n’est appliqué avant confirmation.</Text>
   {!erreur?<Action label={changes.length?'Confirmer la révision du plan':'Confirmer ce diagnostic'} onPress={()=>confirmer()}/>:null}
   <LienFiche label="Ajuster avant de confirmer" onPress={()=>setEtape('ajustement')}/>
   <LienFiche label="Voir le résultat du diagnostic et les indicateurs" onPress={()=>setEtape('diagnostic')}/>
  </>}
 </View>}/>
 {etape==='consultation'?<BottomSheet visible title="Consultation de mon plan" fullScreen contenuFixe onClose={()=>setEtape('choix')}><DossierFinancier key={consultation} cibleInitiale={consultation===0?session.demande.cible:undefined} etapeConsultation={consultation} onTerminer={()=>setEtape('impact')} onEtapeSuivante={()=>consultation<2?setConsultation((consultation===0&&ctx!=='personnel'?2:consultation+1) as 1|2):setEtape('diagnostic')}/></BottomSheet>:null}
 {etape==='diagnostic'?<BottomSheet visible title="Résultat du diagnostic de cette préparation" fullScreen contenuFixe onClose={()=>setEtape('impact')}><DiagnosticSynthese libelleRetour="Vérifier et confirmer ma préparation" onTerminer={()=>setEtape('impact')} onCompleter={()=>{setConsultation(0);setEtape('consultation');}} onAjuster={()=>setEtape('ajustement')}/></BottomSheet>:null}
 {etape==='ajustement'?<StudioAjustement visible chargeId={format==='rapide'&&session.demande.methode==='updateCharge'?String(session.demande.args[0]):undefined} onClose={()=>setEtape('impact')}/>:null}
 </>;
 return <>{children}{etape==='route'?<F4StoreContext.Provider value={vueAjustement(useAppStore.getState(),ctx)}><BottomSheet visible title="Feuille de route à jour" fullScreen contenuFixe onClose={fermer}><FeuilleDeRoute onTerminer={fermer}/></BottomSheet></F4StoreContext.Provider>:<RacineF4Context.Provider value={session.copie}><F4StoreContext.Provider value={{...vue!,contexteRevision:true}}>{contenu}</F4StoreContext.Provider></RacineF4Context.Provider>}</>;
}
