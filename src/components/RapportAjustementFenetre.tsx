import {useAppStore} from '../store/useAppStore';
import {exporterAjustement} from '../export/exporterAjustement';
import React,{useState} from 'react';
import {Text,View,Platform} from 'react-native';
import usePlanAjustement from '../hooks/usePlanAjustement';
import {type ModificationPlan,type MesuresAjustement} from '../domain/ajustements';
import {fenetreExploration,lireArchiveFlux} from '../domain/exploration';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Action,Message,u} from '../programmes/ui';
import {FiltreFiche,LienFiche,type FiltrePeriode} from './NavigationFiche';
import FicheInfo from './FicheInfo';
import type {ArchiveExplication,RacineExplication} from './ExplorationFinanciere';

type Vue='resume'|'options'|'comparaison'|'effets'|'mesures'|'decision'|'traces'|'limites'|'calendrier'|'abandon'|'references'|'reference'|'financement';
const qualification={reduction:'Réduction prévue',report:'Report : montant dû conservé',fractionnement:'Fractionnement : montant dû conservé',suspension:'Suspension autorisée',epargne:'Révision de l’épargne prévue',placement:'Révision des placements prévus',ressource:'Révision d’une entrée attendue'};
/** Le bilan se lit par étapes. Les détails utilisent les archives du plan, jamais les finances actuelles. */
export default function RapportAjustementFenetre({visible,planId,onClose,onRapport,onExplorer,onTermine,onProgramme}:{visible:boolean;planId:string;onProgramme:()=>void;onClose:()=>void;onRapport:(id:string)=>void;onExplorer:(type:RacineExplication,archive:ArchiveExplication)=>void;onTermine:()=>void}){
 const preparation=!!useAppStore().contexteRevision;
 const h=usePlanAjustement(),p=h.plans.find(p=>p.id===planId),termine=p?.phase!=='brouillon';
 const rep=p?.rapport||(!termine?h.simulation?.rapport:undefined)||p?.dernierRapport;
 const [vue,setVue]=useState<Vue>('resume'),[page,setPage]=useState(0),[selection,setSelection]=useState<ModificationPlan>(),[erreur,setErreur]=useState(''),[filtre,setFiltre]=useState<FiltrePeriode>('periode'),[exportEnCours,setExportEnCours]=useState(false),[exportInfo,setExportInfo]=useState(''),[referenceIndex,setReferenceIndex]=useState(0);
 const montrer=(v:Vue)=>{setVue(v);setPage(0);setErreur('');};
 const tenter=(appliquer:boolean)=>{try{if(p){h.terminer(p.id,appliquer);montrer('resume');onRapport(p.id);}}catch(e){setErreur((e as Error).message);}};
 if(!p||!rep)return <FicheInfo visible={visible} onClose={onClose} titre="Rapport à vérifier" valeur="" unite="" explication="Le rapport n’est pas disponible. Certaines mesures doivent être vérifiées avant de comparer les essais." contenuApres={!termine?<View style={{gap:12}}><Action label="Revoir les mesures du programme" onPress={()=>{h.elargir();onProgramme();}}/><LienFiche label="Actualiser le départ du plan" onPress={()=>{try{h.actualiser();setErreur('');}catch(e){setErreur((e as Error).message);}}}/>{erreur?<Message erreur texte={erreur}/>:null}</View>:undefined}/>;
 const record={...p,rapport:rep};
 const explorer=(type:RacineExplication,cote:'avant'|'apres')=>onExplorer(type,{plan:record,cote});
 const fmt=(cle:keyof MesuresAjustement,n:any)=>n===null?'Non calculable':cle==='isf'?Number(n).toFixed(1)+' %':cle==='joursDifficiles'?String(n):formatMontant(n);
 const mesures:{label:string;cle:keyof MesuresAjustement;type:RacineExplication}[]=[{label:'ISF',cle:'isf',type:'isf'},{label:'Jours avec solde négatif',cle:'joursDifficiles',type:'projection'},{label:'Manque maximal',cle:'manque',type:'projection'},{label:'Solde minimum',cle:'minimum',type:'projection'},{label:'Solde final',cle:'soldeFinal',type:'projection'},{label:'Dépenses prévues',cle:'depenses',type:'depenses'},{label:'Épargne prévue',cle:'epargne',type:'epargne'},{label:'Placements prévus',cle:'placements',type:'placements'},{label:'Entrées prévues',cle:'entrees',type:'entrees'},{label:'Hypothèse prudente · minimum',cle:'minimumPrudent',type:'projection'}];
 const titres:Record<Vue,string>={resume:p.mode==='specifique'?'Rapport de cette dépense':termine?'Rapport final d’ajustement':'Rapport avant confirmation',options:'Les détails de mon rapport',comparaison:'Comparer les résultats',effets:'Trésorerie et économies',mesures:'Les décisions de ce plan',decision:selection?.libelle||'Une décision',traces:'Hypothèses et traçabilité',limites:'Les limites de ce scénario',calendrier:'Calendrier du scénario',abandon:'Terminer sans appliquer ?',references:'Les départs conservés',reference:'Une référence précédente',financement:'Prévision de financement'};
 const options=[{label:'Comparer les résultats et leurs sources',vue:'comparaison'},{label:'Voir les décisions de ce plan',vue:'mesures'},{label:'Distinguer trésorerie et économies',vue:'effets'},{label:'Voir le calendrier généré',vue:'calendrier'},{label:'Hypothèses et traçabilité',vue:'traces'},...(!termine?[{label:'Terminer sans appliquer',vue:'abandon'}]:[])] as {label:string;vue:Vue}[];
 const pagination=(nombre:number)=><>{page>0?<LienFiche label="Précédents" onPress={()=>setPage(n=>n-1)}/>:null}{nombre>(page+1)*3?<LienFiche label="Voir la suite" onPress={()=>setPage(n=>n+1)}/>:null}</>;
 const fenetre=fenetreExploration(filtre,p.debutISO,{referenceISO:p.debutISO,finISO:p.finISO}),flux=lireArchiveFlux(rep.composition).filter(f=>f.dateISO>=fenetre.debutISO&&f.dateISO<=fenetre.finISO);
 const ancienne=p.referencesPrecedentes?.[referenceIndex],points=ancienne?.avant.soldesJournaliers;
 const explorerAncienne=(cote:'avant'|'apres')=>{if(!ancienne||!points?.length)return;onExplorer('isf',{plan:{...p,avant:ancienne.avant,composition:ancienne.composition,rapport:ancienne.rapport,debutISO:points[0][0],finISO:points[points.length-1][0]},cote});};
 const premier=rep.apres.premierRisque?formaterDate(rep.apres.premierRisque):'Aucune difficulté datée';
 const cfg=selection?.parametresAvant as any;
 const description=(m:ModificationPlan)=>[m.ressource?'Nouvelle ressource prévue':qualification[m.qualification|| (m.fractions?'fractionnement':m.nouvelleDateISO?'report':'reduction')],m.durable?'À partir du '+formaterDate(m.durable.dateEffet):m.regle?'Du '+formaterDate(m.regle.debutISO)+' au '+formaterDate(m.regle.finISO)+(m.regle.jours?' · '+m.regle.jours:''):m.cible.dateISO?'Échéance du '+formaterDate(m.cible.dateISO):'',m.nouvelleDateISO?'Nouvelle date : '+formaterDate(m.nouvelleDateISO):''].filter(Boolean).join(' · ');
 return <FicheInfo visible={visible} onClose={onClose} onRetour={vue!=='resume'?()=>{if(vue==='reference'){setVue('references');setPage(Math.floor(referenceIndex/3));}else montrer(vue==='financement'?'decision':vue==='decision'?'mesures':vue==='limites'||vue==='references'?'traces':'resume');}:undefined} cleContenu={p.id+'|'+vue+'|'+page+'|'+filtre} titre={titres[vue]} natureValeur="texte" valeur={vue==='resume'?termine?p.phase==='applique'?preparation?'Essais retenus dans la préparation':'Prévisions confirmées':'Aucune modification appliquée':p.modifications.length+' mesure(s) à confirmer':''} unite="" explication={vue==='resume'?rep.conclusion:''} contenuAvant={<Text style={u.meta}>{p.titre} · du {formaterDate(vue==='reference'&&points?.length?points[0][0]:p.debutISO)} au {formaterDate(vue==='reference'&&points?.length?points[points.length-1][0]:p.finISO)}</Text>} contenuApres={<View style={{gap:12}}>
  {erreur?<Message erreur texte={erreur}/>:null}{exportInfo?<Message texte={exportInfo}/>:null}
  {!termine&&h.erreur?<><Message erreur texte={h.erreur}/><Action label="Actualiser le départ du plan" onPress={()=>{try{h.actualiser();}catch(e){setErreur((e as Error).message);}}}/></>:null}
  {vue==='resume'?<>
   <LienFiche label="Manque maximal" detail={formatMontant(rep.avant.manque)+' → '+formatMontant(rep.apres.manque)} onPress={()=>montrer('comparaison')}/>
   <LienFiche label="Sécurité sur la période" detail={fmt('isf',rep.avant.isf)+' → '+fmt('isf',rep.apres.isf)} onPress={()=>explorer('isf','apres')}/>
   <LienFiche label="Première difficulté après" detail={premier} onPress={()=>explorer('projection','apres')}/>
   <Text style={u.meta}>{termine&&p.phase==='abandonne'?'Les valeurs après sont celles du scénario conservé, sans application.':'Ce plan modifie seulement les prévisions. Aucun paiement ni encaissement n’est créé.'}</Text>
   {termine?<Action label="Terminer le plan" onPress={onTermine}/>:<><Action label={preparation?"Retenir ces essais dans ma préparation":"Confirmer et appliquer ce plan"} disabled={!!h.erreur||!p.modifications.length} onPress={()=>tenter(true)}/><LienFiche label="Continuer mes simulations" onPress={()=>onRapport('')}/></>}
   <LienFiche label="Voir le détail du rapport" onPress={()=>montrer('options')}/>
  </>:null}
  {vue==='options'?<>{options.slice(page*3,page*3+3).map(o=><LienFiche key={o.vue} label={o.label} onPress={()=>montrer(o.vue)}/>)}{pagination(options.length)}{termine?<Action secondaire label={exportEnCours?'Préparation du rapport…':Platform.OS==='web'?'Télécharger le rapport PDF':'Partager ce rapport'} disabled={exportEnCours} onPress={async()=>{setExportEnCours(true);setErreur('');setExportInfo('');try{await exporterAjustement(p);setExportInfo(Platform.OS==='web'?'Le PDF a été préparé pour le téléchargement.':'Le partage du rapport a été ouvert.');}catch(e){setErreur((e as Error).message);}finally{setExportEnCours(false);}}}/>:null}</>:null}
  {vue==='comparaison'?<>{mesures.slice(page*3,page*3+3).map(m=><View key={m.cle} style={{gap:4}}><Text style={u.section}>{m.label}</Text><LienFiche label={m.label+' avant'} detail={fmt(m.cle,rep.avant[m.cle])} onPress={()=>explorer(m.type,'avant')}/><LienFiche label={m.label+' après'} detail={fmt(m.cle,rep.apres[m.cle])} onPress={()=>explorer(m.type,'apres')}/></View>)}{pagination(mesures.length)}</>:null}
  {vue==='effets'?<>
   <LienFiche label="Réduction des dépenses prévues" detail={formatMontant(rep.effets?.depenses??rep.economiesEnvisagees)+' · aucune économie réalisée à ce stade'} onPress={()=>explorer('depenses','apres')}/>
   <LienFiche label="Épargne prévue en moins" detail={formatMontant(rep.effets?.epargne??rep.avant.epargne-rep.apres.epargne)+' · trésorerie libérée, épargne diminuée'} onPress={()=>explorer('epargne','apres')}/>
   <LienFiche label="Placements prévus en moins" detail={formatMontant(rep.effets?.placements??rep.avant.placements-rep.apres.placements)} onPress={()=>explorer('placements','apres')}/>
   <LienFiche label="Variation des entrées attendues" detail={formatMontant(rep.effets?.entrees??rep.apres.entrees-rep.avant.entrees)+' · sans encaissement'} onPress={()=>explorer('entrees','apres')}/>
   <Text style={u.meta}>Un report ou un fractionnement conserve le montant dû. Une réduction prévue ne devient une économie confirmée qu’après son exécution réelle.</Text>
  </>:null}
  {vue==='mesures'?<>{!p.modifications.length?<Text style={u.texte}>Aucune mesure préparée.</Text>:null}{p.modifications.slice(page*3,page*3+3).map(m=><LienFiche key={m.id} label={m.libelle} detail={description(m)} onPress={()=>{setSelection(m);montrer('decision');}}/>)}{pagination(p.modifications.length)}</>:null}
  {vue==='decision'&&selection?<>
   <Text style={u.section}>{description(selection)}</Text><Text style={u.texte}>{selection.motif}</Text>
   <Text style={u.texte}>Montant envisagé : {formatMontant(selection.montant)}{selection.durable?.periode?' · '+selection.durable.periode:''}</Text>
   {selection.ressource?<LienFiche label="Disponibilité et remboursement prévus" onPress={()=>montrer('financement')}/>:cfg?<Text style={u.meta}>Référence du poste : {formatMontant(cfg.montant??cfg.montantPeriodique??0)}{cfg.periode?' · '+cfg.periode:''}{cfg.jourDuMois?' · jour '+cfg.jourDuMois:''}{cfg.dateSpecifique?' · '+formaterDate(cfg.dateSpecifique.slice(0,10)):''}. Les paiements antérieurs restent conservés.</Text>:<Text style={u.meta}>Ce rapport ancien ne contient pas de configuration source détaillée. Les flux avant et après restent consultables.</Text>}
   {selection.fractions?.map((f,i)=><Text key={i} style={u.texte}>Fraction {i+1} : {formatMontant(f.montant)} le {formaterDate(f.dateISO)}</Text>)}
   <LienFiche label="Consulter les flux de référence" onPress={()=>explorer(selection.cible.type==='entree'?'entrees':'depenses','avant')}/>
  </>:null}
  {vue==='financement'&&selection?.ressource?<><Text style={u.texte}>{selection.ressource.source||selection.libelle} · {formatMontant(selection.montant)} disponibles le {formaterDate(selection.ressource.dateISO)} · {selection.ressource.certain?'confirmés comme prévision':'encore incertains'}.</Text>{selection.ressource.remboursementISO?<Text style={u.texte}>Remboursement prévu : {formatMontant(selection.montant)} le {formaterDate(selection.ressource.remboursementISO)}</Text>:null}{selection.ressource.alerteISO?<Text style={u.texte}>Rappel dans F4 : {formaterDate(selection.ressource.alerteISO)}</Text>:null}</>:null}
  {vue==='traces'?<>
   <Text style={u.texte}>Commencé le {new Date(p.commenceLe).toLocaleString('fr-FR')}. Rapport du {new Date(rep.date).toLocaleString('fr-FR')}. Scénario calculé le {new Date(rep.calculeLe||rep.date).toLocaleString('fr-FR')}.</Text>
   <Text style={u.meta}>{p.referencesPrecedentes?.length||0} référence(s) antérieure(s) conservée(s) après actualisation. Les risques acceptés ont été revus à chaque nouveau départ.</Text>
   {rep.habitudes?<Text style={u.texte}>Charges / revenus réguliers à la fin du plan : {rep.habitudes.avant.ratio===null?'non calculable':rep.habitudes.avant.ratio.toFixed(1)+' %'} → {rep.habitudes.apres.ratio===null?'non calculable':rep.habitudes.apres.ratio.toFixed(1)+' %'}.</Text>:null}
   {p.referencesPrecedentes?.length?<LienFiche label="Consulter les références précédentes" onPress={()=>montrer('references')}/>:null}
   <LienFiche label="Voir les limites et risques conservés" detail={(rep.limites?.length||0)+' limite(s) · '+(p.acceptations?.length||0)+' risque(s) accepté(s)'} onPress={()=>montrer('limites')}/>
  </>:null}
  {vue==='references'?<>{p.referencesPrecedentes?.slice(page*3,page*3+3).map((ref,i)=><LienFiche key={page*3+i} label={'Référence du '+new Date(ref.date).toLocaleDateString('fr-FR')} detail={'Manque initial : '+formatMontant(ref.avant.manque)} onPress={()=>{setReferenceIndex(page*3+i);montrer('reference');}}/>)}{pagination(p.referencesPrecedentes?.length||0)}</>:null}
  {vue==='reference'&&ancienne?<><Text style={u.texte}>Départ conservé avant l’actualisation du programme. Les finances actuelles ne remplacent pas ces valeurs.</Text><LienFiche label="Consulter les valeurs initiales conservées" onPress={()=>explorerAncienne('avant')}/>{ancienne.rapport?<LienFiche label="Consulter les effets du dernier essai conservé" onPress={()=>explorerAncienne('apres')}/>:<Text style={u.meta}>Aucun résultat d’essai n’a été conservé avec cette ancienne référence.</Text>}</>:null}
  {vue==='limites'?<>{[...(rep.limites||[]),...(p.acceptations||[]).map(a=>{const x=a.split(':');return x[0]==='tenir'?'Manque de '+formatMontant(Number(x[2]))+' accepté jusqu’au '+formaterDate(x[1]):'Risque du '+formaterDate(x[1])+' au '+formaterDate(x[2])+' : '+formatMontant(Number(x[3]))+' restant à couvrir.';})].slice(page*3,page*3+3).map((l,i)=><Text key={i} style={u.texte}>{l}</Text>)}{pagination((rep.limites?.length||0)+(p.acceptations?.length||0))}</>:null}
  {vue==='calendrier'?<><FiltreFiche valeur={filtre} onChange={f=>{setFiltre(f);setPage(0);}}/><Text style={u.meta}>Flux simulés du {formaterDate(fenetre.debutISO)} au {formaterDate(fenetre.finISO)}. Les dates restent celles de ce rapport.</Text>{flux.slice(page*3,page*3+3).map(f=><LienFiche key={f.cle} label={f.libelle} detail={formaterDate(f.dateISO)+' · '+formatMontant(f.montant)} onPress={()=>explorer(f.compartiment,'apres')}/>)}{!flux.length?<Text style={u.texte}>Aucun mouvement prévu dans cet intervalle.</Text>:null}{pagination(flux.length)}</>:null}
  {vue==='abandon'?<><Text style={u.texte}>Le scénario et son rapport seront conservés. Vos prévisions ne seront pas modifiées.</Text><Action label="Confirmer la fin sans application" onPress={()=>tenter(false)}/></>:null}
 </View>}/>;
}
