import React from 'react';
import {View,Text,TouchableOpacity,StyleSheet} from 'react-native';
import FicheInfo from './FicheInfo';
import {Icone} from './Icone';
import {useAppStore} from '../store/useAppStore';
import {Colors} from '../constants/theme';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {arrondi} from '../programmes/finance';
import {arbreExplication,fluxExplication,type FluxExplication,type NoeudExplication} from '../domain/exploration';
import type {ResultatsFinanciers} from '../domain/resultats';

/** Chemin, dans le détail des dépenses, du plus petit groupe qui réunit les mouvements d'un poste. */
function cheminDe(n:NoeudExplication,cles:Set<string>,chemin:string[]=[]):string[]{
 const enfant=n.enfants.find(e=>[...cles].every(c=>e.flux.some(f=>f.cle===c)));
 return enfant?cheminDe(enfant,cles,[...chemin,enfant.id]):chemin;
}
type Props={visible:boolean;resultats:ResultatsFinanciers;onClose:()=>void;onEntrees:()=>void;onSorties:()=>void;onPoste:(chemin:string[])=>void;onJour:(iso:string)=>void;onJours:()=>void;onTenue:()=>void;onDiagnostic:()=>void;onCompleter:()=>void};

/** Les faits d'abord : ce qui entre, ce qui sort, ce qui pèse, ce qui coince. Le diagnostic vient ensuite, à la demande. */
export default function MaSituation({visible,resultats:r,onClose,onEntrees,onSorties,onPoste,onJour,onJours,onTenue,onDiagnostic,onCompleter}:Props){
 const store=useAppStore(),d=r.diagnostic,a=r.analyse,base=d.baseISF;
 const flux:FluxExplication[]=base?.flux||fluxExplication(store,r);
 const entrees=base?.entrees??d.ressourcesMini??d.totalEntrees,sorties=arrondi((base?.depenses??d.totalSorties)+(base?.epargne??d.totalEpargne)+(base?.placements??d.totalPlacements)),marge=arrondi(entrees-sorties);
 const epargnePlacements=arrondi(sorties-(base?.depenses??d.totalSorties));
 const depenses=flux.filter(f=>f.compartiment==='depenses'),totalDepenses=depenses.reduce((n,f)=>n+f.montant,0),arbre=arbreExplication(flux,'depenses');
 const groupes=new Map<string,FluxExplication[]>();
 for(const f of depenses){const k=f.source?f.source.type+'|'+f.source.id:f.libelle;groupes.set(k,[...(groupes.get(k)||[]),f]);}
 const postes=[...groupes.values()].map(fs=>({nom:fs[0].libelle.replace(' · impayé',''),montant:arrondi(fs.reduce((n,f)=>n+f.montant,0)),cles:new Set(fs.map(f=>f.cle))})).sort((x,y)=>y.montant-x.montant).slice(0,3);
 const calculable=d.isfCalculable!==false&&entrees>0;
 const tenue=r.tenue.etat==='risque'?'Rupture le '+formaterDate(r.tenue.dateRisqueISO!):r.tenue.etat==='fragile'?'Marge fragile':r.tenue.etat==='incomplet'?'À compléter':'Vous tenez';
 const chevron=<Text style={s.chevron}>›</Text>;
 const ligne=(label:string,valeur:string,onPress?:()=>void,fort?:boolean)=>{const contenu=<><Text style={[s.label,fort&&s.labelFort]}>{label}</Text><View style={s.droite}><Text style={[s.valeur,fort&&s.valeurFort,fort&&marge<0&&{color:Colors.negative}]}>{valeur}</Text>{onPress?chevron:null}</View></>;
  return onPress?<TouchableOpacity accessibilityRole="button" accessibilityLabel={label+' : '+valeur+'. Détailler'} style={s.ligne} onPress={onPress}>{contenu}</TouchableOpacity>:<View style={s.ligne}>{contenu}</View>;};
 return <FicheInfo visible={visible} onClose={onClose} titre="Ma situation" valeur="" unite="" explication=""
  contenuAvant={<View testID="f4-ma-situation" style={s.corps}>
   <Text style={s.periode}>{formaterDate(base?.debutISO||r.referenceISO)} → {formaterDate(base?.finISO||r.finISO)}</Text>
   {a.dateRisqueISO?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Voir le premier jour difficile" style={s.alerte} onPress={()=>onJour(a.dateRisqueISO!)}><View style={{flex:1}}><Text style={s.petit}>Premier jour difficile</Text><Text style={s.date}>Le {formaterDate(a.dateRisqueISO)}</Text><Text style={s.petit}>{a.manquePremier>0?<>Il manque <Text style={s.manque}>{formatMontant(a.manquePremier)}</Text> ce jour-là.</>:'Financement à sécuriser.'}</Text></View>{chevron}</TouchableOpacity>:null}
   {calculable?<Text style={s.phrase}>Sur 100 qui entrent,{'\n'}<Text style={{color:Colors.accent}}>{Math.round(sorties/entrees*100)} sortent.</Text></Text>:<Text style={s.phrase}>Il manque vos entrées pour faire le calcul.</Text>}
   <View style={s.carte}>
    {ligne('Entrées prévues',formatMontant(entrees),onEntrees)}
    {ligne('Sorties prévues',formatMontant(sorties),onSorties)}
    {epargnePlacements>0?<Text style={s.dont}>dont {formatMontant(epargnePlacements)} d’épargne et de placements</Text>:null}
    {calculable?ligne(marge<0?'Il manque sur la période':'Votre marge',formatMontant(Math.abs(marge)),undefined,true):null}
   </View>
   {postes.length?<><Text style={s.titre}>Ce qui pèse le plus <Text style={s.sousTitre}>sur les dépenses</Text></Text><View style={s.carte}>
    {postes.map(p=><TouchableOpacity key={p.nom+[...p.cles][0]} accessibilityRole="button" accessibilityLabel={'Détailler '+p.nom} style={s.poste} onPress={()=>onPoste(cheminDe(arbre,p.cles))}>
     <View style={s.posteLigne}><Text style={s.label} numberOfLines={1}>{p.nom}</Text><View style={s.droite}><Text style={s.valeur}>{formatMontant(p.montant)}</Text>{chevron}</View></View>
     <View style={s.jauge}><View style={[s.rempli,{width:(totalDepenses?Math.max(2,p.montant/totalDepenses*100):0)+'%' as `${number}%`}]}/></View>
    </TouchableOpacity>)}
   </View></>:null}
   <View style={s.carte}>
    {ligne('Jours difficiles',d.joursDifficiles.length?d.joursDifficiles.length+' période(s)':'Aucun',d.joursDifficiles.length?onJours:undefined)}
    {ligne(r.tenue.revenuConnu?'Jusqu’au prochain revenu':store.contexteMini?'Jusqu’à la fin du projet':'Les 92 prochains jours',tenue,onTenue)}
   </View>
  </View>}
  pied={<TouchableOpacity accessibilityRole="button" style={s.action} onPress={()=>{onClose();(calculable?onDiagnostic:onCompleter)();}}><Text style={s.actionTexte}>{calculable?'Voir mon diagnostic':'Compléter mes informations'}</Text><Icone nom="fleche" couleur={Colors.canvas}/></TouchableOpacity>}/>;
}
const s=StyleSheet.create({
 corps:{gap:12},periode:{fontSize:13,lineHeight:19,color:Colors.inkMuted},phrase:{fontSize:24,lineHeight:31,fontWeight:'600',color:Colors.ink},
 carte:{backgroundColor:Colors.darkSoft,borderRadius:18,borderWidth:1,borderColor:Colors.hairline,paddingHorizontal:14},
 ligne:{minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},
 label:{fontSize:15,lineHeight:22,color:Colors.inkSoft,flexShrink:1},labelFort:{color:Colors.ink,fontWeight:'600'},droite:{flexDirection:'row',alignItems:'center',gap:8},
 valeur:{fontSize:15,lineHeight:22,fontWeight:'600',color:Colors.ink},dont:{fontSize:12,lineHeight:18,color:Colors.inkMuted,textAlign:'right',marginTop:-8,paddingBottom:8},valeurFort:{fontSize:18,lineHeight:25,color:Colors.accent},chevron:{fontSize:18,color:Colors.inkMuted},
 titre:{fontSize:15,lineHeight:22,fontWeight:'600',color:Colors.ink},sousTitre:{fontSize:13,fontWeight:'400',color:Colors.inkMuted},
 poste:{paddingVertical:10},posteLigne:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},jauge:{height:4,borderRadius:2,backgroundColor:Colors.hairline,marginTop:7},rempli:{height:4,borderRadius:2,backgroundColor:Colors.accent},
 alerte:{flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:18,borderWidth:1,borderColor:Colors.negative+'66',backgroundColor:Colors.negativeSoft},petit:{fontSize:14,lineHeight:21,color:Colors.inkSoft},date:{fontSize:20,lineHeight:27,fontWeight:'600',color:Colors.ink},manque:{color:Colors.negative,fontWeight:'600'},
 action:{minHeight:52,paddingHorizontal:16,borderRadius:14,backgroundColor:Colors.accent,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},actionTexte:{fontSize:17,lineHeight:24,fontWeight:'600',color:Colors.canvas},
});
