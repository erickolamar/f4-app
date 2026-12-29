import React,{useEffect,useState} from 'react';
import {Text,TextInput,TouchableOpacity,View} from 'react-native';
import type {Charge} from '../../store/useAppStore';
import DateProgramme from '../../programmes/DateProgramme';
import CompteSelecteur from '../CompteSelecteur';
import {IconeCategorie} from '../Icone';
import * as P from '../../domain/parametrageDepense';
import {montantLisible as f} from '../../domain/montants';
import {Bouton,Lien,Montant,Puces,st,or,vert} from '../depenses/champs';
import {DeuxDates,EditeurFrequence,EditeurRegle,Texte,brouillonRegle,versRegle,type BrouillonRegle} from '../depenses/Editeurs';

export type Section='montant'|'retour'|'membres'|'dispo'|'vie'|'nom'|'compte'|'regles';
export interface Plus{retour:number;date:string;jourPropose:boolean;sur:boolean;membres:number;noms:string[];dispo:1|2|3;rang:number;retourCalcule:boolean}
/** La date du tour : celle du versement qui porte votre rang (les semaines exclues ne comptent pas). */
export function dateDuRang(c:Charge,rang:number,aujourdhui:string){let n=0;for(let i=0;i<3700&&rang>0;i++){const d=P.plusJours(aujourdhui,i);if(P.simuler(c,d,d).total>0&&++n===rang)return d;}return '';}
const DISPOS=['Simple','Parcours','Grande scène'];
type Vue='resume'|'reglages'|'fin';
const TITRES:Record<Section,string>={montant:'Montant et fréquences',regles:'Exceptions et exclusions',retour:'Retour attendu',membres:'Personnes et rang',dispo:'Disposition',vie:'Début ou fin',nom:'Nom et groupe',compte:'Compte, commentaire'};
const Ligne=({k,v,couleur}:{k:string;v:string;couleur?:string})=><View style={st.ligne}><Text style={[st.note,{flex:1}]}>{k}</Text><Text style={[st.texte,couleur?{color:couleur}:null]}>{v}</Text></View>;
/** Élément du résumé que l'on touche pour le modifier. */
const M=({children,onPress}:{children:React.ReactNode;onPress:()=>void})=><Text accessibilityRole="button" onPress={onPress} style={{textDecorationLine:'underline',textDecorationStyle:'dotted',textDecorationColor:or}}>{children}</Text>;

