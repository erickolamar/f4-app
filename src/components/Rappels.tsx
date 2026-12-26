import React,{useState} from 'react';
import {Platform,StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useAppStore} from '../store/useAppStore';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {rappelsEmprunts} from '../domain/rappelsEmprunts';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {Colors} from '../constants/theme';
import {Champ,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import FeuilleSuivi from './FeuilleSuivi';
import RapprochementCompteFenetre from './RapprochementCompteFenetre';
import StudioAjustement from './StudioAjustement';

/** Tout ce qui reste à faire, à un seul endroit : la cloche de la première ligne. */
function useAFaire(){
 const s=useAppStore(),r=useResultatsFinanciers();
 const nom=(id?:string)=>s.comptabilite?.comptes.find(c=>c.id===id)?.nom;
 const soldes=(s.ecartsNonJustifies||[]).filter(e=>e.rapprochementId&&e.compteId&&nom(e.compteId));
 const dates=rappelsEmprunts(useAppStore.getState());
 const paye=(id:string)=>s.validations.filter(v=>!v.annulePar&&!v.annulationDe&&v.typeSource==='engagement'&&v.chargeId==='engagement:'+id).reduce((n,v)=>n+v.montantReel,0);
 const emprunts=[...dates.map(e=>({id:e.id,libelle:e.preteur||e.libelle,reste:e.reste,date:e.remboursementISO as string|undefined})),...s.engagements.filter(e=>e.categorie==='Emprunt'&&!dates.some(d=>d.id===e.id)).map(e=>({id:e.id,libelle:e.preteur||e.libelle,reste:e.montant-paye(e.id),date:e.datePrevueRemb}))].filter(e=>e.reste>0);
 const manque=r.analyse.manque>0&&r.analyse.dateRisqueISO?{montant:r.analyse.manque,date:r.analyse.dateRisqueISO}:undefined;
 const perso=s.rappelsPerso||[];
 return {soldes,emprunts,manque,perso,nom,total:soldes.length+emprunts.length+(manque?1:0)+perso.length};
}
export default function BoutonRappels(){
 const {total}=useAFaire(),[ouvert,setOuvert]=useState(false);
 const icone=<View><Ionicons name="notifications-outline" size={21} color="#f6f5f1"/>{total?<View testID="f4-rappels-nombre" style={s.pastille}><Text style={s.nombre}>{total>9?'9+':total}</Text></View>:null}</View>;
 const label=total?'Rappels, '+total+' à faire':'Rappels';
 return <>{Platform.OS==='web'?<button type="button" onClick={()=>setOuvert(true)} aria-label={label}>{icone}</button>:<TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={()=>setOuvert(true)} style={{padding:10}}>{icone}</TouchableOpacity>}{ouvert?<FenetreRappels onClose={()=>setOuvert(false)}/>:null}</>;
}
function FenetreRappels({onClose}:{onClose:()=>void}){
 const {soldes,emprunts,manque,perso,nom,total}=useAFaire(),[texte,setTexte]=useState(''),[justifier,setJustifier]=useState<{compteId:string;rapprochementId:string}>(),[ajuster,setAjuster]=useState(false);
 const ajouter=()=>{const t=texte.trim();if(!t)return;useAppStore.setState(e=>({rappelsPerso:[...(e.rappelsPerso||[]),{id:'rappel-'+Date.now().toString(36),texte:t}]}));setTexte('');};
 if(justifier)return <RapprochementCompteFenetre {...justifier} onClose={()=>setJustifier(undefined)}/>;
 if(ajuster)return <StudioAjustement visible onClose={()=>setAjuster(false)}/>;
 return <FeuilleSuivi titre="Rappels" detail="À faire" testID="f4-rappels" onClose={onClose}><View style={{gap:4}}>
  {soldes.map(e=><LienFiche key={e.id} label={'Justifier le solde de '+nom(e.compteId)} detail={'Écart à justifier : '+formatMontant(Math.abs(e.montant))} onPress={()=>setJustifier({compteId:e.compteId!,rapprochementId:e.rapprochementId!})}/>)}
  {emprunts.map(e=><View key={e.id} style={s.ligne}><Text style={u.texte}>À rendre : {formatMontant(e.reste)}</Text><Text style={u.meta}>{e.libelle}{e.date?' · '+formaterDate(e.date):''}</Text></View>)}
  {manque?<LienFiche label={'Il manquera '+formatMontant(manque.montant)+' le '+formaterDate(manque.date)} detail="Voir comment rattraper" onPress={()=>setAjuster(true)}/>:null}
  {perso.map(p=><LienFiche key={p.id} label={p.texte} detail="Mon rappel · toucher quand c’est fait" onPress={()=>useAppStore.setState(e=>({rappelsPerso:(e.rappelsPerso||[]).filter(x=>x.id!==p.id)}))}/>)}
  {total?null:<Text style={u.meta}>Rien à faire.</Text>}
  <Champ label="Nouveau rappel" value={texte} onChange={setTexte} placeholder="Appeler Paul vendredi" onSubmit={ajouter}/>
 </View></FeuilleSuivi>;
}
const s=StyleSheet.create({
 ligne:{paddingVertical:10},pastille:{position:'absolute',top:-6,right:-8,minWidth:16,height:16,borderRadius:8,paddingHorizontal:3,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center'},nombre:{fontSize:10,lineHeight:13,fontWeight:'700',color:Colors.canvas},
});
