/** Dettes et engagements, besoins et projets : le principe de la maquette de consultation
 * (saisie flottante, résumé en texte, modification au toucher, simulation). */
import TotalRubrique from '../TotalRubrique';
import ZoneSaisie from '../ZoneSaisie';
import React,{useEffect,useState} from 'react';
import {KeyboardAvoidingView,Modal,Platform,ScrollView,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useAppStore,type Besoin,type Charge,type Engagement} from '../../store/useAppStore';
import {Colors} from '../../constants/theme';
import {jourISO,programmePourSource} from '../../programmes/finance';
import DateProgramme from '../../programmes/DateProgramme';
import {enumererEcheances} from '../../domain/echeances';
import {besoinsActifs,engagementsActifs} from '../../domain/consultationActualisee';
import {attendGroupe} from '../../domain/validationGroupe';
import {classerPhrase,enregistrerClassement} from '../../domain/rangement';
import {cleModele} from '../../domain/listesPostes';
import * as P from '../../domain/parametrageDepense';
import {montantLisible as f,montantPetit} from '../../domain/montants';
import useResultatsFinanciers from '../../hooks/useResultatsFinanciers';
import {ListePoste,useListeSaisie,type VueListe} from '../ListePoste';
import {AccesListe} from '../ListeDepenses';
import {IconeCategorie} from '../Icone';
import CompteSelecteur from '../CompteSelecteur';
import RestesEngagements from '../RestesEngagements';
import ValidationBesoins from '../ValidationBesoins';
import BesoinsPayes from '../BesoinsPayes';
import LignesCoffre from '../LignesCoffre';
import {mentionCoffre} from '../../domain/coffrePlan';
import EspaceExplication from '../EspaceExplication';
import ApercuRangement from './ApercuRangement';
import EnteteRubrique,{type Etape} from './EnteteRubrique';
import {Bouton,Lien,Montant,Puce,Puces,st,or,encre,doux} from './champs';
import {DeuxDates,Texte} from './Editeurs';

export type TypeSomme='engagement'|'besoin';
type Somme={id:string;libelle:string;montant:number;categorie?:string;groupe?:string;commentaire?:string;compteDefaut?:string;date?:string;echeances?:{id:string;date:string;montant:number;payee?:boolean}[]};

const TEXTES={
 engagement:{titre:'Mes dettes et engagements',place:'Ex. : Paul 20000 le 15 janvier',champ:'Écrire une dette'},
 besoin:{titre:'Mes besoins et projets',place:'Ex. : frigo 150000 le 15 janvier',champ:'Écrire un besoin'},
};
/** La saisie rapide reprend le premier mot du nom comme catégorie : on ne le répète pas dans le résumé. */
const categorieUtile=(x:Somme)=>x.categorie&&x.categorie.toLowerCase()!==x.libelle.split(' ')[0].toLowerCase()?x.categorie:'';
const lire=(type:TypeSomme,x:Engagement|Besoin):Somme=>{const e=x as Engagement&Besoin;return{id:e.id,libelle:e.libelle,montant:e.montant,categorie:e.categorie,groupe:e.groupe,commentaire:e.commentaire,compteDefaut:e.compteDefaut,
 date:type==='besoin'?e.datePrevue?.slice(0,10):e.datePrevueRemb?.slice(0,10),echeances:type==='engagement'&&e.echelonne?e.echeances||[]:undefined};};
const ecrire=(type:TypeSomme,x:Somme)=>{const commun={libelle:x.libelle.trim(),montant:x.montant,categorie:x.categorie||undefined,groupe:x.groupe||undefined,commentaire:x.commentaire||undefined,compteDefaut:x.compteDefaut};
 return type==='besoin'?{...commun,datePrevue:x.date}:{...commun,echelonne:!!x.echeances,echeances:x.echeances,datePrevueRemb:x.echeances?undefined:x.date};};
