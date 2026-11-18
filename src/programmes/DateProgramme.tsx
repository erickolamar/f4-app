import React, {useState} from 'react';
import {Text,TouchableOpacity,View} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {dateLocale,jourISO} from './finance';
import {Colors} from '../constants/theme';
export default function DateProgramme({label,value,onChange}:{label:string;value:string;onChange:(s:string)=>void}){
 const [ouvert,setOuvert]=useState(false);return <View style={{marginBottom:12}}><Text style={{fontSize:14,color:Colors.inkSoft,marginBottom:6}}>{label}</Text><TouchableOpacity onPress={()=>setOuvert(true)} accessibilityLabel={label} style={{minHeight:46,padding:12,backgroundColor:Colors.darkSoft,borderRadius:12}}><Text style={{fontSize:16,color:Colors.ink}}>{value||'Choisir une date'}</Text></TouchableOpacity>{ouvert&&<DateTimePicker value={value?dateLocale(value):new Date()} mode="date" onChange={(_,d)=>{setOuvert(false);if(d)onChange(jourISO(d));}}/>}</View>;
}
