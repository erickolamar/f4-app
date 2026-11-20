import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {restesPaiements} from './RestesEngagements';
import React,{useState} from 'react';
import {View,Text,ScrollView} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {LienFiche} from './NavigationFiche';
import {u} from '../programmes/ui';
import ConsultationScreen from './ConsultationScreen';
export type RubriqueFinanciere='CHARGES'|'ENGAGEMENT'|'BESOINS'|'EPARGNE'|'INVESTISSEMENT'|'ENTREES';
/** Le dossier classe les déclarations par besoin ; les formulaires existants font les écritures. */
export default function DossierFinancier({onTerminer,initial}:{onTerminer:()=>void;initial?:RubriqueFinanciere}){
 const resultat=useResultatsFinanciers();
 const store=useAppStore(),[rubrique,setRubrique]=useState<RubriqueFinanciere|undefined>(initial);
 if(rubrique)return <ConsultationScreen key={rubrique} initialTab={rubrique==='ENTREES'?'ENTREES':'SORTIES'} initialRubrique={rubrique==='ENTREES'?'TOUTES':rubrique} ciblee onTerminer={()=>setRubrique(undefined)}/>;
 const choix=[{cle:'CHARGES',label:'Mes dépenses habituelles',detail:store.charges.length+' poste(s) · montants et rythme'},{cle:'ENGAGEMENT',label:'Mes dettes et engagements',detail:(store.engagements.length+restesPaiements(resultat.plan.echeances).length)+' engagement(s) · échéances et règlements'},{cle:'BESOINS',label:'Mes besoins et projets',detail:store.besoins.length+' besoin(s) · financement et réalisation'},{cle:'ENTREES',label:'Mes revenus et entrées',detail:store.entrees.length+' entrée(s) · reçu ou attendu'},...(!store.contexteMini?[{cle:'EPARGNE',label:'Mon épargne',detail:'Réserve et programmation'},{cle:'INVESTISSEMENT',label:'Mes investissements',detail:'Cotisations et retours'}]:[])];
 return <View style={u.racine} nativeID="f4-dossier"><ScrollView contentContainerStyle={[u.contenu,u.large]}><Text style={u.meta}>MES INFORMATIONS FINANCIÈRES</Text><Text style={[u.titre,{fontSize:30,lineHeight:38}]}>Que souhaitez-vous revoir ?</Text><View>{choix.map(c=><LienFiche key={c.cle} label={c.label} detail={c.detail} onPress={()=>setRubrique(c.cle as RubriqueFinanciere)}/>)}</View><LienFiche label="Revenir à mon plan" onPress={onTerminer}/></ScrollView></View>;
}