export interface PropsFiche{charge:Charge;aujourdhui:string;onFermer:()=>void}
export default function FicheCotisation({plus,surPlus,surValider,charge,aujourdhui,onFermer}:PropsFiche&{plus:Plus;surPlus:(p:Plus)=>void;surValider:(c:Charge)=>void}){
 const places=plus.noms.length||plus.membres||(plus.retour&&charge.montant?Math.max(1,Math.round(plus.retour/charge.montant)):0);
 const texteRetour=plus.retour?f(plus.retour)+(plus.date?' le '+P.dateCourte(plus.date,aujourdhui):''):'';
 const texteMembres=places?places+' personnes'+(plus.rang?' · rang '+plus.rang:'')+(plus.noms.length?' : '+plus.noms.join(', '):''):'';
 const [saisieNoms,setSaisieNoms]=useState(plus.noms.join(', ')),[avecNoms,setAvecNoms]=useState(plus.noms.length>0);
 const lireNoms=(t:string)=>{setSaisieNoms(t);const l=t.split(',').map(x=>x.trim()).filter(Boolean);surPlus({...plus,noms:l.length>1?l:[],membres:l.length>1?l.length:plus.membres});setPropre(false);};
 const lireMembres=(t:string)=>{setSaisieNoms(t);const n=Number(t);if(Number.isInteger(n)&&n>1&&n<=60)return surPlus({...plus,membres:n,noms:[]});const l=t.split(',').map(x=>x.trim()).filter(Boolean);surPlus({...plus,noms:l.length>1?l:[],membres:l.length>1?l.length:0});};
 const [br,setBr]=useState<Charge>(charge),[propre,setPropre]=useState(false),[vue,setVue]=useState<Vue>('reglages'),[section,setSection]=useState<Section>();
 /** Modification directe depuis le résumé : un seul réglage, puis retour. */
 const [mini,setMini]=useState<{section:Section;avant:Charge;propre:boolean}>(),[regle,setRegle]=useState<BrouillonRegle>(),[valide,setValide]=useState(true),[historique,setHistorique]=useState(false);
 const REECRIRE='Pour changer ce rythme, écrivez-le à nouveau dans la zone de saisie.',onAncienne=()=>{};
 const [sim,setSim]=useState<'semaine'|'mois'|'annee'|'periode'>('semaine'),[du,setDu]=useState(P.plusJours(aujourdhui,1)),[au,setAu]=useState(P.plusJours(aujourdhui,30));
 useEffect(()=>{const date=plus.rang?dateDuRang(br,plus.rang,aujourdhui):plus.date,retour=plus.retourCalcule?places*br.montant:plus.retour;if(date&&(date!==plus.date||retour!==plus.retour))surPlus({...plus,date,retour,jourPropose:false});},[br,plus.rang,places]);
 const rythme=P.rythme(br),verrou=!!br.budget||!!br.echelonne||rythme==='autre';
 const toutes=P.regles(br),actives=toutes.filter(r=>P.regleEnCours(r,aujourdhui)),passees=toutes.filter(r=>!P.regleEnCours(r,aujourdhui));
 const changer=(c:Charge,ok=true)=>{setBr(c);setPropre(false);setValide(ok);};
 const ouvrirMini=(s:Section,r?:P.RegleDepense)=>{if(r?.type==='exception'&&r.regle.remplacement)return onAncienne();setMini({section:s,avant:br,propre});setValide(true);setRegle(r?brouillonRegle(r.type,aujourdhui,br,r):undefined);};
 const annulerMini=()=>{setBr(mini!.avant);setPropre(mini!.propre);setMini(undefined);setRegle(undefined);setValide(true);};
 const terminerMini=(c:Charge)=>{setBr(c);setPropre(mini!.propre);setMini(undefined);setRegle(undefined);};
 const poserListe=(l:P.RegleDepense[])=>P.avecRegles(br,l);
 const garderRegle=()=>{const r=versRegle(regle!,aujourdhui),i=toutes.findIndex(x=>x.regle.id===r.regle.id),liste=i<0?[r,...toutes]:toutes.map((x,n)=>n===i?r:x);
  const c=poserListe(liste);if(mini)return terminerMini(c);changer(c);setRegle(undefined);};
 const retirerRegle=(id:string)=>{const c=poserListe(toutes.filter(x=>x.regle.id!==id));if(mini)return terminerMini(c);changer(c);setRegle(undefined);};
 const deplacer=(i:number,pas:number)=>{const l=[...actives];[l[i],l[i+pas]]=[l[i+pas],l[i]];changer(poserListe([...l,...passees]));};
 const retour=()=>{if(mini)return annulerMini();if(vue==='reglages'&&regle)return setRegle(undefined);if(vue==='reglages'&&section)return setSection(undefined);if(vue==='reglages')return setVue('resume');if(vue==='fin')return setVue('reglages');onFermer();};

 const editeur=(s:Section)=>{
  if(s==='retour')return <View><Montant label="Montant du retour" valeur={plus.retour} onChange={retour=>{surPlus({...plus,retour,retourCalcule:false});setPropre(false);}}/><DateProgramme label="Date du retour" value={plus.date||P.plusJours(aujourdhui,365)} minISO={aujourdhui} onChange={date=>{surPlus({...plus,date,jourPropose:false,rang:0});setPropre(false);}}/><Puces valeur={plus.sur?'oui':'non'} choix={[['oui','Retour garanti'],['non','Non garanti']]} onChange={v=>surPlus({...plus,sur:v==='oui'})}/></View>;
  if(s==='membres')return <View><View style={{flexDirection:'row',gap:12}}><View style={{flex:1,minWidth:0}}><Text style={st.note}>Nombre de personnes</Text><TextInput accessibilityLabel="Nombre de personnes" keyboardType="number-pad" selectTextOnFocus style={[st.champ,{marginTop:4,width:'100%'}]} value={places?String(places):''} onChangeText={t=>{const n=Math.min(60,Number(t.replace(/\D/g,''))||0);surPlus({...plus,membres:n,noms:[],rang:Math.min(plus.rang,n||plus.rang)});setSaisieNoms('');setPropre(false);}}/></View>
    <View style={{flex:1,minWidth:0}}><Text style={st.note}>Mon rang</Text><TextInput accessibilityLabel="Mon rang" keyboardType="number-pad" selectTextOnFocus style={[st.champ,{marginTop:4,width:'100%'}]} value={plus.rang?String(plus.rang):''} onChangeText={t=>{const n=Number(t.replace(/\D/g,''))||0;surPlus({...plus,rang:places?Math.min(n,places):n});setPropre(false);}}/></View></View>
   {plus.rang&&plus.date?<Text style={[st.texte,{marginTop:8}]}>Mon tour : <Text style={{color:or,fontWeight:'700'}}>{P.dateCourte(plus.date,aujourdhui)}</Text>{plus.retour?' · je reçois '+f(plus.retour):''}</Text>:<Text style={st.note}>Votre rang donne la date de votre tour.</Text>}
   {avecNoms?<Texte label="Noms dans l’ordre des tours, séparés par des virgules" valeur={saisieNoms} onChange={lireNoms}/>:<Lien texte="+ Noms (facultatif)" onPress={()=>setAvecNoms(true)}/>}</View>;
  if(s==='dispo')return <Puces valeur={String(plus.dispo)} choix={DISPOS.map((n,i)=>[String(i+1),n] as [string,string])} onChange={v=>{surPlus({...plus,dispo:Number(v) as 1|2|3});setPropre(false);}}/>;
  if(s==='montant')return verrou?<Text style={st.note}>{REECRIRE}</Text>:<EditeurFrequence charge={br} onChange={changer} aujourdhui={aujourdhui}/>;
  if(s==='vie')return <View>{br.dateEffet&&br.dateEffet.slice(0,10)<=aujourdhui?<Text style={st.note}>En cours. La modification vaut à partir d’aujourd’hui.</Text>:<DateProgramme label="Début" value={br.dateEffet?.slice(0,10)||aujourdhui} minISO={aujourdhui} onChange={d=>changer({...br,dateEffet:d},!br.dateFin||br.dateFin>=d)}/>}
    {br.dateFin?<><Text style={st.texte}>Fin le {P.dateCourte(br.dateFin,aujourdhui)}</Text><Lien texte="Retirer la fin" onPress={()=>changer({...br,dateFin:undefined})}/></>:<DateProgramme label="Fin (facultative)" value={P.plusJours(aujourdhui,365)} minISO={aujourdhui} onChange={d=>changer({...br,dateFin:d})}/>}</View>;
  if(s==='nom')return <View><Texte label="Libellé" valeur={br.libelle} onChange={libelle=>changer({...br,libelle},!!libelle.trim())}/><Texte label="Catégorie" valeur={br.categorie||''} onChange={categorie=>changer({...br,categorie})}/><Texte label="Groupe (facultatif)" valeur={br.groupe||''} onChange={groupe=>changer({...br,groupe:groupe||undefined})}/></View>;
  if(s==='compte')return <View><CompteSelecteur usage="defaut" value={br.compteDefaut} onChange={compteDefaut=>changer({...br,compteDefaut})}/><Texte label="Commentaire" valeur={br.commentaire||''} onChange={commentaire=>changer({...br,commentaire:commentaire||undefined})}/></View>;
  if(regle)return <View><EditeurRegle charge={br} brouillon={regle} onChange={setRegle} onGarder={garderRegle} onAnnuler={()=>mini?annulerMini():setRegle(undefined)} aujourdhui={aujourdhui}/>{regle.id?<Lien texte="Retirer cette règle" onPress={()=>retirerRegle(regle.id!)}/>:null}</View>;
  return <View>{actives.length?<Text style={st.note}>En haut = prioritaire.</Text>:null}
   {actives.map((r,i)=><View key={r.regle.id} style={{borderBottomWidth:1,borderColor:'#f1c77733',paddingVertical:8}}><Text style={st.texte}>{i+1}. {r.type==='exception'?'Exception':'Exclusion'}</Text><Text style={st.note}>{P.texteQuand(r,aujourdhui)} : {P.texteEffet(br,r)}</Text>
     <View style={[st.rang,{gap:18}]}><Lien texte="Modifier" label={'Modifier la règle '+(i+1)} onPress={()=>r.type==='exception'&&r.regle.remplacement?onAncienne():setRegle(brouillonRegle(r.type,aujourdhui,br,r))}/><Lien texte="Retirer" label={'Retirer la règle '+(i+1)} onPress={()=>retirerRegle(r.regle.id)}/>{i>0?<Lien texte="↑ Monter" onPress={()=>deplacer(i,-1)}/>:null}{i<actives.length-1?<Lien texte="↓ Descendre" onPress={()=>deplacer(i,1)}/>:null}</View></View>)}
   <View style={[st.rang,{gap:18}]}><Lien texte="+ Exception" onPress={()=>setRegle(brouillonRegle('exception',aujourdhui,br))}/><Lien texte="+ Exclusion" onPress={()=>setRegle(brouillonRegle('exclusion',aujourdhui,br))}/></View></View>;
 };

 const lignes=P.lignes(br,aujourdhui),duree=P.texteDuree(br,aujourdhui);
 const resume=<View><View style={{borderWidth:1,borderColor:'#f1c77759',borderRadius:14,padding:12}}>
   <Text style={st.texte}><M onPress={()=>ouvrirMini('nom')}><Text style={{color:or,fontWeight:'700'}}>{br.libelle}</Text></M> : {br.budget?<M onPress={onAncienne}>budget {f(br.montant)} {br.budget.periode==='semaine'?'par semaine':br.budget.periode==='mois'?'par mois':'sur la période'}</M>:(lignes.length?lignes:[{montant:br.montant,jours:[],jour:1,date:aujourdhui}]).map((l,i)=><Text key={i}>{i?' et ':''}<M onPress={()=>ouvrirMini('montant')}>{P.texteLigne(br,l,aujourdhui)}</M></Text>)}{duree?<Text>, <M onPress={()=>ouvrirMini('vie')}>{duree}</M></Text>:null}.</Text>
   {br.categorie||br.groupe?<Text style={[st.texte,{marginTop:6}]}><M onPress={()=>ouvrirMini('nom')}>{[br.categorie?'Catégorie '+br.categorie:'',br.groupe?'groupe '+br.groupe:''].filter(Boolean).join(', ')}</M>.</Text>:null}
   {actives.map(r=><Text key={r.regle.id} accessibilityRole="button" onPress={()=>ouvrirMini('regles',r)} style={[st.texte,{marginTop:6}]}><Text style={{color:or,fontWeight:'700'}}>– {r.type==='exception'?'Exception':'Exclusion'} {P.texteQuand(r,aujourdhui)} : </Text>{P.texteEffet(br,r)}</Text>)}
   {plus.retour?<Text accessibilityRole="button" onPress={()=>ouvrirMini('retour')} style={[st.texte,{marginTop:6}]}><Text style={{color:or,fontWeight:'700'}}>– Retour attendu : </Text>{texteRetour}{plus.sur?', garanti':''}</Text>:null}
   {places?<Text accessibilityRole="button" onPress={()=>ouvrirMini('membres')} style={[st.texte,{marginTop:6}]}><Text style={{color:or}}>– </Text>{texteMembres}</Text>:null}
   <Text accessibilityRole="button" onPress={()=>ouvrirMini('dispo')} style={[st.texte,{marginTop:6}]}><Text style={{color:or}}>– Disposition : </Text>{DISPOS[plus.dispo-1]}</Text>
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
    {s.jours?<Ligne k="Versements" v={String(s.jours)}/>:null}</>:<Text style={st.note}>La fin est avant le début.</Text>}</View>;
 };

 const sections:Section[]=['montant','retour','membres','dispo','nom',...(actives.length||section==='regles'?['regles' as const]:[]),...(br.dateFin||duree||section==='vie'?['vie' as const]:[]),...(br.compteDefaut||br.commentaire||section==='compte'?['compte' as const]:[])];
 const resumeSection:Record<Section,string>={montant:br.budget?'budget '+f(br.montant):lignes.map(l=>P.texteLigne(br,l,aujourdhui)).join(' · '),nom:[br.categorie,br.groupe].filter(Boolean).join(' · '),retour:texteRetour?texteRetour+(plus.jourPropose?' · jour proposé, à vérifier':''):'à préciser',membres:texteMembres||'à préciser',dispo:DISPOS[plus.dispo-1],regles:actives.length?actives.length+' règle(s)':'',vie:duree,compte:br.commentaire?'commentaire':''};
 const titre=mini?(regle?(regle.type==='exception'?'Exception':'Exclusion'):TITRES[mini.section]):br.libelle;
 return <View>
  <Lien texte="‹ Retour" label="Retour" onPress={retour}/>
  <View style={[st.ligne,{marginTop:0,marginBottom:10}]}><IconeCategorie categorie={br.categorie||br.libelle}/><View style={{flex:1,minWidth:0}}><Text style={{color:st.texte.color,fontSize:20,fontWeight:'700'}}>{titre}</Text>{mini?<Text style={st.note}>{br.libelle}</Text>:null}</View><TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer" onPress={onFermer} style={{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'}}><Text style={{color:or,fontSize:20}}>✕</Text></TouchableOpacity></View>
  {mini?<>{editeur(mini.section)}{mini.section==='regles'?null:<Bouton texte="Valider" inactif={!valide} onPress={()=>terminerMini(br)}/>}</>:
   vue==='resume'?<>{resume}<Bouton texte="Voir la simulation et valider" onPress={()=>setVue('fin')}/><Lien texte="Modifier" onPress={()=>setVue('reglages')}/></>:
   vue==='reglages'?<><View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:8}}>{sections.map(s=><View key={s} style={{width:section===s?'100%':'48%',flexGrow:1,minWidth:0}}><TouchableOpacity accessibilityRole="button" accessibilityLabel={TITRES[s]} accessibilityState={{expanded:section===s}} onPress={()=>{setSection(section===s?undefined:s);setRegle(undefined);}} style={{borderWidth:1,borderColor:section===s?or:'#f1c77733',borderRadius:14,padding:12,flexGrow:section===s?0:1}}><Text style={{color:or,fontSize:15,fontWeight:'700'}}>{TITRES[s]}</Text>{resumeSection[s]?<Text style={[st.texte,{fontSize:13}]}>{resumeSection[s]}</Text>:null}</TouchableOpacity>{section===s?editeur(s):null}</View>)}</View>
     <View style={st.rang}>{!sections.includes('regles')?<Lien texte="+ Exception ou exclusion" onPress={()=>setSection('regles')}/>:null}{!sections.includes('vie')&&rythme!=='une'?<Lien texte="+ Début" onPress={()=>setSection('vie')}/>:null}{!sections.includes('compte')?<Lien texte="+ Compte, commentaire" onPress={()=>setSection('compte')}/>:null}</View>
     <Bouton texte="Voir le résumé et la simulation" inactif={!valide||!!regle} onPress={()=>{setSection(undefined);setVue('fin');}}/>{regle?<Text style={st.note}>Ajoutez ou annulez la règle en cours.</Text>:null}</>:
   <><Text style={st.titre}>RÉSUMÉ AVANT DE VALIDER</Text>{resume}{simulation()}<Bouton texte="Valider" onPress={()=>surValider(br)}/><Lien texte="Modifier encore" onPress={()=>setVue('reglages')}/></>}
 </View>;
}
