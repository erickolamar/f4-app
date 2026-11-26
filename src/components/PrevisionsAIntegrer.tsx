import React,{useState} from 'react';
import {View,Text} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {jourISO} from '../programmes/finance';
import {formatMontant} from '../utils/finance';
import {Action,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import FicheInfo from './FicheInfo';
/** Une anticipation demeure visible dans les alertes ; son adoption relève du parcours de planification. */
export default function PrevisionsAIntegrer(){
 const s=useAppStore(),[ouvert,setOuvert]=useState(false),[page,setPage]=useState(0),[id,setId]=useState<string>();
 const lignes=[...s.charges,...s.entrees].filter(c=>c.planification?.etat==='a_integrer'&&(!c.dateSpecifique||c.dateSpecifique>=jourISO())),selection=lignes.find(c=>c.id===id);
 if(!lignes.length)return null;
 return <><LienFiche label="Prévisions à intégrer au plan" detail={lignes.length+' anticipation(s) · impact et confirmation'} onPress={()=>{setPage(0);setOuvert(true);}}/>
 <FicheInfo visible={ouvert} onClose={()=>setOuvert(false)} onRetour={id?()=>setId(undefined):undefined} cleContenu={'previsions|'+page+'|'+id} titre={selection?'Intégrer cette prévision ?':'Prévisions à intégrer'} valeur="" unite="" explication="" contenuApres={<View style={{gap:12}}>{selection?<><Text style={u.section}>{selection.libelle}</Text><Text style={u.texte}>{formatMontant(selection.montant)}</Text><Text style={u.meta}>Elle participe déjà à la projection et aux alertes. Son intégration au plan nécessite un diagnostic et votre confirmation. Les dépenses passées gardent leur qualification.</Text><Action label="Comprendre l’impact et intégrer au plan" onPress={()=>{s.integrerPrevision(selection.id);setOuvert(false);setId(undefined);}}/></>:<>{lignes.slice(page*3,page*3+3).map(c=><LienFiche key={c.id} label={c.libelle} detail={formatMontant(c.montant)+' · '+(s.entrees.some(e=>e.id===c.id)?'Entrée':'Dépense ponctuelle')} onPress={()=>setId(c.id)}/>)}{page>0?<LienFiche label="Prévisions précédentes" onPress={()=>setPage(p=>p-1)}/>:null}{lignes.length>(page+1)*3?<LienFiche label="Autres prévisions à intégrer" onPress={()=>setPage(p=>p+1)}/>:null}</>}</View>}/></>;
}
