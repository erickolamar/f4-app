/** Les lignes prises par un coffre : toujours visibles dans le plan, avec leur mention,
 *  sans copie et sans compter dans son argent. */
import React from 'react';
import {Text,View} from 'react-native';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {avanceLigne,coffresActifs,resteLigne} from '../domain/coffre';
import {montantLisible} from '../domain/montants';
import {Colors} from '../constants/theme';

export default function LignesCoffre({type,debut,fin}:{type?:'besoin'|'engagement'|'investissement';debut?:string;fin?:string}){
 const root=useRacineF4().getState();useAppStore();
 const lignes=coffresActifs(root.comptabilite).flatMap(c=>(c.liste||[]).filter(l=>(l.dateISO||!debut&&!fin)&&(!type||(l.nature||'besoin')===type)&&(!debut||l.dateISO!>=debut)&&(!fin||l.dateISO!<=fin)&&!l.source&&(resteLigne(l)>0||avanceLigne(l)>0)).map(l=>({l,coffre:c.nom}))).sort((a,b)=>(a.l.dateISO||'9999').localeCompare(b.l.dateISO||'9999'));
 if(!lignes.length)return null;
 return <View testID="f4-lignes-coffre" style={{marginTop:6}}>{lignes.map(({l,coffre})=><View key={l.id} style={{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:10,paddingHorizontal:14,marginBottom:6,borderWidth:1,borderColor:Colors.border,borderRadius:16}}>
  <View style={{flex:1,minWidth:0}}><Text style={{color:Colors.ink,fontSize:16,fontWeight:'700'}}>{l.libelle}</Text><Text style={{color:Colors.gray500,fontSize:12}}>{l.dateISO?new Date(l.dateISO+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):'Sans date'} · dans le coffre « {coffre} » · non compté{avanceLigne(l)?' · à régulariser':''}</Text></View>
  <Text style={{color:Colors.ink,fontSize:16,fontWeight:'700'}}>{montantLisible(resteLigne(l)||avanceLigne(l))}</Text></View>)}</View>;
}
