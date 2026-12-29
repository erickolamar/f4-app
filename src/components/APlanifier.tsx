import ZoneSaisie from './ZoneSaisie';
import React,{useState} from 'react';
import {Pressable,ScrollView,StyleSheet,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {aPlanifier,type APlanifier as Element} from '../domain/aPlanifier';
import {classerPhrase,enregistrerClassement,rangementPonctuel} from '../domain/rangement';
import {lirePhrase} from '../domain/phraseDepense';
import {jourISO} from '../programmes/finance';
import {formatMontant} from '../utils/finance';
import DateProgramme from '../programmes/DateProgramme';
import Modal from '../jyo/FinancialModal';
import {AccesListe,CadreListe,ListeEnregistree} from './ListeDepenses';

const NATURES={besoin:'Besoin',engagement:'Engagement',investissement:'Investissement'} as const;
/** Icône de la première ligne du Plan et fenêtre « À planifier ». */
/** `direct` : la même fenêtre de saisie, ouverte sur une seule ligne depuis les rappels. */
export default function APlanifier({direct}:{direct?:{cle:string;onClose:()=>void}}={}){
 const root=useRacineF4().getState(),store=useAppStore();
 const vise=()=>direct?aPlanifier(useAppStore.getState(),true).find(e=>e.type+e.id===direct.cle):undefined;
 const [ouvert,setOuvert]=useState(!!direct),[texte,setTexte]=useState(''),[note,setNote]=useState(''),[choisi,setChoisi]=useState<Element|undefined>(vise);
 const [montant,setMontant]=useState(()=>vise()?.montant?String(vise()!.montant):''),[date,setDate]=useState(()=>vise()?.dateISO||''),[liste,setListe]=useState(false);
 if(store.contexteMini)return null;
 const elements=aPlanifier(root),total=elements.reduce((n,e)=>n+(e.type==='entree'||e.type==='coffre'?0:e.montant),0),retours=elements.filter(e=>e.type==='entree').length,nus=elements.filter(e=>!e.montant).length;
 const fermer=()=>{setOuvert(false);setChoisi(undefined);setNote('');setTexte('');direct?.onClose();};
 const termine=()=>{setNote('');setChoisi(undefined);direct?.onClose();};
 const ouvrirElement=(e:Element)=>{setChoisi(e);setMontant(e.montant?String(e.montant):'');setDate(e.dateISO||'');setNote('');};
 const ajouter=()=>{
  const t=texte.trim();if(!t)return;
  try{
   const chiffre=!!(lirePhrase(t,jourISO()).montant??lirePhrase(t,jourISO()).lignes[0]?.m);
   const c=classerPhrase(t,jourISO(),{choix:rangementPonctuel(t),montant:1});
   if(c.erreur){setNote(c.erreur);return;}
   if(chiffre){enregistrerClassement(c,store,{gardeSansDate:true});setNote(c.rangement==='habitude'?c.nom+' revient : à ranger avec les habitudes, après confirmation.':!c.sansDate?c.nom+' a une date : sa place est dans '+(c.rangement==='besoin'?'les besoins':'les engagements')+', après confirmation.':'');}
   else{
    if(c.rangement==='habitude'){setNote('Une dépense qui revient a besoin d’un montant.');return;}
    const d=c.sansDate?undefined:c.echeances[0]?.date;
    if(c.rangement==='engagement')store.addEngagement({libelle:c.nom,categorie:c.categorie,montant:0,echelonne:false,datePrevueRemb:d});
    else store.addBesoin({libelle:c.nom,categorie:c.categorie,montant:0,datePrevue:d});
    setNote('');
   }
   setTexte('');
  }catch(e){setNote(e instanceof Error?e.message:'Ajout impossible.');}
 };
 const garder=()=>{
  if(!choisi)return;
  if(choisi.coffre){
   try{store.executerCompte({id:'aplanifier-'+Date.now().toString(36),type:'coffre_ligne_modifier',coffreId:choisi.coffre.coffreId,ligneId:choisi.coffre.ligneId,nature:choisi.coffre.nature,dateISO:date});termine();}
   catch(e){setNote(e instanceof Error?e.message:'Modification impossible.');}
   return;
  }
  const n=Number(montant.replace(/\s/g,'').replace(',','.'))||0;
  if(n<0){setNote('Le montant ne peut pas être négatif.');return;}
  try{
   if(choisi.type==='entree'){const e=store.entrees.find(e=>e.id===choisi.id);if(date&&e)store.updateEntree(e.id,{periode:'Ponctuel',dateSpecifique:date,receptions:e.receptions?.map(r=>({...r,occurrenceISO:date}))});}
   else if(choisi.type==='investissement')store.updateInvestissement(choisi.id,{montantPeriodique:n||choisi.montant,dateDebut:date,statut:date?'actif':'en_attente'});
   else if(choisi.type==='besoin')store.updateBesoin(choisi.id,{montant:n,datePrevue:date||undefined});
   else store.updateEngagement(choisi.id,{montant:n,datePrevueRemb:date||undefined});
   termine();
  }catch(e){setNote(e instanceof Error?e.message:'Modification impossible.');}
 };
 return <>
  {direct?null:<TouchableOpacity testID="f4-a-planifier" accessibilityRole="button" accessibilityLabel={'À planifier : '+elements.length} onPress={()=>setOuvert(true)} style={s.icone}>
   <Ionicons name="calendar-outline" size={21} color={Colors.accent}/>
   {elements.length?<View style={s.pastille}><Text style={s.compte}>{elements.length}</Text></View>:null}
  </TouchableOpacity>}
  {ouvert?<Modal visible transparent animationType="slide" onRequestClose={fermer}>
   <View style={s.voile}><Pressable accessibilityLabel="Fermer" style={StyleSheet.absoluteFill} onPress={fermer}/>
    <View testID="f4-a-planifier-fenetre" style={s.feuille}>
     <View style={s.poignee}/>
     <View style={s.tete}>{choisi&&!direct?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Retour à la liste à planifier" onPress={()=>{setChoisi(undefined);setNote('');}} style={s.rond}><Text style={{color:Colors.accent,fontSize:26}}>‹</Text></TouchableOpacity>:null}
      <Text style={s.titre}>{choisi?choisi.libelle:'À planifier'}</Text>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer À planifier" onPress={fermer} style={s.rond}><Text style={{color:Colors.accent,fontSize:20}}>✕</Text></TouchableOpacity></View>
     {!choisi?<Text style={s.resume}>{elements.length?elements.length+(retours?' élément':' dépense')+(elements.length>1?'s':'')+' à compléter'+(total?' · '+formatMontant(total):'')+(nus?' · '+nus+' sans montant':''):'Rien à planifier.'}</Text>:null}
     {note?<Text accessibilityRole="alert" style={s.note}>{note}</Text>:null}
     {choisi?<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:12}}>
      {choisi.coffre?<><Text style={s.libelle}>Reste à payer : {formatMontant(choisi.montant)} · dans le coffre « {choisi.coffre.nom} »</Text>
       {choisi.coffre.nature==='investissement'?null:<TouchableOpacity accessibilityRole="button" accessibilityLabel={'Nature : '+choisi.coffre.nature} onPress={()=>setChoisi({...choisi,coffre:{...choisi.coffre!,nature:choisi.coffre!.nature==='besoin'?'engagement':'besoin'}})} style={s.secondaire}><Text style={{color:Colors.ink,fontWeight:'600'}}>{NATURES[choisi.coffre.nature]}  ⇄</Text></TouchableOpacity>}</>
      :choisi.type==='entree'?<Text style={s.libelle}>Retour attendu : {formatMontant(choisi.montant)}</Text>:<><Text style={s.libelle}>Montant (FCFA)</Text>
      <TextInput accessibilityLabel="Montant à planifier" value={montant} onChangeText={setMontant} keyboardType="numeric" placeholder="Pas encore connu" placeholderTextColor={Colors.inkMuted} style={s.champ}/></>}
      <DateProgramme label="Date prévue (facultative)" value={date} onChange={setDate} minISO={jourISO()} raccourcis="prevision"/>
      {date?<TouchableOpacity accessibilityRole="button" onPress={()=>setDate('')} style={{minHeight:44,justifyContent:'center'}}><Text style={{color:Colors.accent}}>Retirer la date</Text></TouchableOpacity>:null}
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Garder" onPress={garder} style={s.bouton}><Text style={s.boutonTexte}>Garder</Text></TouchableOpacity>
      {choisi.coffre?<Text style={s.libelle}>Une fois réglé, confirmez le paiement dans la liste du coffre.</Text>:choisi.type==='entree'?null:choisi.type==='besoin'&&choisi.montant>0?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Faire la liste" onPress={()=>setListe(true)} style={s.secondaire}><Text style={{color:Colors.ink,fontWeight:'600'}}>Faire la liste, payer</Text></TouchableOpacity>:choisi.type==='investissement'?null:<AccesListe cible={{posteId:choisi.id}} style={{alignSelf:'center'}}/>}
     </ScrollView>:<>
      <ScrollView style={{flexShrink:1}} contentContainerStyle={{gap:8}} keyboardShouldPersistTaps="handled">
       {elements.map(e=><TouchableOpacity key={e.type+e.id} testID="f4-a-planifier-ligne" accessibilityRole="button" accessibilityLabel={'Planifier '+e.libelle} onPress={()=>ouvrirElement(e)} style={s.ligne}>
        <View style={{flex:1,minWidth:0}}><Text numberOfLines={1} style={s.nom}>{e.libelle}</Text><Text style={s.libelle}>{e.coffre?NATURES[e.coffre.nature]+' · dans le coffre « '+e.coffre.nom+' »':e.type==='investissement'?'Investissement':e.type==='besoin'?'Besoin':e.type==='entree'?'Argent prêté':'Engagement'}{e.dateISO?' · le '+e.dateISO.split('-').reverse().join('/'):''}</Text></View>
        <View style={{alignItems:'flex-end'}}><Text style={e.montant?s.montant:s.libelle}>{e.montant?formatMontant(e.montant):'Montant ?'}</Text><Text style={{color:Colors.accent,fontSize:12}}>Planifier ›</Text></View>
       </TouchableOpacity>)}
      </ScrollView>
      <ZoneSaisie zoneId="aplanifier" cadre={{marginTop:10}} accessibilityLabel="Écrire une dépense à planifier" value={texte} onChangeText={setTexte} onSubmitEditing={ajouter} placeholder="Réparer la moto"/>
     </>}
    </View>
   </View>
  </Modal>:null}
  {liste&&choisi?<Modal visible animationType="slide" onRequestClose={()=>setListe(false)}><CadreListe><ListeEnregistree contexte="personnel" cible={{posteId:choisi.id}} onClose={()=>{setListe(false);setChoisi(undefined);}}/></CadreListe></Modal>:null}
 </>;
}
const s=StyleSheet.create({
 icone:{width:44,height:44,borderRadius:12,alignItems:'center',justifyContent:'center'},pastille:{position:'absolute',top:2,right:0,minWidth:17,height:17,borderRadius:9,paddingHorizontal:3,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center'},compte:{fontSize:11,fontWeight:'700',color:Colors.canvas},
 voile:{flex:1,justifyContent:'flex-end',backgroundColor:'#000000aa'},feuille:{width:'100%',maxWidth:480,alignSelf:'center',maxHeight:'86%',backgroundColor:Colors.darkSoft,borderTopLeftRadius:22,borderTopRightRadius:22,paddingHorizontal:16,paddingTop:8,paddingBottom:16},
 poignee:{width:44,height:4,borderRadius:2,backgroundColor:'#47677f',alignSelf:'center',marginBottom:6},tete:{flexDirection:'row',alignItems:'center'},titre:{flex:1,fontSize:19,fontWeight:'700',color:Colors.accent},rond:{width:44,height:44,alignItems:'center',justifyContent:'center'},
 resume:{fontSize:13,color:Colors.inkSoft,marginBottom:10},note:{fontSize:13.5,color:Colors.white,backgroundColor:'#ffffff1a',borderRadius:12,padding:10,marginBottom:8,textAlign:'center'},
 ligne:{flexDirection:'row',alignItems:'center',gap:12,minHeight:58,borderWidth:1,borderColor:'#ffffff26',borderRadius:14,paddingHorizontal:14,paddingVertical:8},nom:{fontSize:15,fontWeight:'600',color:Colors.white},libelle:{fontSize:12.5,color:Colors.inkSoft},montant:{fontSize:16,fontWeight:'700',color:Colors.accent},
 saisie:{flexDirection:'row',gap:8,marginTop:10},champ:{minHeight:48,borderWidth:1,borderColor:'#ffffff33',borderRadius:12,paddingHorizontal:12,color:Colors.white,fontSize:16},plus:{width:48,borderRadius:12,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center'},
 bouton:{minHeight:48,borderRadius:12,backgroundColor:Colors.accent,alignItems:'center',justifyContent:'center'},boutonTexte:{color:Colors.canvas,fontWeight:'700',fontSize:16},secondaire:{minHeight:48,borderRadius:12,borderWidth:1,borderColor:'#ffffff33',alignItems:'center',justifyContent:'center'},
});
