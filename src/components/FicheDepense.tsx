import React,{useMemo,useState} from 'react';
import {Text,View} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {ficheDepense,posteDepense} from '../domain/ficheDepense';
import type {CibleAjustement} from '../domain/exploration';
import type {ReferenceEcheance} from '../domain/resultatsTypes';
import {bornesPeriode} from '../domain/periode';
import {jourISO} from '../programmes/finance';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import {Action,Champ,u} from '../programmes/ui';
import {FiltreFiche,LienFiche,type FiltrePeriode} from './NavigationFiche';
import FicheInfo from './FicheInfo';

export default function FicheDepense({cible,visible,onClose,onAjuster,onEcheance,onPaiement,onModifier,onOptions}:{cible:CibleAjustement;visible:boolean;onClose:()=>void;onAjuster:(c:CibleAjustement,periode?:{debutISO:string;finISO:string})=>void;onEcheance:(s:ReferenceEcheance)=>void;onPaiement:(id:string)=>void;onModifier?:()=>void;onOptions?:()=>void}){
 const store=useAppStore(),poste=posteDepense(store,cible),ponctuel=cible.dateISO||(poste&&(cible.type==='charge'?('periode' in poste&&poste.periode==='Ponctuel'&&'dateSpecifique' in poste?poste.dateSpecifique:undefined):'datePrevue' in poste?poste.datePrevue:'datePrevueRemb' in poste?poste.datePrevueRemb:undefined));
 const [filtre,setFiltre]=useState<FiltrePeriode>(ponctuel?'periode':'mois'),[du,setDu]=useState(ponctuel||jourISO()),[au,setAu]=useState(ponctuel||jourISO()),[vue,setVue]=useState<'resume'|'dates'|'paiements'|'methode'>('resume'),[page,setPage]=useState(0);
 const bornes=bornesPeriode(filtre==='periode'?'mois':filtre,new Date());
 const calcul=useMemo(()=>{try{return {f:ficheDepense(store,cible,filtre==='periode'?du:jourISO(bornes.debut),filtre==='periode'?au:jourISO(bornes.fin)),erreur:''};}catch(e){return {f:undefined,erreur:(e as Error).message};}},[store,cible.type,cible.id,filtre,du,au]);
 const f=calcul.f,choisir=(v:typeof vue)=>{setVue(v);setPage(0);};
 const lignes=vue==='dates'?f?.echeances:vue==='paiements'?f?.paiements:undefined;
 return <FicheInfo visible={visible} onClose={onClose} onRetour={vue!=='resume'?()=>choisir('resume'):undefined} cleContenu={vue+'|'+page+'|'+filtre} titre={vue==='dates'?'Les échéances':vue==='paiements'?'Les paiements':vue==='methode'?'Comprendre la comparaison':poste?.libelle||'Fiche de dépense'} valeur="" unite="" explication="" contenuAvant={<View style={{gap:8}}>
  <Text style={u.meta}>{store.contexteMini?.titre||'Mon F4'}{f?' · '+formaterDate(f.du)+' → '+formaterDate(f.au):''}</Text>
  {vue==='resume'?<FiltreFiche valeur={filtre} onChange={v=>{setFiltre(v);setPage(0);}}/>:null}
 </View>} contenuApres={<View style={{gap:16}}>
  {calcul.erreur?<Text style={u.texte}>{calcul.erreur}</Text>:null}
  {f&&vue==='resume'?<>
   <View style={{flexDirection:'row',gap:12,flexWrap:'wrap'}}>{[['Prévu',f.prevu],['Réalisé · affecté',f.realise],['Écart',f.ecart]].map(([label,n])=><View key={label} style={{flex:1,minWidth:85}}><Text style={u.meta}>{label}</Text><Text style={[u.section,{fontSize:21}]}>{formatMontant(Number(n))}</Text></View>)}</View>
   <Text style={u.texte}>{f.reste>0?'Encore dû : '+formatMontant(f.reste):f.economies>0?'Économie confirmée : '+formatMontant(f.economies):f.depassement>0?'Dépassement : '+formatMontant(f.depassement):f.historique?'Échéances réglées sur cette période.':'Planification · aucun paiement enregistré sur cette période.'}</Text>
   <Action label="Ajuster cette dépense" onPress={()=>onAjuster(cible,{debutISO:f.du,finISO:f.au})}/>
   <LienFiche label="Voir les échéances" detail={f.echeances.length+' date(s)'} onPress={()=>choisir('dates')}/>
   {f.historique?<LienFiche label="Voir les paiements et leur provenance" onPress={()=>choisir('paiements')}/>:null}
   <LienFiche label="Comprendre ou changer la comparaison" onPress={()=>choisir('methode')}/>
   {onModifier?<LienFiche label="Modifier la planification du poste" onPress={onModifier}/>:null}{onOptions?<LienFiche label="Plus d’actions sur ce poste" onPress={onOptions}/>:null}
  </>:null}
  {f&&vue==='methode'?<>
   <Text style={u.texte}>Le prévu suit les règles applicables aux dates choisies. Le réalisé est affecté à ces mêmes échéances ; une avance peut avoir été payée à une autre date. L’écart n’est pas une économie confirmée.</Text>
   <Text style={u.texte}>Déboursé aux dates de paiement de cette période : {formatMontant(f.decaisse)}.</Text>
   {f.comparables?<Text style={u.meta}>{f.comparables} occurrence(s) réglée(s) et documentée(s) avant aujourd’hui · moyenne {formatMontant(f.moyenne!)} · maximum {formatMontant(f.maximum!)}.{f.incomplets?' '+f.incomplets+' occurrence(s) incomplète(s) exclue(s) de cette référence.':''}</Text>:null}
   {!f.complet?<Text style={u.meta}>Des paiements anciens n’ont pas de référence vérifiable ; aucune comparaison historique certaine n’est inventée.</Text>:null}
   <Champ label="Début de comparaison" value={du} onChange={setDu} date/><Champ label="Fin de comparaison" value={au} onChange={setAu} date/><Action label="Comparer ces dates" onPress={()=>{setFiltre('periode');choisir('resume');}}/>
  </>:null}
  {f&&vue==='dates'?f.echeances.slice(page*5,page*5+5).map(e=><LienFiche key={e.cle} label={formaterDate(e.dateISO)} detail={formatMontant(e.reste)+' dus · '+formatMontant(e.paye)+' réglés'} onPress={()=>onEcheance(e.source)}/>):null}
  {f&&vue==='paiements'?f.paiements.slice(page*5,page*5+5).map(v=><LienFiche key={v.id} label={formaterDate(v.date)+' · '+v.libelle} detail={formatMontant(v.montantReel)} onPress={()=>onPaiement(v.id)}/>):null}
  {lignes&&page>0?<LienFiche label="Les cinq précédents" onPress={()=>setPage(n=>n-1)}/>:null}{lignes&&lignes.length>(page+1)*5?<LienFiche label="Voir les cinq suivants" onPress={()=>setPage(n=>n+1)}/>:null}
 </View>}/>;
}
