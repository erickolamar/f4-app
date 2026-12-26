/** Parcours guidé · ce que vous avez : le courant que F4 utilise, et les réserves. */
import React,{useState} from 'react';
import {ScrollView,StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import ZoneSaisie from '../components/ZoneSaisie';
import FicheInfo from '../components/FicheInfo';
import {LienFiche} from '../components/NavigationFiche';
import {useAppStore} from '../store/useAppStore';
import {totauxComptes,type CommandeCompte,type CompteF4} from '../domain/comptes';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';
import {Bouton,g} from './Guides';

const uid=()=>'soldes-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
/** « poche 8 000 » : le dernier nombre est le montant, le reste est le nom. */
export function lireSolde(texte:string){
 const m=texte.trim().match(/^(.*?)[\s:]*(\d[\d\s.,  ]*k?)\s*(?:f|fcfa)?$/i);if(!m)return null;
 const brut=m[2].replace(/[\s\u202f\u00a0]/g,'').replace(',','.'),nom=m[1].trim(),montant=/k$/i.test(brut)?Number(brut.slice(0,-1))*1000:Number(brut.replace(/\.(?=\d{3}$)/,''));
 return nom&&Number.isFinite(montant)&&montant>=0?{nom:nom[0].toUpperCase()+nom.slice(1),montant,reserve:/épargne|epargne|tontine|réserve|reserve/i.test(nom)}:null;
}
export const comptesDeclares=(comptes:CompteF4[]=[])=>comptes.filter(c=>c.solde!==0||!['principal','epargne-principale'].includes(c.id));

export default function Soldes({onTermine}:{onTermine:()=>void}){
 const s=useAppStore(),b=s.comptabilite;
 const [texte,setTexte]=useState(''),[message,setMessage]=useState(''),[fiche,setFiche]=useState<string>(),[retrait,setRetrait]=useState(false);
 const comptes=comptesDeclares(b?.comptes),totaux=b?totauxComptes(b):{gestion:s.soldeActuel,epargne:s.epargne.solde},ouvert=comptes.find(c=>c.id===fiche);
 const executer=(c:CommandeCompte,dit:string)=>{try{if(!useAppStore.getState().comptabilite)useAppStore.getState().executerCompte({id:uid(),type:'initialiser'});useAppStore.getState().executerCompte(c);setMessage(dit);return true;}catch(e){setMessage((e as Error).message);return false;}};
 const valider=()=>{const x=lireSolde(texte);if(!x){setMessage('Écrivez un nom puis un montant, par exemple « compte 12000 ».');return;}
  if(executer({id:uid(),type:'declarer',nom:x.nom,nature:x.reserve?'epargne':'gestion',solde:x.montant},x.reserve?'Mis en réserve : non compté dans le Focus.':'Courant : compté dans le Focus.'))setTexte('');};
 const basculer=(c:CompteF4)=>executer({id:uid(),type:'nature',compteId:c.id,nature:c.nature==='gestion'?'epargne':'gestion'},c.nom+(c.nature==='gestion'?' : réserve.':' : courant.'));
 return <View style={{flex:1}}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:10}}>
  <Text style={g.sur}>CONSULTATION · 1 / 4</Text><Text style={g.titre}>Ce que vous avez</Text>
  <ZoneSaisie zoneId="guide-solde" etoile={false} halo={!comptes.length} accessibilityLabel="Compte et montant" placeholder="compte 12000" value={texte} onChangeText={v=>{setTexte(v);setMessage('');}} onSubmitEditing={valider}/>
  {message?<Text accessibilityRole="alert" style={l.compris}>{message}</Text>:null}
  {comptes.map(c=>{const reserve=c.nature==='epargne';return <View key={c.id} style={l.rangee}>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel={c.nom+' : '+(reserve?'réserve':'courant')+'. Toucher pour changer'} onPress={()=>basculer(c)} style={[l.compte,reserve&&l.reserve]}>
    <View style={{flex:1,minWidth:0}}><Text style={l.nom}>{c.nom}</Text><Text style={l.role}>{reserve?'◇ Réserve':'● Courant'} · toucher pour changer</Text></View><Text style={[l.montant,reserve&&{color:Colors.gray400}]}>{formatMontant(c.solde)}</Text></TouchableOpacity>
   <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Fiche du compte '+c.nom} onPress={()=>{setRetrait(false);setFiche(c.id);}} style={l.plus}><Text style={l.plusTexte}>⋯</Text></TouchableOpacity>
  </View>;})}
  {comptes.length?<View style={l.total}><Text style={g.meta}>Solde du Focus · comptes courants</Text><Text style={l.gros}>{formatMontant(totaux.gestion)}</Text>{totaux.epargne?<Text style={g.meta}>Réserves : {formatMontant(totaux.epargne)}, non comptées</Text>:null}</View>:null}
 </ScrollView><View style={{padding:16}}><Bouton label="J’ai terminé cette partie" disabled={!comptes.length&&!s.soldeActuel} onPress={onTermine}/></View>
 {ouvert?<FicheInfo visible onClose={()=>{setFiche(undefined);setRetrait(false);}} titre={ouvert.nom} cleContenu={ouvert.id} valeur={formatMontant(ouvert.solde)} unite="" explication="" contenuApres={<View style={{gap:12}}>
  <Text style={g.meta}>{ouvert.nature==='epargne'?'Réserve':'Compte courant'} · aujourd’hui</Text>
  {ouvert.nature==='epargne'?<LienFiche label={ouvert.aAutrui?'✓ Cet argent n’est pas à moi':'Cet argent n’est pas à moi'} detail={ouvert.aAutrui?'Hors de votre épargne. Toucher pour annuler.':'Argent confié : il ne sera pas compté dans votre épargne.'} onPress={()=>executer({id:uid(),type:'autrui',compteId:ouvert.id,aAutrui:!ouvert.aAutrui},ouvert.aAutrui?ouvert.nom+' : compté dans votre épargne.':ouvert.nom+' : argent confié, hors de votre épargne.')}/>:null}
  <LienFiche label={retrait?'Confirmer le retrait':'Retirer ce compte'} detail={retrait?'Le compte et son solde de '+formatMontant(ouvert.solde)+' seront retirés.':undefined} onPress={()=>{if(!retrait){setRetrait(true);return;}if(executer({id:uid(),type:'supprimer',compteId:ouvert.id},ouvert.nom+' retiré.'))setFiche(undefined);}}/>
 </View>}/>:null}
 </View>;
}
const l=StyleSheet.create({
 compris:{color:Colors.positive,fontSize:15},rangee:{flexDirection:'row',gap:6,alignItems:'stretch'},
 compte:{flex:1,flexDirection:'row',alignItems:'center',gap:10,minHeight:70,borderRadius:16,borderWidth:1,borderColor:Colors.hairline,backgroundColor:Colors.darkSoft,paddingHorizontal:14,paddingVertical:10},reserve:{borderStyle:'dashed'},
 nom:{color:Colors.ink,fontSize:21,fontWeight:'600'},role:{color:Colors.gray400,fontSize:14},montant:{color:Colors.accent,fontSize:21,fontWeight:'700'},plus:{width:40,alignItems:'center',justifyContent:'center'},plusTexte:{color:Colors.gray400,fontSize:22},
 total:{borderRadius:18,borderWidth:1,borderColor:Colors.hairline,padding:14,gap:4},gros:{color:Colors.accent,fontSize:42,fontWeight:'800'},
});
