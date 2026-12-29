import React,{useState} from 'react';
import {View,Text,TouchableOpacity} from 'react-native';
import {Colors} from '../constants/theme';
import {Icone} from './Icone';
import {useAppStore} from '../store/useAppStore';
import FeuilleGuidee from './FeuilleGuidee';
import {LienFiche} from './NavigationFiche';
import {formatMontant} from '../utils/finance';
/** Un seul compte reste transparent ; le remplacement ponctuel ne modifie aucun défaut. */
export default function CompteSelecteur({value,onChange,nature='gestion',defaut,usage='operation',historiqueId,discret=false,fenetre}:{/** La fenêtre seule, ouverte depuis un titre qui peut disparaître (clavier). */fenetre?:{visible:boolean;fermer:()=>void;apres?:React.ReactNode};discret?:boolean;value?:string;onChange:(id:string)=>void;nature?:'gestion'|'epargne';defaut?:string;usage?:'operation'|'defaut';historiqueId?:string}){
 const s=useAppStore(),[local,setLocal]=useState(false),ouvert=fenetre?fenetre.visible:local,setOuvert=(v:boolean)=>{if(fenetre){if(!v)fenetre.fermer();}else setLocal(v);},[page,setPage]=useState(0),b=s.comptabilite;
 const comptes=b?.comptes.filter(c=>c.nature===nature&&(nature==='epargne'&&!c.aAutrui||c.inclus||c.id===historiqueId))||[],id=value||defaut||(nature==='gestion'?b?.gestionDefaut:b?.epargneDefaut),courant=comptes.find(c=>c.id===id);
 if(s.contexteMini||!comptes.length)return null;
 if(comptes.length===1&&courant&&!fenetre)return discret?<View testID="f4-compte-unique" accessible accessibilityLabel={'Compte : '+courant.nom} style={{height:38,flexShrink:1,maxWidth:'50%',paddingHorizontal:4,flexDirection:'row',alignItems:'center',gap:6}}><Icone nom={nature==='gestion'?'finances':'epargne'} taille={16}/><Text numberOfLines={1} style={{fontSize:13,lineHeight:19,color:Colors.inkSoft,flexShrink:1}}>{courant.nom}</Text></View>:null;
 const label=(nature==='gestion'?'Compte : ':'Épargne : ')+(courant?.nom||'À choisir')+' ⌄';
 return <>{fenetre?null:<TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={()=>{setPage(0);setOuvert(true);}} style={{alignSelf:'flex-end',...(discret?{height:38}:{minHeight:48}),maxWidth:discret?'50%':'100%',flexShrink:discret?1:0,paddingHorizontal:discret?4:8,flexDirection:'row',alignItems:'center',gap:discret?6:7}}><Icone nom={nature==='gestion'?'finances':'epargne'} taille={16}/><Text numberOfLines={discret?1:undefined} style={{fontSize:discret?13:14,lineHeight:discret?19:21,color:Colors.inkSoft,flexShrink:1}}>{discret?(courant?.nom||'Compte à choisir')+' ⌄':label}</Text></TouchableOpacity>}<FeuilleGuidee compact visible={ouvert} onClose={()=>setOuvert(false)} titre={usage==='defaut'?'Compte proposé par défaut':'Quel compte utiliser ?'} icone="finances" valeur="" explication={usage==='defaut'?'Ce compte sera proposé pour les prochaines opérations de ce poste.':'Ce choix concerne cette opération uniquement.'} contenuApres={<View style={{gap:12}}>{comptes.slice(page*3,page*3+3).map(c=><LienFiche key={c.id} label={c.nom} detail={formatMontant(c.solde)} onPress={()=>{onChange(c.id);setOuvert(false);}}/>)}{page>0?<LienFiche label="Comptes précédents" onPress={()=>setPage(p=>p-1)}/>:null}{(page+1)*3<comptes.length?<LienFiche label="Autres comptes" onPress={()=>setPage(p=>p+1)}/>:null}{fenetre?.apres}</View>}/></>;
}
