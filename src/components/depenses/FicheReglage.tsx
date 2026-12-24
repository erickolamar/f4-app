import React,{useState} from 'react';
import {Text,TouchableOpacity,View} from 'react-native';
import type {Charge} from '../../store/useAppStore';
import DateProgramme from '../../programmes/DateProgramme';
import CompteSelecteur from '../CompteSelecteur';
import {IconeCategorie} from '../Icone';
import * as P from '../../domain/parametrageDepense';
import {montantLisible as f} from '../../domain/montants';
import {Bouton,Lien,Puces,st,or,vert} from './champs';
import {DeuxDates,EditeurFrequence,EditeurRegle,Texte,brouillonRegle,versRegle,type BrouillonRegle} from './Editeurs';

export type Section='montant'|'vie'|'nom'|'compte'|'regles';
type Vue='resume'|'reglages'|'fin';
const TITRES:Record<Section,string>={montant:'Montant et fréquences',regles:'Exceptions et exclusions',vie:'Début',nom:'Nom et groupe',compte:'Compte, commentaire'};
const Ligne=({k,v,couleur}:{k:string;v:string;couleur?:string})=><View style={st.ligne}><Text style={[st.note,{flex:1}]}>{k}</Text><Text style={[st.texte,couleur?{color:couleur}:null]}>{v}</Text></View>;
/** Élément du résumé que l'on touche pour le modifier. */
const M=({children,onPress}:{children:React.ReactNode;onPress:()=>void})=><Text accessibilityRole="button" onPress={onPress} style={{textDecorationLine:'underline',textDecorationStyle:'dotted',textDecorationColor:or}}>{children}</Text>;

