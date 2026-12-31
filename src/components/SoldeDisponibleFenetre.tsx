import ComptesFenetre from './ComptesFenetre';
import TransfertEpargneFenetre from './TransfertEpargneFenetre';
import HistoriqueSoldeFenetre from './HistoriqueSoldeFenetre';
import React,{useState} from 'react';
import MonArgent from './MonArgent';
import {View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import FicheInfo from './FicheInfo';
import FichePaiement from './FichePaiement';
import {LienFiche} from './NavigationFiche';
import {Icone} from './Icone';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {ecouterCotisation} from './demandeCotisation';
/** Le premier clic donne le solde. La liste et l'actualisation suivent l'intention. */
export default function SoldeDisponibleFenetre({onClose,onActualiser}:{onClose:()=>void;onActualiser:()=>void}){
 const [transfert,setTransfert]=useState(false),[comptes,setComptes]=useState(false),[argent,setArgent]=useState(false);
 const store=useAppStore(),[mouvementsVisibles,setMouvementsVisibles]=useState(false),[preuve,setPreuve]=useState(false),[paiement,setPaiement]=useState<string>();
 const mouvements=[...store.validations.filter(v=>!v.annulePar&&!v.annulationDe&&(!!store.contexteMini||!v.programmeId)).map(v=>({id:v.id,date:v.date,libelle:v.libelle,montant:-v.montantReel,paiement:true})),...store.suiviFinancier.encaissements.filter(e=>!e.annulePar&&!e.annulationDe).map(e=>({id:e.id,date:e.dateISO,libelle:e.libelle,montant:e.montant,paiement:false}))].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 React.useEffect(()=>ecouterCotisation(onClose),[onClose]);
 if(argent)return <MonArgent onClose={()=>setArgent(false)}/>;
 if(comptes)return <ComptesFenetre onClose={()=>setComptes(false)}/>;
 if(transfert)return <TransfertEpargneFenetre onClose={()=>setTransfert(false)}/>;
 if(mouvementsVisibles)return <HistoriqueSoldeFenetre onClose={()=>setMouvementsVisibles(false)}/>;
 return <><FicheInfo animerMontant visible={!paiement} fixerEntete cleContenu={mouvementsVisibles?'mouvements':'solde'} onClose={onClose} onRetour={mouvementsVisibles?()=>setMouvementsVisibles(false):undefined} titre={mouvementsVisibles?'Paiements et entrées':'Solde disponible'} valeur={mouvementsVisibles?'':store.soldeActuel.toLocaleString('fr-FR')} unite={mouvementsVisibles?'':'FCFA'} explication=""
 contenuApres={<View>{!mouvementsVisibles?<View style={[s.intentions,{gap:16}]}>
 <TouchableOpacity accessibilityRole="button" accessibilityLabel="Voir les mouvements du solde" style={s.intention} onPress={()=>setMouvementsVisibles(true)}><View style={s.icone}><Icone nom="historique" taille={20} couleur={Colors.ink}/></View><Text style={s.texte}>Mouvements</Text></TouchableOpacity>
 <TouchableOpacity accessibilityRole="button" accessibilityLabel={store.contexteMini?'Enregistrer une opération':'Mettre à jour mon solde'} style={s.intention} onPress={onActualiser}><View style={s.icone}><Icone nom="reglage" taille={20} couleur={Colors.ink}/></View><Text style={s.texte}>Actualiser</Text></TouchableOpacity>
 {!store.contexteMini&&!store.contexteRevision?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Transférer entre solde et épargne" style={s.intention} onPress={()=>setTransfert(true)}><View style={s.icone}><Icone nom="epargne" taille={20} couleur={Colors.ink}/></View><Text style={s.texte}>Transférer</Text></TouchableOpacity>:null}
 </View>:<>
 {!mouvements.length?<Text style={s.meta}>Aucun paiement ni encaissement enregistré.</Text>:null}
 {mouvements.map((m,i)=>{const contenu=<><View style={{flex:1,minWidth:0}}><Text style={s.texte}>{m.libelle}</Text><Text style={s.meta}>{m.paiement?'Paiement':'Entrée reçue'}</Text></View><Text style={s.montant}>{m.montant>0?'+':''}{formatMontant(m.montant)}</Text></>;return <View key={m.id}>{!i||m.date!==mouvements[i-1].date?<Text style={s.date}>{formaterDate(m.date)}</Text>:null}{m.paiement?<TouchableOpacity accessibilityRole="button" accessibilityLabel={'Ouvrir le paiement '+m.libelle} style={s.mouvement} onPress={()=>setPaiement(m.id)}>{contenu}</TouchableOpacity>:<View style={s.mouvement}>{contenu}</View>}</View>;})}
 <LienFiche label="À propos de cet historique" onPress={()=>setPreuve(!preuve)}/>{preuve?<Text style={s.meta}>Paiements et encaissements identifiables dans F4. Cette liste ne reconstitue pas un ancien solde ni les transferts à partir de données absentes.</Text>:null}
 </>}{!store.contexteMini&&!store.contexteRevision?<LienFiche label={store.comptabilite?'D’où vient ce solde ?':'Répartir mon solde par compte'} onPress={()=>setComptes(true)}/>:null}{!store.contexteMini&&!store.contexteRevision?<LienFiche label="Mon argent" onPress={()=>setArgent(true)}/>:null}</View>}/>{paiement?<FichePaiement id={paiement} onClose={()=>setPaiement(undefined)}/>:null}</>;
}
const s=StyleSheet.create({intentions:{flexDirection:'row',gap:32,paddingTop:12,paddingBottom:4},intention:{minWidth:72,minHeight:80,alignItems:'center',gap:8},icone:{width:44,height:44,borderRadius:22,backgroundColor:Colors.darkSoft,alignItems:'center',justifyContent:'center'},texte:{fontSize:16,lineHeight:23,color:Colors.ink,fontWeight:'500'},meta:{fontSize:14,lineHeight:21,color:Colors.inkSoft},date:{fontSize:13,lineHeight:20,color:Colors.inkMuted,marginTop:20,marginBottom:4},mouvement:{minHeight:64,paddingVertical:12,flexDirection:'row',alignItems:'center',gap:12,borderBottomWidth:1,borderBottomColor:Colors.hairline},montant:{fontSize:16,lineHeight:23,color:Colors.ink,fontWeight:'500',flexShrink:1,maxWidth:'48%',textAlign:'right'}});
