import React,{useState} from 'react';
import {View} from 'react-native';
import type {Charge} from '../store/useAppStore';
import FeuilleGuidee from './FeuilleGuidee';
import {LienFiche} from './NavigationFiche';
import {OptionCorrection} from './ModaleCorrection';
const jours=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
export default function RegleMensuelle({value,onChange}:{value:Charge['regleMensuelle'];onChange:(v:Charge['regleMensuelle'])=>void}){
 const [vue,setVue]=useState<'choix'|'rang'|'jour'>(),[rang,setRang]=useState<1|2>(1),[page,setPage]=useState(0);
 const garder=(v:Charge['regleMensuelle'])=>{onChange(v);setVue(undefined);};
 return <><LienFiche label={value?.type==='fin_mois'?'En fin de mois':value?.type==='jour_classe'?(value.rang===1?'1er':'2e')+' '+jours[value.jour].toLowerCase()+' du mois':'Autre règle mensuelle'} onPress={()=>setVue('choix')}/>
 <FeuilleGuidee compact visible={!!vue} onClose={()=>setVue(undefined)} onRetour={vue&&vue!=='choix'?()=>setVue(vue==='jour'?'rang':'choix'):undefined} titre={vue==='rang'?'Quelle occurrence du mois ?':vue==='jour'?'Quel jour de semaine ?':'Quand chaque mois ?'} icone="calendrier" valeur="" explication="" contenuApres={<View style={{gap:12}}>
 {vue==='choix'?<><OptionCorrection label="Un jour fixe" detail="Exemple : le 25" icone="calendrier" onPress={()=>garder(undefined)}/><OptionCorrection label="Fin du mois" detail="Le dernier jour réel, février compris" icone="calendrier" onPress={()=>garder({type:'fin_mois'})}/><OptionCorrection label="Un jour de semaine dans le mois" detail="Exemple : le deuxième dimanche" icone="calendrier" onPress={()=>setVue('rang')}/></>:vue==='rang'?<>{([1,2] as const).map(r=><OptionCorrection key={r} label={r===1?'Le premier':'Le deuxième'} icone="calendrier" onPress={()=>{setRang(r);setPage(0);setVue('jour');}}/>)}</>:vue==='jour'?<>{jours.slice(page*3,page*3+3).map((j,i)=><OptionCorrection key={j} label={j} icone="calendrier" onPress={()=>garder({type:'jour_classe',rang,jour:(page*3+i) as 0|1|2|3|4|5|6})}/>)}{page>0?<LienFiche label="Jours précédents" onPress={()=>setPage(p=>p-1)}/>:null}{(page+1)*3<jours.length?<LienFiche label="Autres jours" onPress={()=>setPage(p=>p+1)}/>:null}</>:null}
 </View>}/></>;
}
