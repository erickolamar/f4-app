/** Revenus, épargne et investissements : le principe de la maquette de consultation.
 * Plusieurs fréquences = plusieurs lignes F4 reliées par `serie` : le Plan et le Suivi les calculent comme d’habitude. */
import TotalRubrique from '../TotalRubrique';
import ZoneSaisie from '../ZoneSaisie';
import React,{useEffect,useState} from 'react';
import {KeyboardAvoidingView,Modal,Platform,ScrollView,Switch,Text,TextInput,TouchableOpacity,View} from 'react-native';
import LignesCoffre from '../LignesCoffre';
import {mentionCoffre} from '../../domain/coffrePlan';
import {useAppStore,type EntreeFinanciere,type EpargneReguliere,type Investissement} from '../../store/useAppStore';
import {Colors} from '../../constants/theme';
import {jourISO,dateLocale} from '../../programmes/finance';
import DateProgramme from '../../programmes/DateProgramme';
import {entreeApplicable} from '../../domain/versionsFinancieres';
import {montantEpargneReguliereJour,montantInvestissementJour} from '../../domain/diagnostic';
import {lirePhrase} from '../../domain/phraseDepense';
import * as P from '../../domain/parametrageDepense';
import {montantLisible as f,montantPetit} from '../../domain/montants';
import {IconeCategorie} from '../Icone';
import CompteSelecteur from '../CompteSelecteur';
import EnteteRubrique,{type Etape} from './EnteteRubrique';
import {Bouton,Entier,Lien,Montant,Puce,Puces,st,or,encre,doux} from './champs';
import {DeuxDates,Texte} from './Editeurs';

export type TypeRythmes='entree'|'epargne'|'investissement';
type Cle='entrees'|'epargnesRegulieres'|'investissements';
type Rythme='Hebdomadaire'|'Mensuel'|'Trimestriel'|'Annuel'|'Ponctuel'|'N/A';
type Ligne={id?:string;montant:number;rythme:string;jour:number;date:string};
type Poste={cle:string;libelle:string;categorie?:string;groupe?:string;commentaire?:string;compteDefaut?:string;debut?:string;fin?:string;lignes:Ligne[];certain:boolean;cotisation:boolean;retour:number;retourDate?:string;retourSur:boolean;fige?:string};
type Brut=any;

const CONFIG={
 entree:{cle:'entrees' as Cle,titre:'Mes revenus et entrées',champ:'Écrire une entrée',ex:'Ex. : salaire 250000 le 25 mois',rythmes:[['Mensuel','Chaque mois'],['Ponctuel','Une fois'],['N/A','Sans date']] as [Rythme,string][]},
 epargne:{cle:'epargnesRegulieres' as Cle,titre:'Mon épargne',champ:'Écrire une mise de côté',ex:'Ex. : épargne 5000 chaque vendredi',rythmes:[['Hebdomadaire','Chaque semaine'],['Mensuel','Chaque mois'],['Trimestriel','Trimestre'],['Annuel','Année']] as [Rythme,string][]},
 investissement:{cle:'investissements' as Cle,titre:'Mes investissements',champ:'Écrire un placement',ex:'Ex. : tontine 10000 chaque mois le 5',rythmes:[['Hebdomadaire','Chaque semaine'],['Mensuel','Chaque mois'],['Trimestriel','Trimestre'],['Annuel','Année']] as [Rythme,string][]},
};
const JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const jourSemaine=(d:string)=>new Date(d+'T12:00:00').getDay();
/** Première date, à partir de `depart`, qui tombe ce jour de la semaine ou ce quantième. */
function prochaine(depart:string,test:(d:string)=>boolean){let d=depart;for(let n=0;n<400&&!test(d);n++)d=P.plusJours(d,1);return d;}
const auJour=(depart:string,jour:number)=>prochaine(depart,d=>Number(d.slice(8))===jour);

const lireLigne=(type:TypeRythmes,x:Brut,aujourdhui:string):Ligne=>{
 const rythme=type==='entree'?x.periode:x.frequence==='Ponctuel'&&!x.dateDebut?'N/A':x.frequence;
 const date=(type==='entree'?x.dateSpecifique||x.dateDebut:x.dateDebut)?.slice(0,10)||aujourdhui;
 return{id:x.id,montant:type==='investissement'?x.montantPeriodique:x.montant,rythme,jour:x.jourDuMois||Number(date.slice(8)),date};
};
const lirePoste=(type:TypeRythmes,groupe:Brut[],aujourdhui:string):Poste=>{const x=groupe[0],ret=groupe.find(y=>y.retourMontant)||x;return{
 cle:x.serie||x.id,libelle:x.libelle,categorie:x.categorie,groupe:x.groupe,commentaire:x.commentaire,compteDefaut:x.compteDefaut,
 debut:x.dateDebut?.slice(0,10),fin:x.dateFin?.slice(0,10),lignes:groupe.map(y=>lireLigne(type,y,aujourdhui)),
 certain:x.certain!==false,cotisation:x.type==='cotisation',retour:ret.retourMontant||0,retourDate:ret.retourDate?.slice(0,10),retourSur:ret.retourSur!==false,
 fige:type==='entree'&&x.origineProgramme?'Ce retour vient d’un projet : son montant est déjà suivi dans F4.':type==='investissement'&&(x.retourRecu||x.statut!=='actif')?'Ce placement est clos ou en attente : ouvrez la fiche complète.':undefined};};