/** Les dates où la somme est attendue. */
const versements=(x:Somme)=>x.echeances?x.echeances.filter(e=>!e.payee):x.date?[{date:x.date,montant:x.montant}]:[];
const reste=(x:Somme)=>x.echeances?x.montant-x.echeances.reduce((n,e)=>n+e.montant,0):0;
const erreurDe=(x:Somme)=>!x.libelle.trim()?'Il faut un libellé.':!x.montant?'Il faut un montant.':x.echeances&&x.echeances.some(e=>!e.montant)?'Chaque paiement doit avoir un montant.':x.echeances&&reste(x)?'Les paiements doivent faire le montant total.':'';

export default function RubriqueSommes({type,etape,onRetour,onAncienne,onAncienneCharge,onProgramme,ponctuelles=[]}:{type:TypeSomme;etape?:Etape;onRetour?:()=>void;onAncienne:(x:Engagement|Besoin)=>void;onAncienneCharge?:(c:Charge)=>void;onProgramme?:(x:Engagement|Besoin)=>void;ponctuelles?:Charge[]}){
 const s=useAppStore(),resultat=useResultatsFinanciers(),aujourdhui=jourISO(),T=TEXTES[type],mini=!!s.contexteMini;
 const [texte,setTexte]=useState(''),[date,setDate]=useState<string>(),[choix,setChoix]=useState<'position'|'periode'|'date'>(),[message,setMessage]=useState(''),[fermee,setFermee]=useState(false),[hauteur,setHauteur]=useState(190);
 const [finPeriode,setFinPeriode]=useState(P.plusJours(aujourdhui,31)),[ouverte,setOuverte]=useState<string>(),[detail,setDetail]=useState<{id:string;vue:VueListe}>();
 const haut=s.preferencesSaisie?.positionZone==='haut';
 // La révision confirmée, le message d’attente n’a plus lieu d’être.
 useEffect(()=>setMessage(m=>m.includes('confirmez')?'':m),[s.engagements,s.besoins]);
 const actifs=(type==='besoin'?besoinsActifs(s,resultat):engagementsActifs(s,resultat)) as (Engagement|Besoin)[];
 const tous=(type==='besoin'?s.besoins:s.engagements) as (Engagement|Besoin)[];
 const totaux=[['Semaine',P.plusJours(aujourdhui,6)],['Mois',P.plusJours(aujourdhui,29)],['Année',P.plusJours(aujourdhui,364)],['Période',finPeriode]].map(([nom,fin])=>[nom,enumererEcheances(s,aujourdhui,fin,aujourdhui).reduce((n,e)=>n+(e.source.type===type?e.reste:0),0)] as const);
 const lecture=texte.trim()?classerPhrase(texte,aujourdhui,{choix:type,dateDefaut:date}):undefined;
 const ajouter=(montant?:number)=>{if(!lecture)return false;try{
   const c=montant?{...lecture,montant,echeances:lecture.echeances.map(e=>({...e,montant})),...(lecture.charge?{charge:{...lecture.charge,montant}}:{})}:lecture;
   const avant=useAppStore.getState();enregistrerClassement(c,avant,{gardeSansDate:!date});const applique=useAppStore.getState()!==avant;
   const lieu=c.rangement==='habitude'?'dans vos habitudes':c.rangement==='besoin'?'dans vos besoins':'dans vos engagements';
   setTexte('');setDate(undefined);setChoix(undefined);setMessage(applique?'✓ Ajouté '+lieu+' : '+c.nom+'. Écrivez la suite.':c.nom+' : confirmez la révision du plan pour l’ajouter '+lieu+'.');return true;
  }catch(e){setMessage((e as Error).message);return false;}};
 const liste=useListeSaisie(lecture&&!lecture.erreur&&lecture.rangement===type?lecture.nom:undefined,lecture?.echeances[0]?.montant??0,ajouter);
 const description=(x:Somme)=>x.echeances?x.echeances.length+' paiement(s)'+(versements(x)[0]?' · prochain le '+P.dateCourte([...versements(x)].sort((a,b)=>a.date<b.date?-1:1)[0].date,aujourdhui):''):x.date?(type==='besoin'?'Souhaité le ':'Avant le ')+P.dateCourte(x.date,aujourdhui):'Sans date';
 const charge=tous.find(x=>x.id===ouverte);
 const zone=fermee?null:<View testID="f4-zone-somme" onLayout={e=>setHauteur(e.nativeEvent.layout.height)} style={{position:'absolute',left:8,right:8,...(haut?{top:8}:{bottom:8}),backgroundColor:'#0b2233',borderWidth:1,borderColor:'#f1c77766',borderRadius:18,padding:10}}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start',paddingHorizontal:8,paddingBottom:6,borderBottomWidth:1,borderColor:'#f1c77733'}}>{totaux.map(([nom,total])=><TouchableOpacity key={nom} disabled={nom!=='Période'} accessibilityRole={nom==='Période'?'button':undefined} onPress={()=>setChoix(choix==='periode'?undefined:'periode')}><Text style={{color:doux,fontSize:14,lineHeight:19,height:19}}>{nom}{nom==='Période'?' ▾':''}</Text><TotalRubrique identite={nom} valeur={total} style={{color:or,fontSize:19,lineHeight:26,fontWeight:'700'}}/></TouchableOpacity>)}</View>
   {choix==='periode'?<DateProgramme label="Fin de la période" value={finPeriode} minISO={aujourdhui} onChange={setFinPeriode}/>:null}
   <View style={[st.rang,{alignItems:'center'}]}><Puce texte={date?P.dateCourte(date,aujourdhui):'Date'} actif={!!date} label="Date" onPress={()=>setChoix(choix==='date'?undefined:'date')}/><View style={{flex:1}}/><Puce texte="⋯" label="Position de la zone de saisie" onPress={()=>setChoix(choix==='position'?undefined:'position')}/><Puce texte="✕" label="Fermer la saisie" onPress={()=>setFermee(true)}/></View>
   {choix==='date'?<DateProgramme label="Date" value={date||aujourdhui} minISO={aujourdhui} onChange={d=>{setDate(d);setChoix(undefined);}}/>:null}
   {choix==='position'?<View><Text style={st.note}>Zone de saisie flottante. Ce choix vaut pour toutes les zones de saisie de ce type.</Text><View style={st.rang}><Puce texte="Au-dessus" actif={haut} onPress={()=>{s.setPreferencesSaisie({positionZone:'haut'});setChoix(undefined);}}/><Puce texte="En dessous" actif={!haut} onPress={()=>{s.setPreferencesSaisie({positionZone:'bas'});setChoix(undefined);}}/></View></View>:null}
   <ZoneSaisie zoneId="consultation" cadre={{marginTop:8}} halo={!!etape} accessibilityLabel={T.champ} value={texte} onChangeText={t=>{setTexte(t);setMessage('');}} onSubmitEditing={()=>ajouter()} placeholder={T.place.replace(/^Ex\. : /,'')} compris={!!lecture&&!lecture.erreur} onListe={()=>liste.ouvrir()||setMessage('Écrivez d’abord le nom et le montant, puis ouvrez la liste.')} libelleListe="Détailler en liste" testListe="f4-saisie-liste"/>
   {lecture?<ApercuRangement classement={lecture} choix={type} onChoix={()=>{}}/>:<Text accessibilityLiveRegion="polite" style={st.note}>{message}</Text>}
   {lecture&&message?<Text style={[st.note,{color:'#ff8095'}]}>{message}</Text>:null}
  </View>;
 const ligne={flexDirection:'row' as const,alignItems:'center' as const,gap:10,padding:12,borderRadius:14,borderWidth:1,borderColor:'#f1c77726',backgroundColor:Colors.card,marginBottom:8};
 return <View style={{flex:1,backgroundColor:Colors.canvas}}>
  <EnteteRubrique titre={T.titre} etape={etape} onRetour={onRetour}/>
  <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}>
   <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:12,paddingTop:haut&&!fermee?hauteur+20:12,paddingBottom:!haut&&!fermee?hauteur+20:90}}>
    {actifs.length||ponctuelles.length?[...actifs].reverse().map(x=>{const brut=lire(type,tous.find(y=>y.id===x.id)||x),attente=type==='besoin'&&attendGroupe(s,x.id);return <TouchableOpacity key={x.id} accessibilityRole="button" accessibilityLabel={'Consulter '+x.libelle} onPress={()=>setOuverte(x.id)} style={ligne}>
      <IconeCategorie categorie={x.categorie||x.libelle}/>{s.listesModeles?.[cleModele(s.contexteMini?.id||'personnel',x.id)]?<Ionicons name="list" size={16} color={or}/>:<AccesListe cible={{posteId:x.id}}/>}<View style={{flex:1,minWidth:0}}><Text style={{color:encre,fontSize:16,fontWeight:'700'}}>{x.libelle}</Text><Text style={st.note}>{attente?'En attente de validation':[description(brut),mentionCoffre(s.comptabilite,type,x.id,x.montant)].filter(Boolean).join(' · ')}</Text></View><Text style={{color:or,fontSize:15,fontWeight:'700'}}>{f(x.montant)} FCFA ›</Text></TouchableOpacity>;}):<Text style={[st.note,{textAlign:'center',padding:24}]}>Rien pour l’instant.</Text>}
    {ponctuelles.map(c=><TouchableOpacity key={c.id} accessibilityRole="button" accessibilityLabel={'Consulter '+c.libelle} onPress={()=>onAncienneCharge?.(c)} style={ligne}><IconeCategorie categorie={c.categorie||c.libelle}/><View style={{flex:1,minWidth:0}}><Text style={{color:encre,fontSize:16,fontWeight:'700'}}>{c.libelle}</Text><Text style={st.note}>Dépense ponctuelle prévue</Text></View><Text style={{color:or,fontSize:15,fontWeight:'700'}}>{f(c.montant)} FCFA ›</Text></TouchableOpacity>)}
    {type==='engagement'?<RestesEngagements echeances={resultat.plan.echeances}/>:null}
    {!mini&&!etape?<LignesCoffre type={type}/>:null}
    {type==='besoin'&&!mini&&!etape?<><ValidationBesoins/><BesoinsPayes/></>:null}
   </ScrollView>
   {zone}
   {fermee?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Ouvrir la saisie" onPress={()=>setFermee(false)} style={{position:'absolute',right:16,bottom:16,width:54,height:54,borderRadius:27,backgroundColor:or,alignItems:'center',justifyContent:'center'}}><Text style={{color:'#03121f',fontSize:28}}>+</Text></TouchableOpacity>:null}
  </KeyboardAvoidingView>
  {liste.fenetre}
  {detail?<ListePoste sansBoutons type={type} id={detail.id} fenetre={detail.vue} onFenetre={v=>{if(v)setDetail({id:detail.id,vue:v});else{setOuverte(detail.id);setDetail(undefined);}}}/>:null}
  {charge?<Modal transparent animationType="slide" onRequestClose={()=>setOuverte(undefined)}><View style={{flex:1,backgroundColor:'#000a',justifyContent:'flex-end'}}><View style={{maxHeight:'92%',width:'100%',maxWidth:560,alignSelf:'center',backgroundColor:'#0b2233',borderTopLeftRadius:24,borderTopRightRadius:24,borderTopWidth:2,borderColor:or}}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,paddingBottom:28}}>
     <FicheSomme key={charge.id} type={type} source={charge} aujourdhui={aujourdhui} onFermer={()=>setOuverte(undefined)} onAncienne={()=>{setOuverte(undefined);onAncienne(charge);}} onProgramme={onProgramme?()=>{setOuverte(undefined);onProgramme(charge);}:undefined}
      liste={<ListePoste type={type} id={charge.id} onFenetre={v=>{if(v){setDetail({id:charge.id,vue:v});setOuverte(undefined);}}}/>}/>
    </ScrollView></View></View></Modal>:null}
 </View>;
}

