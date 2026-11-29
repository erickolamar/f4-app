import React,{useState} from 'react';
import {View,Text,TouchableOpacity} from 'react-native';
import {Colors} from '../constants/theme';
import {Icone} from './Icone';
import {useAppStore} from '../store/useAppStore';
import FeuilleGuidee from './FeuilleGuidee';
import {LienFiche} from './NavigationFiche';
import {formatMontant} from '../utils/finance';
/** Un seul compte reste transparent ; le remplacement ponctuel ne modifie aucun défaut. */
export default function CompteSelecteur({value,onChange,nature='gestion',defaut,usage='operation',historiqueId}:{value?:string;onChange:(id:string)=>void;nature?:'gestion'|'epargne';defaut?:string;usage?:'operation'|'defaut';historiqueId?:string}){
 const s=useAppStore(),[ouvert,setOuvert]=useState(false),[page,setPage]=useState(0),b=s.comptabilite;
 const comptes=b?.comptes.filter(c=>c.nature===nature&&(nature==='epargne'||c.inclus||c.id===historiqueId))||[],id=value||defaut||(nature==='gestion'?b?.gestionDefaut:b?.epargneDefaut),courant=comptes.find(c=>c.id===id);
 if(s.contexteMini||!comptes.length||comptes.length===1&&!!courant)return null;
 const label=(nature==='gestion'?'Compte : ':'Épargne : ')+(courant?.nom||'À choisir')+' ⌄';
 return <><TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={()=>{setPage(0);setOuvert(true);}} style={{alignSelf:'flex-end',minHeight:48,maxWidth:'100%',paddingHorizontal:8,flexDirection:'row',alignItems:'center',gap:7}}><Icone nom={nature==='gestion'?'finances':'epargne'} taille={16}/><Text style={{fontSize:14,lineHeight:21,color:Colors.inkSoft,flexShrink:1}}>{label}</Text></TouchableOpacity><FeuilleGuidee compact visible={ouvert} onClose={()=>setOuvert(false)} titre={usage==='defaut'?'Compte proposé par défaut':'Quel compte utiliser ?'} icone="finances" valeur="" explication={usage==='defaut'?'Ce compte sera proposé pour les prochaines opérations de ce poste.':'Ce choix concerne cette opération uniquement.'} contenuApres={<View style={{gap:12}}>{comptes.slice(page*3,page*3+3).map(c=><LienFiche key={c.id} label={c.nom} detail={formatMontant(c.solde)} onPress={()=>{onChange(c.id);setOuvert(false);}}/>)}{page>0?<LienFiche label="Comptes précédents" onPress={()=>setPage(p=>p-1)}/>:null}{(page+1)*3<comptes.length?<LienFiche label="Autres comptes" onPress={()=>setPage(p=>p+1)}/>:null}</View>}/></>;
}