/** La ligne telle que F4 l’enregistre. Une date de départ inchangée est conservée. */
function ecrireLigne(type:TypeRythmes,p:Poste,l:Ligne,i:number,avant:Ligne|undefined,debutAvant:string|undefined,aujourdhui:string,serie?:string):Brut{
 const commun={...(l.id?{id:l.id}:{}),libelle:p.libelle.trim(),categorie:p.categorie||undefined,groupe:p.groupe||undefined,commentaire:p.commentaire||undefined,serie,dateFin:p.fin};
 const depart=p.debut&&p.debut>aujourdhui?p.debut:aujourdhui;
 const inchangee=!!avant&&avant.rythme===l.rythme&&p.debut===debutAvant&&(l.rythme==='Mensuel'?avant.jour===l.jour:avant.date===l.date);
 if(type==='entree')return{...commun,montant:l.montant,periode:l.rythme,jourDuMois:l.rythme==='Mensuel'?l.jour:undefined,dateSpecifique:l.rythme==='Ponctuel'?l.date:undefined,dateDebut:p.debut,certain:p.certain,compteDefaut:p.compteDefaut};
 const date=inchangee?undefined:l.rythme==='Mensuel'?auJour(depart,l.jour):l.rythme==='Hebdomadaire'?prochaine(depart,d=>jourSemaine(d)===jourSemaine(l.date)):l.date;
 const jour=l.rythme==='Mensuel'?l.jour:Number(l.date.slice(8));
 if(type==='epargne')return{...commun,montant:l.montant,frequence:l.rythme,...(date?{dateDebut:date,jourDuMois:l.rythme==='Hebdomadaire'?undefined:jour}:{})};
 const retour=p.cotisation&&i===0&&p.retour>0;
 return{...commun,montantPeriodique:l.montant,frequence:l.rythme,...(date?{dateDebut:date}:{}),type:p.cotisation?'cotisation':'epargne_programmee',retourMontant:retour?p.retour:undefined,retourDate:retour?p.retourDate:undefined,retourSur:retour?p.retourSur:undefined,...(l.id?{}:{statut:'actif'})};
}
/** Ce que la ligne représente entre deux dates, avec les mêmes règles que le Plan. */
function occurrences(type:TypeRythmes,x:Brut,debut:string,fin:string){
 let total=0,nombre=0;
 for(let d=debut,n=0;d<=fin&&n<1100;d=P.plusJours(d,1),n++){
  const v=type==='entree'?(entreeApplicable(x as EntreeFinanciere,d)?x.montant:0):type==='epargne'?montantEpargneReguliereJour(x as EpargneReguliere,dateLocale(d)):montantInvestissementJour({statut:'actif',...x} as Investissement,dateLocale(d));
  if(v>0){total+=v;nombre++;}
 }
 return{total,nombre};
}
const texteLigne=(l:Ligne,aujourdhui:string)=>{const m=f(l.montant);
 if(l.rythme==='Mensuel')return m+' le '+(l.jour===1?'1er':l.jour)+' de chaque mois';
 if(l.rythme==='Hebdomadaire')return m+' chaque '+JOURS[jourSemaine(l.date)];
 if(l.rythme==='Trimestriel')return m+' tous les 3 mois ('+P.dateCourte(l.date,aujourdhui)+')';
 if(l.rythme==='Annuel')return m+' chaque année ('+P.dateCourte(l.date,aujourdhui)+')';
 if(l.rythme==='Ponctuel')return m+' le '+P.dateCourte(l.date,aujourdhui);
 if(l.rythme==='N/A')return m+', sans date';
 return m+' · '+l.rythme;
};
const erreurDe=(type:TypeRythmes,p:Poste,aujourdhui:string)=>!p.libelle.trim()?'Il faut un libellé.':p.lignes.some(l=>!l.montant)?'Une fréquence n’a pas de montant.':p.lignes.some(l=>l.rythme==='Mensuel'&&(l.jour<1||l.jour>31))?'Précisez le jour du mois.':p.fin&&p.fin<(p.debut||aujourdhui)?'La fin est avant le début.':type==='investissement'&&p.cotisation&&p.retour>0&&!p.retourDate?'Précisez la date du retour.':type==='investissement'&&p.cotisation&&p.retour>0&&p.lignes.length>1?'Une cotisation avec retour n’a qu’un seul rythme. Retirez l’autre fréquence.':'';

