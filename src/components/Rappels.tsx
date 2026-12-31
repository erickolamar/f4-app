import React,{useState} from 'react';
import {Platform,StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useAppStore} from '../store/useAppStore';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {avanceLigne,coffresActifs} from '../domain/coffre';
import {dateProposee,rappelsPlan} from '../domain/rappels';
import {jourISO} from '../programmes/finance';
import APlanifier from './APlanifier';
import BilanEcheances from './BilanEcheances';
import useValidationFinanciere from './useValidationFinanciere';
import {rappelsEmprunts} from '../domain/rappelsEmprunts';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {Colors} from '../constants/theme';
import {Champ,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import FeuilleSuivi from './FeuilleSuivi';
import RapprochementUnique from './RapprochementUnique';
import {periodeEcart} from '../domain/periodeEcart';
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
 const regulariser=coffresActifs(s.comptabilite).flatMap(c=>(c.liste||[]).filter(l=>avanceLigne(l)>0).map(l=>({coffreId:c.id,coffre:c.nom,id:l.id,libelle:l.libelle,montant:avanceLigne(l)})));
 const plan=rappelsPlan(useAppStore.getState(),jourISO(),emprunts.map(e=>e.id));
 return {regulariser,plan,soldes,emprunts,manque,perso,nom,total:regulariser.length+soldes.length+emprunts.length+(manque?1:0)+perso.length+plan.length};
}
export default function BoutonRappels(){
 const {total}=useAFaire(),[ouvert,setOuvert]=useState(false);
 const icone=<View><Ionicons name="notifications-outline" size={21} color="#f6f5f1"/>{total?<View testID="f4-rappels-nombre" style={s.pastille}><Text style={s.nombre}>{total>9?'9+':total}</Text></View>:null}</View>;
 const label=total?'Rappels, '+total+' à faire':'Rappels';
 return <>{Platform.OS==='web'?<button type="button" onClick={()=>setOuvert(true)} aria-label={label}>{icone}</button>:<TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={()=>setOuvert(true)} style={{padding:10}}>{icone}</TouchableOpacity>}{ouvert?<FenetreRappels onClose={()=>setOuvert(false)}/>:null}</>;
}
function FenetreRappels({onClose}:{onClose:()=>void}){
 const {regulariser,plan,soldes,emprunts,manque,perso,nom,total}=useAFaire(),[texte,setTexte]=useState(''),[regler,setRegler]=useState(''),[erreur,setErreur]=useState(''),[completer,setCompleter]=useState(''),[justifier,setJustifier]=useState<{compteId:string;rapprochementId:string}>(),[ajuster,setAjuster]=useState(false),[fiche,setFiche]=useState('');
 const {proposer,confirmation}=useValidationFinanciere();
 const ajouter=()=>{const t=texte.trim();if(!t)return;useAppStore.setState(e=>({rappelsPerso:[...(e.rappelsPerso||[]),{id:'rappel-'+Date.now().toString(36),texte:t}]}));setTexte('');};
 if(justifier)return <RapprochementUnique compteInitial={justifier.compteId} rapprochementId={justifier.rapprochementId} onClose={()=>setJustifier(undefined)}/>;
 if(ajuster)return <StudioAjustement visible onClose={()=>setAjuster(false)}/>;
 if(completer)return <APlanifier direct={{cle:completer,onClose:()=>setCompleter('')}}/>;
 const ouverte=plan.find(e=>e.echeance&&e.echeance.cle===fiche)?.echeance;
 if(ouverte)return <BilanEcheances visible echeances={[ouverte]} initialCle={ouverte.cle} onClose={()=>setFiche('')}/>;
 const rembourser=(x:(typeof regulariser)[number],oui:boolean)=>{try{useAppStore.getState().executerCompte({id:'rappel-regul-'+Date.now().toString(36),type:'coffre_regulariser',coffreId:x.coffreId,ligneId:x.id,rembourser:oui});setRegler('');setErreur('');}catch(e){setErreur((e as Error).message);}};
 const propose=dateProposee(useAppStore.getState());
 const dater=(e:(typeof plan)[number])=>{const st=useAppStore.getState(),d=propose.date;try{
  if(e.echeance){proposer([{id:'rappel-report-'+Date.now().toString(36),type:'reporter_echeance',source:e.echeance.source,nouvelleDateISO:d,motif:'Reporté depuis les rappels'}]);setErreur('');return;}
  if(e.coffre)st.executerCompte({id:'rappel-date-'+Date.now().toString(36),type:'coffre_ligne_modifier',coffreId:e.coffre.coffreId,ligneId:e.coffre.ligneId,dateISO:d});
  else if(e.type==='besoin')st.updateBesoin(e.id,{datePrevue:d});
  else if(e.type==='engagement')st.updateEngagement(e.id,{datePrevueRemb:d});
  else if(e.type==='investissement')st.updateInvestissement(e.id,{dateDebut:d,statut:'actif'});
  else{const x=st.entrees.find(x=>x.id===e.id);if(x)st.updateEntree(x.id,{periode:'Ponctuel',dateSpecifique:d,receptions:x.receptions?.map(r=>({...r,occurrenceISO:d}))});}
  setErreur('');
 }catch(x){setErreur((x as Error).message);}};
 const titre=(t:string)=><Text accessibilityRole="header" style={s.groupe}>{t}</Text>;
 return <>{confirmation}<FeuilleSuivi titre="Rappels" detail="À faire" testID="f4-rappels" onClose={onClose}><View style={{gap:4}}>
  {erreur?<Text accessibilityRole="alert" style={s.erreur}>{erreur}</Text>:null}
  {regulariser.length?titre('À RÉGULARISER'):null}
  {regulariser.map(x=><View key={x.coffreId+x.id}><LienFiche label={x.libelle+' · '+formatMontant(x.montant)} detail={'Avancé par le courant · coffre « '+x.coffre+' »'} onPress={()=>{setRegler(regler===x.id?'':x.id);setErreur('');}}/>
   {regler===x.id?<View style={s.choix}><LienFiche label="Rembourser le compte courant" detail="Faites le transfert hors de F4, puis confirmez" onPress={()=>rembourser(x,true)}/><LienFiche label="Laisser payé par le courant" detail="Rien à rembourser, l’argent reste au coffre" onPress={()=>rembourser(x,false)}/></View>:null}</View>)}
  {emprunts.length+perso.length||manque?titre('PROGRAMMÉS'):null}
  {perso.map(p=><LienFiche key={p.id} label={p.texte} detail="Mon rappel · toucher quand c’est fait" onPress={()=>useAppStore.setState(e=>({rappelsPerso:(e.rappelsPerso||[]).filter(x=>x.id!==p.id)}))}/>)}
  {emprunts.map(e=><View key={e.id} style={s.ligne}><Text style={u.texte}>À rendre : {formatMontant(e.reste)}</Text><Text style={u.meta}>{e.libelle}{e.date?' · '+formaterDate(e.date):''}</Text></View>)}
  {manque?<LienFiche label={'Il manquera '+formatMontant(manque.montant)+' le '+formaterDate(manque.date)} detail="Voir comment rattraper" onPress={()=>setAjuster(true)}/>:null}
  {soldes.length?titre('À JUSTIFIER'):null}
  {soldes.map(e=>{const b=useAppStore.getState().comptabilite,r=b?.rapprochements?.find(r=>r.id===e.rapprochementId);return <LienFiche key={e.id} label={nom(e.compteId)+' · '+formatMontant(Math.abs(e.montant))} detail={r?periodeEcart(b,r):''} onPress={()=>setJustifier({compteId:e.compteId!,rapprochementId:e.rapprochementId!})}/>;})}
  {plan.length?titre('À PLANIFIER'):null}
  {plan.map(e=>{const manqueMontant=!e.montant,quoi=e.retard?'date passée le '+formaterDate(e.dateISO!):manqueMontant&&!e.dateISO?'sans date ni montant':manqueMontant?'sans montant':'sans date';
   return <View key={e.type+e.id} testID="f4-rappel-plan" style={s.ligne}><Text style={u.texte}>{e.libelle}{e.montant?' · '+formatMontant(e.montant):''}</Text><Text style={u.meta}>{quoi}{e.coffre?' · dans le coffre « '+e.coffre.nom+' »':''}{!manqueMontant&&propose.apresEntree?' · proposé après votre prochaine entrée':''}</Text>
    <View style={s.actions}>{manqueMontant?<TouchableOpacity accessibilityRole="button" accessibilityLabel={'Compléter '+e.libelle} onPress={()=>setCompleter(e.type+e.id)} style={s.action}><Text style={s.actionTexte}>Compléter</Text></TouchableOpacity>:<>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel={(e.retard?'Reporter ':'Dater ')+e.libelle} onPress={()=>dater(e)} style={s.action}><Text style={s.actionTexte}>{e.retard?'Reporter au ':'Le '}{formaterDate(propose.date)}</Text></TouchableOpacity>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Autre date pour '+e.libelle} onPress={()=>e.echeance?setFiche(e.echeance.cle):setCompleter(e.type+e.id)} style={s.action}><Text style={s.actionTexte}>Autre</Text></TouchableOpacity></>}</View></View>;})}
  {total?null:<Text style={u.meta}>Rien à faire.</Text>}
  <Champ label="Nouveau rappel" value={texte} onChange={setTexte} placeholder="Appeler Paul vendredi" onSubmit={ajouter}/>
 </View></FeuilleSuivi></>;
}
const s=StyleSheet.create({
 ligne:{paddingVertical:10},groupe:{color:Colors.accent,fontSize:12,fontWeight:'700',letterSpacing:1,marginTop:14},erreur:{color:Colors.danger,fontSize:13},choix:{paddingLeft:14,gap:4},
 actions:{flexDirection:'row',gap:8,marginTop:6},action:{minHeight:36,justifyContent:'center',paddingHorizontal:14,borderRadius:18,borderWidth:1,borderColor:Colors.border},actionTexte:{color:Colors.ink,fontSize:14,fontWeight:'600'},pastille:{position:'absolute',top:-6,right:-8,minWidth:16,height:16,borderRadius:8,paddingHorizontal:3,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center'},nombre:{fontSize:10,lineHeight:13,fontWeight:'700',color:Colors.canvas},
});
