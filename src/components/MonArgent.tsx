import {poches} from '../domain/codesComptes';
import {demanderCotisation} from './demandeCotisation';
import VignettePorte from './coffre/VignettePorte';
import CoffreFenetre from './CoffreFenetre';
import ComptesFenetre from './ComptesFenetre';
import {compteursCoffre} from '../domain/coffre';
import {jourISO} from '../programmes/finance';
import React,{useState} from 'react';
import {Platform,StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import FeuilleSuivi from './FeuilleSuivi';
import {useAppStore} from '../store/useAppStore';
import {Colors} from '../constants/theme';
import {montantLisible} from '../domain/montants';
import FenetresArgent from './fenetres/FenetresArgent';
import {cibleDepuisMonArgent,type Cible} from '../domain/fenetresVue';
import {monArgent,type LigneArgent} from '../domain/monArgent';
import {formaterDate} from '../domain/diagnostic';

type Cle='courants'|'epargnes'|'recuperer'|'coffres';
const LIBRE='#6fb6e8',PRETE='#b9a0ee',COFFRE='#e0a458';
export default function MonArgent({onClose}:{onClose:()=>void}){
 const store=useAppStore(),a=monArgent(store),[ouvert,setOuvert]=useState<Cle>(),[coffre,setCoffre]=useState<string>(),[ajout,setAjout]=useState(false),[fenetre,setFenetre]=useState<Cible>(),[compte,setCompte]=useState<string>();
 // Épargnes et cotisations ont leurs fenêtres ; sur mobile natif, le détail simple reste.
 const ouvrir=(cle:Cle)=>{if(Platform.OS==='web'&&cle==='epargnes')setFenetre(cibleDepuisMonArgent(useAppStore.getState()));else setOuvert(cle);};
 const pluriel=(n:number,mot:string)=>n+' '+mot+(n>1?'s':'');
 const rubriques:{cle:Cle;icone:keyof typeof Ionicons.glyphMap;nom:string;detail:string;valeur:string}[]=[
  ...(a.courants.length?[{cle:'courants' as Cle,icone:'wallet-outline' as const,nom:'Comptes courants',detail:pluriel(a.courants.length,'compte'),valeur:montantLisible(a.disponible)}]:[]),
  ...(a.reserves.length||a.cotisations.length?[{cle:'epargnes' as Cle,icone:'shield-outline' as const,nom:'Épargnes',detail:[a.reserves.length?pluriel(a.reserves.length,'compte'):'',a.cotisations.length?pluriel(a.cotisations.length,'cotisation'):''].filter(Boolean).join(' · '),valeur:montantLisible(a.epargne+a.enTontine)}]:[]),
  ...(a.prets.length?[{cle:'recuperer' as Cle,icone:'return-down-back-outline' as const,nom:'Argent à récupérer',detail:pluriel(new Set(a.prets.map(p=>p.nom.toLowerCase())).size,'personne'),valeur:montantLisible(a.aRecuperer)}]:[]),
  ...(a.coffres.length?[{cle:'coffres' as Cle,icone:'lock-closed-outline' as const,nom:'Coffres-forts',detail:pluriel(a.coffres.length,'coffre'),valeur:''}]:[]),
 ];
 const parts=[{nom:'Disponible',montant:a.disponible,couleur:Colors.positive},...(a.epargne?[{nom:'Épargne libre',montant:a.epargne,couleur:LIBRE}]:[]),...(a.recuperable?[{nom:'À récupérer',montant:a.recuperable,couleur:PRETE}]:[]),...(a.auCoffre?[{nom:'Au coffre',montant:a.auCoffre,couleur:COFFRE}]:[]),...(a.enTontine?[{nom:'En tontine',montant:a.enTontine,couleur:'#6aa8e8'}]:[])];
 const lignes=(l:LigneArgent[],total:number)=><>{l.map((x,i)=><View key={i} style={s.lg}><Text style={s.lgNom}>{x.nom}{x.note?' · '+x.note:''}</Text><Text style={s.lgValeur}>{montantLisible(x.montant)}</Text></View>)}<View style={s.lg}><Text style={s.lgNom}>Total</Text><Text style={[s.lgValeur,{color:Colors.accent}]}>{montantLisible(total)}</Text></View></>;
 return <><FeuilleSuivi titre="Mon argent" testID="f4-mon-argent" plein onClose={onClose} onRetour={onClose} pied={<View style={{paddingHorizontal:8,paddingBottom:8}}><TouchableOpacity testID="f4-plus-cotisation" accessibilityRole="button" accessibilityLabel="Nouvelle cotisation" onPress={()=>{onClose();demanderCotisation();}} style={s.plusCotisation}><Text style={s.plusCotisationTexte}>+ Cotisation</Text></TouchableOpacity></View>}>
   <View style={s.contenu}>
    <View style={s.total}><View style={s.entete}><Text style={s.petit}>Tout mon argent</Text><TouchableOpacity testID="f4-mon-argent-ajouter" accessibilityRole="button" hitSlop={12} onPress={()=>setAjout(true)}><Text style={s.ajouter}>+ Ajouter un compte</Text></TouchableOpacity></View><Text testID="f4-mon-argent-total" style={s.gros}>{montantLisible(a.total)} <Text style={s.unite}>FCFA</Text></Text>
     {a.total>0?<View style={s.barre}>{parts.filter(p=>p.montant>0).map(p=><View key={p.nom} style={{flex:p.montant,backgroundColor:p.couleur}}/>)}</View>:null}
     <View style={s.grille}>{parts.map(p=><View key={p.nom} style={s.part}><View style={{flexDirection:'row',alignItems:'center',gap:6}}><View style={[s.point,{backgroundColor:p.couleur}]}/><Text style={s.partNom}>{p.nom}</Text></View><Text style={s.partValeur}>{p.nom==='Au coffre'?'•••':montantLisible(p.montant)}</Text></View>)}</View>
     {a.manque?<Text style={[s.note,{paddingTop:9,color:Colors.negative}]}>Coffre à régulariser : il manque {montantLisible(a.manque)}</Text>:null}
     {a.incertain?<Text testID="f4-mon-argent-incertain" style={[s.note,{paddingTop:9}]}>Incertain, non compté : {montantLisible(a.incertain)}</Text>:null}
    </View>
    <Text style={s.section}>Où se trouve mon argent</Text>
    <View style={s.grille}>{rubriques.map((r,i)=>{const large=rubriques.length%2===1&&i===rubriques.length-1;return <TouchableOpacity key={r.cle} testID={'f4-mon-argent-'+r.cle} accessibilityRole="button" accessibilityLabel={r.nom+', '+(r.valeur||r.detail)} onPress={()=>ouvrir(r.cle)} style={[s.case,large&&s.large]}>
     {r.cle==='coffres'?<VignettePorte modele={a.coffres[0].coffre.modele} taille={large?52:44}/>:<View style={s.icone}><Ionicons name={r.icone} size={21} color={Colors.accent}/></View>}<View style={{flex:1,minWidth:0}}><Text style={s.caseNom}>{r.nom}</Text><Text style={s.partNom}>{r.detail}</Text></View><Text style={s.caseValeur}>{r.valeur}</Text></TouchableOpacity>;})}</View>
   </View>
  </FeuilleSuivi>
  {ouvert?<FeuilleSuivi titre={rubriques.find(r=>r.cle===ouvert)!.nom} testID="f4-mon-argent-detail" onClose={()=>setOuvert(undefined)}>
   {ouvert==='courants'?<>{store.comptabilite?null:lignes(a.courants,a.disponible)}<View style={[s.grille,{marginTop:4}]}>{poches(store).filter(p=>p.genre==='C').map(p=><TouchableOpacity key={p.id} testID={'f4-compte-'+p.code} accessibilityRole="button" accessibilityLabel={p.nom+', '+p.code} onPress={()=>setCompte(p.id)} style={[s.case,{minHeight:104}]}><View style={{flexDirection:'row',alignSelf:'stretch',justifyContent:'space-between'}}><Ionicons name="wallet-outline" size={20} color={Colors.accent}/><Text style={{color:Colors.accent,fontSize:12,fontWeight:'700'}}>{p.code}</Text></View><Text numberOfLines={1} style={s.caseNom}>{p.nom}</Text><Text style={s.caseValeur}>{montantLisible(store.comptabilite!.comptes.find(c=>c.id===p.id)!.solde)}</Text></TouchableOpacity>)}</View><Text style={s.note}>Ce solde est celui du Focus.</Text></>:ouvert==='recuperer'?<>{a.prets.map(p=><View key={p.id} style={s.lg}><View style={{flex:1,minWidth:0}}><View style={{flexDirection:'row',justifyContent:'space-between',gap:10}}><Text style={s.lgValeur}>{p.nom}</Text><Text style={s.lgValeur}>{montantLisible(p.montant)}</Text></View><Text style={s.partNom}>{p.certain?'Certain':'Incertain'} · {p.dateISO?'prévu le '+formaterDate(p.dateISO):'à planifier'}{p.recu?' · déjà reçu '+montantLisible(p.recu):''}</Text>{p.motif?<Text style={s.partNom}>Motif : {p.motif}</Text>:null}</View></View>)}</>:ouvert==='coffres'?<>{a.coffres.map(x=>{const k=compteursCoffre(x.coffre,jourISO());return <TouchableOpacity key={x.coffre.id} testID={'f4-coffre-'+x.coffre.nom} accessibilityRole="button" accessibilityLabel={'Ouvrir le coffre '+x.coffre.nom} onPress={()=>{setOuvert(undefined);setCoffre(x.coffre.id);}} style={s.carte}><VignettePorte modele={x.coffre.modele} taille={72}/><View style={{flex:1,minWidth:0}}><Text style={s.lgValeur}>{x.coffre.nom}</Text><Text style={s.partNom}>Niveau {k.niveau} · {k.preservation} j de préservation</Text></View><Ionicons name="chevron-forward" size={18} color={Colors.accent}/></TouchableOpacity>;})}</>:<>{a.reserves.length?lignes(a.reserves,a.epargne):null}{a.confie?<Text style={s.note}>{montantLisible(a.confie)} confiés par d’autres ne sont pas comptés.</Text>:null}
    {a.cotisations.map(c=><View key={c.id} style={s.lg}><View style={{flex:1,minWidth:0}}><Text style={s.lgValeur}>{c.libelle}</Text><Text style={s.partNom}>{montantLisible(c.montantPeriodique)} · {c.frequence}{c.retourMontant?' · tour attendu '+montantLisible(c.retourMontant)+(c.retourDate?' le '+formaterDate(c.retourDate.slice(0,10)):''):''}</Text></View></View>)}
</>}
   <View style={{height:8}}/></FeuilleSuivi>:null}
  {compte?<ComptesFenetre compte={compte} onClose={()=>setCompte(undefined)}/>:null}
  {fenetre?<FenetresArgent cible={fenetre} onClose={()=>setFenetre(undefined)}/>:null}
  {ajout?<ComptesFenetre ajout onClose={()=>setAjout(false)}/>:null}
  {coffre?<CoffreFenetre coffreId={coffre} onClose={()=>setCoffre(undefined)}/>:null}
 </>;
}
const chiffres={fontVariant:['tabular-nums' as const]};
const s=StyleSheet.create({
 plusCotisation:{minHeight:52,borderRadius:16,borderWidth:1,borderColor:Colors.accent,alignItems:'center',justifyContent:'center',backgroundColor:'#f1c77718'},plusCotisationTexte:{color:Colors.accent,fontWeight:'700',fontSize:16},
 contenu:{paddingTop:6,paddingBottom:12},total:{borderWidth:1,borderColor:'#8a7446',borderRadius:20,backgroundColor:Colors.darkSoft,padding:18},petit:{fontSize:15,color:Colors.inkMuted},gros:{fontSize:40,lineHeight:50,fontWeight:'700',color:Colors.accent,marginBottom:12,...chiffres},unite:{fontSize:15},
 entete:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:10},ajouter:{fontSize:14,fontWeight:'700',color:Colors.accent},
 barre:{flexDirection:'row',height:8,borderRadius:4,overflow:'hidden',gap:2,marginBottom:12},grille:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:8},part:{width:'48.7%',borderWidth:1,borderColor:Colors.gray200,borderRadius:13,paddingHorizontal:11,paddingVertical:9},point:{width:8,height:8,borderRadius:2},partNom:{fontSize:13,lineHeight:18,color:Colors.inkMuted},partValeur:{fontSize:19,fontWeight:'700',color:Colors.ink,marginTop:2,...chiffres},
 section:{fontSize:13,fontWeight:'700',letterSpacing:1,textTransform:'uppercase',color:Colors.accent,marginTop:22,marginBottom:8},
 case:{width:'48.7%',minHeight:150,padding:13,gap:8,alignItems:'flex-start',borderWidth:1,borderColor:Colors.gray200,borderRadius:16,backgroundColor:Colors.darkSoft},large:{width:'100%',minHeight:72,flexDirection:'row',alignItems:'center',gap:12},icone:{width:40,height:40,borderRadius:13,backgroundColor:Colors.canvas,alignItems:'center',justifyContent:'center'},caseNom:{fontSize:15.5,lineHeight:21,fontWeight:'600',color:Colors.ink},caseValeur:{fontSize:19,fontWeight:'700',color:Colors.ink,...chiffres},
 carte:{flexDirection:'row',alignItems:'center',gap:12,padding:10,marginTop:8,borderWidth:1,borderColor:Colors.gray200,borderRadius:16},
 lg:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:10,paddingVertical:11,borderTopWidth:1,borderColor:Colors.gray200},lgNom:{flex:1,fontSize:15,color:Colors.inkMuted},lgValeur:{fontSize:15,fontWeight:'600',color:Colors.ink,...chiffres},note:{fontSize:13,lineHeight:19,color:Colors.inkMuted,paddingTop:8},
});
