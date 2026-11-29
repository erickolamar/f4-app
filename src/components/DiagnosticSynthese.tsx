import React,{useState} from 'react';
import {View,Text,ScrollView} from 'react-native';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {useAppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from '../domain/resultats';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Action,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import EspaceExplication from './EspaceExplication';
import ProgresFinanciers from './ProgresFinanciers';
import FicheInfo from './FicheInfo';
import {EtapePeriode} from '../screens/ParcoursScreen';
import Modal from '../jyo/FinancialModal';
type Detail='isf'|'projection'|'imprevus'|'besoins'|'reserves'|'qualite';
/** Résultat du plan : trois portes par niveau. Un résultat archivé n’explique jamais des données actuelles. */
export default function DiagnosticSynthese({onAjuster,onTerminer,onCompleter,resultatsFiges,lectureArchive=false,dateDiagnostic,onReevaluer,libelleRetour='Retrouver mon Focus'}:{onAjuster:()=>void;onTerminer:()=>void;onCompleter?:()=>void;resultatsFiges?:ResultatsFinanciers;lectureArchive?:boolean;dateDiagnostic?:string;onReevaluer?:()=>void;libelleRetour?:string}){
 const live=useResultatsFinanciers(),r=resultatsFiges||live,store=useAppStore(),d=r.diagnostic;
 const [detail,setDetail]=useState<Detail>(),[progres,setProgres]=useState(false),[periode,setPeriode]=useState(false),[menu,setMenu]=useState(0),[page,setPage]=useState(0);
 const ouvrir=(k:Detail)=>{setPage(0);setDetail(k);};
 const lignes=detail==='qualite'?r.qualite.map(q=>({label:'À préciser',valeur:q})):detail==='besoins'?d.besoinsPlanifies.map(b=>({label:b.libelle,valeur:formatMontant(b.montant)+' · '+(b.dateAuPlusTotISO?formaterDate(b.dateAuPlusTotISO):'Date à préparer')})):detail==='isf'?[{label:'Entrées certaines de la période',valeur:formatMontant(d.baseISF?.entrees??d.totalEntrees)},{label:'Dépenses de la période',valeur:formatMontant(d.baseISF?.depenses??d.totalSorties)},{label:'Épargne prévue',valeur:formatMontant(d.baseISF?.epargne??d.totalEpargne)},{label:'Investissements prévus',valeur:formatMontant(d.baseISF?.placements??d.totalPlacements)}]:detail==='projection'?d.serie.map(j=>({label:formaterDate(j.iso),valeur:formatMontant(j.solde)})):detail==='imprevus'?[{label:'Imprévus constatés à la date du diagnostic',valeur:formatMontant(r.imprevus.montant)},{label:'Économies confirmées',valeur:formatMontant(r.imprevus.economies)},...r.imprevus.scenarios.map(s=>({label:s.nom+' · minimum projeté',valeur:formatMontant(s.soldeMinimum)}))]:[{label:'Train de vie',valeur:d.trainDeVie===null?'Non calculable':(d.trainDeVie*100).toFixed(1)+' %'},{label:'Épargne prévue',valeur:formatMontant(d.totalEpargne)},{label:'Investissements prévus',valeur:formatMontant(d.totalPlacements)}];
 const archiveDetail=lectureArchive||detail==='besoins'||detail==='qualite';
 return <View style={u.racine} nativeID="f4-diagnostic-synthese"><ScrollView contentContainerStyle={[u.contenu,u.large]}>
 {resultatsFiges?<Text style={u.meta}>Jusqu’au {formaterDate(r.finISO)}{dateDiagnostic?' · calculé le '+new Date(dateDiagnostic).toLocaleString('fr-FR'):''}</Text>:<LienFiche label={'Jusqu’au '+formaterDate(r.finISO)} detail="Période d’analyse · modifier" onPress={()=>setPeriode(true)}/>}
 <Text style={u.meta}>{lectureArchive?'DIAGNOSTIC CONSERVÉ':'VOTRE DIAGNOSTIC'}</Text><Text style={u.titre}>{r.analyse.conclusion}</Text>
 <Text style={u.texte}>{r.analyse.dateRisqueISO?'Première difficulté le '+formaterDate(r.analyse.dateRisqueISO)+' · manque '+formatMontant(r.analyse.manquePremier):r.analyse.etat==='incomplet'?'Des informations restent à préciser.':'Aucune difficulté datée sur cette période.'}</Text>
 <Action label={lectureArchive&&onReevaluer?'Réévaluer ce plan':r.analyse.etat==='risque'?'Préparer la solution':r.analyse.etat==='incomplet'?'Compléter mes informations':libelleRetour} onPress={lectureArchive&&onReevaluer?onReevaluer:r.analyse.etat==='risque'?onAjuster:r.analyse.etat==='incomplet'?onCompleter||onTerminer:onTerminer}/>
 {menu===0?<View testID="f4-diagnostic-portes"><LienFiche label="Ma sécurité financière" detail={d.isfCalculable===false?'Non calculable':d.isf.toFixed(1)+' % · comprendre l’ISF'} onPress={()=>ouvrir('isf')}/><LienFiche label="Mes jours difficiles et ma trajectoire" detail={d.joursDifficiles.length?d.joursDifficiles.length+' période(s) à examiner':'Aucun solde négatif daté'} onPress={()=>ouvrir('projection')}/><LienFiche label="Autres repères de mon diagnostic" onPress={()=>setMenu(1)}/></View>:menu===1?<>
 {!store.contexteMini?<LienFiche label="Mon train de vie et mes réserves" onPress={()=>lectureArchive?ouvrir('reserves'):setProgres(true)}/>:null}<LienFiche label="Ma résistance aux imprévus" detail={r.imprevus.fiable?'Hypothèses disponibles':'Historique à compléter'} onPress={()=>ouvrir('imprevus')}/>{d.besoinsPlanifies.length?<LienFiche label="Quand financer mes besoins ?" detail={d.besoinsPlanifies.length+' besoin(s)'} onPress={()=>ouvrir('besoins')}/>:null}<LienFiche label="Limites et autres actions du diagnostic" onPress={()=>setMenu(2)}/><LienFiche label="Revenir aux repères principaux" onPress={()=>setMenu(0)}/>
 </>:<>{r.qualite.length?<LienFiche label="Ce qui reste à préciser" detail={r.qualite.length+' point(s)'} onPress={()=>ouvrir('qualite')}/>:null}<LienFiche label="Examiner un ajustement" onPress={onAjuster}/><LienFiche label={libelleRetour} onPress={onTerminer}/><LienFiche label="Revenir aux autres repères" onPress={()=>setMenu(1)}/></>}
 </ScrollView>
 {detail&&archiveDetail?<FicheInfo visible onClose={()=>setDetail(undefined)} cleContenu={detail+'|'+page} titre={detail==='qualite'?'Informations à préciser':detail==='besoins'?'Financer mes besoins':detail==='reserves'?'Train de vie et réserves':detail==='isf'?'Sécurité financière':detail==='projection'?'Trajectoire conservée':'Imprévus et économies'} valeur="" unite="" explication={lectureArchive?'Valeurs conservées avec ce diagnostic. Les opérations ultérieures ne les remplacent pas.':''} details={lignes.slice(page*3,page*3+3)} contenuApres={<>{page>0?<LienFiche label="Repères précédents" onPress={()=>setPage(p=>p-1)}/>:null}{lignes.length>(page+1)*3?<LienFiche label="Voir les autres repères" onPress={()=>setPage(p=>p+1)}/>:null}</>}/>:detail&&['isf','projection','imprevus'].includes(detail)?<EspaceExplication initial={detail as 'isf'|'projection'|'imprevus'} onClose={()=>setDetail(undefined)}/>:null}
 {progres?<ProgresFinanciers onClose={()=>setProgres(false)}/>:null}
 <Modal visible={periode} transparent onRequestClose={()=>setPeriode(false)}><EtapePeriode compact onRetour={()=>setPeriode(false)} onLancer={(_d,_f,h)=>{store.setHorizonResultats(h);setPeriode(false);}}/></Modal>
 </View>;
}
