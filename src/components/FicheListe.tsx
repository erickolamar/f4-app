import React,{useState} from 'react';
import {Text,TouchableOpacity,View} from 'react-native';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {bilanListe,detailExecution,peutCloturer,type ListeDepense} from '../domain/listes';
import {posteDepense} from '../domain/ficheDepense';
import type {CibleAjustement} from '../domain/exploration';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';
import {jourISO} from '../programmes/finance';
import {Action,u} from '../programmes/ui';
import DateProgramme from '../programmes/DateProgramme';
import ModaleCorrection,{mc,ActionCorrection} from './ModaleCorrection';
import FeuilleSuivi from './FeuilleSuivi';
import {IconeCategorie} from './Icone';
import {LienFiche} from './NavigationFiche';
import {AccesListe,AnnulerExecution} from './ListeDepenses';

export type VueClassique='restes'|'options'|'actionsRapides'|'parametres';
const nombre=(n:number)=>formatMontant(n).replace(/\s*FCFA$/,'');
const signe=(n:number)=>(n>0?'+ ':'− ')+nombre(Math.abs(n));
const long=(iso:string)=>new Date(iso+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const heure=(iso:string)=>jourISO(new Date(iso))===jourISO()?new Date(iso).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):new Date(iso).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
const somme=(l:{montant:number}[])=>l.reduce((n,x)=>n+x.montant,0);
const noms=(l:{libelle:string;montant:number}[])=>l.map(x=>x.libelle+' '+nombre(x.montant)).join(' · ');
const signes=(l:{libelle:string;montant:number}[],sens=1)=>l.map(x=>x.libelle+' '+signe(sens*x.montant)).join(' · ');
const nomPrix=(l:{montant:number}[])=>l.every(x=>x.montant>0)?'Prix plus élevé':l.every(x=>x.montant<0)?'Prix plus bas':'Prix différent';

function Rang({nom,valeur,fort,onPress}:{nom:string;valeur:string;fort?:boolean;onPress?:()=>void}){
 const contenu=<><Text style={u.meta}>{nom}{onPress?' ›':''}</Text><Text style={{flex:1,textAlign:'right',fontSize:15,fontWeight:'600',color:fort?Colors.accent:Colors.ink}}>{valeur}</Text></>,style={flexDirection:'row' as const,justifyContent:'space-between' as const,alignItems:'center' as const,gap:12,minHeight:onPress?44:24};
 return onPress?<TouchableOpacity accessibilityRole="button" accessibilityLabel={nom} onPress={onPress} style={style}>{contenu}</TouchableOpacity>:<View style={style}>{contenu}</View>;
}

