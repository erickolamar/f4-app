import React,{useState} from 'react';
import {Text,TouchableOpacity,View,Platform} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {dateLocale,dateValide,jourISO} from './finance';
import {Colors} from '../constants/theme';
export interface PropsDateProgramme {label:string;value:string;onChange:(s:string)=>void;raccourcis?:'reel'|'prevision'|'aucun';minISO?:string;maxISO?:string}
export default function DateProgramme({label,value,onChange,raccourcis='aucun',minISO,maxISO}:PropsDateProgramme){
 const [ouvert,setOuvert]=useState(false),[temp,setTemp]=useState(new Date());
 const min=minISO||(raccourcis==='prevision'?jourISO():undefined),max=maxISO||(raccourcis==='reel'?jourISO():undefined);
 const erreur=value&&(!dateValide(value)||min&&value<min||max&&value>max);
 const choisir=(n:number)=>{const d=new Date();d.setDate(d.getDate()+n);onChange(jourISO(d));};
 return <View style={{marginBottom:12,gap:8}}><Text style={{fontSize:14,color:Colors.inkSoft}}>{label.replace(/\s*\(AAAA-MM-JJ\)/i,'')}</Text>
  <TouchableOpacity onPress={()=>{setTemp(dateValide(value)?dateLocale(value):new Date());setOuvert(true);}} accessibilityRole="button" accessibilityLabel={label} style={{minHeight:48,padding:12,backgroundColor:Colors.darkSoft,borderRadius:12}}><Text style={{fontSize:16,color:Colors.ink}}>{dateValide(value)?dateLocale(value).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}):'Choisir une date'} ▾</Text></TouchableOpacity>
  {raccourcis!=='aucun'?<View style={{flexDirection:'row',gap:8}}>{[[0,'Aujourd’hui'],[raccourcis==='reel'?-1:1,raccourcis==='reel'?'Hier':'Demain']].map(([n,l])=><TouchableOpacity key={l} accessibilityRole="button" accessibilityLabel={l+' · '+label} onPress={()=>choisir(Number(n))} style={{minHeight:48,padding:12,justifyContent:'center'}}><Text style={{color:Colors.accent,fontSize:16}}>{l}</Text></TouchableOpacity>)}</View>:null}
  {erreur?<Text accessibilityRole="alert" style={{fontSize:14,color:Colors.negative}}>Date invalide ou hors de la période autorisée.</Text>:null}
  {ouvert?<View><DateTimePicker value={temp} mode="date" display={Platform.OS==='ios'?'spinner':'default'} minimumDate={min&&dateValide(min)?dateLocale(min):undefined} maximumDate={max&&dateValide(max)?dateLocale(max):undefined} onChange={(evt,d)=>{if(Platform.OS==='ios'){if(d)setTemp(d);}else{setOuvert(false);if(evt.type==='set'&&d)onChange(jourISO(d));}}}/>{Platform.OS==='ios'?<View style={{flexDirection:'row',gap:12}}><TouchableOpacity accessibilityRole="button" accessibilityLabel={'Annuler · '+label} onPress={()=>setOuvert(false)} style={{minHeight:48,padding:12}}><Text style={{color:Colors.ink}}>Annuler</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel={'Valider la date · '+label} onPress={()=>{onChange(jourISO(temp));setOuvert(false);}} style={{minHeight:48,padding:12}}><Text style={{color:Colors.accent}}>Valider la date</Text></TouchableOpacity></View>:null}</View>:null}
 </View>;
}
