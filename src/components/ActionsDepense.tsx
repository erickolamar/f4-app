import FicheBudget from './FicheBudget';
import {bornesBudget,type ChargeBudget} from '../domain/budgets';
import {optionsAjustement} from '../domain/optionsAjustement';
import {parametrerDepense,suivreOuvertureRevision} from '../domain/revisionNavigation';
import {IconeCategorie} from './Icone';
import {resoudreHorizon} from '../domain/horizon';
import React,{createContext,useContext,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {TouchableOpacity,View,Text} from 'react-native';
import {useAppStore,useRacineF4,F4StoreContext,RacineF4Context,type AppStore} from '../store/useAppStore';
import type {StoreApi} from 'zustand';
import {creerVueF4} from '../programmes/vueF4';
import type {CibleAjustement} from '../domain/exploration';
import {posteDepense} from '../domain/ficheDepense';
import {configurationChargePourDate,enumererEcheances} from '../domain/echeances';
import {jourISO} from '../programmes/finance';
import {formatMontant} from '../utils/finance';
import ModaleCorrection,{ActionCorrection,OptionCorrection} from './ModaleCorrection';
import EspaceExplication from './EspaceExplication';
import type {OutilAjustement} from './AjustementSpecifique';
import {u} from '../programmes/ui';

type SessionActions={id:string;cible?:CibleAjustement;api:StoreApi<AppStore>;miniId?:string;revision?:boolean;ancienneOption?:()=>void;operation?:{libelle:string;montant:number};consulter?:()=>void};
const NavigationActions=createContext<((session:SessionActions)=>void)|null>(null);

/** Le parcours reste monté quand une action fait disparaître sa ligne d’origine. */
export function ActionsDepenseProvider({children,cleNavigation}:{children:React.ReactNode;cleNavigation?:string}){
 const [session,setSession]=useState<SessionActions>();
 useEffect(()=>setSession(undefined),[cleNavigation]);
 useEffect(()=>suivreOuvertureRevision(()=>setSession(undefined)),[]);
 return <NavigationActions.Provider value={setSession}>{children}{session?<SessionDepense key={session.id} session={session} onClose={()=>setSession(undefined)}/>:null}</NavigationActions.Provider>;
}
function SessionDepense({session,onClose}:{session:SessionActions;onClose:()=>void}){
 const root=useSyncExternalStore(session.api.subscribe,session.api.getState,session.api.getState);
 const [erreur,setErreur]=useState('');
 const projet=session.miniId?root.programmes.items.find(p=>p.id===session.miniId):undefined;
 const vue=projet?creerVueF4(root,projet,setErreur,()=>{}):root;
 if(erreur||session.miniId&&!projet)return <ModaleCorrection compact visible titre="Vérifier cette dépense" sousTitre="" icone="info" etape="erreur-source" onClose={onClose} pied={<ActionCorrection label="Fermer" icone="fermer" onPress={onClose}/>}><Text style={u.texte}>{erreur||'Le projet n’est plus disponible.'}</Text></ModaleCorrection>;
 return <RacineF4Context.Provider value={session.api}><F4StoreContext.Provider value={{...vue,contexteRevision:session.revision}}>
 {session.cible?<MenuActionsDepense cible={session.cible} onClose={onClose} onAnciennesOptions={session.ancienneOption?()=>{onClose();session.ancienneOption?.();}:undefined}/>:session.operation?<ModaleCorrection compact visible titre="Actions sur la dépense" sousTitre={session.operation.libelle+' · '+formatMontant(session.operation.montant)} icone="depense" etape="operation-realisee" onClose={onClose} pied={<ActionCorrection label="Voir la fiche de dépense" icone="fiche" onPress={()=>{onClose();session.consulter?.();}}/>}><OptionCorrection dense label="Consulter ou corriger l’opération" icone="modifier" onPress={()=>{onClose();session.consulter?.();}}/></ModaleCorrection>:null}
 </F4StoreContext.Provider></RacineF4Context.Provider>;
}
export function MenuActionsDepense({cible,onClose,onAnciennesOptions,onVoirFiche}:{onVoirFiche?:()=>void;cible:CibleAjustement;onClose:()=>void;onAnciennesOptions?:()=>void}){
 const store=useAppStore();
 const poste=posteDepense(store,cible);
 const cfg=cible.type==='charge'?configurationChargePourDate(store,cible.id,cible.dateISO||jourISO())||poste:poste;
 const [vue,setVue]=useState<'menu'|'modifier'|'exception'|'fiche'>('menu');
 const [outil,setOutil]=useState<OutilAjustement>();
 const [autres,setAutres]=useState(false);
 const reguliere=cible.type==='charge'&&cfg&&'periode' in cfg&&cfg.periode!=='Ponctuel'&&!('echelonne' in cfg&&cfg.echelonne);
 // Un paiement historique donne accès aux échéances futures du poste.
 const fin=resoudreHorizon(store.horizonResultats,jourISO(),store.contexteMini?.finISO);
 const echeances=(store.echeancesMini||enumererEcheances(store,jourISO(),fin)).filter(e=>e.source.type===cible.type&&e.source.id===cible.id&&e.reste>0&&e.paye===0);
 const future=cible.dateISO&&echeances.some(e=>e.source.dateISO===cible.dateISO)?cible:{...cible,dateISO:undefined};
 const capacites=optionsAjustement(future,cfg,echeances,jourISO()),disponibles=capacites.futures;
 const consultation=()=>{parametrerDepense(cible,store.contexteMini?.id||'personnel');onClose();};
 const ouvrir=(outil:OutilAjustement)=>setOutil(outil);
 if(cible.type==='charge'&&cfg&&'budget' in cfg&&cfg.budget&&!store.contexteMini)return <FicheBudget chargeId={cible.id} periode={bornesBudget(cfg as ChargeBudget,cible.dateISO||jourISO())} onClose={onClose}/>;
 if(outil)return <EspaceExplication mode="ajuster" cible={future} outilInitial={outil} onClose={()=>setOutil(undefined)}/>;
 if(vue==='fiche')return <EspaceExplication mode="poste" cible={cible} onClose={()=>setVue('menu')}/>;
 return <ModaleCorrection compact hauteurMax={vue==='menu'?(autres?640:580):vue==='modifier'?540:430} visible titre={vue==='exception'?'Une période particulière':vue==='modifier'?'Modifier cette dépense':'Actions sur la dépense'} sousTitre={(cfg?.libelle||'Dépense')+(cfg?' · '+formatMontant(cfg.montant)+('periode' in cfg&&cfg.periode!=='Ponctuel'?' · '+cfg.periode:''):'')} icone="depense" embleme={<IconeCategorie categorie={(cfg&&'categorie' in cfg?cfg.categorie:undefined)||cfg?.libelle||''} taille={28}/>} etape={vue} onClose={onClose} onRetour={vue!=='menu'?()=>setVue('menu'):undefined} pied={<ActionCorrection label="Voir la fiche de dépense" icone="fiche" onPress={onVoirFiche||(()=>setVue('fiche'))}/>}>
 {vue==='exception'?<>
  <OptionCorrection dense label={capacites.quotidienne?"Certains jours seulement":"Modifier les échéances d’une période"} detail="Conserver le calendrier habituel" icone="calendrier" onPress={()=>ouvrir('exception')}/>
  <OptionCorrection dense label="Revoir le rythme dans la Consultation" detail="Paramétrage complet des prochaines échéances" icone="reglage" onPress={consultation}/>
 </>:vue==='modifier'?<>
  <OptionCorrection dense label="Cette échéance seulement" icone="modifier" onPress={()=>ouvrir('montant')}/>
  <OptionCorrection dense label="Paramétrage complet dans la Consultation" detail="Modifier l’organisation des échéances futures" icone="reglage" onPress={consultation}/>
  {reguliere?<OptionCorrection dense label="Une période particulière" detail="Exception temporaire" icone="ajustement" onPress={()=>setVue('exception')}/>:null}
 </>:disponibles.length?<>
  {!autres?<><OptionCorrection dense label="Modifier" detail="Montant de cette échéance ou d’une période" icone="ajustement" onPress={()=>setVue('modifier')}/>
  <OptionCorrection dense label="Décaler" detail="Reporter à une autre date" icone="decaler" onPress={()=>ouvrir('decaler')}/></>:null}
  {reguliere&&autres?<OptionCorrection dense label="Suspendre" detail="Exclure temporairement du planning" icone="suspendre" onPress={()=>ouvrir('exclusion')}/>:null}
  {autres?<><OptionCorrection dense label="Fractionner" detail="Payer en plusieurs fois" icone="fractionner" onPress={()=>ouvrir('fractionner')}/>
  <OptionCorrection dense label="Supprimer" detail="Retirer une prévision après vérification" icone="supprimer" onPress={()=>ouvrir('supprimer')}/></>:null}
  <OptionCorrection dense label={autres?'Revenir aux actions courantes':'Autres actions'} icone="reglage" onPress={()=>setAutres(!autres)}/>
 </>:<Text style={u.texte}>Les opérations réalisées restent consultables dans la fiche et leur historique.</Text>}
 {onAnciennesOptions?<OptionCorrection dense label="Options de cette carte" icone="reglage" onPress={onAnciennesOptions}/>:null}
 </ModaleCorrection>;
}

type Props=React.ComponentProps<typeof TouchableOpacity>&{cible?:CibleAjustement;operation?:{libelle:string;montant:number}};
/** L’appui long consomme le geste et conserve l’action du toucher simple. */
export function TouchableDepense({cible,operation,onPress,onLongPress,children,...props}:Props){
 const [menu,setMenu]=useState(false);
 const ouvrir=useContext(NavigationActions),api=useRacineF4(),scope=useAppStore();
 const depense=cible&&['charge','besoin','engagement'].includes(cible.type)?cible:undefined;
 const long=useRef(false);
 const evenement=useRef<Parameters<NonNullable<Props['onLongPress']>>[0]|undefined>(undefined);
 return <><TouchableOpacity {...props} delayLongPress={450} onPress={e=>{if(long.current){long.current=false;return;}onPress?.(e);}} onPressIn={e=>{long.current=false;props.onPressIn?.(e);}} onLongPress={e=>{if(!depense&&!operation){onLongPress?.(e);return;}long.current=true;evenement.current=e;
 if(ouvrir){ouvrir({id:Date.now().toString(36),cible:depense,api,miniId:scope.contexteMini?.id,revision:scope.contexteRevision,operation,consulter:()=>onPress?.(e),ancienneOption:onLongPress?()=>onLongPress(e):undefined});}
 else setMenu(true);}}>{children}</TouchableOpacity>
 {menu&&depense?<MenuActionsDepense cible={depense} onClose={()=>setMenu(false)} onAnciennesOptions={onLongPress?()=>{setMenu(false);if(evenement.current)onLongPress(evenement.current);}:undefined}/>:menu&&operation?<ModaleCorrection compact visible titre="Actions sur la dépense" sousTitre={operation.libelle+' · '+formatMontant(operation.montant)} icone="depense" etape="operation-realisee" onClose={()=>setMenu(false)} pied={<ActionCorrection label="Voir la fiche de dépense" icone="fiche" onPress={()=>{setMenu(false);if(evenement.current)onPress?.(evenement.current);}}/>}><OptionCorrection dense label="Consulter ou corriger l’opération" icone="modifier" onPress={()=>{setMenu(false);if(evenement.current)onPress?.(evenement.current);}}/></ModaleCorrection>:null}</>;
}
