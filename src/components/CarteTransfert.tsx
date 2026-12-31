import React from 'react';
import {Text,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useAppStore} from '../store/useAppStore';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';
import {lireTransfert} from '../domain/codesComptes';
import {montantCoffre} from '../domain/coffre';
import {etatTontine} from '../domain/fenetresArgent';

type T=NonNullable<ReturnType<typeof lireTransfert>>;
const solde=(s:any,p:T['de'])=>{if(p.genre==='CF'){const c=s.comptabilite.coffres.find((c:any)=>c.id===p.id);return montantCoffre(c);}
 if(p.genre==='T'){const e=etatTontine(s.investissements.find((i:any)=>i.id===p.id));return e.bloque+e.garde;}
 return s.comptabilite.comptes.find((c:any)=>c.id===p.id)?.solde||0;};
/** Ce qui empêche le transfert, dit avant de valider. Les règles existantes restent les mêmes. */
export function blocage(s:any,t:T):string|undefined{
 if(t.de.genre==='CF')return 'Le coffre s’ouvre selon sa règle. Ouvrez sa fenêtre.';
 if(t.de.genre==='T'){const e=etatTontine(s.investissements.find((i:any)=>i.id===t.de.id));if(t.montant>e.garde)return e.garde?'La tontine ne détient que '+formatMontant(e.garde)+'.':'Argent bloqué jusqu’à votre tour.';if(t.vers.id!==s.comptabilite.gestionDefaut)return 'La tontine reverse vers votre compte courant par défaut.';return;}
 if(t.vers.genre==='T'){const i=s.investissements.find((i:any)=>i.id===t.vers.id),e=etatTontine(i);if(!e.aConfirmer.length)return 'Aucune cotisation à verser aujourd’hui.';if(t.montant!==i.montantPeriodique)return 'La cotisation est de '+formatMontant(i.montantPeriodique)+'.';if(t.de.id!==s.comptabilite.gestionDefaut)return 'La cotisation se paie avec votre compte courant par défaut.';return;}
 if(t.montant>solde(s,t.de))return t.de.nom+' ne contient que '+formatMontant(solde(s,t.de))+'.';
}
export function executerTransfert(s:any,t:T,id:string,dateISO:string){
 const b=blocage(s,t);if(b)throw Error(b);
 if(t.vers.genre==='CF')s.executerCompte({id,type:'coffre_alimenter',coffreId:t.vers.id,compteId:t.de.id,montant:t.montant});
 else if(t.de.genre==='T')s.executerFenetre({id,type:'tontine_transferer',invId:t.de.id,montant:t.montant});
 else if(t.vers.genre==='T')s.executerFenetre({id,type:'tontine_verser',invId:t.vers.id,echeances:[etatTontine(s.investissements.find((i:any)=>i.id===t.vers.id)).aConfirmer[0]]});
 else s.executerCompte({id,type:'transfert',de:t.de.id,vers:t.vers.id,montant:t.montant,dateISO});
}
export default function CarteTransfert({t}:{t:T}){
 const s:any=useAppStore(),b=blocage(s,t);
 const cote=(p:T['de'],signe:number)=><View style={{flex:1,minWidth:0,padding:11,borderRadius:15,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,gap:3}}>
  <Text style={{color:Colors.accent,fontSize:12,fontWeight:'700',letterSpacing:.5}}>{p.code}</Text><Text numberOfLines={1} style={{color:Colors.ink,fontSize:15,fontWeight:'700'}}>{p.nom}</Text>
  {p.genre==='CF'?<Text style={{color:Colors.inkSoft,fontSize:13}}>•••</Text>:<><Text style={{color:Colors.inkMuted,fontSize:12.5}}>{b?'Solde':signe>0?'Il y aura':'Il restera'}</Text><Text style={{color:Colors.inkSoft,fontSize:17,fontWeight:'600'}}>{formatMontant(solde(s,p)+(b?0:signe*t.montant)).replace(/\s*FCFA$/,'')}</Text></>}</View>;
 return <View testID="f4-saisie-transfert" style={{borderRadius:18,padding:13,gap:11,backgroundColor:'#ffffff0d'}}>
  <Text style={{color:Colors.accent,fontSize:24,fontWeight:'700'}}>{formatMontant(t.montant)} <Text style={{fontSize:13,color:Colors.inkSoft,fontWeight:'500'}}>Transfert</Text></Text>
  <View style={{flexDirection:'row',alignItems:'center',gap:7}}>{cote(t.de,-1)}<Ionicons name="arrow-forward" size={20} color={Colors.accent}/>{cote(t.vers,1)}</View>
  <Text style={{color:b?Colors.negative:Colors.inkMuted,fontSize:13}}>{b||'Ni dépense ni entrée : votre argent change de place.'}</Text></View>;
}
