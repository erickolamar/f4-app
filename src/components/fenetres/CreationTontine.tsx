import React,{useState} from 'react';
import {Modal,ScrollView,Text,View} from 'react-native';
import {useAppStore,type Charge} from '../../store/useAppStore';
import {jourISO} from '../../programmes/finance';
import ZoneSaisie from '../ZoneSaisie';
import {classerPhrase} from '../../domain/rangement';
import {st} from '../depenses/champs';
import * as P from '../../domain/parametrageDepense';
import {montantLisible as f} from '../../domain/montants';
import FicheCotisation,{dateDuRang,type Plus} from './FicheCotisation';

const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
/** La phrase : la partie « je reçois … [en mois] » est mise à part, le reste est lu par le lecteur de Consultation. */
function lire(t:string,aujourdhui:string){
 const x=t.replace(/(\d)[ \u00a0\u202f](?=\d{3}\b)/g,'$1');
 const m=x.match(/[,;]?\s*(?:et\s+)?(?:je\s+)?(?:re[çc]ois|retour|touche)\s+(\d+)(?:\s+(?:en|au mois de)\s+([a-zéûè]+))?/i);
 let reste=(m?x.replace(m[0],' '):x);
 const g=reste.match(/[,;]?\s*(\d{1,2})\s*(?:personnes|membres|pers\b)/i);if(g)reste=reste.replace(g[0],' ');
 const rg=reste.match(/[,;]?\s*(?:je\s+suis\s+(?:le\s+|la\s+)?|mon\s+rang\s*(?:est\s*)?|rang\s+)(\d{1,2})\s*(?:er|ère|eme|ème|e)?(?![\wéè])/i);if(rg)reste=reste.replace(rg[0],' ');
 reste=reste.trim();
 if(!/tontine|cotisation/i.test(reste))return{erreur:'Commencez par « tontine » ou « cotisation ».'};
 const c=classerPhrase(reste,aujourdhui);
 if(c.erreur)return{erreur:c.erreur};
 if(c.reperes)return{erreur:'Une tontine a besoin d’un rythme : chaque vendredi, chaque mois le 5…'};
 if(!c.charge)return{erreur:'À quel rythme ? Chaque semaine, chaque vendredi, chaque mois le 5…'};
 const charge:Charge={...c.charge,id:'tontine',dateEffet:c.charge.dateEffet||aujourdhui};
 let date='',jourPropose=false;const mois=m?.[2]?MOIS.indexOf(m[2].toLowerCase()):-1;
 if(mois>=0){const an=Number(aujourdhui.slice(0,4)),y=mois<Number(aujourdhui.slice(5,7))-1||mois===Number(aujourdhui.slice(5,7))-1?an+1:an;
  for(let j=1;j<=31&&!date;j++){const d=y+'-'+String(mois+1).padStart(2,'0')+'-'+String(j).padStart(2,'0');if(P.simuler(charge,d,d).total>0){date=d;jourPropose=true;}}
  if(!date){date=y+'-'+String(mois+1).padStart(2,'0')+'-01';jourPropose=true;}}
 const membres=g?Number(g[1]):0,rang=rg?Number(rg[1]):0;
 if(rang){date=dateDuRang(charge,rang,aujourdhui);jourPropose=false;}
 const retour=m?Number(m[1]):membres*(c.charge.montant||0);
 const plus:Plus={retour,date,jourPropose,sur:true,membres,noms:[],dispo:1,rang,retourCalcule:!m};
 return{charge,plus,resume:c.nom+' · '+P.lignes(charge,aujourdhui).map(l=>P.texteLigne(charge,l,aujourdhui)).join(' et ')+(membres?' · '+membres+' personnes':'')+(rang?' · rang '+rang:'')+(plus.retour?' · je reçois '+f(plus.retour)+(mois>=0&&!rang?' en '+MOIS[mois]:''):'')};
}
/** Créer une tontine en une phrase, depuis Mon argent. */
export default function CreationTontine({onCreee,onAConfirmer}:{onCreee:(id:string)=>void;/** La révision du plan attend une confirmation : libérer l’écran pour la montrer. */onAConfirmer?:()=>void}){
 const aujourdhui=jourISO(),[texte,setTexte]=useState(''),[fiche,setFiche]=useState<ReturnType<typeof lire>>(),[plus,setPlus]=useState<Plus>(),[message,setMessage]=useState('');
 const lecture=texte.trim()?lire(texte,aujourdhui):undefined;
 const valider=(c:Charge)=>{
  const places=plus!.noms.length||plus!.membres||(plus!.retour?Math.round(plus!.retour/c.montant):0),montant=P.lignes(c,aujourdhui)[0]?.montant||c.montant,r=P.rythme(c);
  let debut=aujourdhui;for(let n=0;n<400;n++){const d=P.plusJours(aujourdhui,n);if(P.simuler(c,d,d).total>0){debut=d;break;}}
  const avant=new Set(useAppStore.getState().investissements.map(i=>i.id));
  try{useAppStore.getState().addInvestissement({libelle:c.libelle,type:'cotisation',statut:'actif',montantPeriodique:montant,frequence:r==='mois'||c.periode==='Mensuel'?'Mensuel':'Hebdomadaire',planning:{...c,montant},dateDebut:debut,dateFin:c.dateFin,commentaire:c.commentaire,groupe:c.groupe,categorie:c.categorie,retourMontant:plus!.retour||undefined,retourDate:plus!.date||undefined,retourSur:plus!.retour?plus!.sur:undefined,tontine:{membres:places||undefined,noms:plus!.noms,dispo:plus!.dispo}});}
  catch(e){setFiche(undefined);return setMessage((e as Error).message);}
  setFiche(undefined);setTexte('');setMessage('');
  const neuve=useAppStore.getState().investissements.find(i=>!avant.has(i.id));if(neuve)onCreee(neuve.id);else onAConfirmer?.();
 };
 return <View style={{margin:8,backgroundColor:'#0b2233',borderWidth:1,borderColor:'#f1c77766',borderRadius:18,padding:10}}>
  <ZoneSaisie zoneId="consultation" accessibilityLabel="Écrire une cotisation" value={texte} onChangeText={(t:string)=>{setTexte(t);setMessage('');}} placeholder="tontine 5000 chaque vendredi" etoile={false}
   compris={!!lecture?.charge} onSubmitEditing={()=>{const l=lire(texte,aujourdhui);if(l.charge){setFiche(l);setPlus(l.plus);}else setMessage(l.erreur||'');}}/>
  <Text style={st.note}>{message||(lecture?lecture.resume||lecture.erreur:'Ex. : tontine 5000 chaque vendredi, 10 personnes, rang 3')}</Text>
  {fiche?.charge&&plus?<Modal visible transparent animationType="slide" onRequestClose={()=>setFiche(undefined)}><View style={{flex:1,backgroundColor:'#000a',justifyContent:'flex-end'}}><View style={{maxHeight:'94%',width:'100%',maxWidth:560,alignSelf:'center',backgroundColor:'#0b2233',borderTopLeftRadius:24,borderTopRightRadius:24,borderTopWidth:2,borderColor:'#f1c777'}}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,paddingBottom:28}}>
     <FicheCotisation charge={fiche.charge} aujourdhui={aujourdhui} plus={plus} surPlus={setPlus} surValider={valider} onFermer={()=>setFiche(undefined)}/>
    </ScrollView></View></View></Modal>:null}
 </View>;
}
