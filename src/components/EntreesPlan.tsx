import React,{useState} from 'react';
import {View,Text,TouchableOpacity} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {fluxExplication} from '../domain/exploration';
import {bornesPeriode,type PeriodeVue} from '../domain/periode';
import {jourISO,dateLocale,dateValide,arrondi} from '../programmes/finance';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Colors} from '../constants/theme';
import {Action,Champ,u} from '../programmes/ui';
import {FiltreFiche,LienFiche,type FiltrePeriode} from './NavigationFiche';
import FicheInfo from './FicheInfo';
import EntreesReelles from './EntreesReelles';
import ConsultationScreen from './ConsultationScreen';
import {BottomSheet} from '../shared/UI';
import type {PeriodePlan} from './PlanHeader';
/** Lecture du même registre que + : une réception n'est jamais une nouvelle prévision. */
export default function EntreesPlan({vue,periodeLibre}:{vue:PeriodeVue;periodeLibre?:PeriodePlan|null}){
 const store=useAppStore(),mini=store.contexteMini;
 const [recusVisibles,setRecusVisibles]=useState(false),[options,setOptions]=useState(false),[limite,setLimite]=useState(5);
 const [ouvert,setOuvert]=useState(false),[filtre,setFiltre]=useState<FiltrePeriode>(periodeLibre?'periode':vue),[du,setDu]=useState(periodeLibre?jourISO(periodeLibre.debut):jourISO()),[au,setAu]=useState(periodeLibre?jourISO(periodeLibre.fin):jourISO()),[selection,setSelection]=useState<string>(),[attendus,setAttendus]=useState(false),[reception,setReception]=useState<{entreeId?:string;occurrenceISO?:string;encaissementId?:string}>(),[declarer,setDeclarer]=useState(false);
 const plan=periodeLibre||bornesPeriode(vue,new Date()),base=bornesPeriode(filtre==='periode'?vue:filtre,new Date()),valide=dateValide(du)&&dateValide(au)&&du<=au;
 const debut=ouvert?filtre==='periode'&&valide?du:jourISO(base.debut):jourISO(plan.debut),fin=ouvert?filtre==='periode'&&valide?au:jourISO(base.fin):jourISO(plan.fin);
 const r=useResultatsFinanciers(fin),futurs=fluxExplication(store,r).filter(f=>f.compartiment==='entrees'&&f.dateISO>=debut&&f.dateISO<=fin);
 const personnels=store.suiviFinancier.encaissements.filter(e=>!e.annulePar&&!e.annulationDe).map(e=>({id:e.id,libelle:e.libelle,montant:e.montant,dateISO:e.dateISO,encaissementId:e.id,origine:'Réception enregistrée'}));
 const retours=store.entrees.filter(e=>e.origineProgramme&&e.mouvementProgrammeId&&e.dateSpecifique&&!personnels.some(p=>p.id===e.mouvementProgrammeId)).map(e=>({id:e.id,libelle:e.libelle,montant:e.montant,dateISO:e.dateSpecifique!.slice(0,10),encaissementId:undefined,origine:'Retour réel d’une Mini F4'}));
 const projet=mini?[...store.programmes.mouvements.filter(m=>m.destination===mini.id&&m.statut==='confirme').map(m=>({id:m.id,libelle:m.commentaire||'Financement reçu',montant:m.montant,dateISO:m.dateISO,encaissementId:undefined,origine:m.sourceF4?'Affectation depuis F4':'Fonds reçus du projet'})),...store.programmes.operations.filter(o=>o.programmeId===mini.id&&o.nature==='entree'&&o.compte==='programme'&&!o.annulationDe&&!store.programmes.operations.some(a=>a.annulationDe===o.id)).map(o=>({id:o.id,libelle:o.libelle,montant:o.montant,dateISO:o.dateISO,encaissementId:undefined,origine:'Entrée réelle du projet'}))]:[];
 const recus=(mini?projet:[...personnels,...retours]).filter(e=>e.montant>0&&e.dateISO>=debut&&e.dateISO<=fin).sort((a,b)=>b.dateISO.localeCompare(a.dateISO)||b.id.localeCompare(a.id));
 const totalRecu=arrondi(recus.reduce((n,e)=>n+e.montant,0)),totalAttendu=arrondi(futurs.reduce((n,e)=>n+e.montant,0)),recu=recus.find(e=>e.id===selection),futur=futurs.find(e=>e.cle===selection);
 const ouvrir=()=>{setFiltre(periodeLibre?'periode':vue);setDu(jourISO(plan.debut));setAu(jourISO(plan.fin));setSelection(undefined);setAttendus(false);setRecusVisibles(false);setOptions(false);setLimite(5);setOuvert(true);};
 const fermer=()=>{setOuvert(false);setSelection(undefined);};
 return <><View nativeID="f4-plan-income"><TouchableOpacity accessibilityRole="button" accessibilityLabel="Consulter les entrées du plan" onPress={ouvrir} style={{marginHorizontal:16,minHeight:64,paddingVertical:12,flexDirection:'row',alignItems:'center',gap:12}}><View style={{flex:1}}><Text style={u.texte}>Entrées d’argent</Text><Text style={u.meta}>{recus[0]?recus[0].libelle+' · reçue':totalAttendu>0?'Revenus certains à venir':'Reçues et attendues'}</Text></View><Text style={[u.texte,{color:totalRecu>0?Colors.positive:Colors.inkSoft,textAlign:'right',flexShrink:1}]}>{totalRecu>0?'+'+formatMontant(totalRecu)+' reçus':totalAttendu>0?formatMontant(totalAttendu)+' attendus':'Voir'} ›</Text></TouchableOpacity></View>
 <FicheInfo visible={ouvert&&!reception&&!declarer} onClose={fermer} onRetour={selection?()=>setSelection(undefined):attendus||recusVisibles?()=>{setAttendus(false);setRecusVisibles(false);setLimite(5);}:undefined} cleContenu={(selection||'liste')+'|'+filtre+'|'+du+'|'+au} titre={recu?recu.libelle:futur?futur.libelle:attendus?'Entrées encore attendues':recusVisibles?'Entrées déjà reçues':'Entrées d’argent'} valeur={recu?formatMontant(recu.montant):futur?formatMontant(futur.montant):''} unite="" explication={recu?'Entrée reçue, déjà incluse dans le solde disponible.':futur?'Montant certain encore attendu à cette date. Il n’est pas crédité au solde actuel.':''} contenuAvant={<View><Text style={u.meta}>{recu?formaterDate(recu.dateISO):futur?formaterDate(futur.dateISO):formaterDate(debut)+' → '+formaterDate(fin)}</Text>{!selection?<><FiltreFiche valeur={filtre} onChange={setFiltre}/>{filtre==='periode'?<><Champ label="Début des entrées" value={du} onChange={setDu} date/><Champ label="Fin des entrées" value={au} onChange={setAu} date/>{!valide?<Text style={u.texte}>Dates à vérifier ; la période du plan reste affichée.</Text>:null}</>:null}</>:null}</View>} contenuApres={<View style={{gap:12}}>
 {recu?<><Text style={u.meta}>{recu.origine}</Text>{recu.encaissementId?<Action label="Modifier cette entrée" onPress={()=>setReception({encaissementId:recu.encaissementId})}/>:null}</>:futur?<>{!mini&&futur.source?.type==='entree'?<Action label="Enregistrer ce qui est réellement reçu" onPress={()=>setReception({entreeId:futur.source!.id,occurrenceISO:futur.dateISO})}/>:null}<LienFiche label="Revoir la prévision d’entrée" onPress={()=>setDeclarer(true)}/></>:<>
 {limite>5&&(recusVisibles||attendus)?<LienFiche label="Voir les cinq précédentes" onPress={()=>setLimite(n=>n-5)}/>:null}{recusVisibles?<>{recus.slice(limite-5,limite).map(e=><LienFiche key={e.id} label={e.libelle} detail={formaterDate(e.dateISO)+' · +'+formatMontant(e.montant)} onPress={()=>setSelection(e.id)}/>)}{!recus.length?<Text style={u.meta}>Aucune réception enregistrée sur ces dates.</Text>:null}{recus.length>limite?<LienFiche label="Voir les réceptions suivantes" onPress={()=>setLimite(n=>n+5)}/>:null}</>:attendus?<>{futurs.slice(limite-5,limite).map(f=><LienFiche key={f.cle} label={f.libelle} detail={formaterDate(f.dateISO)+' · '+formatMontant(f.montant)} onPress={()=>setSelection(f.cle)}/>)}{!futurs.length?<Text style={u.meta}>Aucune entrée certaine restante sur ces dates.</Text>:null}{futurs.length>limite?<LienFiche label="Voir les entrées suivantes" onPress={()=>setLimite(n=>n+5)}/>:null}</>:<>
 <LienFiche label="Déjà reçues" detail={formatMontant(totalRecu)} onPress={()=>{setRecusVisibles(true);setLimite(5);}}/>
 <LienFiche label="Encore attendues" detail={formatMontant(totalAttendu)+' · prévisions certaines'} onPress={()=>{setAttendus(true);setLimite(5);}}/>
 <Action secondaire label={mini?'Gérer les fonds du projet':'Déclarer une réception'} onPress={()=>mini?(fermer(),store.gererFondsMini?.()):setReception({})}/><LienFiche label="Plus d’options sur les entrées" onPress={()=>setOptions(!options)}/>{options?<LienFiche label="Revoir mes prévisions d’entrée" onPress={()=>setDeclarer(true)}/>:null}
 </>}
 </>}
 </View>}/>{reception?<EntreesReelles editionInitiale={!!reception.encaissementId} initialOuvert initialEntreeId={reception.entreeId} initialOccurrenceISO={reception.occurrenceISO} historiqueSeul={!!reception.encaissementId} initialEncaissementId={reception.encaissementId} onClose={()=>{setReception(undefined);setSelection(undefined);}}/>:null}{declarer?<BottomSheet visible fullScreen contenuFixe title="Mes entrées financières" onClose={()=>setDeclarer(false)}><ConsultationScreen initialTab="ENTREES" ciblee onTerminer={()=>setDeclarer(false)}/></BottomSheet>:null}</>;
}