export interface PropsFiche{charge:Charge;aujourdhui:string;onEnregistrer:(c:Charge)=>string|undefined;onFermer:()=>void;onAncienne:()=>void;onProgramme?:()=>void;onSupprimer?:()=>void;liste?:React.ReactNode}
export default function FicheReglage({charge,aujourdhui,onEnregistrer,onFermer,onAncienne,onProgramme,onSupprimer,liste}:PropsFiche){
 const [br,setBr]=useState<Charge>(charge),[propre,setPropre]=useState(true),[vue,setVue]=useState<Vue>('resume'),[section,setSection]=useState<Section>();
 /** Modification directe depuis le résumé : un seul réglage, puis retour. */
 const [mini,setMini]=useState<{section:Section;avant:Charge;propre:boolean}>(),[regle,setRegle]=useState<BrouillonRegle>(),[valide,setValide]=useState(true),[erreur,setErreur]=useState(''),[supprime,setSupprime]=useState(false),[historique,setHistorique]=useState(false);
 const [sim,setSim]=useState<'semaine'|'mois'|'annee'|'periode'>('semaine'),[du,setDu]=useState(P.plusJours(aujourdhui,1)),[au,setAu]=useState(P.plusJours(aujourdhui,30));
 const rythme=P.rythme(br),verrou=!!br.budget||!!br.echelonne||rythme==='autre';
 const toutes=P.regles(br),actives=toutes.filter(r=>P.regleEnCours(r,aujourdhui)),passees=toutes.filter(r=>!P.regleEnCours(r,aujourdhui));
 const changer=(c:Charge,ok=true)=>{setBr(c);setPropre(false);setValide(ok);setErreur('');};
 const enregistrer=(c:Charge)=>{const e=onEnregistrer(c);if(e){setErreur(e);return false;}return true;};
 const ouvrirMini=(s:Section,r?:P.RegleDepense)=>{if(s==='montant'&&verrou||r?.type==='exception'&&r.regle.remplacement)return onAncienne();setMini({section:s,avant:br,propre});setValide(true);setErreur('');setRegle(r?brouillonRegle(r.type,aujourdhui,br,r):undefined);};
 const annulerMini=()=>{setBr(mini!.avant);setPropre(mini!.propre);setMini(undefined);setRegle(undefined);setValide(true);setErreur('');};
 const terminerMini=(c:Charge)=>{if(mini!.propre&&!enregistrer(c))return;setBr(c);setPropre(mini!.propre);setMini(undefined);setRegle(undefined);};
 const poserListe=(l:P.RegleDepense[])=>P.avecRegles(br,l);
 const garderRegle=()=>{const r=versRegle(regle!,aujourdhui),i=toutes.findIndex(x=>x.regle.id===r.regle.id),liste=i<0?[r,...toutes]:toutes.map((x,n)=>n===i?r:x);
  const c=poserListe(liste);if(mini)return terminerMini(c);changer(c);setRegle(undefined);};
 const retirerRegle=(id:string)=>{const c=poserListe(toutes.filter(x=>x.regle.id!==id));if(mini)return terminerMini(c);changer(c);setRegle(undefined);};
 const deplacer=(i:number,pas:number)=>{const l=[...actives];[l[i],l[i+pas]]=[l[i+pas],l[i]];changer(poserListe([...l,...passees]));};
 const retour=()=>{if(mini)return annulerMini();if(vue==='reglages'&&regle)return setRegle(undefined);if(vue==='reglages'&&section)return setSection(undefined);if(vue==='reglages')return setVue('resume');if(vue==='fin')return setVue('reglages');onFermer();};

 const editeur=(s:Section)=>{
  if(s==='montant')return verrou?<><Text style={st.note}>{br.budget?'Cette dépense suit un budget : son montant se règle dans la fiche du budget.':'Ce rythme se règle dans la fiche complète.'}</Text><Lien texte="Ouvrir la fiche complète" onPress={onAncienne}/></>:<EditeurFrequence charge={br} onChange={changer} aujourdhui={aujourdhui}/>;
  if(s==='vie')return <View>{br.dateEffet&&br.dateEffet.slice(0,10)<=aujourdhui?<Text style={st.note}>En cours. La modification vaut à partir d’aujourd’hui.</Text>:<DateProgramme label="Début" value={br.dateEffet?.slice(0,10)||aujourdhui} minISO={aujourdhui} onChange={d=>changer({...br,dateEffet:d},!br.dateFin||br.dateFin>=d)}/>}
    {br.dateFin?<><Text style={st.texte}>Fin le {P.dateCourte(br.dateFin,aujourdhui)}</Text><Lien texte="Retirer la fin" onPress={()=>changer({...br,dateFin:undefined})}/></>:<Text style={st.note}>Une dépense limitée dans le temps s’écrit comme un engagement, par exemple « restau 2000 tous les jours jusqu’à fin janvier ».</Text>}</View>;
  if(s==='nom')return <View><Texte label="Libellé" valeur={br.libelle} onChange={libelle=>changer({...br,libelle},!!libelle.trim())}/><Texte label="Catégorie" valeur={br.categorie||''} onChange={categorie=>changer({...br,categorie})}/><Texte label="Groupe (facultatif)" valeur={br.groupe||''} onChange={groupe=>changer({...br,groupe:groupe||undefined})}/></View>;
  if(s==='compte')return <View><CompteSelecteur usage="defaut" value={br.compteDefaut} onChange={compteDefaut=>changer({...br,compteDefaut})}/><Texte label="Commentaire" valeur={br.commentaire||''} onChange={commentaire=>changer({...br,commentaire:commentaire||undefined})}/></View>;
  if(regle)return <View><EditeurRegle charge={br} brouillon={regle} onChange={setRegle} onGarder={garderRegle} onAnnuler={()=>mini?annulerMini():setRegle(undefined)} aujourdhui={aujourdhui}/>{regle.id?<Lien texte="Retirer cette règle" onPress={()=>retirerRegle(regle.id!)}/>:null}</View>;
  return <View>{actives.length?<Text style={st.note}>En haut = prioritaire.</Text>:null}
   {actives.map((r,i)=><View key={r.regle.id} style={{borderBottomWidth:1,borderColor:'#f1c77733',paddingVertical:8}}><Text style={st.texte}>{i+1}. {r.type==='exception'?'Exception':'Exclusion'}</Text><Text style={st.note}>{P.texteQuand(r,aujourdhui)} : {P.texteEffet(br,r)}</Text>
     <View style={[st.rang,{gap:18}]}><Lien texte="Modifier" label={'Modifier la règle '+(i+1)} onPress={()=>r.type==='exception'&&r.regle.remplacement?onAncienne():setRegle(brouillonRegle(r.type,aujourdhui,br,r))}/><Lien texte="Retirer" label={'Retirer la règle '+(i+1)} onPress={()=>retirerRegle(r.regle.id)}/>{i>0?<Lien texte="↑ Monter" onPress={()=>deplacer(i,-1)}/>:null}{i<actives.length-1?<Lien texte="↓ Descendre" onPress={()=>deplacer(i,1)}/>:null}</View></View>)}
   <View style={[st.rang,{gap:18}]}><Lien texte="+ Exception" onPress={()=>setRegle(brouillonRegle('exception',aujourdhui,br))}/><Lien texte="+ Exclusion" onPress={()=>setRegle(brouillonRegle('exclusion',aujourdhui,br))}/></View></View>;
 };

 const lignes=rythme==='autre'?[]:P.lignes(br,aujourdhui),duree=P.texteDuree(br,aujourdhui);
 const resume=<View><View style={{borderWidth:1,borderColor:'#f1c77759',borderRadius:14,padding:12}}>
   <Text style={st.texte}><M onPress={()=>ouvrirMini('nom')}><Text style={{color:or,fontWeight:'700'}}>{br.libelle}</Text></M> : {br.budget?<M onPress={onAncienne}>budget {f(br.montant)} {br.budget.periode==='semaine'?'par semaine':br.budget.periode==='mois'?'par mois':'sur la période'}</M>:(lignes.length?lignes:[{montant:br.montant,jours:[],jour:1,date:aujourdhui}]).map((l,i)=><Text key={i}>{i?' et ':''}<M onPress={()=>ouvrirMini('montant')}>{P.texteLigne(br,l,aujourdhui)}</M></Text>)}{duree?<Text>, <M onPress={()=>ouvrirMini('vie')}>{duree}</M></Text>:null}.</Text>
   {br.categorie||br.groupe?<Text style={[st.texte,{marginTop:6}]}><M onPress={()=>ouvrirMini('nom')}>{[br.categorie?'Catégorie '+br.categorie:'',br.groupe?'groupe '+br.groupe:''].filter(Boolean).join(', ')}</M>.</Text>:null}
   {actives.map(r=><Text key={r.regle.id} accessibilityRole="button" onPress={()=>ouvrirMini('regles',r)} style={[st.texte,{marginTop:6}]}><Text style={{color:or,fontWeight:'700'}}>– {r.type==='exception'?'Exception':'Exclusion'} {P.texteQuand(r,aujourdhui)} : </Text>{P.texteEffet(br,r)}</Text>)}
   {br.compteDefaut?<Text accessibilityRole="button" onPress={()=>ouvrirMini('compte')} style={[st.texte,{marginTop:6}]}><Text style={{color:or}}>– Compte </Text>choisi</Text>:null}
   {br.commentaire?<Text accessibilityRole="button" onPress={()=>ouvrirMini('compte')} style={[st.texte,{marginTop:6}]}><Text style={{color:or}}>– Commentaire : </Text>{br.commentaire}</Text>:null}
  </View><Text style={st.note}>Touchez un élément pour le modifier.</Text>
  {passees.length?<><Lien texte={'Historique ('+passees.length+') '+(historique?'▴':'▾')} onPress={()=>setHistorique(!historique)}/>{historique?passees.map(r=><Text key={r.regle.id} style={st.note}>{r.type==='exception'?'Exception':'Exclusion'} {P.texteQuand(r,aujourdhui)} : {P.texteEffet(br,r)}</Text>):null}</>:null}</View>;

 const simulation=()=>{
  const d=new Date(aujourdhui+'T12:00:00'),lundi=P.plusJours(aujourdhui,(8-d.getDay())%7||7),iso=(a:number,m:number,j:number)=>new Date(Date.UTC(a,m,j)).toISOString().slice(0,10),a=d.getFullYear(),m=d.getMonth();
  const [debut,fin,titre]=sim==='semaine'?[lundi,P.plusJours(lundi,6),'semaine du '+P.dateCourte(lundi,aujourdhui)]:sim==='mois'?[iso(a,m+1,1),iso(a,m+2,0),'mois prochain']:sim==='annee'?[iso(a+1,0,1),iso(a+1,11,31),'année '+(a+1)]:[du,au,'période choisie'];
  const s=fin>=debut?P.simuler(br,debut,fin):undefined,ecart=(k:string,n:number)=>n?<Ligne k={k} v={(n>0?'+':'')+f(n)} couleur={n>0?or:vert}/>:null;
  return <View><Text style={st.titre}>Simulation</Text><Puces valeur={sim} choix={[['semaine','Semaine'],['mois','Mois'],['annee','Année'],['periode','Période']]} onChange={setSim}/>
   {sim==='periode'?<DeuxDates du={du} au={au} onDu={setDu} onAu={setAu}/>:null}
   {s?<><View style={st.ligne}><Text style={st.note}>{titre}</Text><Text testID="f4-simulation-total" style={{color:or,fontSize:26,fontWeight:'700'}}>{f(s.total)}</Text></View>
    {s.exceptions||s.exclusions?<><Ligne k="Sans exception ni exclusion" v={f(s.sans)}/>{ecart('Exceptions',s.exceptions)}{ecart('Exclusions',s.exclusions)}</>:null}
    {s.jours?<Ligne k="Jours avec dépense" v={String(s.jours)}/>:null}</>:<Text style={st.note}>La fin est avant le début.</Text>}</View>;
 };

 const sections:Section[]=['montant','nom',...(actives.length||section==='regles'?['regles' as const]:[]),...(br.dateFin||duree||section==='vie'?['vie' as const]:[]),...(br.compteDefaut||br.commentaire||section==='compte'?['compte' as const]:[])];
 const resumeSection:Record<Section,string>={montant:br.budget?'budget '+f(br.montant):lignes.map(l=>P.texteLigne(br,l,aujourdhui)).join(' · '),nom:[br.categorie,br.groupe].filter(Boolean).join(' · '),regles:actives.length?actives.length+' règle(s)':'',vie:duree,compte:br.commentaire?'commentaire':''};
 const titre=mini?(regle?(regle.type==='exception'?'Exception':'Exclusion'):TITRES[mini.section]):br.libelle;
 return <View>
  <Lien texte="‹ Retour" label="Retour" onPress={retour}/>
  <View style={[st.ligne,{marginTop:0,marginBottom:10}]}><IconeCategorie categorie={br.categorie||br.libelle}/><View style={{flex:1,minWidth:0}}><Text style={{color:st.texte.color,fontSize:20,fontWeight:'700'}}>{titre}</Text>{mini?<Text style={st.note}>{br.libelle}</Text>:null}</View><TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer" onPress={onFermer} style={{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'}}><Text style={{color:or,fontSize:20}}>✕</Text></TouchableOpacity></View>
  {mini?<>{editeur(mini.section)}{mini.section==='regles'?null:<Bouton texte="Valider" inactif={!valide} onPress={()=>terminerMini(br)}/>}</>:
   vue==='resume'?<>{resume}{liste}{propre?<Bouton texte="Modifier" onPress={()=>setVue('reglages')}/>:<><Bouton texte="Voir la simulation et valider" onPress={()=>setVue('fin')}/><Lien texte="Modifier" onPress={()=>setVue('reglages')}/></>}
     <View style={[st.rang,{gap:18,marginTop:10}]}>{onProgramme?<Lien texte="Programme" onPress={onProgramme}/>:null}<Lien texte="Fiche complète (budget, suivi)" onPress={onAncienne}/>{onSupprimer?<Lien texte={supprime?'Confirmer la suppression':'Supprimer'} onPress={()=>supprime?onSupprimer():setSupprime(true)}/>:null}</View></>:
   vue==='reglages'?<>{sections.map(s=><View key={s}><TouchableOpacity accessibilityRole="button" accessibilityLabel={TITRES[s]} accessibilityState={{expanded:section===s}} onPress={()=>{setSection(section===s?undefined:s);setRegle(undefined);}} style={{borderWidth:1,borderColor:section===s?or:'#f1c77733',borderRadius:14,padding:12,marginTop:8}}><Text style={{color:or,fontSize:15,fontWeight:'700'}}>{TITRES[s]}</Text>{resumeSection[s]?<Text style={[st.texte,{fontSize:13}]}>{resumeSection[s]}</Text>:null}</TouchableOpacity>{section===s?editeur(s):null}</View>)}
     <View style={st.rang}>{!sections.includes('regles')?<Lien texte="+ Exception ou exclusion" onPress={()=>setSection('regles')}/>:null}{!sections.includes('vie')&&rythme!=='une'?<Lien texte="+ Début" onPress={()=>setSection('vie')}/>:null}{!sections.includes('compte')?<Lien texte="+ Compte, commentaire" onPress={()=>setSection('compte')}/>:null}{!br.budget?<Lien texte="+ Budget" onPress={onAncienne}/>:null}</View>
     <Bouton texte="Voir le résumé et la simulation" inactif={!valide||!!regle} onPress={()=>{setSection(undefined);setVue('fin');}}/>{regle?<Text style={st.note}>Ajoutez ou annulez la règle en cours.</Text>:null}</>:
   <><Text style={st.titre}>RÉSUMÉ AVANT DE VALIDER</Text>{resume}{simulation()}<Bouton texte="Valider" onPress={()=>{if(enregistrer(br))onFermer();}}/><Lien texte="Modifier encore" onPress={()=>setVue('reglages')}/></>}
  {erreur?<Text accessibilityRole="alert" style={[st.note,{color:'#ff8095'}]}>{erreur}</Text>:null}
 </View>;
}