/** Lit une phrase courte et propose les lignes à créer. */
function comprendre(type:TypeRythmes,texte:string,aujourdhui:string):{poste?:Poste;erreur?:string}{
 const trimestre=/\s*(par|chaque|tous les)\s+(trimestre|3 mois|trois mois)/i,an=/\s*(par an\b|chaque année|tous les ans|annuel(le)?(ment)?)/i;
 const t=trimestre.test(texte),a=an.test(texte);
 const r=lirePhrase(texte.replace(trimestre,'').replace(an,''),aujourdhui);
 const montant=r.montant??r.lignes[0]?.m;
 if(!r.nom)return{erreur:'Il me faut au moins un nom.'};
 if(!montant)return{erreur:'Quel montant ?'};
 if(r.erreur)return{erreur:r.erreur};
 const date=r.date||r.dates?.[0]||r.debut||undefined,jour=r.q||Number((date||aujourdhui).slice(8));
 const ligne=(rythme:Rythme,d=date||aujourdhui,j=jour):Ligne=>({montant,rythme,jour:j,date:d});
 let lignes:Ligne[];
 if(type==='entree'){
  if(t||a||r.freq&&r.freq!=='mois')return{erreur:'Une entrée est mensuelle, à une date précise ou sans date.'};
  lignes=[r.freq==='mois'||r.q||!date?ligne('Mensuel'):ligne('Ponctuel')];
 }else if(t)lignes=[ligne('Trimestriel')];
 else if(a||r.annuel)lignes=[ligne('Annuel')];
 else if(r.freq==='semaine'||r.freq==='jours'&&r.jours&&r.jours.length<=3){
  const jours:number[]=r.jours?.length?r.jours:[jourSemaine(date||aujourdhui)];
  lignes=jours.map(j=>ligne('Hebdomadaire',prochaine(aujourdhui,d=>jourSemaine(d)===j)));
 }else if(r.freq==='mois'||!r.freq)lignes=[ligne('Mensuel')];
 else return{erreur:'Choisissez chaque semaine, chaque mois, chaque trimestre ou chaque année.'};
 return{poste:{cle:'',libelle:r.nom,categorie:r.categorie||r.nom.split(' ')[0],lignes,certain:true,cotisation:type==='investissement'&&/tontine|cotisation/i.test(texte),retour:0,retourSur:true}};
}

