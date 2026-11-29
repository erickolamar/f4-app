import React,{useMemo,useState} from 'react';
import {Text,View} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {fluxExplication} from '../domain/exploration';
import {formaterDate} from '../domain/diagnostic';
import {u} from '../programmes/ui';
import FeuilleGuidee from './FeuilleGuidee';
import {LienFiche} from './NavigationFiche';
import {OptionCorrection} from './ModaleCorrection';
import {proposerDates} from '../domain/datesIntelligentes';

/** Les raccourcis pointent exclusivement vers des dates présentes dans le diagnostic. */
export default function DateFinIntelligente({debutISO,finISO,onChoisir}:{debutISO:string;finISO:string;onChoisir:(date:string)=>void}){
 const store=useAppStore(),resultats=useResultatsFinanciers();
 const [vue,setVue]=useState<'choix'|'entrees'|'calendrier'|'diagnostic'>(),[page,setPage]=useState(0);
 const entrees=useMemo(()=>fluxExplication(store,resultats).filter(f=>{
  if(f.sens!=='entree'||f.source?.type!=='entree'||f.dateISO<debutISO||f.dateISO>finISO)return false;
  return store.entrees.some(e=>e.id===f.source!.id&&e.certain!==false);
 }).sort((a,b)=>a.dateISO.localeCompare(b.dateISO)),[store,resultats,debutISO,finISO]);
 const serie=resultats.diagnostic.serie;
 const premier=serie.findIndex(j=>j.iso>=debutISO&&j.solde<0);
 const retour=premier>=0?serie.findIndex((j,i)=>i>premier&&j.solde>=0):-1;
 const finDifficile=retour>0?serie[retour-1].iso:undefined;
 const propositions=proposerDates(debutISO,finISO,serie,entrees.map(e=>({id:e.cle,dateISO:e.dateISO,libelle:e.libelle}))).filter(p=>vue==='calendrier'?p.origine==='calendrier':p.origine==='diagnostic');
 const choisir=(date:string)=>{onChoisir(date);setVue(undefined);};
 return <><LienFiche label="Choisir une date liée à mes finances" onPress={()=>{setPage(0);setVue('choix');}}/>
 {vue?<FeuilleGuidee compact visible onClose={()=>setVue(undefined)} onRetour={vue!=='choix'?()=>setVue('choix'):undefined} titre={vue==='entrees'?'Quelle entrée financière ?':vue==='calendrier'?'Une date du calendrier':vue==='diagnostic'?'Une date du diagnostic':'Quelle limite choisir ?'} icone="calendrier" valeur="" unite="" explication="" cleContenu={vue+page} contenuApres={<View style={{gap:12}}>
  {vue==='choix'?<>
   <OptionCorrection label="Calendrier et dates pratiques" detail="Fin du mois, premier ou deuxième dimanche" icone="calendrier" onPress={()=>setVue('calendrier')}/>
   {entrees.length?<OptionCorrection label="Une entrée financière certaine" detail={entrees[0].libelle+' · '+formaterDate(entrees[0].dateISO)} icone="revenu" onPress={()=>setVue('entrees')}/>:null}
   {finDifficile&&finDifficile<=finISO?<OptionCorrection label="La fin de la période difficile" detail={formaterDate(finDifficile)+' inclus · ou retour à l’équilibre'} icone="alerte" onPress={()=>setVue('diagnostic')}/>:null}
  </>:vue!=='entrees'?<>
   {propositions.map(p=><OptionCorrection key={p.id} label={p.label} detail={formaterDate(p.dateISO)} icone="calendrier" onPress={()=>choisir(p.dateISO)}/>)}
   {vue==='calendrier'?<LienFiche label="Choisir une autre date dans le calendrier" onPress={()=>setVue(undefined)}/>:null}
   <Text style={u.meta}>La date choisie restera fixe. Les règles récurrentes se définissent dans la consultation.</Text>
  </>:<>
   {entrees.slice(page*3,page*3+3).map(e=><LienFiche key={e.cle} label={e.libelle} detail={formaterDate(e.dateISO)} onPress={()=>choisir(e.dateISO)}/>)}
   {page>0?<LienFiche label="Entrées précédentes" onPress={()=>setPage(p=>p-1)}/>:null}
   {entrees.length>(page+1)*3?<LienFiche label="Autres entrées prévues" onPress={()=>setPage(p=>p+1)}/>:null}
  </>}
 </View>}/>:null}</>;
}
