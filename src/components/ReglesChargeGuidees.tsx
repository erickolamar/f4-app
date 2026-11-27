import {OptionCorrection} from './ModaleCorrection';
import React,{useState} from 'react';
import {Text,View} from 'react-native';
import type {TrancheHebdo,PeriodeException,PeriodeExclusion} from '../store/useAppStore';
import {u} from '../programmes/ui';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {LienFiche} from './NavigationFiche';
import RegleDepenseGuidee,{type RegleDepenseDraft} from './RegleDepenseGuidee';
type Nature='exception'|'exclusion'|'tranches';
const tranchesPeriode=(p:PeriodeExclusion):TrancheHebdo[]|undefined=>(p as Partial<PeriodeException>).tranches;
const uid=()=> 'regle-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
/** Le formulaire parent conserve son brouillon ; seule la règle validée y est remplacée. */
export default function ReglesChargeGuidees({libelle,montant,periode,variable,tranches,exceptions,exclusions,onTranches,onExceptions,onExclusions}:{
 libelle:string;montant:number;periode:string;variable:boolean;tranches:TrancheHebdo[];exceptions:PeriodeException[];exclusions:PeriodeExclusion[];
 onTranches:(v:TrancheHebdo[])=>void;onExceptions:(v:PeriodeException[])=>void;onExclusions:(v:PeriodeExclusion[])=>void;
}){
 const [liste,setListe]=useState<Nature>(),[page,setPage]=useState(0),[edition,setEdition]=useState<{nature:Nature;id?:string}>();
 const choisir=(nature:Nature)=>{setPage(0);if(nature==='tranches'||!(nature==='exception'?exceptions:exclusions).length)setEdition({nature});else setListe(nature);};
 const p=edition?.nature==='exception'?exceptions.find(p=>p.id===edition.id):edition?.nature==='exclusion'?exclusions.find(p=>p.id===edition.id):undefined;
 const initial:Partial<RegleDepenseDraft>|undefined=edition?.nature==='tranches'?{tranches}:p?{...p,tranches:tranchesPeriode(p)||[]}:undefined;
 const valider=(d:RegleDepenseDraft)=>{
  if(!edition)return;
  const ident=edition.id||uid();
  if(edition.nature==='tranches')onTranches(d.tranches);
  else if(edition.nature==='exception'){
   const n={id:ident,dateDebut:d.dateDebut,dateFin:d.dateFin,recurrentAnnuel:d.recurrentAnnuel,tranches:d.tranches,remplacement:d.remplacement,conserverPlanning:!d.remplacement&&['Mensuel','Hebdomadaire'].includes(periode)};
   onExceptions(edition.id?exceptions.map(p=>p.id===ident?n:p):[...exceptions,n]);
  }else{
   const n={id:ident,dateDebut:d.dateDebut,dateFin:d.dateFin,recurrentAnnuel:d.recurrentAnnuel};
   onExclusions(edition.id?exclusions.map(p=>p.id===ident?n:p):[...exclusions,n]);
  }
  setListe(edition.nature==='tranches'?undefined:edition.nature);setEdition(undefined);
 };
 const retirer=()=>{if(edition?.nature==='exception')onExceptions(exceptions.filter(p=>p.id!==edition.id));if(edition?.nature==='exclusion')onExclusions(exclusions.filter(p=>p.id!==edition.id));setEdition(undefined);setPage(0);};
 const periodes=liste==='exception'?exceptions:exclusions;
 return <View testID="f4-regles-charge" style={{gap:12}}>
  {!liste?<>

   <Text style={u.texte}>Choisissez seulement ce qui vous concerne. Le montant habituel s’applique le reste du temps.</Text>
   {variable&&['Tous les jours','Lun-Ven','Sam-Dim'].includes(periode)?<OptionCorrection icone="ajustement" label="Montants différents selon les jours" detail={tranches.length?tranches.length+' groupe(s) configuré(s)':'Facultatif'} onPress={()=>choisir('tranches')}/>:null}
   <OptionCorrection icone="calendrier" label="Montant différent sur une période" detail={exceptions.length?exceptions.length+' exception(s) configurée(s)':'Exemple : pendant des vacances'} onPress={()=>choisir('exception')}/>
   <OptionCorrection icone="historique" label="Aucune dépense sur une période" detail={exclusions.length?exclusions.length+' exclusion(s) configurée(s)':'Seulement si rien ne reste dû'} onPress={()=>choisir('exclusion')}/>
  </>:<>
   <LienFiche label="Revenir aux situations particulières" onPress={()=>setListe(undefined)}/>
   <Text style={u.section}>{liste==='exception'?'Mes exceptions':'Mes exclusions'}</Text>
   {periodes.slice(page*3,page*3+3).map(p=><LienFiche key={p.id} label={formaterDate(p.dateDebut)+' → '+formaterDate(p.dateFin)} detail={(tranchesPeriode(p)?(tranchesPeriode(p)!.length===1?formatMontant(tranchesPeriode(p)![0].montant)+' · '+tranchesPeriode(p)![0].jours:tranchesPeriode(p)!.length+' montants'):'Aucune dépense due')+(p.recurrentAnnuel?' · chaque année':'')} onPress={()=>setEdition({nature:liste,id:p.id})}/>)}
   {page>0?<LienFiche label="Règles précédentes" onPress={()=>setPage(n=>n-1)}/>:null}
   {periodes.length>(page+1)*3?<LienFiche label="Voir les règles suivantes" onPress={()=>setPage(n=>n+1)}/>:null}
   <LienFiche label={liste==='exception'?'Ajouter une autre exception':'Ajouter une autre exclusion'} onPress={()=>setEdition({nature:liste})}/>
  </>}
  {edition?<RegleDepenseGuidee key={edition.nature+'|'+(edition.id||'nouvelle')} remplacement={!!initial?.remplacement} nature={edition.nature} periodeHabituelle={periode} joursDisponibles={['Tous les jours','Lun-Ven','Sam-Dim'].includes(periode)} libelle={libelle||'Ma dépense'} initial={initial} montantInitial={montant} joursInitiaux={(['Lun-Ven','Sam-Dim','Tous les jours'].includes(periode)?periode:'Tous les jours') as TrancheHebdo['jours']} onValider={valider} onClose={()=>setEdition(undefined)} onSupprimer={edition.id?retirer:undefined}/>:null}
 </View>;
}
