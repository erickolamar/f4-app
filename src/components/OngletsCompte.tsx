import React from 'react';
import {Text,TouchableOpacity,View} from 'react-native';
import {Colors} from '../constants/theme';
import {etatRapprochement} from '../domain/rapprochementComptes';
import {jourCourt,periodeEcart} from '../domain/periodeEcart';
import {formatMontant} from '../utils/finance';

type Onglet='historique'|'justifier';
/** L’historique d’un compte est celui de ses transferts ; les écarts restants ont leur onglet. */
export default function OngletsCompte({s,compteId,onglet,setOnglet,onJustifier,onRevoir}:{s:any;compteId:string;onglet:Onglet;setOnglet:(o:Onglet)=>void;onJustifier:(id:string)=>void;onRevoir:(id:string)=>void}){
 const b=s.comptabilite,transferts:any[]=(b?.ecritures||[]).filter((e:any)=>e.compteId===compteId&&(e.nature==='transfert'||/→/.test(e.libelle))).slice().reverse().slice(0,20);
 const aTraiter:any[]=(b?.rapprochements||[]).filter((r:any)=>r.compteId===compteId&&!r.remplacePar).map((r:any)=>etatRapprochement(s,r)).filter((r:any)=>r.reste||r.aRevoir).reverse();
 const bouton=(k:Onglet,l:string)=><TouchableOpacity accessibilityRole="tab" accessibilityLabel={l} aria-selected={onglet===k} onPress={()=>setOnglet(k)} style={{flex:1,minHeight:40,alignItems:'center',justifyContent:'center',borderBottomWidth:2,borderColor:onglet===k?Colors.accent:'transparent'}}><Text style={{color:onglet===k?Colors.accent:Colors.inkSoft,fontWeight:'700',fontSize:14}}>{l}{k==='justifier'&&aTraiter.length?' · '+aTraiter.length:''}</Text></TouchableOpacity>;
 const ligne=(id:string,titre:string,detail:string,montant:string,onPress?:()=>void)=>{const corps=<><View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={{color:Colors.ink,fontSize:15,fontWeight:'600'}}>{titre}</Text><Text style={{color:Colors.inkMuted,fontSize:12.5}}>{detail}</Text></View><Text style={{color:Colors.ink,fontSize:15,fontWeight:'700'}}>{montant}</Text>{onPress?<Text style={{color:Colors.accent,fontSize:18}}>›</Text>:null}</>,style={flexDirection:'row' as const,alignItems:'center' as const,gap:10,minHeight:52,borderBottomWidth:1,borderColor:Colors.hairline};
  return onPress?<TouchableOpacity key={id} accessibilityRole="button" accessibilityLabel={titre+' '+montant} onPress={onPress} style={style}>{corps}</TouchableOpacity>:<View key={id} style={style}>{corps}</View>;};
 const signe=(n:number)=>(n>0?'+ ':'− ')+formatMontant(Math.abs(n)).replace(/\s*FCFA$/,'');
 const liste=onglet==='justifier'?aTraiter.map(r=>r.aRevoir?ligne(r.id,periodeEcart(b,r),'À revérifier',r.reste?signe(r.reste):'',()=>onRevoir(r.id)):ligne(r.id,periodeEcart(b,r),'Toucher pour justifier',signe(r.reste),()=>onJustifier(r.id))):transferts.map(e=>ligne(e.id,e.libelle,jourCourt(e.dateISO),signe(e.montant)));
 return <View><View style={{flexDirection:'row'}}>{bouton('historique','Historique')}{bouton('justifier','À justifier')}</View>{liste.length?liste:<Text style={{color:Colors.inkMuted,fontSize:14,paddingVertical:14}}>{onglet==='justifier'?'Rien à justifier.':'Aucun transfert sur ce compte.'}</Text>}</View>;
}
