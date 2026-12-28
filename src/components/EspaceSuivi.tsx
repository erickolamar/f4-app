import {AccesListe,type CibleListe} from './ListeDepenses';
import useTirage from './useTirage';
import React,{useEffect,useMemo,useState} from 'react';
import {ScrollView,StyleSheet,Text,TouchableOpacity,View,useWindowDimensions} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import {useAppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from '../domain/resultats';
import type {ActiviteF4} from '../domain/historiqueOperations';
import type {CibleAjustement} from '../domain/exploration';
import {fluxExplication} from '../domain/exploration';
import {chronologieProjection,titreJour} from '../domain/chronologie';
import {bornesSuivi,dansBornes,filtresSuivi,grouperParJour,operationsEffectuees,type BornesSuivi,type FiltreSuivi,type OngletSuivi} from '../domain/fenetreSuivi';
import {dateLocale} from '../programmes/finance';
import DateProgramme from '../programmes/DateProgramme';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {TouchableDepense} from './ActionsDepense';
import CalendrierSuivi from './CalendrierSuivi';
import CriteresSuivi from './CriteresSuivi';
import TotalEntete from './TotalEntete';
import {trouverListe,payeLigne,detailExecution,changementsRecents,avancementListe,type ListeDepense} from '../domain/listes';
import {GROSSES,criteresVides,nombreCriteres,filtrerSuivi,totalSuivi,unirDates,dansDates,moisDe,memesDates,nomDates,type Criteres,type LigneSuivi} from '../domain/filtresCriteres';
import EspaceExplication from './EspaceExplication';
import FeuilleSuivi from './FeuilleSuivi';
import HistoriqueOperations,{typesLabels} from './HistoriqueOperations';
import {signeMontant} from './ChronologieFinanciere';

const PAS=40;
const nommer=(l:{libelle:string;montant:number}[])=>{const t=l.map(x=>x.libelle+' '+signeMontant(x.montant).replace(/^\+ /,'').replace(/\s*FCFA$/,''));return t.length>3?t.slice(0,2).join(', ')+' et '+(t.length-2)+' autres':t.join(' · ');};
/** Ce qu’une validation de liste a fait ; à venir, ce qui a changé depuis la dernière. Les champs vides ne se montrent pas. */
function champsListe(l:ListeDepense|undefined,operationId?:string):Champ[]|undefined{
 if(!l?.pointage)return;
 const d=operationId?detailExecution(l,operationId):undefined,c=d||changementsRecents(l),reste=d?d.reste:undefined;
 const champs:Champ[]=[...(d?.effectue.length?[['Effectué',nommer(d.effectue)] as Champ]:[]),...(c.ajoutes.length?[['Ajouté',nommer(c.ajoutes)] as Champ]:[]),...(c.retires.length?[['Retiré',nommer(c.retires)] as Champ]:[]),...(reste!==undefined?[['Reste',reste?court(reste).replace(/^\+ /,''):'Tout est payé',true] as Champ]:!operationId&&avancementListe(l).paye?[['Reste',court(avancementListe(l).reste).replace(/^\+ /,''),true] as Champ]:[])];
 const corrige=d?.corrections[d.corrections.length-1];
 if(corrige)champs.push(['Corrigé','le '+new Date(corrige.dateHeure).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}),'discret']);
 return champs.length?champs:undefined;
}
const court=(n:number)=>signeMontant(n).replace(/\s*FCFA$/,'');
const sansPlus=(n:number)=>signeMontant(n).replace(/^\+ /,'');
type Ligne=LigneSuivi&{detail:string;solde?:number|null;cible?:CibleAjustement;cibleListe?:CibleListe;champs?:Champ[];enCours?:boolean;onPress:()=>void};
type Champ=[string,string,(boolean|'discret')?];
type Jour={dateISO:string;net:number;fin?:number;lignes:Ligne[]};
type Element={jour:Jour}|{mois:string;jours:Jour[]};