export default function RubriqueRythmes({type,etape,onRetour,onAncienne,onRetourRecu,tete,pied}:{type:TypeRythmes;etape?:Etape;onRetour?:()=>void;onAncienne:(x:Brut)=>void;onRetourRecu?:(id:string)=>void;tete?:React.ReactNode;pied?:React.ReactNode}){
 const s=useAppStore(),aujourdhui=jourISO(),C=CONFIG[type];
 const [texte,setTexte]=useState(''),[choix,setChoix]=useState<'position'|'periode'|'date'>(),[depuis,setDepuis]=useState<string>(),[message,setMessage]=useState(''),[fermee,setFermee]=useState(false),[hauteur,setHauteur]=useState(170);
 const [finPeriode,setFinPeriode]=useState(P.plusJours(aujourdhui,31)),[ouverte,setOuverte]=useState<string>();
 const haut=s.preferencesSaisie?.positionZone==='haut';
 // La révision confirmée, le message d’attente n’a plus lieu d’être.
 useEffect(()=>setMessage(m=>m.includes('confirmez')?'':m),[s[C.cle]]);
 const bruts=(s[C.cle] as Brut[]).filter(x=>!x.dejaRecue);
 const groupes=new Map<string,Brut[]>();for(const x of bruts){const k=x.serie||x.id;groupes.set(k,[...(groupes.get(k)||[]),x]);}
 const postes=[...groupes.values()].map(g=>({brut:g,p:lirePoste(type,g,aujourdhui)})).reverse();
 const totaux=[['Semaine',P.plusJours(aujourdhui,6)],['Mois',P.plusJours(aujourdhui,29)],['Année',P.plusJours(aujourdhui,364)],['Période',finPeriode]].map(([nom,fin])=>[nom,bruts.reduce((n,x)=>n+occurrences(type,x,aujourdhui,fin).total,0)] as const);
 const lecture=texte.trim()?comprendre(type,texte,aujourdhui):undefined;
 const ajouter=()=>{if(!lecture)return;if(!lecture.poste){setMessage(lecture.erreur||'');return;}
  const p={...lecture.poste,debut:depuis&&depuis>aujourdhui?depuis:undefined},serie=p.lignes.length>1?'serie-'+Date.now().toString(36):undefined;
  try{const avant=useAppStore.getState();avant.ecrireSerie(C.cle,{ajouts:p.lignes.map((l,i)=>ecrireLigne(type,p,l,i,undefined,undefined,aujourdhui,serie))});
   setTexte('');setDepuis(undefined);setMessage(useAppStore.getState()!==avant?'✓ Ajouté : '+p.libelle+'. Écrivez la suite.':p.libelle+' : confirmez la révision du plan pour l’ajouter.');
  }catch(e){setMessage((e as Error).message);}};
 const choisi=postes.find(x=>x.p.cle===ouverte);
 const zone=fermee?null:<View testID="f4-zone-rythme" onLayout={e=>setHauteur(e.nativeEvent.layout.height)} style={{position:'absolute',left:8,right:8,...(haut?{top:8}:{bottom:8}),backgroundColor:'#0b2233',borderWidth:1,borderColor:'#f1c77766',borderRadius:18,padding:10}}>
   <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start',paddingHorizontal:8,paddingBottom:6,borderBottomWidth:1,borderColor:'#f1c77733'}}>{totaux.map(([nom,total])=><TouchableOpacity key={nom} disabled={nom!=='Période'} accessibilityRole={nom==='Période'?'button':undefined} onPress={()=>setChoix(choix==='periode'?undefined:'periode')}><Text style={{color:doux,fontSize:14,lineHeight:19,height:19}}>{nom}{nom==='Période'?' ▾':''}</Text><TotalRubrique identite={nom} valeur={total} entree={type!=='investissement'} style={{color:or,fontSize:19,lineHeight:26,fontWeight:'700'}}/></TouchableOpacity>)}</View>
   {choix==='periode'?<DateProgramme label="Fin de la période" value={finPeriode} minISO={aujourdhui} onChange={setFinPeriode}/>:null}
   <View style={[st.rang,{alignItems:'center'}]}><Puce texte={depuis&&depuis!==aujourdhui?'Dès le '+P.dateCourte(depuis,aujourdhui):'Aujourd’hui'} actif={!!depuis&&depuis!==aujourdhui} label="Date de début" onPress={()=>setChoix(choix==='date'?undefined:'date')}/><View style={{flex:1}}/><Puce texte="⋯" label="Position de la zone de saisie" onPress={()=>setChoix(choix==='position'?undefined:'position')}/><Puce texte="✕" label="Fermer la saisie" onPress={()=>setFermee(true)}/></View>
   {choix==='date'?<DateProgramme label="Début" value={depuis||aujourdhui} minISO={aujourdhui} onChange={d=>{setDepuis(d);setChoix(undefined);}}/>:null}
   {choix==='position'?<View><Text style={st.note}>Zone de saisie flottante. Ce choix vaut pour toutes les zones de saisie de ce type.</Text><View style={st.rang}><Puce texte="Au-dessus" actif={haut} onPress={()=>{s.setPreferencesSaisie({positionZone:'haut'});setChoix(undefined);}}/><Puce texte="En dessous" actif={!haut} onPress={()=>{s.setPreferencesSaisie({positionZone:'bas'});setChoix(undefined);}}/></View></View>:null}
   <ZoneSaisie zoneId="consultation" cadre={{marginTop:8}} halo={!!etape} accessibilityLabel={C.champ} value={texte} onChangeText={t=>{setTexte(t);setMessage('');}} onSubmitEditing={ajouter} placeholder={C.ex.replace(/^Ex\. : /,'')} compris={!!lecture?.poste} etoile={type==='entree'}/>
   <Text accessibilityLiveRegion="polite" style={st.note}>{message||(lecture?lecture.poste?lecture.poste.libelle+' · '+lecture.poste.lignes.map(l=>texteLigne(l,aujourdhui)).join(' et '):lecture.erreur:C.ex)}</Text>
  </View>;
 return <View style={{flex:1,backgroundColor:Colors.canvas}}>
  <EnteteRubrique titre={C.titre} etape={etape} onRetour={onRetour}/>
  <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}>
   <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:12,paddingTop:haut&&!fermee?hauteur+20:12,paddingBottom:!haut&&!fermee?hauteur+20:90}}>
    {tete}
    {postes.length?postes.map(({p})=><TouchableOpacity key={p.cle} accessibilityRole="button" accessibilityLabel={'Consulter '+p.libelle} onPress={()=>setOuverte(p.cle)} style={{flexDirection:'row',alignItems:'center',gap:10,padding:12,borderRadius:14,borderWidth:1,borderColor:'#f1c77726',backgroundColor:Colors.card,marginBottom:8}}>
      <IconeCategorie categorie={p.categorie||p.libelle}/><View style={{flex:1,minWidth:0}}><Text style={{color:encre,fontSize:16,fontWeight:'700'}}>{p.libelle}</Text><Text style={st.note}>{p.lignes.map(l=>texteLigne(l,aujourdhui)).join(' et ')}{type==='entree'&&!p.certain?' · incertaine':''}{type==='investissement'?' · '+(p.cotisation?'cotisation':'épargne programmée'):''}{type==='investissement'&&mentionCoffre(s.comptabilite,'investissement',p.cle,p.lignes[0].montant)?' · '+mentionCoffre(s.comptabilite,'investissement',p.cle,p.lignes[0].montant):''}</Text></View><Text style={{color:or,fontSize:15,fontWeight:'700'}}>{f(p.lignes[0].montant)} FCFA ›</Text></TouchableOpacity>):<Text style={[st.note,{textAlign:'center',padding:24}]}>Rien pour l’instant.</Text>}
    {type==='investissement'?<LignesCoffre type="investissement"/>:null}
    {pied}
   </ScrollView>
   {zone}
   {fermee?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Ouvrir la saisie" onPress={()=>setFermee(false)} style={{position:'absolute',right:16,bottom:16,width:54,height:54,borderRadius:27,backgroundColor:or,alignItems:'center',justifyContent:'center'}}><Text style={{color:'#03121f',fontSize:28}}>+</Text></TouchableOpacity>:null}
  </KeyboardAvoidingView>
  {choisi?<Modal transparent animationType="slide" onRequestClose={()=>setOuverte(undefined)}><View style={{flex:1,backgroundColor:'#000a',justifyContent:'flex-end'}}><View style={{maxHeight:'92%',width:'100%',maxWidth:560,alignSelf:'center',backgroundColor:'#0b2233',borderTopLeftRadius:24,borderTopRightRadius:24,borderTopWidth:2,borderColor:or}}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,paddingBottom:28}}>
     <Fiche key={choisi.p.cle} type={type} bruts={choisi.brut} aujourdhui={aujourdhui} onFermer={()=>setOuverte(undefined)} onAncienne={x=>{setOuverte(undefined);onAncienne(x);}} onRetourRecu={onRetourRecu?id=>{setOuverte(undefined);onRetourRecu(id);}:undefined}/>
    </ScrollView></View></View></Modal>:null}
 </View>;
}

