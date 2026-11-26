import React,{useEffect,useMemo,useState} from 'react';
import {View,Text,TouchableOpacity} from 'react-native';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import usePlanAjustement from '../hooks/usePlanAjustement';
import {programmeAjustement,selectionnerEpisodeProgramme,type EtapeProgramme} from '../domain/programmeAjustement';
import {fluxExplication,type CibleAjustement} from '../domain/exploration';
import {cibleConfig} from '../domain/ajustements';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Colors} from '../constants/theme';
import {Action,Message,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import type {RacineExplication} from './ExplorationFinanciere';
import FicheInfo from './FicheInfo';
const noms:Record<EtapeProgramme,string>={tenir:'Tenir avec mon argent',avenir:'Mes prochaines difficultés',isf:'Améliorer ma sécurité',habitudes:'Améliorer mes habitudes'};
type Vue='defi'|'postes'|'ressources'|'essais'|'etapes'|'details'|'acceptation'|'plus'|'abandon';
/** Un défi et une action au premier niveau. Les essais n'écrivent aucun mouvement réel. */
export default function ProgrammeAjustement({visible,onClose,onPoste,onRapport,onExplorer}:{visible:boolean;onClose:()=>void;onPoste:(c:CibleAjustement)=>void;onRapport:(id:string)=>void;onExplorer:(type:RacineExplication)=>void}){
 const api=useRacineF4();
 const h=usePlanAjustement(),root=api.getState(),p=h.plan;
 const [vue,setVue]=useState<Vue>('defi'),[page,setPage]=useState(0),[erreur,setErreur]=useState('');
 useEffect(()=>{h.commencer({mode:'complet'});h.elargir();},[]);
 useEffect(()=>{if(visible){setVue('defi');setPage(0);}},[visible]);
 const calc=useMemo(()=>{try{return p?{v:programmeAjustement(root,p),erreur:''}:{v:undefined,erreur:''};}catch(e){return{v:undefined,erreur:(e as Error).message};}},[root,p]);
 const v=calc.v,etape=p?.etape||'tenir',etapes:EtapeProgramme[]=h.vueReelle.contexteMini?['tenir','avenir','isf']:['tenir','avenir','isf','habitudes'];
 const episode=v&&p?selectionnerEpisodeProgramme(v.episodes,p):0,ep=v?.episodes[episode];
 const jusqua=etape==='tenir'?v?.risqueCourt?.iso||v?.finCourt:etape==='avenir'?ep?.courant?.debutISO||ep?.debutISO:p?.finISO;
 const pistes=(v?.pistes(jusqua||p?.finISO||'')||[]).filter(x=>etape!=='habitudes'||x.cible.type==='charge'&&cibleConfig(h.vueReelle,x.cible)?.periode!=='Ponctuel');
 const ressources=v?[...new Map(fluxExplication(v.vue,v.r).filter(f=>f.source&&['entree','epargne','investissement'].includes(f.source.type)).map(f=>[f.source!.type+'|'+f.source!.id,{cible:{...f.source!},libelle:f.libelle,montant:f.montant}])).values()]:[];
 const actuel=etape==='tenir'?v?.manqueCourt||0:etape==='avenir'?ep?.courant?.montantNecessaire||0:0;
 const avantCourt=p?.avant.soldesJournaliers.filter(([d])=>d<=(v?.finCourt||''))||[];
 const avantManque=etape==='tenir'?Math.max(0,-Math.min(p?.avant.soldeInitial||0,...avantCourt.map(([,s])=>s))):ep?.montantNecessaire||0;
 const montrer=(e:Vue)=>{setVue(e);setPage(0);setErreur('');};
 const avancer=(accepte=false)=>{try{
  if(!v||!p)return;
  if((etape==='tenir'||etape==='avenir')&&actuel>0&&!accepte){montrer('acceptation');return;}
  const accord=actuel>0?(etape==='tenir'?'tenir:'+v.finCourt+':'+actuel:'risque:'+ep?.debutISO+':'+ep?.courant?.finISO+':'+actuel):undefined;
  if(etape==='tenir')h.progresser('avenir',accord,v.episodes[0]?.debutISO);
  else if(etape==='avenir'&&episode+1<v.episodes.length)h.progresser('avenir',accord,v.episodes[episode+1].debutISO);
  else if(etape==='avenir')h.progresser('isf',accord);
  else if(etape==='isf'&&!h.vueReelle.contexteMini)h.progresser('habitudes');
  else {onRapport(p.id);return;}
  montrer('defi');
 }catch(e){setErreur((e as Error).message);}};
 const valeur=!v?'À vérifier':etape==='isf'?v.r.diagnostic.isfCalculable===false?'À préciser':v.r.diagnostic.isf.toFixed(1)+' %':etape==='habitudes'?v.apresHabitudes?.ratio==null?'À préciser':v.apresHabitudes.ratio.toFixed(1)+' %':formatMontant(actuel);
 const indication=etape==='tenir'||etape==='avenir'?actuel>0?'Manque à traiter le '+(jusqua?formaterDate(jusqua):'…'):etape==='avenir'&&!ep?'Aucun autre épisode difficile projeté.':'Aucun manque projeté sur cette étape.':etape==='isf'?'Sécurité sur la période affichée, après les essais.':'Charges régulières / revenus réguliers.';
 const titres:Partial<Record<Vue,string>>={postes:'Les postes concernés',ressources:'Entrées et programmations',essais:'Mes mesures préparées',etapes:'Les étapes du programme',details:'Comprendre ce défi',acceptation:'Poursuivre avec ce risque ?',plus:'Options du programme',abandon:'Terminer sans appliquer ?'};
 return <FicheInfo visible={visible} onClose={onClose} onRetour={vue!=='defi'?()=>montrer('defi'):undefined} cleContenu={etape+'|'+vue+'|'+episode+'|'+page} titre={titres[vue]||noms[etape]} valeur="" unite="" explication="" contenuAvant={<View style={{gap:8}}><Text style={u.meta}>{p?.titre||'Mon F4'} · {p?'jusqu’au '+formaterDate(p.finISO):'Préparation…'} · étape {etapes.indexOf(etape)+1}/{etapes.length}</Text>{vue==='defi'?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Comprendre ce défi" onPress={()=>montrer('details')} style={{minHeight:80,gap:5,justifyContent:'center'}}><View testID="f4-key-row" style={{flexDirection:'row',alignItems:'baseline'}}><Text testID="f4-key-value" style={{fontSize:38,lineHeight:47,fontWeight:'600',color:actuel>0?Colors.caution:Colors.ink}}>{valeur}</Text></View><Text style={u.texte}>{v?indication:'Le départ ou certaines mesures doivent être vérifiés.'} ›</Text></TouchableOpacity>:null}</View>} contenuApres={<View style={{gap:12}}>
 {erreur||calc.erreur?<Message erreur texte={erreur||calc.erreur}/>:null}
 {calc.erreur&&vue==='defi'?<LienFiche label="Revoir les mesures ou terminer" onPress={()=>montrer('plus')}/>:null}
 {calc.erreur?<Action label="Actualiser le départ du plan" onPress={()=>{try{h.actualiser();setErreur('');}catch(e){setErreur((e as Error).message);}}}/>:null}
 {v&&vue==='defi'?<>
  {(etape==='tenir'||etape==='avenir')&&avantManque>0&&!!p?.modifications.length?<Text style={u.meta}>Manque initial {formatMontant(avantManque)} → {formatMontant(actuel)} · simulation</Text>:null}
  {etape==='tenir'?<Text style={u.meta}>{v.prochaine?'Prochaine entrée certaine : '+formaterDate(v.prochaine):'Aucune entrée certaine annoncée ; vérification jusqu’au '+formaterDate(v.finCourt)+'.'}</Text>:null}
  {etape==='avenir'&&ep?<Text style={u.meta}>Difficulté {episode+1}/{v.episodes.length}</Text>:null}
  {etape==='habitudes'?<Text style={u.meta}>{formatMontant(v.avantHabitudes?.sorties||0)} → {formatMontant(v.apresHabitudes?.sorties||0)} de charges mensuelles à la fin du plan.</Text>:null}
  <Action label={(etape==='tenir'||etape==='avenir')&&actuel===0?'Continuer mon programme':'Choisir une mesure'} onPress={()=>((etape==='tenir'||etape==='avenir')&&actuel===0)?avancer():montrer('postes')}/>
  {(etape==='tenir'||etape==='avenir')&&actuel>0?<LienFiche label="Continuer avec ce risque signalé" onPress={()=>avancer()}/>:null}
  {etape==='isf'||etape==='habitudes'?<LienFiche label={etape==='habitudes'||h.vueReelle.contexteMini?'Examiner le rapport du programme':'Passer aux habitudes'} onPress={()=>avancer()}/>:null}
  <LienFiche label="Plus d’options du programme" onPress={()=>montrer('plus')}/>
 </>:null}
 {v&&vue==='acceptation'?<><Text style={u.section}>{formatMontant(actuel)} restent à couvrir{jusqua?' le '+formaterDate(jusqua):''}.</Text><Text style={u.texte}>Le risque restera visible dans le rapport. Continuer ne le résout pas.</Text><Action label="Poursuivre avec ce risque" onPress={()=>avancer(true)}/><LienFiche label="Rechercher une autre mesure" onPress={()=>montrer('postes')}/></>:null}
 {p&&vue==='plus'?<>{v&&etape==='avenir'&&episode>0?<LienFiche label="Revoir la difficulté précédente" onPress={()=>{try{h.progresser('avenir',undefined,v.episodes[episode-1].debutISO);montrer('defi');}catch(e){setErreur((e as Error).message);}}}/>:null}<LienFiche label="Voir mes mesures préparées" detail={(p?.modifications.length||0)+' essai(s)'} onPress={()=>montrer('essais')}/><LienFiche label="Revenir à une autre étape" onPress={()=>montrer('etapes')}/><LienFiche label="Terminer et examiner le rapport" onPress={()=>p&&onRapport(p.id)}/><LienFiche label="Terminer sans appliquer" onPress={()=>montrer('abandon')}/></>:null}
 {vue==='abandon'?<><Text style={u.texte}>Le scénario et son rapport seront conservés. Vos prévisions ne seront pas modifiées.</Text><Action label="Confirmer la fin sans application" onPress={()=>{try{if(p){h.terminer(p.id,false);onRapport(p.id);}}catch(e){setErreur((e as Error).message);}}}/></>:null}
 {v&&vue==='postes'?<><Text style={u.meta}>Contributions simulées jusqu’au {jusqua?formaterDate(jusqua):'…'}. La fiche du poste consulte les références réelles.</Text>{pistes.slice(page*3,page*3+3).map(x=><LienFiche key={x.cible.type+'|'+x.cible.id} label={x.libelle} detail={formatMontant(x.montant)+' · '+x.raison} onPress={()=>onPoste(x.cible)}/>)}<LienFiche label="Revoir entrées, épargne et placements" onPress={()=>montrer('ressources')}/>{!pistes.length?<Text style={u.texte}>Aucune sortie ajustable identifiée. Complétez les données si nécessaire ; aucune recette ne sera inventée.</Text>:null}{page>0?<LienFiche label="Postes précédents" onPress={()=>setPage(n=>n-1)}/>:null}{pistes.length>(page+1)*3?<LienFiche label="Voir d’autres postes" onPress={()=>setPage(n=>n+1)}/>:null}</>:null}
 {vue==='ressources'?<>{ressources.slice(page*3,page*3+3).map(x=><LienFiche key={x.cible.type+'|'+x.cible.id} label={x.libelle} onPress={()=>onPoste(x.cible)}/>)}{!ressources.length?<Text style={u.texte}>Aucune programmation datée dans cet horizon.</Text>:null}{page>0?<LienFiche label="Ressources précédentes" onPress={()=>setPage(n=>n-1)}/>:null}{ressources.length>(page+1)*3?<LienFiche label="Voir les ressources suivantes" onPress={()=>setPage(n=>n+1)}/>:null}</>:null}
 {vue==='essais'?<>{p?.modifications.slice(page*3,page*3+3).map(m=><View key={m.id}><LienFiche label={m.libelle} detail={m.motif} onPress={()=>onPoste(m.cible)}/><LienFiche label={'Retirer cette mesure : '+m.libelle} onPress={()=>{try{h.retirer(m.id);}catch(e){setErreur((e as Error).message);}}}/></View>)}{page>0?<LienFiche label="Mesures précédentes" onPress={()=>setPage(n=>n-1)}/>:null}{(p?.modifications.length||0)>(page+1)*3?<LienFiche label="Voir les mesures suivantes" onPress={()=>setPage(n=>n+1)}/>:null}<Action label="Terminer et examiner le rapport" onPress={()=>p&&onRapport(p.id)}/></>:null}
 {vue==='etapes'?etapes.map(e=><LienFiche key={e} label={noms[e]} onPress={()=>{try{h.progresser(e,undefined,e==='avenir'?p?.episodeISO:undefined);montrer('defi');}catch(err){setErreur((err as Error).message);}}}/>):null}
 {v&&vue==='details'?<>
  <Text style={u.texte}>{etape==='isf'?'ISF initial : '+(p?.avant.isf===null?'non calculable':p?.avant.isf.toFixed(1)+' %')+'. La même période est comparée.':etape==='habitudes'?'Un report ou une baisse provisoire ne constitue pas une amélioration durable.':'Solde de départ : '+formatMontant(v.r.diagnostic.soldeInitial)+'. Seuls les flux certains déclarés financent cette projection.'}</Text>
  {v.r.qualite.slice(0,3).map(q=><Text key={q} style={u.meta}>{q}</Text>)}
  <LienFiche label="Explorer la projection et les sources" onPress={()=>onExplorer(etape==='isf'?'isf':'projection')}/>
 </>:null}
 </View>}/>;
}
