import {useEffect,useRef,useState} from 'react';
import {Text,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import Modal from '../jyo/FinancialModal';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {Colors} from '../constants/theme';
import {jourISO} from '../programmes/finance';
import {enumererEcheances} from '../domain/echeances';
import {trouverListe,totalLignes,type LigneBrouillon,type LigneListe} from '../domain/listes';
import {cleModele,copieModele,lignesGardees,listeUnique,revient,type TypePoste} from '../domain/listesPostes';
import {formatMontant} from '../utils/finance';
import {CadreListe,ListeEnregistree,NouvelleListe} from './ListeDepenses';
import {LienFiche} from './NavigationFiche';
import {dateCourte} from './CartesRapides';

const rien=()=>{};
export function EditeurListe({contexte,titre,montant,lignes,onGarder,onClose}:{contexte:string;titre:string;montant:number;lignes:LigneBrouillon[];onGarder:(l:LigneListe[],montant:number)=>void;onClose:()=>void}){
 return <Modal visible animationType="slide" onRequestClose={onClose}><CadreListe><NouvelleListe contexte={contexte} initial={{titre,budget:montant}} propre={{lignes,action:'Garder la liste'}} dateISO={jourISO()} prevue onDate={rien} onEtat={rien} onClose={onClose} onValider={(b,n)=>onGarder(lignesGardees(b.lignes,n),n)} onIndependantes={rien}/></CadreListe></Modal>;
}
const sansVersements=(l:LigneListe[]):LigneBrouillon[]=>l.filter(x=>!x.nonDetaille).map(({versements:_v,historique:_h,nonDetaille:_n,...x})=>x);
/** « Détailler en liste » dans la fiche d’un poste. `onMontant` change le montant d’un poste qui revient. */
export type VueListe={vue:'editer'}|{vue:'ouvrir';date:string};
export function ListePoste({type,id,onMontant,fenetre,onFenetre,sansBoutons}:{type:TypePoste;id:string;onMontant?:(n:number)=>void;
 /** Quand la fiche est elle-même une fenêtre, l’écran porte la liste à côté d’elle et non dedans. */
 fenetre?:VueListe;onFenetre?:(v?:VueListe)=>void;sansBoutons?:boolean}){
 const vue=useAppStore(),racine=useRacineF4(),root=racine.getState(),contexte=vue.contexteMini?.id||'personnel';
 const [locale,setLocale]=useState<VueListe>(),[erreur,setErreur]=useState('');
 const active=onFenetre?fenetre:locale,poser=onFenetre||setLocale,editer=active?.vue==='editer',ouverte=active?.vue==='ouvrir'?active.date:undefined;
 const setEditer=(oui:boolean)=>poser(oui?{vue:'editer'}:undefined),setOuverte=(date?:string)=>poser(date?{vue:'ouvrir',date}:undefined);
 const poste:any=type==='charge'?vue.charges.find(x=>x.id===id):type==='engagement'?vue.engagements.find(x=>x.id===id):vue.besoins.find(x=>x.id===id);
 if(!poste||poste.budget)return null;
 const today=jourISO(),recurrent=revient(vue,type,id),cle=cleModele(contexte,id),modele=root.listesModeles?.[cle];
 const unique=recurrent?undefined:trouverListe(root,contexte,{posteId:id});
 const prochaine=recurrent&&modele?enumererEcheances(vue,today,jourISO(new Date(Date.now()+366*864e5)),today).find(e=>e.source.id===id&&e.reste>0):undefined;
 const dateISO=(poste.datePrevue||poste.datePrevueRemb||poste.dateSpecifique)?.slice(0,10)||today;
 const montant=recurrent&&type==='engagement'?poste.echeances?.[0]?.montant||0:poste.montant;
 const garder=(l:LigneListe[],n:number)=>{try{
  if(recurrent){racine.getState().sauverListeModele(cle,l);if(n!==montant)onMontant?.(n);}
  else racine.getState().ecrireListe(listeUnique(contexte,type,id,dateISO,poste.libelle,l),'liste-poste-'+Date.now().toString(36));
  setEditer(false);setErreur('');}catch(e){setEditer(false);setErreur((e as Error).message);}};
 const pointer=()=>{if(!prochaine||!modele)return;try{const d=prochaine.source.dateISO,etat=racine.getState();if(!trouverListe(etat,contexte,{source:prochaine.source}))etat.ecrireListe(copieModele(contexte,type,id,d,poste.libelle,modele),'liste-modele-'+Date.now().toString(36));setOuverte(d);}catch(e){setErreur((e as Error).message);}};
 return <View testID="f4-liste-poste">
  {sansBoutons?null:recurrent?<>
    <LienFiche label={modele?'Liste modèle':'Détailler en liste'} detail={modele?modele.length+' ligne'+(modele.length>1?'s':'')+' · '+formatMontant(totalLignes(modele)):'Facultatif · reprise à chaque fois'} onPress={()=>setEditer(true)}/>
    {prochaine?<LienFiche label={'Pointer la liste du '+dateCourte(prochaine.source.dateISO)} detail="Une copie : le modèle ne change pas" onPress={pointer}/>:null}
   </>:<LienFiche label={unique?(unique.pointage?'Ouvrir le pointage':'Voir la liste'):'Détailler en liste'} detail={unique?unique.lignes.length+' ligne(s) · '+formatMontant(totalLignes(unique.lignes)):'Facultatif'} onPress={()=>unique?setOuverte(dateISO):setEditer(true)}/>}
  {erreur?<Text accessibilityRole="alert" style={{color:Colors.negative,fontSize:13}}>{erreur}</Text>:null}
  {editer?<EditeurListe contexte={contexte} titre={poste.libelle} montant={montant} lignes={sansVersements(modele||[])} onGarder={garder} onClose={()=>setEditer(false)}/>:null}
  {ouverte?<Modal visible animationType="slide" onRequestClose={()=>setOuverte(undefined)}><CadreListe><ListeEnregistree contexte={contexte} cible={recurrent?{source:{type,id,dateISO:ouverte}}:{posteId:id}} onClose={()=>setOuverte(undefined)}/></CadreListe></Modal>:null}
 </View>;
}
/** L’icône liste d’une zone de saisie : la liste se compose avant d’ajouter le poste, puis s’y rattache. */
export function useListeSaisie(nom:string|undefined,montant:number,ajouter:(montant:number)=>boolean){
 const vue=useAppStore(),racine=useRacineF4(),contexte=vue.contexteMini?.id||'personnel';
 const [ouvert,setOuvert]=useState(false),attente=useRef<{nom:string;lignes:LigneListe[];avant:Set<string>}|undefined>(undefined);
 useEffect(()=>{const a=attente.current;if(!a)return;
  const tous=[...vue.charges.map(x=>['charge',x] as const),...vue.engagements.map(x=>['engagement',x] as const),...vue.besoins.map(x=>['besoin',x] as const)];
  const trouve=tous.find(([,x])=>!a.avant.has(x.id)&&x.libelle===a.nom);if(!trouve)return;attente.current=undefined;
  const type:TypePoste=trouve[0],x:any=trouve[1],etat=racine.getState();
  try{if(revient(vue,type,x.id))etat.sauverListeModele(cleModele(contexte,x.id),a.lignes);else etat.ecrireListe(listeUnique(contexte,type,x.id,(x.datePrevue||x.datePrevueRemb||x.dateSpecifique)?.slice(0,10)||jourISO(),x.libelle,a.lignes),'liste-poste-'+Date.now().toString(36));}catch{/* Le poste reste ajouté, sans liste. */}
 },[vue.charges,vue.engagements,vue.besoins]);
 const icone=<TouchableOpacity testID="f4-saisie-liste" accessibilityRole="button" accessibilityLabel="Détailler en liste" disabled={!nom} onPress={()=>setOuvert(true)} style={{width:40,minHeight:44,alignItems:'center',justifyContent:'center',opacity:nom?1:.4}}><Ionicons name="list-outline" size={22} color={Colors.accent}/></TouchableOpacity>;
 const fenetre=ouvert&&nom?<EditeurListe contexte={contexte} titre={nom} montant={montant} lignes={[]} onClose={()=>setOuvert(false)} onGarder={(l,n)=>{setOuvert(false);attente.current={nom,lignes:l,avant:new Set([...vue.charges,...vue.engagements,...vue.besoins].map(x=>x.id))};if(!ajouter(n))attente.current=undefined;}}/>:null;
 return{icone,fenetre};
}