/** Historique et prévision côte à côte. Les fiches, soldes et statuts viennent des moteurs existants. */
export default function EspaceSuivi({r,onAnalyser}:{r:ResultatsFinanciers;onAnalyser:()=>void}){
 const store=useAppStore(),root=useAppStore.getState(),ctx=store.contexteMini?.id||'personnel',{width}=useWindowDimensions(),etroit=width<360;
 // La vue et ses filtres sont retrouvés à la prochaine ouverture, sur cet appareil.
 const cleVue='f4-suivi-vue|'+ctx;
 const [memoire]=useState(()=>{try{return JSON.parse(globalThis.localStorage?.getItem(cleVue)||'{}') as {onglet?:OngletSuivi;filtre?:FiltreSuivi;cal?:BornesSuivi[];periodes?:Record<OngletSuivi,BornesSuivi>;criteres?:Criteres}}catch{return {}}});
 const [onglet,setOnglet]=useState<OngletSuivi>(memoire.onglet==='prevision'?'prevision':'historique'),[filtre,setFiltre]=useState<FiltreSuivi>(filtresSuivi.some(f=>f[0]===memoire.filtre)?memoire.filtre!:'tous'),[cal,setCal]=useState<BornesSuivi[]|undefined>(Array.isArray(memoire.cal)&&memoire.cal.length?memoire.cal:undefined);
 const [periodes,setPeriodes]=useState<Record<OngletSuivi,BornesSuivi>>(memoire.periodes?.historique&&memoire.periodes.prevision?memoire.periodes:{historique:{debutISO:r.referenceISO.slice(0,8)+'01',finISO:r.referenceISO},prevision:{debutISO:r.referenceISO,finISO:r.finISO}});
 const [criteres,setCriteres]=useState<Criteres>(()=>({...criteresVides(),...memoire.criteres})),[limite,setLimite]=useState(PAS),[calendrier,setCalendrier]=useState(false),[filtrage,setFiltrage]=useState(false),[detail,setDetail]=useState(false);
 const tirage=useTirage();
 const [activite,setActivite]=useState<ActiviteF4>(),[fiche,setFiche]=useState<NonNullable<ListeDepense['source']>>(),[flux,setFlux]=useState<string>(),[tout,setTout]=useState<OngletSuivi>();
 useEffect(()=>{try{globalThis.localStorage?.setItem(cleVue,JSON.stringify({onglet,filtre,cal,periodes,criteres}))}catch{}},[cleVue,onglet,filtre,cal,periodes,criteres]);
 const passe=onglet==='historique',periode=periodes[onglet],bornes=cal?undefined:bornesSuivi(filtre,r.referenceISO,periode);
 const activites=useMemo(()=>operationsEffectuees(root,ctx,r.referenceISO),[root,ctx,r.referenceISO]);
 const projection=useMemo(()=>passe&&!calendrier?[]:chronologieProjection(fluxExplication(store,r),r.diagnostic.serie.map(j=>[j.iso,j.solde] as [string,number]),r.diagnostic.soldeInitial),[passe,calendrier,store,r]);
 // Une ligne liée compte pour ce que cette opération a payé ; à venir, pour ce qui reste.
 const liee=(cible:CibleListe,operationId?:string)=>{const l=trouverListe(root,ctx,cible);return{liste:!!l,listeTitre:l?.titre||undefined,liees:l?.lignes.flatMap(x=>{if(!x.lien||(!operationId&&l.creee))return[];const montant=operationId?x.versements.reduce((n,v)=>n+(v.operationId===operationId?v.montant:0),0):x.montant-payeLigne(x);return montant>0?[{libelle:x.lien.libelle,categorie:x.categorie,montant}]:[];})};};
 const lignesPassees=useMemo<Ligne[]>(()=>{
  const annulees=new Set([...root.validations.filter(v=>v.annulePar||v.annulationDe).map(v=>v.id),...root.suiviFinancier.encaissements.filter(e=>e.annulePar||e.annulationDe).map(e=>e.id),...root.programmes.operations.filter(o=>o.annulationDe).flatMap(o=>[o.id,o.annulationDe!])]);
  return activites.map(a=>{
   const meta=root.detailsOperations?.[ctx+'|'+(a.operationId||a.source?.id||a.entreeId||a.id)],categorie=meta?.categorie||a.categorie;
   const cibleListe=a.sens==='sortie'&&a.operationId?{operationId:a.operationId}:undefined,l=cibleListe?liee(cibleListe,a.operationId):undefined;
   return{onPress:()=>setActivite(a),cle:a.id,dateISO:a.dateISO,titre:categorie||a.libelle,nom:a.libelle,categorie,commentaire:meta?.commentaire,imprevu:a.type==='imprevu',horsDepense:['epargne','transfert','solde','perimetre'].includes(a.type||''),neutre:/^Annulation · /.test(a.libelle)||!!a.operationId&&annulees.has(a.operationId),correction:/^Correction/.test(a.libelle),
    detail:[categorie&&categorie.toLowerCase()!==a.libelle.toLowerCase()?a.libelle:'',a.type==='imprevu'?'Imprévu':typesLabels[a.type||'']||'',a.dejaRapprochee?'Déjà inclus dans le solde':a.destinationEpargne?'Reçu en épargne':''].filter(Boolean).join(' · '),montant:a.sens==='entree'?a.montant:-a.montant,valeur:a.effetSolde,solde:a.soldeApres,
    ...(cibleListe?(()=>{const li=trouverListe(root,ctx,cibleListe);return li?.pointage?{titre:li.titre,champs:champsListe(li,a.operationId),enCours:!!li.enCours?.includes(a.operationId!),...(li.source?{onPress:()=>setFiche(li.source!)}:{})}:{};})():{}),
    ...(cibleListe?{cibleListe,liste:l!.liste||!!meta?.details.length,listeTitre:l!.listeTitre,liees:l!.liste?l!.liees:meta?.details.flatMap(d=>d.lien?[{libelle:d.lien,categorie:d.categorie,montant:d.montant}]:[])}:{}),cible:a.sens==='sortie'?a.source:undefined};
  });
 },[activites,root,ctx]);
 const lignesPrevues=useMemo<Ligne[]>(()=>projection.flatMap(j=>j.lignes.map(f=>{
  const meta=f.source?root.detailsOperations?.[ctx+'|'+f.source.id]:undefined,cibleListe=f.sens==='sortie'&&f.source?{source:f.source as CibleListe['source']}:undefined,montant=f.sens==='entree'?f.montant:-f.montant;
  const li=cibleListe?trouverListe(root,ctx,cibleListe):undefined,pointee=li?.pointage&&li.source?li:undefined;
  return{champs:champsListe(pointee),cle:f.cle,dateISO:j.dateISO,titre:f.libelle,nom:f.libelle,categorie:meta?.categorie||f.categorie,commentaire:meta?.commentaire,detail:f.categorie!==f.libelle?f.categorie:'',montant,valeur:montant,solde:f.soldeApres,...(cibleListe?{cibleListe,...liee(cibleListe)}:{}),cible:f.sens==='sortie'?f.source:undefined,onPress:pointee?()=>setFiche(pointee.source!):()=>setFlux(f.cle)};
 })),[projection,root,ctx]);
 const toutes=passe?lignesPassees:lignesPrevues,dansVue=cal?toutes.filter(l=>dansDates(l.dateISO,cal)):bornes===null?[]:toutes.filter(l=>dansBornes(l.dateISO,bornes));
 const filtrees=filtrerSuivi(dansVue,criteres),actifs=nombreCriteres(criteres),top=criteres.rac.includes(GROSSES),total=totalSuivi(filtrees,criteres,onglet);
 const montrer=(n:number,signe:boolean)=>signe?court(n):court(Math.abs(n)).replace(/^\+ /,'');
 // Sans filtre de critères, le net du jour reste celui du plan et de l’historique.
 const jours:{dateISO:string;net:number;fin?:number;lignes:Ligne[]}[]=(top?filtrees.map(l=>[l.dateISO,[l]] as [string,Ligne[]]):grouperParJour(filtrees)).map(([dateISO,lignes])=>{const j=passe?undefined:projection.find(x=>x.dateISO===dateISO);return{dateISO,lignes,net:j&&!actifs?j.variation:lignes.reduce((n,l)=>n+l.valeur,0),fin:actifs?undefined:j?.soldeFinal};});
 // Repli : une journée reste ouverte 7 jours ; au 32e jour, les journées se regroupent par mois.
 // Sur une date ou une recherche choisie, rien n’est replié d’office.
 const [joursOuverts,setJoursOuverts]=useState<Record<string,boolean>>({}),[moisEtats,setMoisEtats]=useState<Record<string,'plie'|'ouvert'>>({});
 const cible=!!cal||!!actifs,ecart=(iso:string)=>Math.abs(Math.round((dateLocale(iso).getTime()-dateLocale(r.referenceISO).getTime())/864e5));
 const jourOuvert=(iso:string)=>top||!iso||(joursOuverts[onglet+iso]??(cible||ecart(iso)<7));
 const elements:Element[]=[];
 if(top)jours.forEach(j=>elements.push({jour:j}));else{const parMois=new Map<string,Jour[]>();for(const j of jours){const k=j.dateISO.slice(0,7);parMois.set(k,[...(parMois.get(k)||[]),j]);}
  for(const [mois,liste] of parMois){const etat=moisEtats[onglet+mois],groupes=etat==='plie'?liste:etat||cible?[]:liste.filter(j=>ecart(j.dateISO)>=31);
   liste.filter(j=>!groupes.includes(j)).forEach(j=>elements.push({jour:j}));
   if(groupes.length)elements.push({mois,jours:groupes});}}
 const basculerJour=(iso:string)=>setJoursOuverts(e=>({...e,[onglet+iso]:!jourOuvert(iso)}));
 const basculerMois=(mois:string)=>setMoisEtats(e=>{const replie=elements.some(x=>'mois' in x&&x.mois===mois)&&!elements.some(x=>'jour' in x&&x.jour.dateISO.startsWith(mois));return{...e,[onglet+mois]:replie?'ouvert':'plie'};});
 const toutDeplier=()=>{setJoursOuverts(e=>({...e,...Object.fromEntries(jours.map(j=>[onglet+j.dateISO,true]))}));setMoisEtats(e=>({...e,...Object.fromEntries(jours.map(j=>[onglet+j.dateISO.slice(0,7),'ouvert' as const]))}));};
 const toutReplier=()=>{setJoursOuverts(e=>({...e,...Object.fromEntries(jours.map(j=>[onglet+j.dateISO,false]))}));setMoisEtats({});setLimite(PAS);};
 const compte=(n:number)=>n+' opération'+(n>1?'s':'');
 const colonneDate=(iso:string,plie:boolean)=><View style={s.num}><TouchableOpacity testID={'f4-suivi-date-'+iso} accessibilityRole="button" accessibilityLabel={(memesDates(cal,{debutISO:iso,finISO:iso})?'Retirer le filtre du ':'Voir seulement le ')+formaterDate(iso)} accessibilityHint="Appui long pour replier ou déplier la journée" aria-pressed={memesDates(cal,{debutISO:iso,finISO:iso})} onPress={()=>choisirDates({debutISO:iso,finISO:iso})} onLongPress={()=>basculerJour(iso)} delayLongPress={450} style={[s.toucheJour,plie&&{minHeight:22}]}><Text style={[s.numero,plie&&s.numeroPlie]}>{dateLocale(iso).getDate()}</Text></TouchableOpacity><TouchableOpacity testID={'f4-suivi-mois-'+iso} accessibilityRole="button" accessibilityLabel={(memesDates(cal,moisDe(iso))?'Retirer le filtre de ':'Voir seulement ')+dateLocale(iso).toLocaleDateString('fr-FR',{month:'long',year:'numeric'})} accessibilityHint="Appui long pour replier ou déplier le mois" aria-pressed={memesDates(cal,moisDe(iso))} onPress={()=>choisirDates(moisDe(iso))} onLongPress={()=>basculerMois(iso.slice(0,7))} delayLongPress={450} hitSlop={{top:4,bottom:8,left:6,right:6}} style={s.toucheMois}><Text style={[s.moisCourt,plie&&s.moisPlie]}>{dateLocale(iso).toLocaleDateString('fr-FR',{month:'short'})}</Text></TouchableOpacity><View style={[s.fil,plie&&{marginTop:2}]}/></View>;
 const revenir=()=>{setLimite(PAS);};
 const changerOnglet=(o:OngletSuivi)=>{setOnglet(o);revenir();};
 const choisirFiltre=(f:FiltreSuivi)=>{setFiltre(f);setCal(undefined);revenir();};
 // Toucher un jour ou un mois le filtre ; toucher de nouveau le même retire le filtre.
 const choisirDates=(d:BornesSuivi)=>{setCal(c=>memesDates(c,d)?undefined:[d]);revenir();};
 const effacer=()=>{setCriteres(criteresVides());setCal(undefined);revenir();};
 const puces:{cle:string;label:string;retirer:()=>void}[]=[...(cal?[{cle:'dates',label:nomDates(cal),retirer:()=>setCal(undefined)}]:[]),
  ...(['types','rac','noms'] as const).flatMap(g=>criteres[g].map(v=>({cle:g+v,label:v,retirer:()=>setCriteres(k=>({...k,[g]:k[g].filter(x=>x!==v)}))}))),
  ...(criteres.q.trim()?[{cle:'q',label:'« '+criteres.q.trim()+' »',retirer:()=>setCriteres(k=>({...k,q:''}))}]:[])];
 const marge=etroit?14:20;
 // La rangée des périodes vient sur un tirage ; elle reste visible tant qu’elle filtre.
 const filtresVisibles=tirage.ouvert||filtre!=='tous'||!!cal||!!actifs;
 // La liste garde sa place derrière une fiche, mais n’est plus annoncée tant que celle-ci est ouverte.
 return <><View testID="f4-espace-suivi" aria-hidden={!!(fiche||activite||flux||tout||calendrier||filtrage||detail)} style={s.racine}>
  <View style={{paddingHorizontal:marge}}>
   <TotalEntete nom={total.nom} montant={montrer(total.montant,total.signe)||'0'} positif={total.positif} onPress={()=>setDetail(true)}/>
   <View style={[s.haut,{gap:etroit?14:24}]}>
    <View accessibilityRole="tablist" accessibilityLabel="Suivi" style={{flexDirection:'row',gap:etroit?14:24}}>{(['historique','prevision'] as const).map(o=><TouchableOpacity key={o} testID={'f4-suivi-onglet-'+o} accessibilityRole="tab" accessibilityLabel={o==='historique'?'Historique':'Prévision'} accessibilityState={{selected:onglet===o}} aria-selected={onglet===o} onPress={()=>changerOnglet(o)} style={[s.onglet,onglet===o&&s.ongletActif]}><Text style={[s.ongletTexte,etroit&&{fontSize:18},onglet===o&&{color:Colors.ink}]}>{o==='historique'?'Historique':'Prévision'}</Text></TouchableOpacity>)}</View>
    <View style={s.actions}>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ouvrir le calendrier" onPress={()=>setCalendrier(true)} style={s.rond}><Ionicons name="calendar-outline" size={23} color={Colors.inkSoft}/></TouchableOpacity>
     <TouchableOpacity accessibilityRole="button" accessibilityLabel="Analyser mon plan" onPress={onAnalyser} style={s.rond}><Svg width={25} height={25} viewBox="0 0 24 24" fill="none"><Path d="M18.5 10.5a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM16.3 16.3l5.2 5.2M7.2 13.5v-2M10.5 13.5V7.5M13.8 13.5V9.7" stroke={Colors.accent} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"/></Svg></TouchableOpacity>
    </View>
   </View>
   {filtresVisibles?<View testID="f4-suivi-filtres" style={s.barre}>{filtresSuivi.map(([f,label])=>{const actif=!cal&&filtre===f;return <TouchableOpacity key={f} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected:actif}} aria-pressed={actif} onPress={()=>choisirFiltre(f)} style={s.filtre}><Text numberOfLines={1} style={[s.filtreTexte,etroit&&{fontSize:12},actif&&{color:Colors.accent}]}>{label}</Text></TouchableOpacity>;})}<TouchableOpacity accessibilityRole="button" accessibilityLabel={actifs?'Filtrer, '+actifs+(actifs>1?' filtres actifs':' filtre actif'):'Filtrer'} onPress={()=>setFiltrage(true)} style={[s.rond,{marginRight:-12}]}><Ionicons name="search-outline" size={19} color={actifs?Colors.accent:Colors.inkMuted}/></TouchableOpacity></View>:null}
   {puces.length?<View testID="f4-suivi-actifs" style={s.actifs}>{puces.map(p=><TouchableOpacity key={p.cle} accessibilityRole="button" accessibilityLabel={'Retirer '+p.label} onPress={()=>{p.retirer();revenir();}} style={s.puce}><Text style={s.puceTexte}>{p.label.replace(' dépenses','')}</Text><Ionicons name="close" size={13} color={Colors.accentDark}/></TouchableOpacity>)}<TouchableOpacity accessibilityRole="button" accessibilityLabel="Tout effacer" onPress={effacer} style={s.toutEffacer}><Text style={s.toutEffacerTexte}>Tout effacer</Text></TouchableOpacity></View>:null}
   {!cal&&filtre==='periode'?<View><View style={s.dates}><View style={s.date}><DateProgramme label="Du" value={periode.debutISO} onChange={v=>setPeriodes(p=>({...p,[onglet]:{...p[onglet],debutISO:v}}))}/></View><View style={s.date}><DateProgramme label="Au" value={periode.finISO} onChange={v=>setPeriodes(p=>({...p,[onglet]:{...p[onglet],finISO:v}}))}/></View></View>{bornes===null?<Text accessibilityRole="alert" style={s.erreur}>La date de fin doit suivre la date de début.</Text>:null}</View>:null}
  </View>
  <View {...tirage.zone} style={{flex:1,minHeight:0}}><ScrollView key={onglet} onScroll={tirage.onScroll} scrollEventThrottle={16} testID="f4-suivi-liste" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:marge,paddingTop:6,paddingBottom:24}}>
   {elements.slice(0,limite).map(x=>{
    if('mois' in x){const d=dateLocale(x.mois+'-01'),nom=majuscule(d.toLocaleDateString('fr-FR',{month:'long'})),n=x.jours.reduce((t,j)=>t+j.lignes.length,0),net=x.jours.reduce((t,j)=>t+j.net,0);
     return <TouchableOpacity key={'mois-'+x.mois} testID={'f4-suivi-groupe-'+x.mois} accessibilityRole="button" accessibilityLabel={'Déplier '+nom+' '+d.getFullYear()+', '+compte(n)} onPress={()=>setMoisEtats(e=>({...e,[onglet+x.mois]:'ouvert'}))} onLongPress={()=>basculerMois(x.mois)} delayLongPress={450} style={s.groupeMois}><Text style={s.annee}>{d.getFullYear()}</Text><View style={s.titreJour}><Text numberOfLines={1} style={[s.jourNom,s.jourFixe,etroit&&s.jourEtroit]}>{nom}</Text><Text numberOfLines={1} style={s.compte}>{n} op.</Text></View><Text numberOfLines={1} style={[s.net,etroit&&s.netEtroit]}>{signeMontant(net)}</Text></TouchableOpacity>;}
    const j=x.jour,ouvert=jourOuvert(j.dateISO),cle=top?j.lignes[0].cle:j.dateISO;
    if(!ouvert)return <View key={cle} testID="f4-suivi-jour" style={[s.jour,s.plie]}>{colonneDate(j.dateISO,true)}<TouchableOpacity testID={'f4-suivi-plie-'+j.dateISO} accessibilityRole="button" accessibilityLabel={'Déplier le '+formaterDate(j.dateISO)+', '+compte(j.lignes.length)} onPress={()=>basculerJour(j.dateISO)} style={s.lignePliee}><View style={s.titreJour}><Text numberOfLines={1} style={[s.jourNom,s.jourFixe,etroit&&s.jourEtroit]}>{majuscule(titreJour(j.dateISO,r.referenceISO))}</Text><Text numberOfLines={1} style={s.compte}>{compte(j.lignes.length)}</Text></View><Text numberOfLines={1} style={[s.net,etroit&&s.netEtroit]}>{signeMontant(j.net)}</Text></TouchableOpacity></View>;
    return <View key={cle} testID="f4-suivi-jour" style={s.jour}>
    {j.dateISO?colonneDate(j.dateISO,false):<View style={s.num}/>}
    <View style={{flex:1,minWidth:0}}>
     <View {...({dataSet:{f4repere:'jour'}} as object)} style={s.ligne}><Text numberOfLines={1} style={[s.jourNom,etroit&&s.jourEtroit,{flexShrink:1}]}>{majuscule(titreJour(j.dateISO,r.referenceISO))}</Text><Text numberOfLines={1} style={[s.net,etroit&&s.netEtroit]}>{signeMontant(j.net)}</Text></View>
     {j.lignes.map(l=><TouchableDepense key={l.cle} cible={l.cible} operation={!l.cible&&l.montant<0?{libelle:l.nom,montant:-l.montant}:undefined} testID="f4-suivi-operation" accessibilityRole="button" accessibilityLabel={l.nom} onPress={l.onPress} style={[s.op,{flexDirection:'row',alignItems:'center'},l.enCours&&s.enCours]}>
      <View style={{flex:1,minWidth:0}}><View style={s.ligne}><Text numberOfLines={1} style={s.opNom}>{l.titre}</Text><Text style={[s.opMontant,l.montant>0&&{color:Colors.positive}]}>{court(l.montant)}</Text></View>
      <View style={s.ligne}><Text numberOfLines={1} style={[s.opDetail,{flexShrink:1}]}>{[top&&j.dateISO?formaterDate(j.dateISO):'',l.dans?'dans la liste '+l.dans:l.detail,l.commentaire].filter(Boolean).join(' · ')}</Text>{l.enCours?<><Text testID="f4-suivi-en-cours" numberOfLines={1} style={[s.marque,{marginLeft:6,flexShrink:0}]}>En cours</Text><View style={{flex:1}}/></>:null}{typeof l.solde==='number'&&!l.dans?<Text numberOfLines={1} style={[s.opDetail,{flexShrink:0},l.solde<0&&{color:Colors.negative,opacity:1}]}>Solde {court(l.solde).replace(/^\+ /,'')}</Text>:null}</View>
      {l.champs&&!l.dans?<View testID="f4-suivi-champs" style={s.champs}>{l.champs.map(([nom,valeur,fort])=><View key={nom} style={s.champ}><Text style={s.champNom}>{nom}</Text><Text numberOfLines={2} style={[s.champValeur,fort===true&&{color:Colors.accent},fort==='discret'&&{color:Colors.inkMuted}]}>{valeur}</Text></View>)}</View>:null}</View>{l.cibleListe?<AccesListe contexte={ctx} cible={l.cibleListe} style={{width:32,height:44,marginRight:-8}}/>:null}
     </TouchableDepense>)}
     {j.fin!==undefined?<View style={[s.ligne,s.fin]}><Text style={s.finTexte}>Solde fin de journée</Text><Text style={[s.finMontant,j.fin<0&&{color:Colors.negative}]}>{sansPlus(j.fin)}</Text></View>:null}
    </View>
   </View>;})}
   {!jours.length?<Text style={s.vide}>{bornes===null?'Corrigez la période pour voir les opérations.':actifs?'Aucune opération avec ces filtres.':cal?'Aucune opération à cette date.':passe?(activites.length?'Aucune opération à cette date.':'Vos opérations effectuées apparaîtront ici.'):projection.some(j=>j.lignes.length)?'Aucun mouvement prévu à cette date.':'Aucun mouvement prévu d’ici au '+formaterDate(r.finISO)+'.'}</Text>:null}
   {elements.length>limite?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Voir les dates suivantes" onPress={()=>setLimite(n=>n+PAS)} style={s.suite}><Text style={s.suiteTexte}>Voir les dates suivantes</Text></TouchableOpacity>:null}
   {!top&&jours.length>0?<View style={s.boutons}>{([['Tout déplier',toutDeplier],['Tout replier',toutReplier]] as const).map(([label,action])=><TouchableOpacity key={label} accessibilityRole="button" accessibilityLabel={label} onPress={action} style={s.bouton}><Text style={s.boutonTexte}>{label}</Text></TouchableOpacity>)}</View>:null}
   {!passe&&jours.length>0&&elements.length<=limite&&!bornes&&!cal&&!actifs?<Text style={s.horizon}>Prévision jusqu’au {formaterDate(r.finISO)}</Text>:null}
   <TouchableOpacity accessibilityRole="button" accessibilityLabel={passe?'Explorer tout l’historique':'Explorer toute la prévision'} onPress={()=>setTout(onglet)} style={s.suite}><Text style={s.explorer}>{passe?'Autres filtres et catégories':'Comprendre la prévision'} ›</Text></TouchableOpacity>
  </ScrollView></View>
 </View>
  {calendrier?<CalendrierSuivi r={r} futurInitial={!passe} initiales={cal} passees={lignesPassees} prevues={lignesPrevues} ecrire={court} onClose={()=>setCalendrier(false)} onChoisir={(d,futur)=>{setOnglet(futur?'prevision':'historique');setCal(d?unirDates(d):undefined);revenir();setCalendrier(false);}}/>:null}
  {filtrage?<CriteresSuivi initial={criteres} ici={dansVue} partout={toutes} onglet={onglet} ecrire={montrer} onClose={()=>setFiltrage(false)} onVoir={(k,toutesDates)=>{setCriteres(k);if(toutesDates){setFiltre('tous');setCal(undefined);}revenir();setFiltrage(false);}}/>:null}
  {detail?<FeuilleSuivi titre={total.nom} testID="f4-suivi-total-detail" onClose={()=>setDetail(false)}>{([[total.nom,montrer(total.montant,total.signe)||'0'],...(total.en&&total.so?[[passe?'Entrées':'À recevoir',court(total.en)],[passe?'Sorties':'À payer',court(-total.so)]]:[]),['Opérations',String(filtrees.length)]] as [string,string][]).map(([a,b],i)=><View key={i} style={s.resume}><Text style={s.resumeNom}>{a}</Text><Text style={s.resumeValeur}>{b}</Text></View>)}<Text style={s.horizon}>{filtrees.length?'Du '+formaterDate(filtrees.reduce((x,l)=>l.dateISO<x?l.dateISO:x,filtrees[0].dateISO))+' au '+formaterDate(filtrees.reduce((x,l)=>l.dateISO>x?l.dateISO:x,filtrees[0].dateISO)):'Aucune opération'}{actifs?' · avec vos filtres':''}.</Text></FeuilleSuivi>:null}
  {fiche?<EspaceExplication mode="poste" cible={{type:fiche.type,id:fiche.id,dateISO:fiche.dateISO}} onClose={()=>setFiche(undefined)}/>:null}
  {activite?<HistoriqueOperations activiteInitiale={activite} onClose={()=>setActivite(undefined)}/>:null}
  {tout==='historique'?<HistoriqueOperations onClose={()=>setTout(undefined)}/>:null}
  {flux?<EspaceExplication initial="projection" fluxInitial={flux} onClose={()=>setFlux(undefined)}/>:null}
  {tout==='prevision'?<EspaceExplication initial="projection" onClose={()=>setTout(undefined)}/>:null}
 </>;
}
const majuscule=(t:string)=>t.charAt(0).toUpperCase()+t.slice(1);
const chiffres={fontVariant:['tabular-nums' as const]};
const s=StyleSheet.create({
 racine:{flex:1,minHeight:0,width:'100%',maxWidth:900,alignSelf:'center'},
 haut:{flexDirection:'row',alignItems:'flex-end',borderBottomWidth:1,borderBottomColor:Colors.gray200,paddingTop:8},
 onglet:{height:46,justifyContent:'center',borderBottomWidth:2,borderBottomColor:'transparent',marginBottom:-1},ongletActif:{borderBottomColor:Colors.accent},
 ongletTexte:{fontSize:21,fontWeight:'600',letterSpacing:-.45,color:Colors.gray400},
 actions:{flexDirection:'row',marginLeft:'auto',marginRight:-10},rond:{width:44,height:44,alignItems:'center',justifyContent:'center'},
 barre:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:50},filtre:{minHeight:44,justifyContent:'center',paddingHorizontal:2},filtreTexte:{fontSize:13,fontWeight:'500',color:Colors.inkMuted},
 actifs:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:6,paddingBottom:8},puce:{flexDirection:'row',alignItems:'center',gap:5,minHeight:30,borderWidth:1,borderColor:'rgba(241,199,119,.35)',borderRadius:15,paddingLeft:11,paddingRight:8},puceTexte:{fontSize:12,color:Colors.accentDark},toutEffacer:{minHeight:30,justifyContent:'center',paddingHorizontal:4},toutEffacerTexte:{fontSize:12,color:Colors.inkMuted},
 toucheJour:{minHeight:30,minWidth:40,justifyContent:'center'},toucheMois:{minHeight:18,minWidth:40,justifyContent:'center'},
 resume:{flexDirection:'row',justifyContent:'space-between',gap:12,paddingVertical:12,borderBottomWidth:1,borderBottomColor:Colors.gray200},resumeNom:{fontSize:14,color:Colors.inkSoft},resumeValeur:{fontSize:15,fontWeight:'600',color:Colors.ink},
 dates:{flexDirection:'row',gap:12},date:{flex:1,minWidth:0},erreur:{fontSize:13,lineHeight:19,color:Colors.negative,paddingBottom:8},
 jour:{flexDirection:'row',gap:14,paddingVertical:5},num:{width:42},numero:{fontSize:28,lineHeight:30,fontWeight:'500',letterSpacing:-.8,color:Colors.accent,...chiffres},moisCourt:{fontSize:12.5,lineHeight:18,color:Colors.inkMuted},fil:{flex:1,minHeight:6,width:1,marginTop:4,marginLeft:15,backgroundColor:Colors.gray300},
 plie:{paddingVertical:3,borderTopWidth:1,borderTopColor:Colors.hairline},numeroPlie:{fontSize:21,lineHeight:22},moisPlie:{fontSize:11,lineHeight:13},lignePliee:{flex:1,minWidth:0,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
 titreJour:{flex:1,minWidth:0,flexDirection:'row',alignItems:'baseline',gap:6},compte:{flexShrink:1,fontSize:12.5,color:Colors.inkSoft,opacity:.62},
 groupeMois:{flexDirection:'row',alignItems:'center',gap:14,paddingVertical:8,borderTopWidth:1,borderTopColor:Colors.gray200},annee:{width:42,fontSize:12.5,color:Colors.inkMuted},
 boutons:{flexDirection:'row',gap:10,paddingTop:14,paddingBottom:4},bouton:{flex:1,minHeight:46,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:Colors.gray200,borderRadius:14},boutonTexte:{fontSize:14,fontWeight:'600',color:Colors.accent},
 ligne:{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between',gap:10},jourNom:{fontSize:17,lineHeight:30,fontWeight:'600',color:Colors.accent},jourEtroit:{fontSize:15},jourFixe:{flexShrink:0},net:{flexShrink:0,fontSize:20,lineHeight:30,fontWeight:'700',color:Colors.accentDark,...chiffres},netEtroit:{fontSize:17},
 op:{paddingVertical:3,borderTopWidth:1,borderTopColor:Colors.hairline},opNom:{flexShrink:1,minWidth:0,fontSize:15.5,lineHeight:20,fontWeight:'500',color:Colors.ink},opMontant:{fontSize:15.5,lineHeight:20,fontWeight:'600',color:Colors.ink,...chiffres},opDetail:{fontSize:12.5,lineHeight:16,color:Colors.inkMuted,opacity:.62,...chiffres},
 enCours:{borderWidth:1,borderStyle:'dashed',borderColor:Colors.accent,borderRadius:10,paddingHorizontal:8,marginVertical:2},marque:{fontSize:12,lineHeight:16,fontWeight:'600',color:Colors.accent,borderWidth:1,borderColor:Colors.accent,borderRadius:999,paddingHorizontal:8},
 champs:{paddingTop:4,paddingBottom:2},champ:{flexDirection:'row',gap:8},champNom:{width:62,fontSize:13,lineHeight:19,color:Colors.inkMuted},champValeur:{flex:1,fontSize:13,lineHeight:19,color:Colors.ink},
 fin:{paddingTop:4,borderTopWidth:1,borderTopColor:Colors.gray300},finTexte:{fontSize:13,lineHeight:20,color:Colors.inkSoft},finMontant:{fontSize:13,lineHeight:20,fontWeight:'600',color:Colors.ink,...chiffres},
 vide:{marginVertical:32,textAlign:'center',fontSize:14,lineHeight:21,color:Colors.inkMuted},horizon:{textAlign:'center',fontSize:12.5,lineHeight:19,color:Colors.inkMuted,paddingTop:8},
 suite:{minHeight:48,alignItems:'center',justifyContent:'center'},suiteTexte:{fontSize:14,fontWeight:'600',color:Colors.accent},explorer:{fontSize:13,color:Colors.inkMuted,opacity:.62}
});
