import React,{useState} from 'react';
import {View,Text,TouchableOpacity} from 'react-native';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {suggestionsConsultation,type SuggestionConsultation} from '../domain/suggestionsConsultation';
import {vueAjustement} from '../domain/ajustements';
import {jourISO} from '../programmes/finance';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {Action,u} from '../programmes/ui';
import {ChargeForm,EntreeForm} from './ConsultationScreen';
import FicheInfo from './FicheInfo';
import {LienFiche} from './NavigationFiche';
import {BottomSheet} from '../shared/UI';
import {Colors} from '../constants/theme';
/** Une ampoule, une observation, puis le formulaire et le protocole commun du plan. */
export default function SuggestionsConsultation(){
 const store=useAppStore(),api=useRacineF4(),contexte=store.contexteMini?.id||'personnel',raw=api.getState(),vue=vueAjustement(raw,contexte),suggestions=suggestionsConsultation(raw,contexte);
 const [ouvert,setOuvert]=useState(false),[index,setIndex]=useState(0),[edition,setEdition]=useState(false),[preuves,setPreuves]=useState(false),[page,setPage]=useState(0);
 const s=suggestions[index],demain=new Date();demain.setDate(demain.getDate()+1);const debut=jourISO(demain);
 if(!suggestions.length)return null;
 return <>
 <TouchableOpacity accessibilityRole="button" accessibilityLabel="Voir les pistes issues de mon historique" onPress={()=>{setOuvert(true);setIndex(0);setPreuves(false);}} style={{minHeight:48,minWidth:48,justifyContent:'center',paddingHorizontal:12,alignSelf:'flex-end'}}><Text style={{color:Colors.accent,fontSize:16}}>💡 {suggestions.length} piste(s)</Text></TouchableOpacity>
 {ouvert&&s?<FicheInfo visible={!edition} onClose={()=>setOuvert(false)} onRetour={preuves?()=>setPreuves(false):undefined} cleContenu={s.id+'|'+preuves+'|'+page} titre={s.nature==='charge'?'Une dépense revient ?':'Une entrée revient ?'} valeur="" unite="" explication="" contenuApres={<View style={{gap:12}}>{preuves?<>{s.dates.slice(page*3,page*3+3).map(d=><Text key={d} style={u.texte}>{formaterDate(d)}</Text>)}{page>0?<LienFiche label="Dates précédentes" onPress={()=>setPage(p=>p-1)}/>:null}{s.dates.length>(page+1)*3?<LienFiche label="Autres dates observées" onPress={()=>setPage(p=>p+1)}/>:null}</>:<><Text style={u.section}>{s.libelle}</Text><Text style={u.texte}>{formatMontant(s.montant)} lors de la dernière opération.</Text><Text style={u.meta}>{s.raison}. Cette piste ne programme rien automatiquement.</Text><Action label={s.nature==='charge'?'Définir comme charge récurrente':'Définir comme entrée récurrente'} onPress={()=>setEdition(true)}/><LienFiche label="Pourquoi cette proposition ?" onPress={()=>{setPreuves(true);setPage(0);}}/><LienFiche label={index+1<suggestions.length?'Laisser dans l’historique · piste suivante':'Laisser dans l’historique'} onPress={()=>index+1<suggestions.length?setIndex(i=>i+1):setOuvert(false)}/></>}</View>}/>:null}
 {ouvert&&edition&&s?.nature==='charge'?<ChargeForm initial={{libelle:s.libelle,montant:s.montant,type:'Variable',periode:s.frequence,dateDebut:debut,dateEffet:debut}} onSave={c=>{vue.addCharge(c);setEdition(false);setOuvert(false);}} onClose={()=>setEdition(false)}/>:null}
 <BottomSheet visible={ouvert&&edition&&!!s&&s.nature!=='charge'} title="Préparer la récurrence" fullScreen contenuFixe onClose={()=>setEdition(false)}>{s?<EntreeForm initial={{libelle:s.libelle,montant:s.montant,periode:'Mensuel',jourDuMois:Number(debut.slice(-2)),certain:false}} onSave={e=>{vue.addEntree(e);setEdition(false);setOuvert(false);}} onClose={()=>setEdition(false)}/>:null}</BottomSheet>
 </>;
}