type Section='montant'|'genre'|'retour'|'certitude'|'vie'|'nom'|'avance';
const TITRES:Record<Section,string>={montant:'Montant et fréquences',genre:'Type',retour:'Retour attendu',certitude:'Certitude',vie:'Début ou fin',nom:'Nom et groupe',avance:'Compte, commentaire'};
const M=({children,onPress}:{children:React.ReactNode;onPress:()=>void})=><Text accessibilityRole="button" onPress={onPress} style={{textDecorationLine:'underline',textDecorationStyle:'dotted',textDecorationColor:or}}>{children}</Text>;

function Fiche({type,bruts,aujourdhui,onFermer,onAncienne,onRetourRecu}:{type:TypeRythmes;bruts:Brut[];aujourdhui:string;onFermer:()=>void;onAncienne:(x:Brut)=>void;onRetourRecu?:(id:string)=>void}){
 const s=useAppStore(),C=CONFIG[type],initial=lirePoste(type,bruts,aujourdhui);
 const [br,setBr]=useState<Poste>(initial),[propre,setPropre]=useState(true),[vue,setVue]=useState<'resume'|'reglages'|'fin'>('resume'),[section,setSection]=useState<Section>();
 const [mini,setMini]=useState<{section:Section;avant:Poste;propre:boolean}>(),[erreur,setErreur]=useState(''),[supprime,setSupprime]=useState(false);
 const [sim,setSim]=useState<'semaine'|'mois'|'annee'|'periode'>('mois'),[du,setDu]=useState(aujourdhui),[au,setAu]=useState(P.plusJours(aujourdhui,30));
 const changer=(x:Poste)=>{setBr(x);setPropre(false);setErreur('');};
 const serie=(x:Poste)=>bruts[0].serie||(x.lignes.length>1?'serie-'+bruts[0].id:undefined);
 const versEcritures=(x:Poste)=>x.lignes.map((l,i)=>ecrireLigne(type,x,l,i,initial.lignes.find(a=>a.id===l.id),initial.debut,aujourdhui,serie(x)));
 const enregistrer=(x:Poste)=>{try{const toutes=versEcritures(x);s.ecrireSerie(C.cle,{modifications:toutes.filter(y=>y.id).map(y=>{const b=bruts.find(b=>b.id===y.id) as any,z=y as any;return b?.planning&&(z.frequence!==b.frequence||z.dateDebut&&z.dateDebut!==b.dateDebut)?{...y,planning:undefined}:y;}),ajouts:toutes.filter(y=>!y.id),retraits:bruts.filter(b=>!x.lignes.some(l=>l.id===b.id)).map(b=>b.id)});return true;}catch(e){setErreur((e as Error).message);return false;}};
 const ouvrirMini=(section:Section)=>{if(br.fige){setErreur(br.fige);return;}setMini({section,avant:br,propre});setErreur('');};
 const annulerMini=()=>{setBr(mini!.avant);setPropre(mini!.propre);setMini(undefined);setErreur('');};
 const validerMini=()=>{if(mini!.propre&&!enregistrer(br))return;setPropre(mini!.propre);setMini(undefined);if(mini!.propre)onFermer();};
 const retour=()=>{if(mini)return annulerMini();if(vue==='reglages'&&section)return setSection(undefined);if(vue==='reglages')return setVue('resume');if(vue==='fin')return setVue('reglages');onFermer();};
 const supprimer=()=>{if(!supprime)return setSupprime(true);try{s.ecrireSerie(C.cle,{retraits:bruts.map(b=>b.id)});onFermer();}catch(e){setErreur((e as Error).message);}};
 const poser=(i:number,l:Partial<Ligne>)=>changer({...br,lignes:br.lignes.map((x,n)=>n===i?{...x,...l}:x)});
 const manque=erreurDe(type,br,aujourdhui);

 const editeur=(x:Section)=>{
  if(x==='montant')return <View>{br.lignes.map((l,i)=><View key={l.id||'n'+i} style={{borderBottomWidth:1,borderColor:'#f1c77733',paddingBottom:8,marginBottom:4}}>
     <Montant label={br.lignes.length>1?'Montant '+(i+1):'Montant'} valeur={l.montant} onChange={montant=>poser(i,{montant})}/>
     <Puces valeur={l.rythme} choix={C.rythmes as [string,string][]} onChange={rythme=>poser(i,{rythme})}/>
     {l.rythme==='Mensuel'?<Entier label="Jour du mois" valeur={l.jour} onChange={jour=>poser(i,{jour})}/>:null}
     {l.rythme==='Hebdomadaire'?<Puces valeur={String(jourSemaine(l.date))} choix={[1,2,3,4,5,6,0].map(j=>[String(j),JOURS[j].slice(0,3)])} onChange={j=>poser(i,{date:prochaine(aujourdhui,d=>jourSemaine(d)===Number(j))})}/>:null}
     {l.rythme==='Ponctuel'||l.rythme==='Trimestriel'||l.rythme==='Annuel'?<DateProgramme label={l.rythme==='Ponctuel'?'Date':'Prochain versement'} value={l.date<aujourdhui?aujourdhui:l.date} minISO={aujourdhui} onChange={date=>poser(i,{date,jour:Number(date.slice(8))})}/>:null}
     {br.lignes.length>1?<Lien texte="Retirer" label={'Retirer la fréquence '+(i+1)} onPress={()=>changer({...br,lignes:br.lignes.filter((_,n)=>n!==i)})}/>:null}
    </View>)}
    {br.lignes.every(l=>l.rythme!=='Ponctuel'&&l.rythme!=='N/A')?<Lien texte="+ Ajouter une fréquence" onPress={()=>changer({...br,lignes:[...br.lignes,{montant:0,rythme:'Mensuel',jour:Number(aujourdhui.slice(8)),date:aujourdhui}]})}/>:null}</View>;
  if(x==='genre')return <Puces valeur={br.cotisation?'cotisation':'epargne'} choix={[['cotisation','Cotisation avec retour'],['epargne','Épargne programmée']]} onChange={v=>changer({...br,cotisation:v==='cotisation'})}/>;
  if(x==='retour')return br.cotisation?<View><Montant label="Montant du retour" valeur={br.retour} onChange={retour=>changer({...br,retour,retourDate:br.retourDate||P.plusJours(aujourdhui,365)})}/><DateProgramme label="Date du retour" value={br.retourDate||P.plusJours(aujourdhui,365)} minISO={aujourdhui} onChange={retourDate=>changer({...br,retourDate})}/>
    <View style={st.ligne}><Text style={st.texte}>Retour garanti</Text><Switch accessibilityLabel="Retour garanti" value={br.retourSur} onValueChange={retourSur=>changer({...br,retourSur})}/></View></View>:<Text style={st.note}>Le retour concerne les cotisations.</Text>;
  if(x==='certitude')return <Puces valeur={br.certain?'oui':'non'} choix={[['oui','Entrée certaine'],['non','Entrée incertaine']]} onChange={v=>changer({...br,certain:v==='oui'})}/>;
  if(x==='vie')return <View>{br.debut?<><DateProgramme label="Début" value={br.debut} onChange={debut=>changer({...br,debut})}/>{type==='entree'?<Lien texte="Retirer le début" onPress={()=>changer({...br,debut:undefined})}/>:null}</>:<Lien texte="+ Début" onPress={()=>changer({...br,debut:aujourdhui})}/>}
    {br.fin?<><DateProgramme label="Fin" value={br.fin} minISO={aujourdhui} onChange={fin=>changer({...br,fin})}/><Lien texte="Retirer la fin" onPress={()=>changer({...br,fin:undefined})}/></>:<Lien texte="+ Fin" onPress={()=>changer({...br,fin:P.plusJours(br.debut&&br.debut>aujourdhui?br.debut:aujourdhui,365)})}/>}</View>;
  if(x==='nom')return <View><Texte label="Libellé" valeur={br.libelle} onChange={libelle=>changer({...br,libelle})}/><Texte label="Catégorie" valeur={br.categorie||''} onChange={categorie=>changer({...br,categorie})}/><Texte label="Groupe (facultatif)" valeur={br.groupe||''} onChange={groupe=>changer({...br,groupe})}/></View>;
  return <View>{type==='entree'?<CompteSelecteur usage="defaut" value={br.compteDefaut} onChange={compteDefaut=>changer({...br,compteDefaut})}/>:null}<Texte label="Commentaire" valeur={br.commentaire||''} onChange={commentaire=>changer({...br,commentaire})}/></View>;
 };

 const categorie=br.categorie&&br.categorie.toLowerCase()!==br.libelle.split(' ')[0].toLowerCase()?br.categorie:'';
 const resume=<View><View style={{borderWidth:1,borderColor:'#f1c77759',borderRadius:14,padding:12}}>
   <Text style={st.texte}><M onPress={()=>ouvrirMini('nom')}><Text style={{color:or,fontWeight:'700'}}>{br.libelle}</Text></M> : {br.lignes.map((l,i)=><Text key={i}>{i?' et ':''}<M onPress={()=>ouvrirMini('montant')}>{texteLigne(l,aujourdhui)}</M></Text>)}{br.fin?<Text>, <M onPress={()=>ouvrirMini('vie')}>jusqu’au {P.dateCourte(br.fin,aujourdhui)}</M></Text>:null}.
    {type==='investissement'?<Text> <M onPress={()=>ouvrirMini('genre')}>{br.cotisation?'Cotisation avec retour':'Épargne programmée'}</M>.</Text>:null}
    {type==='entree'&&!br.certain?<Text> <M onPress={()=>ouvrirMini('certitude')}>Entrée incertaine</M>.</Text>:null}</Text>
   {categorie||br.groupe?<Text style={[st.texte,{marginTop:6}]}><M onPress={()=>ouvrirMini('nom')}>{[categorie?'Catégorie '+categorie:'',br.groupe?'groupe '+br.groupe:''].filter(Boolean).join(', ')}</M>.</Text>:null}
   {type==='investissement'&&br.cotisation&&br.retour?<Text accessibilityRole="button" onPress={()=>ouvrirMini('retour')} style={[st.texte,{marginTop:6}]}><Text style={{color:or,fontWeight:'700'}}>– Retour attendu : </Text>{f(br.retour)}{br.retourDate?' le '+P.dateCourte(br.retourDate,aujourdhui):''}{br.retourSur?', garanti':''}</Text>:null}
   {br.commentaire?<Text accessibilityRole="button" onPress={()=>ouvrirMini('avance')} style={[st.texte,{marginTop:6}]}><Text style={{color:or}}>– Commentaire : </Text>{br.commentaire}</Text>:null}
  </View><Text style={st.note}>Touchez un élément pour le modifier.</Text></View>;

 const simulation=()=>{
  const d=new Date(aujourdhui+'T12:00:00'),lundi=P.plusJours(aujourdhui,(8-d.getDay())%7||7),iso=(a:number,m:number,j:number)=>new Date(Date.UTC(a,m,j)).toISOString().slice(0,10),a=d.getFullYear(),m=d.getMonth();
  const [debut,fin,titre]=sim==='semaine'?[lundi,P.plusJours(lundi,6),'semaine du '+P.dateCourte(lundi,aujourdhui)]:sim==='mois'?[iso(a,m+1,1),iso(a,m+2,0),'mois prochain']:sim==='annee'?[iso(a+1,0,1),iso(a+1,11,31),'année '+(a+1)]:[du,au,'période choisie'];
  const lignes=versEcritures(br).map((x,i)=>({...bruts.find(b=>b.id===br.lignes[i].id),...x})).map(x=>occurrences(type,x,debut,fin));
  const total=lignes.reduce((n,x)=>n+x.total,0),nombre=lignes.reduce((n,x)=>n+x.nombre,0);
  return <View><Text style={st.titre}>Simulation</Text><Puces valeur={sim} choix={[['semaine','Semaine'],['mois','Mois'],['annee','Année'],['periode','Période']]} onChange={setSim}/>
   {sim==='periode'?<DeuxDates du={du} au={au} onDu={setDu} onAu={setAu}/>:null}
   {fin>=debut?<><View style={st.ligne}><Text style={st.note}>{titre}</Text><Text testID="f4-simulation-total" style={{color:or,fontSize:26,fontWeight:'700'}}>{f(total)}</Text></View>{nombre?<View style={st.ligne}><Text style={[st.note,{flex:1}]}>{type==='entree'?'Nombre d’entrées':'Nombre de versements'}</Text><Text style={st.texte}>{nombre}</Text></View>:null}</>:<Text style={st.note}>La fin est avant le début.</Text>}</View>;
 };

 const sections:Section[]=[...(type==='investissement'?['genre' as const]:[]),'montant',...(type==='investissement'&&br.cotisation&&(br.retour||section==='retour')?['retour' as const]:[]),...(type==='entree'?['certitude' as const]:[]),...(br.fin||section==='vie'?['vie' as const]:[]),'nom',...(br.commentaire||br.compteDefaut||section==='avance'?['avance' as const]:[])];
 const valeur:Record<Section,string>={montant:br.lignes.map(l=>texteLigne(l,aujourdhui)).join(' · '),genre:br.cotisation?'Cotisation avec retour':'Épargne programmée',retour:br.retour?f(br.retour):'',certitude:br.certain?'Certaine':'Incertaine',vie:br.fin?'jusqu’au '+P.dateCourte(br.fin,aujourdhui):'',nom:[categorie,br.groupe].filter(Boolean).join(' · '),avance:br.commentaire?'commentaire':''};
 const aEncaisser=type==='investissement'&&onRetourRecu?bruts.find(b=>b.type==='cotisation'&&b.statut==='actif'&&!b.retourRecu&&b.retourMontant):undefined;
 return <View>
  <Lien texte="‹ Retour" label="Retour" onPress={retour}/>
  <View style={[st.ligne,{marginTop:0,marginBottom:10}]}><IconeCategorie categorie={br.categorie||br.libelle}/><View style={{flex:1,minWidth:0}}><Text style={{color:encre,fontSize:20,fontWeight:'700'}}>{mini?TITRES[mini.section]:br.libelle}</Text>{mini?<Text style={st.note}>{br.libelle}</Text>:null}</View><TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer" onPress={onFermer} style={{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'}}><Text style={{color:or,fontSize:20}}>✕</Text></TouchableOpacity></View>
  {mini?<>{editeur(mini.section)}<Bouton texte="Valider" inactif={!!manque} onPress={validerMini}/>{manque?<Text style={[st.note,{color:'#ff8095'}]}>{manque}</Text>:null}</>:
   vue==='resume'?<>{resume}{br.fige?<Text style={st.note}>{br.fige}</Text>:propre?<Bouton texte="Modifier" onPress={()=>setVue('reglages')}/>:<><Bouton texte="Voir la simulation et valider" onPress={()=>setVue('fin')}/><Lien texte="Modifier" onPress={()=>setVue('reglages')}/></>}
     <View style={[st.rang,{gap:18,marginTop:10}]}>{aEncaisser?<Lien texte="Encaisser le retour" onPress={()=>onRetourRecu!(aEncaisser.id)}/>:null}{type!=='epargne'?<Lien texte="Fiche complète" onPress={()=>onAncienne(bruts[0])}/>:null}{br.fige&&type==='entree'?null:<Lien texte={supprime?'Confirmer la suppression':'Supprimer'} onPress={supprimer}/>}</View></>:
   vue==='reglages'?<><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{sections.map(x=><View key={x} style={{width:section===x?'100%':'48%',flexGrow:1}}><TouchableOpacity accessibilityRole="button" accessibilityLabel={TITRES[x]} accessibilityState={{expanded:section===x}} onPress={()=>setSection(section===x?undefined:x)} style={{borderWidth:1,borderColor:section===x?or:'#f1c77733',borderRadius:14,padding:12}}><Text style={{color:or,fontSize:14,fontWeight:'700'}}>{TITRES[x]}</Text>{valeur[x]?<Text style={[st.texte,{fontSize:13}]}>{valeur[x]}</Text>:null}</TouchableOpacity>{section===x?editeur(x):null}</View>)}</View>
     <View style={st.rang}>{type==='investissement'&&br.cotisation&&!sections.includes('retour')?<Lien texte="+ Retour attendu" onPress={()=>setSection('retour')}/>:null}{!sections.includes('vie')&&br.lignes.every(l=>l.rythme!=='Ponctuel'&&l.rythme!=='N/A')?<Lien texte="+ Début ou fin" onPress={()=>setSection('vie')}/>:null}{!sections.includes('avance')?<Lien texte={type==='entree'?'+ Compte, commentaire':'+ Commentaire'} onPress={()=>setSection('avance')}/>:null}</View>
     <Bouton texte="Voir le résumé et la simulation" inactif={!!manque} onPress={()=>{setSection(undefined);setVue('fin');}}/>{manque?<Text style={[st.note,{color:'#ff8095'}]}>{manque}</Text>:null}</>:
   <><Text style={st.titre}>RÉSUMÉ AVANT DE VALIDER</Text>{resume}{simulation()}<Bouton texte="Valider" onPress={()=>{if(enregistrer(br))onFermer();}}/><Lien texte="Modifier encore" onPress={()=>setVue('reglages')}/></>}
  {erreur?<Text accessibilityRole="alert" style={[st.note,{color:'#ff8095'}]}>{erreur}</Text>:null}
 </View>;
}
