import React,{useState} from 'react';
import {Platform,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import FeuilleSuivi from './FeuilleSuivi';
import {Colors} from '../constants/theme';
import {TYPES,RACCOURCIS,GROSSES,criteresVides,nombreCriteres,filtrerSuivi,totalSuivi,type Criteres,type LigneSuivi} from '../domain/filtresCriteres';
import type {OngletSuivi} from '../domain/fenetreSuivi';

const simple=(t:string)=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s]/g,'');
/** `ici` : lignes de la période affichée ; `partout` : toutes, proposées seulement si la période ne contient rien. */
export default function CriteresSuivi({initial,ici,partout,onglet,ecrire,onVoir,onClose}:{initial:Criteres;ici:LigneSuivi[];partout:LigneSuivi[];onglet:OngletSuivi;ecrire:(n:number,signe:boolean)=>string;onVoir:(k:Criteres,toutesDates:boolean)=>void;onClose:()=>void}){
 const [k,setK]=useState<Criteres>(()=>({...initial}));
 const basculer=(g:'types'|'rac'|'noms',v:string)=>setK(x=>{const l=x[g].includes(v)?x[g].filter(y=>y!==v):[...x[g],v],n={...x,[g]:l};
  if(v===GROSSES&&l.includes(v))n.types=n.types.filter(t=>t!=='Entrées');if(g==='types'&&v==='Entrées'&&l.includes(v))n.rac=n.rac.filter(t=>t!==GROSSES);if(g==='noms')n.q='';return n;});
 // Les noms les plus fréquents, puis ce qui correspond à ce qu’on écrit.
 const comptes=new Map<string,number>();for(const l of partout)for(const t of new Set([l.nom,l.categorie||'']))if(t)comptes.set(t,(comptes.get(t)||0)+1);
 const q=simple(k.q),connus=[...comptes].sort((a,b)=>b[1]-a[1]).map(x=>x[0]).filter(x=>!q||simple(x).includes(q)),noms=[...new Set([...k.noms,...connus])].slice(0,Math.max(6,k.noms.length));
 const dansPeriode=filtrerSuivi(ici,k),l=dansPeriode.length?dansPeriode:filtrerSuivi(partout,k),t=totalSuivi(l,k,onglet);
 const puces=(g:'types'|'rac'|'noms',liste:readonly string[])=><View style={s.puces}>{liste.map(x=>{const oui=k[g].includes(x);return <TouchableOpacity key={x} accessibilityRole="button" accessibilityLabel={x} accessibilityState={{selected:oui}} aria-pressed={oui} onPress={()=>basculer(g,x)} style={[s.puce,oui&&s.puceActive]}><Text style={[s.puceTexte,oui&&{color:Colors.accentDark}]}>{x}</Text></TouchableOpacity>;})}</View>;
 const voir=()=>{if(l.length)onVoir(k,!dansPeriode.length);};
 return <FeuilleSuivi titre="Filtrer" testID="f4-suivi-criteres" onClose={onClose} part={.92} pied={<View style={s.bas}>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel="Effacer les critères" disabled={!nombreCriteres(k)} onPress={()=>setK(criteresVides())} style={[s.effacer,!nombreCriteres(k)&&{opacity:.4}]}><Text style={s.effacerTexte}>Effacer</Text></TouchableOpacity>
   <TouchableOpacity testID="f4-criteres-voir" accessibilityRole="button" disabled={!l.length} onPress={voir} style={[s.voir,!l.length&&{opacity:.45}]}><Text numberOfLines={1} style={s.voirTexte}>{l.length?'Voir '+l.length+(l.length>1?' opérations':' opération'):'Aucune opération'}</Text>{l.length?<Text numberOfLines={1} style={s.voirDetail}>{dansPeriode.length?(t.signe?'net ':'')+ecrire(t.montant,t.signe):'toutes dates'}</Text>:null}</TouchableOpacity>
  </View>}>
  <View style={s.champ}><Ionicons name="search-outline" size={18} color={Colors.inkMuted}/><TextInput accessibilityLabel="Écrire un nom ou un montant" placeholder="Écrire un nom ou un montant" placeholderTextColor={Colors.gray400} value={k.q} onChangeText={v=>setK(x=>({...x,q:v}))} onSubmitEditing={voir} returnKeyType="search" autoCorrect={false} style={[s.entree,Platform.OS==='web'&&({outlineStyle:'none'} as never)]}/></View>
  {k.q.trim()?null:<><Text style={s.groupe}>Type</Text>{puces('types',TYPES)}<Text style={s.groupe}>Raccourcis</Text>{puces('rac',RACCOURCIS)}</>}
  {noms.length?<><Text style={s.groupe}>Dépense ou catégorie</Text>{puces('noms',noms)}</>:null}
 </FeuilleSuivi>;
}
const s=StyleSheet.create({
 champ:{flexDirection:'row',alignItems:'center',gap:10,borderWidth:1,borderColor:Colors.gray300,borderRadius:14,paddingHorizontal:14},
 entree:{flex:1,minWidth:0,height:48,fontSize:16,color:Colors.ink,borderWidth:0,backgroundColor:'transparent'},
 groupe:{fontSize:12,lineHeight:18,color:Colors.inkMuted,marginTop:14,marginBottom:8},
 puces:{flexDirection:'row',flexWrap:'wrap',gap:8},puce:{minHeight:40,justifyContent:'center',borderWidth:1,borderColor:'rgba(255,255,255,.14)',borderRadius:20,paddingHorizontal:14},
 puceActive:{borderColor:Colors.accent,backgroundColor:'rgba(241,199,119,.08)'},puceTexte:{fontSize:14,lineHeight:20,color:Colors.ink},
 bas:{flexDirection:'row',gap:10,marginTop:18,marginBottom:4},effacer:{minHeight:50,justifyContent:'center',paddingHorizontal:12},effacerTexte:{fontSize:14,color:Colors.inkSoft},
 voir:{flex:1,minWidth:0,minHeight:50,borderRadius:16,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center',paddingHorizontal:10},voirTexte:{fontSize:15,lineHeight:20,fontWeight:'700',color:'#1b1406'},voirDetail:{fontSize:12,lineHeight:16,color:'#1b1406'},
});