type Section='somme'|'dates'|'nom'|'compte';
const Ligne=({k,v}:{k:string;v:string})=><View style={st.ligne}><Text style={[st.note,{flex:1}]}>{k}</Text><Text style={st.texte}>{v}</Text></View>;
const M=({children,onPress}:{children:React.ReactNode;onPress:()=>void})=><Text accessibilityRole="button" onPress={onPress} style={{textDecorationLine:'underline',textDecorationStyle:'dotted',textDecorationColor:or}}>{children}</Text>;

function FicheSomme({type,source,aujourdhui,onFermer,onAncienne,onProgramme,liste}:{type:TypeSomme;source:Engagement|Besoin;aujourdhui:string;onFermer:()=>void;onAncienne:()=>void;onProgramme?:()=>void;liste:React.ReactNode}){
 const s=useAppStore(),resultat=useResultatsFinanciers(),initial=lire(type,source);
 const [br,setBr]=useState<Somme>(initial),[propre,setPropre]=useState(true),[vue,setVue]=useState<'resume'|'reglages'|'fin'>('resume'),[section,setSection]=useState<Section>();
 const [mini,setMini]=useState<{section:Section;avant:Somme;propre:boolean}>(),[erreur,setErreur]=useState(''),[supprime,setSupprime]=useState(false),[ajuster,setAjuster]=useState(false);
 const [sim,setSim]=useState<'semaine'|'mois'|'annee'|'periode'>('mois'),[du,setDu]=useState(aujourdhui),[au,setAu]=useState(P.plusJours(aujourdhui,30));
 /** Déjà en partie payé, ou en attente d’une réponse : le montant et les dates se règlent dans la fiche complète. */
 const restants=resultat.plan.echeances.filter(e=>e.source.type===type&&e.source.id===source.id);
 const attente=type==='besoin'&&attendGroupe(s,source.id);
 const paye=s.validations.some(v=>!v.annulePar&&!v.annulationDe&&v.montantReel>0&&v.typeSource===type&&v.chargeId===type+':'+source.id)||!!initial.echeances?.some(e=>e.payee)||restants.length>0&&restants.reduce((n,e)=>n+e.reste,0)!==initial.montant;
 const verrou=attente||paye;
 const lie=!!programmePourSource(s.programmes,type,source.id);
 const changer=(x:Somme)=>{setBr(x);setPropre(false);setErreur('');};
 const enregistrer=(x:Somme)=>{try{const patch=ecrire(type,x);if(type==='besoin')s.updateBesoin(x.id,patch as Partial<Besoin>);else s.updateEngagement(x.id,patch as Partial<Engagement>);return true;}catch(e){setErreur((e as Error).message);return false;}};
 const ouvrirMini=(section:Section)=>{if(attente){setErreur('Ce besoin attend une validation : il se modifie après la réponse.');return;}if(verrou&&(section==='somme'||section==='dates'))return onAncienne();setMini({section,avant:br,propre});setErreur('');};
 const annulerMini=()=>{setBr(mini!.avant);setPropre(mini!.propre);setMini(undefined);setErreur('');};
 const validerMini=()=>{if(mini!.propre&&!enregistrer(br))return;setPropre(mini!.propre);setMini(undefined);};
 const retour=()=>{if(mini)return annulerMini();if(vue==='reglages'&&section)return setSection(undefined);if(vue==='reglages')return setVue('resume');if(vue==='fin')return setVue('reglages');onFermer();};
 const supprimer=()=>{if(!supprime)return setSupprime(true);try{if(type==='besoin')s.deleteBesoin(source.id);else s.deleteEngagement(source.id);onFermer();}catch(e){setErreur((e as Error).message);}};
 const TITRES:Record<Section,string>={somme:'Montant',dates:type==='besoin'?'Date souhaitée':'Date ou paiements',nom:'Nom et groupe',compte:'Compte, commentaire'};

 const editeur=(section:Section)=>{
  if(section==='somme')return verrou?<Text style={st.note}>Une partie est déjà réglée : le montant se change dans la fiche complète.</Text>:<Montant label="Montant" valeur={br.montant} onChange={montant=>changer({...br,montant})}/>;
  if(section==='nom')return <View><Texte label="Libellé" valeur={br.libelle} onChange={libelle=>changer({...br,libelle})}/><Texte label="Catégorie" valeur={br.categorie||''} onChange={categorie=>changer({...br,categorie})}/><Texte label="Groupe (facultatif)" valeur={br.groupe||''} onChange={groupe=>changer({...br,groupe})}/></View>;
  if(section==='compte')return <View><CompteSelecteur usage="defaut" value={br.compteDefaut} onChange={compteDefaut=>changer({...br,compteDefaut})}/><Texte label="Commentaire" valeur={br.commentaire||''} onChange={commentaire=>changer({...br,commentaire})}/></View>;
  if(verrou)return <Text style={st.note}>Les dates se changent dans la fiche complète.</Text>;
  const unique=<><Puces valeur={br.date?'date':'sans'} choix={[['sans','Sans date'],['date',type==='besoin'?'À une date':'Date prévue']]} onChange={v=>changer({...br,date:v==='date'?br.date||P.plusJours(aujourdhui,30):undefined})}/>{br.date?<DateProgramme label={TITRES.dates} value={br.date} minISO={aujourdhui} onChange={date=>changer({...br,date})}/>:null}</>;
  if(type==='besoin')return <View>{unique}</View>;
  const e=br.echeances;
  return <View><Puces valeur={e?'plusieurs':'unique'} choix={[['unique','Paiement unique'],['plusieurs','Plusieurs paiements']]} onChange={v=>changer(v==='plusieurs'?{...br,echeances:br.echeances||[{id:'ech-'+Date.now().toString(36),date:br.date||P.plusJours(aujourdhui,30),montant:br.montant}]}:{...br,date:br.echeances?.[0]?.date||br.date,echeances:undefined})}/>
   {e?<>{e.map((x,i)=><View key={x.id} style={{borderBottomWidth:1,borderColor:'#f1c77733',paddingVertical:6}}><DateProgramme label={'Date du paiement '+(i+1)} value={x.date} minISO={aujourdhui} onChange={date=>changer({...br,echeances:e.map(y=>y.id===x.id?{...y,date}:y)})}/><Montant label={'Paiement '+(i+1)} valeur={x.montant} onChange={montant=>changer({...br,echeances:e.map(y=>y.id===x.id?{...y,montant}:y)})}/>{e.length>1?<Lien texte="Retirer" label={'Retirer le paiement '+(i+1)} onPress={()=>changer({...br,echeances:e.filter(y=>y.id!==x.id)})}/>:null}</View>)}
     <Lien texte="+ Ajouter un paiement" onPress={()=>changer({...br,echeances:[...e,{id:'ech-'+Date.now().toString(36),date:P.plusJours(e.length?e[e.length-1].date:aujourdhui,30),montant:Math.max(0,reste(br))}]})}/>
     <Text style={[st.note,reste(br)?{color:'#ff8095'}:null]}>{reste(br)>0?'Reste '+f(reste(br))+' à répartir.':reste(br)<0?'Vous dépassez de '+f(-reste(br))+'.':'Tout est réparti.'}</Text></>:unique}</View>;
 };

 const plusieurs=br.echeances;
 const resume=<View><View style={{borderWidth:1,borderColor:'#f1c77759',borderRadius:14,padding:12}}>
   <Text style={st.texte}><M onPress={()=>ouvrirMini('nom')}><Text style={{color:or,fontWeight:'700'}}>{br.libelle}</Text></M> : <M onPress={()=>ouvrirMini('somme')}>{f(br.montant)}</M>{type==='engagement'?' à payer':''}{plusieurs?<Text> <M onPress={()=>ouvrirMini('dates')}>en {plusieurs.length} fois</M></Text>:br.date?<Text>{type==='besoin'?', ':' '}<M onPress={()=>ouvrirMini('dates')}>{type==='besoin'?'souhaité pour le ':'avant le '}{P.dateCourte(br.date,aujourdhui)}</M></Text>:null}.</Text>
   {categorieUtile(br)||br.groupe?<Text style={[st.texte,{marginTop:6}]}><M onPress={()=>ouvrirMini('nom')}>{[categorieUtile(br)?'Catégorie '+br.categorie:'',br.groupe?'groupe '+br.groupe:''].filter(Boolean).join(', ')}</M>.</Text>:null}
   {plusieurs?.map(e=><Text key={e.id} accessibilityRole="button" onPress={()=>ouvrirMini('dates')} style={[st.texte,{marginTop:6}]}><Text style={{color:or,fontWeight:'700'}}>– {P.dateCourte(e.date,aujourdhui)} : </Text>{f(e.montant)}{e.payee?' (payé)':''}</Text>)}
   {br.compteDefaut?<Text accessibilityRole="button" onPress={()=>ouvrirMini('compte')} style={[st.texte,{marginTop:6}]}><Text style={{color:or}}>– Compte </Text>choisi</Text>:null}
   {br.commentaire?<Text accessibilityRole="button" onPress={()=>ouvrirMini('compte')} style={[st.texte,{marginTop:6}]}><Text style={{color:or}}>– Commentaire : </Text>{br.commentaire}</Text>:null}
  </View><Text style={st.note}>Touchez un élément pour le modifier.</Text></View>;

 const simulation=()=>{if(!versements(br).length)return null;
  const d=new Date(aujourdhui+'T12:00:00'),lundi=P.plusJours(aujourdhui,(8-d.getDay())%7||7),iso=(a:number,m:number,j:number)=>new Date(Date.UTC(a,m,j)).toISOString().slice(0,10),a=d.getFullYear(),m=d.getMonth();
  const [debut,fin,titre]=sim==='semaine'?[lundi,P.plusJours(lundi,6),'semaine du '+P.dateCourte(lundi,aujourdhui)]:sim==='mois'?[iso(a,m+1,1),iso(a,m+2,0),'mois prochain']:sim==='annee'?[iso(a+1,0,1),iso(a+1,11,31),'année '+(a+1)]:[du,au,'période choisie'];
  const l=versements(br).filter(e=>e.date>=debut&&e.date<=fin);
  return <View><Text style={st.titre}>Simulation</Text><Puces valeur={sim} choix={[['semaine','Semaine'],['mois','Mois'],['annee','Année'],['periode','Période']]} onChange={setSim}/>
   {sim==='periode'?<DeuxDates du={du} au={au} onDu={setDu} onAu={setAu}/>:null}
   {fin>=debut?<><View style={st.ligne}><Text style={st.note}>{titre}</Text><Text testID="f4-simulation-total" style={{color:or,fontSize:26,fontWeight:'700'}}>{f(l.reduce((n,e)=>n+e.montant,0))}</Text></View>{l.length?<Ligne k="Nombre de versements" v={String(l.length)}/>:null}</>:<Text style={st.note}>La fin est avant le début.</Text>}</View>;};

 const sections:Section[]=['somme','nom',...(br.date||br.echeances||section==='dates'?['dates' as const]:[]),...(br.compteDefaut||br.commentaire||section==='compte'?['compte' as const]:[])];
 const valeur:Record<Section,string>={somme:f(br.montant),nom:[categorieUtile(br),br.groupe].filter(Boolean).join(' · '),dates:br.echeances?br.echeances.length+' paiement(s)':br.date?P.dateCourte(br.date,aujourdhui):'',compte:br.commentaire?'commentaire':''};
 const manque=erreurDe(br);
 return <View>
  <Lien texte="‹ Retour" label="Retour" onPress={retour}/>
  <View style={[st.ligne,{marginTop:0,marginBottom:10}]}><IconeCategorie categorie={br.categorie||br.libelle}/><View style={{flex:1,minWidth:0}}><Text style={{color:encre,fontSize:20,fontWeight:'700'}}>{mini?TITRES[mini.section]:br.libelle}</Text>{mini?<Text style={st.note}>{br.libelle}</Text>:null}</View><TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer" onPress={onFermer} style={{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'}}><Text style={{color:or,fontSize:20}}>✕</Text></TouchableOpacity></View>
  {mini?<>{editeur(mini.section)}<Bouton texte="Valider" inactif={!!manque} onPress={validerMini}/>{manque?<Text style={[st.note,{color:'#ff8095'}]}>{manque}</Text>:null}</>:
   vue==='resume'?<>{resume}{liste}{attente?<Text style={st.note}>En attente de validation.</Text>:propre?<Bouton texte="Modifier" onPress={()=>setVue('reglages')}/>:<><Bouton texte="Voir la simulation et valider" onPress={()=>setVue('fin')}/><Lien texte="Modifier" onPress={()=>setVue('reglages')}/></>}
     <View style={[st.rang,{gap:18,marginTop:10}]}><Lien texte="Fiche complète (paiements, suivi)" onPress={onAncienne}/><Lien texte="Ajuster cette dépense" onPress={()=>setAjuster(true)}/>{onProgramme?<Lien texte={lie?'Ouvrir la Mini F4 liée':'Suivre comme Mini F4'} onPress={onProgramme}/>:null}{lie||attente?null:<Lien texte={supprime?'Confirmer la suppression':'Supprimer'} onPress={supprimer}/>}</View></>:
   vue==='reglages'?<><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{sections.map(x=><View key={x} style={{width:section===x?'100%':'48%',flexGrow:1}}><TouchableOpacity accessibilityRole="button" accessibilityLabel={TITRES[x]} accessibilityState={{expanded:section===x}} onPress={()=>setSection(section===x?undefined:x)} style={{borderWidth:1,borderColor:section===x?or:'#f1c77733',borderRadius:14,padding:12}}><Text style={{color:or,fontSize:14,fontWeight:'700'}}>{TITRES[x]}</Text>{valeur[x]?<Text style={[st.texte,{fontSize:13}]}>{valeur[x]}</Text>:null}</TouchableOpacity>{section===x?editeur(x):null}</View>)}</View>
     <View style={st.rang}>{!sections.includes('dates')?<Lien texte={type==='besoin'?'+ Date':'+ Date ou paiements'} onPress={()=>setSection('dates')}/>:null}{!sections.includes('compte')?<Lien texte="+ Compte, commentaire" onPress={()=>setSection('compte')}/>:null}</View>
     <Bouton texte="Voir le résumé et la simulation" inactif={!!manque} onPress={()=>{setSection(undefined);setVue('fin');}}/>{manque?<Text style={[st.note,{color:'#ff8095'}]}>{manque}</Text>:null}</>:
   <><Text style={st.titre}>RÉSUMÉ AVANT DE VALIDER</Text>{resume}{simulation()}<Bouton texte="Valider" onPress={()=>{if(enregistrer(br))onFermer();}}/><Lien texte="Modifier encore" onPress={()=>setVue('reglages')}/></>}
  {erreur?<Text accessibilityRole="alert" style={[st.note,{color:'#ff8095'}]}>{erreur}</Text>:null}
  {ajuster?<EspaceExplication mode="ajuster" cible={{type,id:source.id}} onClose={()=>setAjuster(false)}/>:null}
 </View>;
}
