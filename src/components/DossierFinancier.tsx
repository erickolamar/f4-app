import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {engagementsActifs,besoinsActifs,restesDusConsultation} from '../domain/consultationActualisee';
import React,{useState} from 'react';
import {View,Text,ScrollView} from 'react-native';
import {jourISO} from '../programmes/finance';
import {useAppStore} from '../store/useAppStore';
import {LienFiche} from './NavigationFiche';
import {Action,u} from '../programmes/ui';
import ConsultationScreen from './ConsultationScreen';
import SuggestionsConsultation from './SuggestionsConsultation';
export type RubriqueFinanciere='CHARGES'|'ENGAGEMENT'|'BESOINS'|'EPARGNE'|'INVESTISSEMENT'|'ENTREES';
/** Trois rubriques par étape ; la copie du plan utilise les mêmes formulaires et les données actualisées. */
export default function DossierFinancier({onTerminer,initial,etapeConsultation,onEtapeSuivante,cibleInitiale}:{onTerminer:()=>void;initial?:RubriqueFinanciere;cibleInitiale?:{type:string;id:string};etapeConsultation?:0|1|2;onEtapeSuivante?:()=>void}){
 const resultat=useResultatsFinanciers(),store=useAppStore(),[rubrique,setRubrique]=useState<RubriqueFinanciere|undefined>(initial||(cibleInitiale?({charge:'CHARGES',besoin:'BESOINS',engagement:'ENGAGEMENT'} as const)[cibleInitiale.type as 'charge']:undefined)),[page,setPage]=useState(0);
 if(rubrique)return <ConsultationScreen key={rubrique} initialObjet={cibleInitiale} initialTab={rubrique==='ENTREES'?'ENTREES':'SORTIES'} initialRubrique={rubrique==='ENTREES'?'TOUTES':rubrique} ciblee onTerminer={()=>setRubrique(undefined)}/>;
 const choix=[{cle:'CHARGES',label:'Mes dépenses habituelles',detail:store.charges.filter(c=>c.periode!=='Ponctuel').length+' poste(s) récurrent(s)'},{cle:'ENGAGEMENT',label:'Mes dettes et engagements',detail:(engagementsActifs(store,resultat).length+restesDusConsultation(store,resultat).length)+' somme(s) encore due(s)'},{cle:'BESOINS',label:'Mes besoins et projets',detail:(besoinsActifs(store,resultat).length+store.charges.filter(c=>c.periode==='Ponctuel'&&resultat.plan.echeances.some(e=>e.source.id===c.id&&e.reste>0&&e.dateISO>=jourISO())).length)+' besoin(s) et dépense(s) ponctuelle(s)'},...(!store.contexteMini?[{cle:'INVESTISSEMENT',label:'Mes investissements',detail:'Cotisations et retours'},{cle:'EPARGNE',label:'Mon épargne',detail:'Réserve et programmation'}]:[]),{cle:'ENTREES',label:'Mes revenus et entrées',detail:'Reçu, attendu et certitude'}];
 const disponibles=etapeConsultation===0?choix.slice(0,3):etapeConsultation===1?choix.filter(c=>c.cle==='EPARGNE'||c.cle==='INVESTISSEMENT'):etapeConsultation===2?choix.filter(c=>c.cle==='ENTREES'):choix.slice(page*3,page*3+3);
 return <View style={u.racine} nativeID="f4-dossier"><ScrollView contentContainerStyle={[u.contenu,u.large]}><Text style={u.meta}>MES INFORMATIONS FINANCIÈRES{etapeConsultation!==undefined?' · '+(store.contexteMini?etapeConsultation===2?2:1:etapeConsultation+1)+' / '+(store.contexteMini?2:3):''}</Text><Text style={u.titre}>{etapeConsultation===0?'Mes dépenses et obligations':etapeConsultation===1?'Mon avenir financier':etapeConsultation===2?'Mes ressources':'Que souhaitez-vous revoir ?'}</Text><SuggestionsConsultation/>
 {etapeConsultation===2?<Text style={u.texte}>Solde disponible : {store.soldeActuel.toLocaleString('fr-FR')} FCFA</Text>:null}
 <View>{disponibles.map(c=><LienFiche key={c.cle} label={c.label} detail={c.detail} onPress={()=>setRubrique(c.cle as RubriqueFinanciere)}/>)}</View>
 {etapeConsultation===undefined?<>{page>0?<LienFiche label="Rubriques précédentes" onPress={()=>setPage(p=>p-1)}/>:null}{choix.length>(page+1)*3?<LienFiche label="Finances et autres rubriques" onPress={()=>setPage(p=>p+1)}/>:null}<LienFiche label="Revenir à mon plan" onPress={onTerminer}/></>:<Action label={etapeConsultation===2?'Lancer mon diagnostic':'Continuer ma consultation'} onPress={onEtapeSuivante||onTerminer}/>}
 </ScrollView></View>;
}