/** Fiche d’une dépense pointée : situation, validations une par une, bilan après la fin. */
export default function FicheListe({contexte,listeId,cible,visible,onClose,onClassique,onPaiement,onAjuster}:{contexte:string;listeId:string;cible:CibleAjustement;visible:boolean;onClose:()=>void;onClassique:(v:VueClassique)=>void;onPaiement:(id:string)=>void;onAjuster:()=>void}){
 const store=useAppStore(),api=useRacineF4(),liste:ListeDepense|undefined=api.getState().listesDepenses?.[contexte+'|'+listeId];
 const [onglet,setOnglet]=useState<'situation'|'historique'|'parametres'>('situation'),[ouvert,setOuvert]=useState<string>(),[aAnnuler,setAAnnuler]=useState<string>(),[cloture,setCloture]=useState<'choix'|'date'>(),[date,setDate]=useState(jourISO()),[erreur,setErreur]=useState('');
 const poste=posteDepense(store,cible) as {categorie?:string}|undefined;
 if(!liste)return <ModaleCorrection compact visible={visible} titre="Fiche de dépense" sousTitre="" icone="depense" etape="fiche-liste-vide" onClose={onClose} pied={<ActionCorrection label="Fermer" icone="fermer" onPress={onClose}/>}><Text style={u.texte}>Tous les paiements de cette liste ont été annulés.</Text></ModaleCorrection>;
 const b=bilanListe(liste),close=!!liste.clotureeLe,finie=close||b.reste<=0&&!liste.enCours?.length,categorie=liste.categorie||poste?.categorie||liste.titre;
 const executions=(liste.executions||[]).map(e=>({e,d:detailExecution(liste,e.operationId)})).filter(x=>x.d.total>0);
 const enCours=(liste.enCours||[]).map(operationId=>({operationId,d:detailExecution(liste,operationId)})).filter(x=>x.d.total>0);
 const cloturer=(reportISO?:string)=>{try{api.getState().cloturerListe(liste,'liste-cloture-'+Date.now().toString(36),reportISO);setCloture(undefined);setErreur('');}catch(e){setErreur((e as Error).message);}};
 const detail=(cle:string,l:{id:string;libelle:string;montant:number}[])=>ouvert===cle?<Text style={u.meta}>{noms(l)}</Text>:null;
 const basculer=(cle:string)=>()=>setOuvert(o=>o===cle?undefined:cle);
 return <ModaleCorrection compact hauteurMax={730} visible={visible} titre="Fiche de dépense" sousTitre="" icone="depense" embleme={<IconeCategorie categorie={categorie} taille={28}/>} onClose={onClose} etape="fiche-liste" pied={!close&&poste?<ActionCorrection label="Ajuster et voir l’impact" accessibilityLabel="Ajuster cette dépense" icone="simulation" onPress={onAjuster}/>:<View/>}>
  <View testID="f4-depense-identite" style={[mc.carte,{flexDirection:'row',alignItems:'center',gap:12}]}><IconeCategorie categorie={categorie} taille={30}/><View style={{flex:1,minWidth:0}}><Text style={mc.section}>{liste.titre}</Text></View><Text style={[mc.section,{flexShrink:1,textAlign:'right'}]}>{close?'Clôturée':b.reste>0?formatMontant(b.reste):'Tout est payé'}</Text></View>
  <Text style={u.meta}>Liste · {long(liste.dateISO)}</Text>
  <View style={{flexDirection:'row',gap:4}}>{(['situation','historique','parametres'] as const).map(v=><TouchableOpacity key={v} accessibilityRole="button" accessibilityState={{selected:onglet===v}} onPress={()=>setOnglet(v)} style={{flex:1,minHeight:44,alignItems:'center',justifyContent:'center',borderBottomWidth:2,borderBottomColor:onglet===v?Colors.accent:Colors.hairline}}><Text style={{color:onglet===v?Colors.accent:Colors.inkSoft,fontWeight:'600',fontSize:13}}>{v==='situation'?'Situation':v==='historique'?'Historique':'Paramètres'}</Text></TouchableOpacity>)}</View>
  {onglet==='situation'?<>
   {finie?<View testID="f4-liste-bilan-fiche" style={mc.carte}><Text style={mc.section}>Bilan de la liste</Text>
    <Rang nom="Liste de départ" valeur={nombre(b.depart)}/><Rang nom="Final payé" valeur={nombre(b.paye)}/><Rang nom="Écart" valeur={b.ecart?signe(b.ecart):'Aucun'} fort/><Rang nom="Exécutions" valeur={String(executions.length)} onPress={()=>setOnglet('historique')}/>
    {b.ajoutes.length?<Rang nom="Ajouté" valeur={signes(b.ajoutes)}/>:null}{b.retires.length?<Rang nom="Retiré" valeur={signes(b.retires,-1)}/>:null}{b.reportees.length?<Rang nom={'Reporté au '+new Date(b.reportees[0].dateISO+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'})} valeur={noms(b.reportees)}/>:null}{b.prix.length?<Rang nom={nomPrix(b.prix)} valeur={signes(b.prix)}/>:null}
   </View>:null}
   <View style={mc.carte}>
    <TouchableOpacity accessibilityRole="button" onPress={()=>setOnglet('historique')}><Text style={u.meta}>Dépensé ›</Text><Text style={mc.montant}>{formatMontant(b.paye)}</Text></TouchableOpacity>
    <View style={{flexDirection:'row',gap:12}}><View style={{flex:1}}><Text style={u.meta}>Prévu</Text><Text style={mc.section}>{formatMontant(b.prevu)}</Text></View><View style={{flex:1}}><Text style={u.meta}>Reste à payer</Text><Text style={[mc.section,{color:Colors.accent}]}>{formatMontant(b.reste)}</Text></View></View>
    <View style={{height:6,borderRadius:3,backgroundColor:Colors.hairline,overflow:'hidden'}}><View style={{height:6,backgroundColor:Colors.accent,width:(b.prevu?100*Math.max(0,Math.min(1,b.paye/b.prevu)):0)+'%' as `${number}%`}}/></View>
   </View>
   {!finie&&(b.ajoutes.length||b.retires.length||b.prix.length)?<View testID="f4-liste-ecarts-fiche" style={mc.carte}><Text style={mc.section}>Depuis la liste de départ</Text>
    <Rang nom="Départ" valeur={nombre(b.depart)}/>
    {b.ajoutes.length?<><Rang nom="Ajouté" valeur={'+ '+nombre(somme(b.ajoutes))} onPress={basculer('a')}/>{detail('a',b.ajoutes)}</>:null}
    {b.retires.length?<><Rang nom="Retiré" valeur={'− '+nombre(somme(b.retires))} onPress={basculer('r')}/>{detail('r',b.retires)}</>:null}
    {b.prix.length?<><Rang nom={nomPrix(b.prix)} valeur={signe(somme(b.prix))} onPress={basculer('p')}/>{detail('p',b.prix)}</>:null}
    <Rang nom="Prévu maintenant" valeur={nombre(b.prevu)} fort/>
   </View>:null}
   <AccesListe lien contexte={contexte} cible={liste.source?{source:liste.source}:{operationId:liste.lignes.flatMap(x=>x.versements)[0]?.operationId}}/>
   {peutCloturer(liste)?<LienFiche label="Clôturer la liste" detail={'Reporter ou retirer les '+nombre(b.reste)+' restants'} onPress={()=>{setErreur('');setCloture('choix');}}/>:null}
   {poste&&!finie?<LienFiche label="Voir les échéances restantes" onPress={()=>onClassique('restes')}/>:null}
  </>:null}
  {onglet==='historique'?<>{[...enCours].reverse().map(({operationId,d})=><View key={operationId} testID="f4-liste-en-cours" style={[mc.carte,{borderStyle:'dashed',borderColor:Colors.accent}]}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Consulter l’exécution en cours" onPress={()=>onPaiement(operationId)}><Text style={mc.section}>En cours · {heure(d.dateHeure!)} · {nombre(d.total)} ›</Text></TouchableOpacity>
    <Rang nom="Effectué" valeur={noms(d.effectue)}/>{d.ajoutes.length?<Rang nom="Ajouté" valeur={noms(d.ajoutes)}/>:null}<Rang nom="Reste" valeur={nombre(d.reste||0)} fort/>
   </View>)}{[...executions].reverse().map(({e,d},i)=><View key={e.operationId} testID="f4-liste-execution" style={mc.carte}>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Consulter l’exécution '+(executions.length-i)} onPress={()=>onPaiement(e.operationId)}><Text style={mc.section}>Exécution {executions.length-i} · {heure(e.dateHeure)} · {nombre(d.total)} ›</Text></TouchableOpacity>
    <Rang nom="Effectué" valeur={noms(d.effectue)}/>{d.ajoutes.length?<Rang nom="Ajouté" valeur={noms(d.ajoutes)}/>:null}{d.retires.length?<Rang nom="Retiré" valeur={noms(d.retires)}/>:null}<Rang nom="Reste" valeur={nombre(e.reste)} fort/>
    {d.corrections.map(c=><View key={c.dateHeure+c.libelle} style={{borderTopWidth:1,borderTopColor:Colors.hairline,paddingTop:6}}><Rang nom={'Corrigé le '+new Date(c.dateHeure).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})} valeur={c.libelle+' '+nombre(c.avant)+' → '+nombre(c.apres)}/></View>)}
    {!close?<TouchableOpacity accessibilityRole="button" accessibilityLabel={'Annuler l’exécution '+(executions.length-i)} onPress={()=>setAAnnuler(e.operationId)} style={{minHeight:44,justifyContent:'center',borderTopWidth:1,borderTopColor:Colors.hairline}}><Text style={{fontSize:14,fontWeight:'600',color:Colors.negative}}>Annuler cette exécution</Text></TouchableOpacity>:null}
   </View>)}{!executions.length&&!enCours.length?<Text style={u.meta}>Aucune exécution enregistrée.</Text>:null}</>:null}
  {onglet==='parametres'?(poste?<LienFiche label="Voir les paramètres complets" onPress={()=>onClassique('parametres')}/>:<Text style={u.meta}>Cette liste n’a plus de prévision à paramétrer.</Text>):null}
  {poste?<><LienFiche label="Plus de détails sur cette dépense" onPress={()=>onClassique('options')}/><LienFiche label="Actions sur cette dépense" onPress={()=>onClassique('actionsRapides')}/></>:null}
  {aAnnuler?<AnnulerExecution liste={liste} operationId={aAnnuler} onClose={()=>setAAnnuler(undefined)}/>:null}
  {cloture?<FeuilleSuivi titre={cloture==='date'?'Reporter à quelle date ?':'Clôturer la liste'} testID="f4-liste-cloturer" onClose={()=>setCloture(undefined)}>
   <Text style={[u.texte,{marginBottom:12}]}>Il reste {nombre(b.reste)} : {liste.lignes.filter(x=>x.montant>x.versements.reduce((n,v)=>n+v.montant,0)).map(x=>x.libelle).join(', ')}.</Text>
   {erreur?<Text accessibilityRole="alert" style={[u.meta,{color:Colors.negative,marginBottom:8}]}>{erreur}</Text>:null}
   {cloture==='date'?<><DateProgramme label="Date du report" value={date} onChange={setDate}/><View style={{height:12}}/><Action label="Reporter et clôturer" onPress={()=>cloturer(date)}/></>:<><Action label="Reporter à une date" onPress={()=>setCloture('date')}/><View style={{height:8}}/><Action secondaire label="Retirer ces lignes et clôturer" onPress={()=>cloturer()}/></>}
   <View style={{height:8}}/></FeuilleSuivi>:null}
 </ModaleCorrection>;
}
