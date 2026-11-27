import {IconeCategorie} from './Icone';
import usePlanAjustement from '../hooks/usePlanAjustement';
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

export default function FicheDepense({simulation=false,cible,visible,onClose,onAjuster,onEcheance,onPaiement,onModifier,onOptions}:{simulation?:boolean;cible:CibleAjustement;visible:boolean;onClose:()=>void;onAjuster:(c:CibleAjustement,periode?:{debutISO:string;finISO:string})=>void;onEcheance:(s:ReferenceEcheance)=>void;onPaiement:(id:string)=>void;onModifier?:()=>void;onOptions?:()=>void}){
 const reel=useAppStore(),h=usePlanAjustement(),store=simulation&&h.simulation?h.simulation.vue:reel,poste=posteDepense(store,cible),ponctuel=cible.dateISO||(poste&&(cible.type==='charge'?('periode' in poste&&poste.periode==='Ponctuel'&&'dateSpecifique' in poste?poste.dateSpecifique:undefined):'datePrevue' in poste?poste.datePrevue:'datePrevueRemb' in poste?poste.datePrevueRemb:undefined));
 const [filtre,setFiltre]=useState<FiltrePeriode>(ponctuel?'periode':'mois'),[du,setDu]=useState(ponctuel||jourISO()),[au,setAu]=useState(ponctuel||jourISO()),[vue,setVue]=useState<'resume'|'dates'|'paiements'|'methode'|'parametres'|'exceptions'|'exclusions'|'regle'|'options'|'actions'>('resume'),[page,setPage]=useState(0);
 const bornes=bornesPeriode(filtre==='periode'?'mois':filtre,new Date());
 const calcul=useMemo(()=>{try{return {f:ficheDepense(store,cible,filtre==='periode'?du:jourISO(bornes.debut),filtre==='periode'?au:jourISO(bornes.fin)),erreur:''};}catch(e){return {f:undefined,erreur:(e as Error).message};}},[store,cible.type,cible.id,filtre,du,au]);
 const [regleChoisie,setRegleChoisie]=useState<any>();
 const cfg=poste as any;
 const parametres=[['Catégorie',cfg?.categorie],['Caisse',cfg?.caisse],['Observation',cfg?.commentaire],['Montant paramétré',cfg&&formatMontant(cfg.montant)],['Fréquence',cfg?.periode],['Type',cfg?.type],['Date prévue',cfg?.dateSpecifique||cfg?.datePrevue||cfg?.datePrevueRemb],['À partir du',cfg?.dateDebut||cfg?.dateEffet],['Jour du mois',cfg?.jourDuMois],['Moment',cfg?.moment],['Projet',store.contexteMini?.titre],['Prêteur',cfg?.preteur],['Date d’alerte',cfg?.dateAlerte]].filter(([,v])=>v!==undefined&&v!==null&&v!=='');
 const regles=vue==='exceptions'?cfg?.periodesException:vue==='exclusions'?cfg?.periodesExclusion:undefined;
 const f=calcul.f,choisir=(v:typeof vue)=>{setVue(v);setPage(0);};
 const lignes=vue==='dates'?f?.echeances:vue==='paiements'?f?.paiements:undefined;
 if(!poste&&vue!=='paiements')return <FicheInfo visible={visible} onClose={onClose} titre="Dépense archivée" valeur="" unite="" explication="Le paramétrage de ce poste n’est plus disponible. Les paiements et leurs traces restent conservés." contenuApres={f?.historique?<LienFiche label="Voir les paiements et leur provenance" onPress={()=>choisir('paiements')}/>:undefined}/>;
 return <FicheInfo visible={visible} onClose={onClose} onRetour={vue!=='resume'?()=>choisir(vue==='regle'?regleChoisie?.tranches?'exceptions':'exclusions':vue==='exceptions'||vue==='exclusions'?'parametres':['parametres','methode','paiements','actions'].includes(vue)?'options':'resume'):undefined} cleContenu={vue+'|'+page+'|'+filtre} pied={poste&&['resume','parametres'].includes(vue)?<Action label="Ajuster cette dépense" onPress={()=>onAjuster(cible,f?{debutISO:f.du,finISO:f.au}:undefined)}/>:undefined} titre={vue==='dates'?'Les échéances':vue==='paiements'?'Les paiements':vue==='methode'?'Comprendre la comparaison':vue==='parametres'?'Paramètres de cette dépense':vue==='exceptions'?'Exceptions paramétrées':vue==='exclusions'?'Exclusions paramétrées':vue==='options'?'Plus de détails':vue==='actions'?'Autres actions':vue==='regle'?'Règle paramétrée':poste?.libelle||'Fiche de dépense'} valeur="" unite="" explication="" contenuAvant={<View style={{gap:8}}>
  <Text style={u.meta}>{simulation?'Simulation · ':''}{store.contexteMini?.titre||'Mon F4'}{f?' · '+formaterDate(f.du)+' → '+formaterDate(f.au):''}</Text>
  {vue==='resume'&&cfg?.categorie?<View style={{flexDirection:'row',alignItems:'center',gap:8}}><IconeCategorie categorie={cfg.categorie} taille={24}/><Text style={u.meta}>{cfg.categorie}</Text></View>:null}
  {vue==='resume'?<FiltreFiche valeur={filtre} onChange={v=>{setFiltre(v);setPage(0);}}/>:null}
 </View>} contenuApres={<View style={{gap:16}}>
  {calcul.erreur?<Text style={u.texte}>{calcul.erreur}</Text>:null}
  {f&&vue==='resume'?<>
   <View style={{flexDirection:'row',gap:12,flexWrap:'wrap'}}>{[['Prévu',f.prevu],['Réalisé · affecté',f.realise],['Écart',f.ecart]].map(([label,n])=><View key={label} style={{flex:1,minWidth:85}}><Text style={u.meta}>{label}</Text><Text style={[u.section,{fontSize:21}]}>{formatMontant(Number(n))}</Text></View>)}</View>
   <LienFiche label="Voir les échéances" detail={f.echeances.length+' date(s) · '+formatMontant(f.reste)+' restant dus'} onPress={()=>choisir('dates')}/>
   <LienFiche label="Plus de détails sur cette dépense" onPress={()=>choisir('options')}/>

  </>:null}
  {vue==='options'?<>{[...(f?.historique&&!simulation?[{label:'Voir les paiements et leur provenance',vue:'paiements' as const}]:[]),{label:'Voir les paramètres de cette dépense',vue:'parametres' as const},{label:'Comprendre ou changer la comparaison',vue:'methode' as const},...(onModifier||onOptions?[{label:'Autres actions sur ce poste',vue:'actions' as const}]:[])].slice(page*3,page*3+3).map(o=><LienFiche key={o.vue} label={o.label} onPress={()=>choisir(o.vue)}/>)}{page>0?<LienFiche label="Options précédentes" onPress={()=>setPage(n=>n-1)}/>:null}{f?.historique&&!simulation&&(onModifier||onOptions)&&page===0?<LienFiche label="Autres options" onPress={()=>setPage(1)}/>:null}</>:null}
  {vue==='actions'?<>{onModifier?<LienFiche label="Modifier la planification du poste" onPress={onModifier}/>:null}{onOptions?<LienFiche label="Plus d’actions sur ce poste" onPress={onOptions}/>:null}</>:null}
  {vue==='parametres'?<>{parametres.slice(page*3,page*3+3).map(([label,value])=><Text key={String(label)} style={u.texte}>{label} : {String(value).match(/^\d{4}-\d{2}-\d{2}/)?formaterDate(String(value).slice(0,10)):String(value)}</Text>)}{page>0?<LienFiche label="Paramètres précédents" onPress={()=>setPage(n=>n-1)}/>:null}{parametres.length>(page+1)*3?<LienFiche label="Autres paramètres" onPress={()=>setPage(n=>n+1)}/>:null}{cfg?.periodesException?.length?<LienFiche label="Voir les exceptions paramétrées" onPress={()=>choisir('exceptions')}/>:null}{cfg?.periodesExclusion?.length?<LienFiche label="Voir les exclusions paramétrées" onPress={()=>choisir('exclusions')}/>:null}</>:null}
  {regles?<>{regles.slice(page*3,page*3+3).map((g:any)=><LienFiche key={g.id} label={formaterDate(g.dateDebut)+' → '+formaterDate(g.dateFin)} detail={g.recurrentAnnuel?'Chaque année':undefined} onPress={()=>{setRegleChoisie(g);choisir('regle');}}/>)}{page>0?<LienFiche label="Règles précédentes" onPress={()=>setPage(n=>n-1)}/>:null}{regles.length>(page+1)*3?<LienFiche label="Autres règles" onPress={()=>setPage(n=>n+1)}/>:null}</>:null}
  {vue==='regle'&&regleChoisie?<><Text style={u.meta}>{formaterDate(regleChoisie.dateDebut)} → {formaterDate(regleChoisie.dateFin)}</Text>{regleChoisie.tranches?.length?regleChoisie.tranches.slice(page*3,page*3+3).map((t:any)=><Text key={t.id} style={u.texte}>{t.jours} · {formatMontant(t.montant)}</Text>):<Text style={u.texte}>Cette période est exclue du planning.</Text>}{page>0?<LienFiche label="Tranches précédentes" onPress={()=>setPage(n=>n-1)}/>:null}{(regleChoisie.tranches?.length||0)>(page+1)*3?<LienFiche label="Autres tranches" onPress={()=>setPage(n=>n+1)}/>:null}</>:null}
  {f&&vue==='methode'?<>
   <Text style={u.texte}>Le prévu suit les règles applicables aux dates choisies. Le réalisé est affecté à ces mêmes échéances ; une avance peut avoir été payée à une autre date. L’écart n’est pas une économie confirmée.</Text>
   <Text style={u.texte}>Déboursé aux dates de paiement de cette période : {formatMontant(f.decaisse)}.</Text>
   {f.comparables?<Text style={u.meta}>{f.comparables} occurrence(s) réglée(s) et documentée(s) avant aujourd’hui · moyenne {formatMontant(f.moyenne!)} · maximum {formatMontant(f.maximum!)}.{f.incomplets?' '+f.incomplets+' occurrence(s) incomplète(s) exclue(s) de cette référence.':''}</Text>:null}
   {!f.complet?<Text style={u.meta}>Des paiements anciens n’ont pas de référence vérifiable ; aucune comparaison historique certaine n’est inventée.</Text>:null}
   <Champ label="Début de comparaison" value={du} onChange={setDu} date/><Champ label="Fin de comparaison" value={au} onChange={setAu} date/><Action label="Comparer ces dates" onPress={()=>{setFiltre('periode');choisir('resume');}}/>
  </>:null}
  {f&&vue==='dates'?f.echeances.slice(page*3,page*3+3).map(e=>simulation&&!reel.charges.some(x=>x.id===cible.id)&&!reel.engagements.some(x=>x.id===cible.id)&&!reel.besoins.some(x=>x.id===cible.id)?<Text key={e.cle} style={u.texte}>{formaterDate(e.dateISO)} · {formatMontant(e.reste)} prévus, aucun paiement créé.</Text>:<LienFiche key={e.cle} label={formaterDate(e.dateISO)} detail={formatMontant(e.reste)+' dus · '+formatMontant(e.paye)+' réglés'} onPress={()=>onEcheance(e.source)}/>):null}
  {f&&vue==='paiements'?f.paiements.slice(page*3,page*3+3).map(v=><LienFiche key={v.id} label={formaterDate(v.date)+' · '+v.libelle} detail={formatMontant(v.montantReel)} onPress={()=>onPaiement(v.id)}/>):null}
  {lignes&&page>0?<LienFiche label="Les précédents" onPress={()=>setPage(n=>n-1)}/>:null}{lignes&&lignes.length>(page+1)*3?<LienFiche label="Voir les suivants" onPress={()=>setPage(n=>n+1)}/>:null}
 </View>}/>;
}
