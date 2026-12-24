import {Ionicons} from '@expo/vector-icons';
import {ListePoste,useListeSaisie,type VueListe} from '../ListePoste';
import {AccesListe} from '../ListeDepenses';
import {cleModele} from '../../domain/listesPostes';
import React,{useMemo,useState} from 'react';
import {KeyboardAvoidingView,Modal,Platform,ScrollView,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {useAppStore,type Charge} from '../../store/useAppStore';
import {Colors} from '../../constants/theme';
import {jourISO,programmePourSource} from '../../programmes/finance';
import {enumererEcheances} from '../../domain/echeances';
import DateProgramme from '../../programmes/DateProgramme';
import {IconeCategorie} from '../Icone';
import * as P from '../../domain/parametrageDepense';
import {classerPhrase,enregistrerClassement,type ChoixRangement} from '../../domain/rangement';
import ApercuRangement from './ApercuRangement';
import {montantLisible as f,montantPetit} from '../../domain/montants';
import FicheReglage from './FicheReglage';
import {Lien,Puce,st,or,encre,doux} from './champs';

const CATEGORIES=['Manger','Transport','Logement','Factures','Santé','Loisirs'];
export default function DepensesHabituelles({postes,onRetour,onAncienne,onProgramme}:{postes:Charge[];onRetour:()=>void;onAncienne:(c:Charge)=>void;onProgramme?:(c:Charge)=>void}){
 const s=useAppStore(),aujourdhui=jourISO(),[ouverte,setOuverte]=useState<string>(),[texte,setTexte]=useState(''),[categorie,setCategorie]=useState<string>(),[choix,setChoix]=useState<'categorie'|'position'|'periode'>(),[message,setMessage]=useState(''),[fermee,setFermee]=useState(false),[hauteur,setHauteur]=useState(190);
 const [finPeriode,setFinPeriode]=useState(P.plusJours(aujourdhui,31));
 const haut=s.preferencesSaisie?.positionZone==='haut';
 const charges=s.charges,charge=charges.find(c=>c.id===ouverte);
 const totaux=useMemo(()=>[['Semaine',P.plusJours(aujourdhui,6)],['Mois',P.plusJours(aujourdhui,29)],['Année',P.plusJours(aujourdhui,364)],['Période',finPeriode]].map(([nom,fin])=>[nom,enumererEcheances(s,aujourdhui,fin,aujourdhui).reduce((n,e)=>n+(e.source.type==='charge'?e.prevu:0),0)] as const),[charges,s.journal,s.programmes,aujourdhui,finPeriode]);
 const [rangement,setRangement]=useState<ChoixRangement>();
 const [detail,setDetail]=useState<{id:string;vue:VueListe}>();
 const autres=useMemo(()=>[P.plusJours(aujourdhui,6),P.plusJours(aujourdhui,29),P.plusJours(aujourdhui,364),finPeriode].map(fin=>enumererEcheances(s,aujourdhui,fin,aujourdhui).reduce((n,e)=>n+(e.source.type!=='charge'?e.reste:0),0)),[s.engagements,s.besoins,s.journal,s.programmes,aujourdhui,finPeriode]);
 const lecture=texte.trim()?classerPhrase(texte,aujourdhui,{categorie,choix:rangement}):undefined;
 const description=(c:Charge)=>{if(c.budget)return'Budget '+(c.budget.periode==='semaine'?'par semaine':c.budget.periode==='mois'?'par mois':'sur la période');if(c.echelonne)return(c.echeances?.length||0)+' paiement(s)';
  const l=P.rythme(c)==='autre'?[]:P.lignes(c,aujourdhui),regles=P.regles(c).filter(r=>P.regleEnCours(r,aujourdhui)),n=regles.filter(r=>r.type==='exception').length,m=regles.length-n;
  const base=l.length?l.map((x,i)=>{const t=P.texteLigne(c,x,aujourdhui);return l.length===1?t.slice(f(x.montant).length+1):t;}).join(' · '):c.periode;
  const extra=regles.length?' ('+[n?n+(n>1?' exceptions':' exception'):'',m?m+(m>1?' exclusions':' exclusion'):''].filter(Boolean).join(' et ')+')':'';
  return base.charAt(0).toUpperCase()+base.slice(1)+extra+(P.texteDuree(c,aujourdhui)?' · '+P.texteDuree(c,aujourdhui):'');};
 const ajouter=(montant?:number)=>{if(!lecture)return false;try{const c=montant&&lecture.charge?{...lecture,charge:{...lecture.charge,montant},echeances:lecture.echeances.map(e=>({...e,montant}))}:montant?{...lecture,echeances:lecture.echeances.map(e=>({...e,montant}))}:lecture;enregistrerClassement(c,s);const nom=c.nom,etat=useAppStore.getState(),applique=etat.charges!==charges||etat.engagements!==s.engagements||etat.besoins!==s.besoins;
   const lieu=lecture.rangement==='habitude'?'dans vos habitudes':lecture.rangement==='besoin'?'dans vos besoins':'dans vos engagements';
   setTexte('');setCategorie(undefined);setRangement(undefined);setChoix(undefined);setMessage(applique?'✓ '+nom+' ajouté '+lieu+'. Écrivez la suite.':nom+' : confirmez la révision du plan pour l’ajouter '+lieu+'.');return true;}catch(e){setMessage((e as Error).message);return false;}};
 const liste=useListeSaisie(lecture&&!lecture.erreur&&lecture.rangement!=='a_choisir'?lecture.nom:undefined,lecture?.charge?.montant??lecture?.echeances[0]?.montant??0,ajouter);
 const enregistrer=(c:Charge)=>{const effet=c.dateEffet&&c.dateEffet.slice(0,10)>aujourdhui?c.dateEffet:aujourdhui;try{const {id,...reste}=c;s.updateCharge(id,{...reste,dateEffet:effet});if(useAppStore.getState().charges===charges)setOuverte(undefined);return undefined;}catch(e){return(e as Error).message;}};
 const zone=fermee?null:<View testID="f4-zone-depense" onLayout={e=>setHauteur(e.nativeEvent.layout.height)} style={{position:'absolute',left:8,right:8,...(haut?{top:8}:{bottom:8}),backgroundColor:'#0b2233',borderWidth:1,borderColor:'#f1c77766',borderRadius:18,padding:10}}>
   <View style={{flexDirection:'row',justifyContent:'space-between'}}>{totaux.map(([nom,total])=><TouchableOpacity key={nom} disabled={nom!=='Période'} accessibilityRole={nom==='Période'?'button':undefined} onPress={()=>setChoix(choix==='periode'?undefined:'periode')}><Text style={{color:doux,fontSize:11,lineHeight:15}}>{nom}{nom==='Période'?' ▾':''}</Text><Text style={{color:encre,fontSize:13,fontWeight:'700'}}>{montantPetit(total)}</Text></TouchableOpacity>)}</View>
   {autres.some(n=>n>0)?<Text testID="f4-autres-totaux" style={{color:doux,fontSize:11,marginTop:4}}>+ engagements et besoins : {autres.map(montantPetit).join(' · ')}</Text>:null}
   {choix==='periode'?<DateProgramme label="Fin de la période" value={finPeriode} minISO={aujourdhui} onChange={setFinPeriode}/>:null}
   <View style={[st.rang,{alignItems:'center'}]}>{categorie?<Puce texte={categorie} actif onPress={()=>setChoix('categorie')}/>:null}<Puce texte="Catégorie ▾" onPress={()=>setChoix(choix==='categorie'?undefined:'categorie')}/><View style={{flex:1}}/><Puce texte="⋯" label="Position de la zone de saisie" onPress={()=>setChoix(choix==='position'?undefined:'position')}/><Puce texte="✕" label="Fermer la saisie" onPress={()=>setFermee(true)}/></View>
   {choix==='categorie'?<View style={st.rang}>{CATEGORIES.map(c=><Puce key={c} texte={c} actif={c===categorie} onPress={()=>{setCategorie(c===categorie?undefined:c);setChoix(undefined);}}/>)}</View>:null}
   {choix==='position'?<View><Text style={st.note}>Zone de saisie flottante. Ce choix vaut pour toutes les zones de saisie de ce type.</Text><View style={st.rang}><Puce texte="Au-dessus" actif={haut} onPress={()=>{s.setPreferencesSaisie({positionZone:'haut'});setChoix(undefined);}}/><Puce texte="En dessous" actif={!haut} onPress={()=>{s.setPreferencesSaisie({positionZone:'bas'});setChoix(undefined);}}/></View></View>:null}
   <View style={{flexDirection:'row',gap:8,marginTop:8}}><TextInput accessibilityLabel="Écrire une dépense habituelle" value={texte} onChangeText={t=>{setTexte(t);setMessage('');setRangement(undefined);}} onSubmitEditing={()=>ajouter()} blurOnSubmit={false} placeholder="Ex. : taxi 500 lun-ven" placeholderTextColor={doux} style={[st.champ,{flex:1,minWidth:0}]}/>{liste.icone}<TouchableOpacity accessibilityRole="button" accessibilityLabel="Ajouter" onPress={()=>ajouter()} onLongPress={()=>setChoix('position')} style={{minHeight:44,paddingHorizontal:14,borderRadius:12,backgroundColor:or,justifyContent:'center'}}><Text style={{color:'#03121f',fontWeight:'700'}}>Entrée</Text></TouchableOpacity></View>
   {lecture?<ApercuRangement classement={lecture} choix={rangement} onChoix={setRangement}/>:<Text accessibilityLiveRegion="polite" style={st.note}>{message||'Ex. : taxi 500 lun-ven · loyer 50 000 le 5 mois'}</Text>}
   {lecture&&message?<Text style={[st.note,{color:'#ff8095'}]}>{message}</Text>:null}
  </View>;
 return <View style={{flex:1}}>
  <View style={{flexDirection:'row',alignItems:'center',padding:16,gap:12}}><View style={{flex:1,minWidth:0}}><Text style={{color:doux,fontSize:12,letterSpacing:1}}>MES INFORMATIONS</Text><Text style={{color:encre,fontSize:22,lineHeight:29,fontWeight:'700'}}>Mes dépenses habituelles</Text></View><Lien texte="Retour" onPress={onRetour}/></View>
  <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}>
   <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:12,paddingTop:haut&&!fermee?hauteur+20:12,paddingBottom:!haut&&!fermee?hauteur+20:90}}>
    {postes.length?[...postes].reverse().map(c=><TouchableOpacity key={c.id} accessibilityRole="button" accessibilityLabel={'Régler '+c.libelle} onPress={()=>c.echelonne?onAncienne(c):setOuverte(c.id)} style={{flexDirection:'row',alignItems:'center',gap:10,padding:12,borderRadius:14,borderWidth:1,borderColor:'#f1c77726',backgroundColor:Colors.card,marginBottom:8}}>
      <IconeCategorie categorie={c.categorie||c.libelle}/>{s.listesModeles?.[cleModele(s.contexteMini?.id||'personnel',c.id)]?<Ionicons name="list" size={16} color={or}/>:<AccesListe cible={{posteId:c.id}}/>}<View style={{flex:1,minWidth:0}}><Text style={{color:encre,fontSize:16,fontWeight:'700'}}>{c.libelle}</Text><Text style={st.note}>{description(c)}</Text></View><Text style={{color:or,fontSize:15,fontWeight:'700'}}>{f(c.montant)} ›</Text></TouchableOpacity>):<Text style={[st.note,{textAlign:'center',padding:24}]}>Rien pour l’instant.</Text>}
   </ScrollView>
   {zone}
   {fermee?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Ouvrir la saisie" onPress={()=>setFermee(false)} style={{position:'absolute',right:16,bottom:16,width:54,height:54,borderRadius:27,backgroundColor:or,alignItems:'center',justifyContent:'center'}}><Text style={{color:'#03121f',fontSize:28}}>+</Text></TouchableOpacity>:null}
  </KeyboardAvoidingView>
  {liste.fenetre}
  {detail?<ListePoste sansBoutons type="charge" id={detail.id} fenetre={detail.vue} onFenetre={v=>{if(v)setDetail({id:detail.id,vue:v});else{setOuverte(detail.id);setDetail(undefined);}}} onMontant={montant=>{const c=useAppStore.getState().charges.find(x=>x.id===detail.id);if(c)enregistrer({...c,montant});}}/>:null}
  {charge?<Modal transparent animationType="slide" onRequestClose={()=>setOuverte(undefined)}><View style={{flex:1,backgroundColor:'#000a',justifyContent:'flex-end'}}><View style={{maxHeight:'92%',width:'100%',maxWidth:560,alignSelf:'center',backgroundColor:'#0b2233',borderTopLeftRadius:24,borderTopRightRadius:24,borderTopWidth:2,borderColor:or}}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,paddingBottom:28}}>
     <FicheReglage key={charge.id} liste={<ListePoste type="charge" id={charge.id} onFenetre={v=>{if(v){setDetail({id:charge.id,vue:v});setOuverte(undefined);}}}/>} charge={charge} aujourdhui={aujourdhui} onFermer={()=>setOuverte(undefined)} onEnregistrer={enregistrer} onAncienne={()=>{setOuverte(undefined);onAncienne(charge);}} onProgramme={onProgramme?()=>{setOuverte(undefined);onProgramme(charge);}:undefined} onSupprimer={programmePourSource(s.programmes,'charge',charge.id)?undefined:()=>{s.deleteCharge(charge.id);setOuverte(undefined);}}/>
    </ScrollView></View></View></Modal>:null}
 </View>;
}
