import {dateOperationLocale} from '../domain/dateOperation';
import React,{useMemo,useState} from 'react';
import {View,Text,Platform} from 'react-native';
import {useAppStore,type JournalEntry} from '../store/useAppStore';
import {historiqueSolde} from '../domain/historiqueSolde';
import type {MouvementSolde,NatureMouvement} from '../domain/revisionTypes';
import {jourISO,dateLocale,dateValide} from '../programmes/finance';
import {formaterDate} from '../domain/diagnostic';
import {formatMontant} from '../utils/finance';
import {Action,Choix,Message,u} from '../programmes/ui';
import DateProgramme from '../programmes/DateProgramme';
import FicheInfo from './FicheInfo';
import {LienFiche} from './NavigationFiche';
import FichePaiement from './FichePaiement';
import FicheEncaissement from './FicheEncaissement';
import CorrectionOperationMini from './CorrectionOperationMini';
const noms:Record<NatureMouvement,string>={perimetre:'Comptes suivis',transfert:'Virements internes',charge:'Charges récurrentes',engagement:'Engagements',besoin:'Besoins et dépenses ponctuelles',imprevu:'Imprévus',entree:'Entrées',epargne:'Épargne',investissement:'Investissements',mini:'Transferts et projets',solde:'Ajustements du solde'};
type Vue='liste'|'options'|'sens'|'granularite'|'dates'|'journal'|'journalDetail'|'detail';
function exporter(nom:string,lignes:(string|number)[][]){if(Platform.OS!=='web')return;const csv=lignes.map(l=>l.map(v=>'"'+String(typeof v==='string'&&/^[=+@-]/.test(v)?"'"+v:v).replace(/"/g,'""')+'"').join(';')).join('\n');const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'}));a.href=url;a.download=nom;a.click();URL.revokeObjectURL(url);}
function detailJournal(j:JournalEntry,comptes:{id:string;nom:string}[]=[]){
 let a=j.ancienneValeur,b=j.nouvelleValeur;if(j.typeObjet==='programme'&&b?.commande?.type==='ligne'){a=a?.ligne?.configuration||a?.ligne;b=b.commande.ligne.configuration||b.commande.ligne;}
 if(j.typeObjet==='investissement'&&j.id.startsWith('retour-')&&b?.retourRecu&&Number.isFinite(b.montantRecu))return [
  {label:'Retour effectivement reçu',valeur:formatMontant(b.montantRecu)+' · '+formaterDate(b.dateISO||dateOperationLocale(j.dateHeure))},
  {label:'Compte de réception',valeur:(comptes.find(c=>c.id===b.compteReceptionId)?.nom||'Ancien compte non renseigné')+(b.versEpargne?' · Épargne':' · Solde disponible')},
  {label:'Effet sur le solde disponible',valeur:formatMontant(j.differenceEstimee||0)},
  ...(j.commentaire?[{label:'Suivi des cotisations',valeur:j.commentaire}]:[])
 ];
 const labels:Record<string,string>={libelle:'Nom',montant:'Montant',montantPeriodique:'Montant périodique',periode:'Fréquence',frequence:'Fréquence',dateEffet:'Date d’effet',dateSpecifique:'Date prévue',datePrevue:'Date du besoin',datePrevueRemb:'Date de remboursement',jourDuMois:'Jour du mois',type:'Nature',realise:'Réalisé',certain:'Entrée certaine',statut:'État',finISO:'Fin de période',mois:'Mois',mode:'Mode',isf:'Sécurité financière',format:'Parcours',etat:'État déclaré',categorie:'Catégorie',commentaire:'Observation',operationId:'Opération liée',lotId:'Liste d’origine'};
 const titres:Record<string,string>={payer:'Paiement',encaisser:'Entrée reçue',planifier:'Anticipation',prevoir_depense:'Prévision à l’avenir',requalifier_historique:'Requalification explicitement décidée',verifier_echeance:'Vérification d’une échéance',reporter_echeance:'Report',annuler_echeance:'Échéance non due',corriger_paiement:'Correction du paiement',corriger_encaissement:'Correction de l’entrée'};
 const fmt=(v:any,k:string)=>v===undefined||v===null?'—':typeof v==='boolean'?v?'Oui':'Non':typeof v==='number'&&['montant','montantPeriodique','solde'].includes(k)?formatMontant(v):titres[String(v)]||String(v);
 if(typeof a==='number'||typeof b==='number')return[{label:'Valeur avant → après',valeur:(typeof a==='number'?formatMontant(a):'—')+' → '+(typeof b==='number'?formatMontant(b):'—')}];
 const lignes=Object.keys(labels).filter(k=>JSON.stringify(a?.[k])!==JSON.stringify(b?.[k])&&(a?.[k]!==undefined||b?.[k]!==undefined)).map(k=>({label:labels[k],valeur:fmt(a?.[k],k)+' → '+fmt(b?.[k],k)}));
 if(typeof j.differenceEstimee==='number')lignes.push({label:'Effet sur le solde',valeur:formatMontant(j.differenceEstimee)});if(b?.source)lignes.push({label:'Échéance concernée',valeur:b.source.type+' · '+b.source.dateISO});for(const l of b?.lignes||[])lignes.push({label:l.libelle,valeur:(l.nature==='entree'?'Entrée':'Sortie')+' · '+formatMontant(l.montant)+' · '+l.dateISO+' · '+(l.prevue?'À prévoir':'Effectuée')});
 for(const [cle,nom]of [['tranchesHebdo','Montant par jour'],['periodesException','Exception'],['periodesExclusion','Exclusion'],['echeances','Paiement prévu']] as const){
  const aa=a?.[cle]||[],bb=b?.[cle]||[];for(const id of new Set([...aa,...bb].map((v:any)=>v.id))){const x=aa.find((v:any)=>v.id===id),y=bb.find((v:any)=>v.id===id);if(JSON.stringify(x)===JSON.stringify(y))continue;const decrire=(v:any)=>!v?'Absent':v.jours?v.jours+' · '+formatMontant(v.montant):v.date?v.date+' · '+formatMontant(v.montant):v.dateDebut+' → '+v.dateFin+(v.recurrentAnnuel?' · chaque année':'')+(v.tranches?' · '+v.tranches.map((t:any)=>t.jours+' '+formatMontant(t.montant)).join(', '):'');lignes.push({label:nom,valeur:decrire(x)+' → '+decrire(y)});}
 }
 if(JSON.stringify(a?.planification)!==JSON.stringify(b?.planification)&&b?.planification)lignes.push({label:'Intégration au plan',valeur:b.planification.etat==='confirmee'?'Confirmée après diagnostic':'Anticipation à intégrer'});
 for(const nom of b?.changements||[])lignes.push({label:'Poste révisé',valeur:nom});return lignes;
}
/** Trois lignes par niveau. Les écritures complètes et les manipulations restent au clic. */
export default function HistoriqueSoldeFenetre({onClose,journalInitial=false,references}:{onClose:()=>void;journalInitial?:boolean;references?:string[]}){
 const store=useAppStore(),root=useAppStore.getState(),contexte=store.contexteMini?.id||'personnel';
 const [periodeJournal,setPeriodeJournal]=useState(false),[filtresJournal,setFiltresJournal]=useState(false),[vue,setVue]=useState<Vue>(journalInitial?'journal':'liste'),[page,setPage]=useState(0),[menu,setMenu]=useState(0),[gran,setGran]=useState<'jour'|'mois'|'periode'>('mois'),[date,setDate]=useState(jourISO()),[debut,setDebut]=useState(jourISO().slice(0,8)+'01'),[fin,setFin]=useState(jourISO()),[sens,setSens]=useState<'tout'|'entrees'|'sorties'>('tout'),[groupes,setGroupes]=useState(false),[nature,setNature]=useState<NatureMouvement>(),[selection,setSelection]=useState<MouvementSolde>(),[journal,setJournal]=useState<JournalEntry>(),[pageDetails,setPageDetails]=useState(0),[erreur,setErreur]=useState(''),[ordreInverse,setOrdreInverse]=useState(false),[miniCorrection,setMiniCorrection]=useState<string>();
 const aller=(v:Vue)=>{setVue(v);setPage(0);setErreur('');};
 const bornes=gran==='jour'?{debut:date,fin:date}:gran==='mois'?{debut:date.slice(0,8)+'01',fin:jourISO(new Date(dateLocale(date).getFullYear(),dateLocale(date).getMonth()+1,0))}:{debut,fin};
 const mouvements=useMemo(()=>historiqueSolde(root,contexte),[root,contexte]);
 const filtres=mouvements.filter(m=>m.dateISO>=bornes.debut&&m.dateISO<=bornes.fin&&(sens==='tout'||sens==='entrees'&&m.montant>0||sens==='sorties'&&m.montant<0)&&(!nature||m.nature===nature));if(ordreInverse)filtres.reverse();
 const types=[...new Set(filtres.map(m=>m.nature))];
 const journalCompte=contexte==='personnel'?root.journal.filter(j=>(!j.nouvelleValeur?.contexte||j.nouvelleValeur.contexte==='personnel')&&(!root.programmes.evenements.some(e=>e.id===j.id)||mouvements.some(m=>m.references.includes(j.id))||j.nouvelleValeur?.contexte==='personnel')):root.journal.filter(j=>root.programmes.evenements.some(e=>e.programmeId===contexte&&e.id===j.id)||j.nouvelleValeur?.contexte===contexte);
 const journaux=journalCompte.filter(j=>(!filtresJournal||dateOperationLocale(j.dateHeure)>=bornes.debut&&dateOperationLocale(j.dateHeure)<=bornes.fin)&&(!references?.length||references.some(id=>JSON.stringify(j).includes(JSON.stringify(id))))).slice().sort((a,b)=>b.dateHeure.localeCompare(a.dateHeure));
 const details=journal?detailJournal(journal,root.comptabilite?.comptes):[],limite=groupes&&!nature?types.length:filtres.length;
 const retour=()=>{if(vue==='detail'){setSelection(undefined);aller('liste');}else if(vue==='journalDetail')aller('journal');else if(vue==='dates')aller('granularite');else if(vue==='liste'&&nature){setNature(undefined);setPage(0);}else if(vue==='journal'&&journalInitial)onClose();else aller('liste');};
 const afficher=(m:MouvementSolde)=>{setSelection(m);setVue('detail');};
 const actifPaiement=selection?.source?.type==='paiement'&&(contexte==='personnel'?root.validations.some(v=>v.id===selection.source?.id&&!v.annulePar&&!v.annulationDe):store.validations.some(v=>v.id===selection.source?.id));
 const actifEntree=selection?.source?.type==='entree'&&root.suiviFinancier.encaissements.some(e=>e.id===selection.source?.id&&!e.annulePar&&!e.annulationDe);
 const precedent=()=>setPage(p=>p-1),suivant=()=>setPage(p=>p+1);
 if(miniCorrection)return <CorrectionOperationMini id={miniCorrection} programmeId={contexte} onClose={()=>setMiniCorrection(undefined)}/>;
 if(vue==='detail'&&selection&&actifPaiement)return <FichePaiement id={selection.source!.id} onClose={()=>{setSelection(undefined);aller('liste');}}/>;
 if(vue==='detail'&&selection&&actifEntree)return <FicheEncaissement id={selection.source!.id} onClose={()=>{setSelection(undefined);aller('liste');}}/>;
 return <FicheInfo visible onClose={onClose} onRetour={vue!=='liste'||nature?retour:undefined} cleContenu={'historique|'+vue+'|'+page+'|'+nature+'|'+pageDetails+'|'+menu} titre={vue==='journal'||vue==='journalDetail'?'Journal des modifications':vue==='detail'?'Mouvement du solde':vue==='granularite'||vue==='dates'?'Quelle période consulter ?':vue==='sens'?'Quels mouvements ?':vue==='options'?'Options de l’historique':nature?noms[nature]:'Historique du solde'} valeur="" unite="" explication="" contenuAvant={vue==='journal'?<LienFiche label={filtresJournal?formaterDate(bornes.debut)+' → '+formaterDate(bornes.fin):'Toute la chronologie'} detail="Jour · Mois · Période" onPress={()=>{setPeriodeJournal(true);aller('granularite');}}/>:vue==='liste'?<LienFiche label={formaterDate(bornes.debut)+' → '+formaterDate(bornes.fin)} detail="Jour · Mois · Période" onPress={()=>{setPeriodeJournal(false);aller('granularite');}}/>:undefined} contenuApres={<View testID="f4-historique-solde" style={{gap:12}}>
 {erreur?<Message erreur texte={erreur}/>:null}
 {vue==='liste'?<>
  {!limite?<Text style={u.texte}>Aucun mouvement identifiable sur cette sélection.</Text>:groupes&&!nature?types.slice(page*3,page*3+3).map(t=><LienFiche key={t} label={noms[t]} detail={formatMontant(filtres.filter(m=>m.nature===t).reduce((n,m)=>n+m.montant,0))} onPress={()=>{setNature(t);setPage(0);}}/>):filtres.slice(page*3,page*3+3).map(m=><LienFiche key={m.id} label={m.libelle} detail={(m.montant>0?'+':'')+formatMontant(m.montant)+' · '+formaterDate(m.dateISO)+' · '+noms[m.nature]} onPress={()=>afficher(m)}/>)}
  {page>0?<LienFiche label="Mouvements précédents" onPress={precedent}/>:null}{limite>(page+1)*3?<LienFiche label="Voir les mouvements suivants" onPress={suivant}/>:null}
  <LienFiche label="Options de l’historique" onPress={()=>{setMenu(0);aller('options');}}/>
 </>:vue==='options'?menu===0?<>
  <LienFiche label="Entrées ou sorties" onPress={()=>aller('sens')}/><LienFiche label={groupes?'Revenir à l’ordre chronologique':'Regrouper par type'} onPress={()=>{setGroupes(!groupes);setNature(undefined);aller('liste');}}/><LienFiche label="Journal des modifications" onPress={()=>aller('journal')}/><LienFiche label="Autres options" onPress={()=>setMenu(1)}/>
 </>:<><LienFiche label={ordreInverse?'Afficher les plus récentes d’abord':'Afficher les plus anciennes d’abord'} onPress={()=>{setOrdreInverse(!ordreInverse);aller('liste');}}/>{Platform.OS==='web'?<LienFiche label="Exporter cette sélection en CSV" onPress={()=>exporter('historique-f4.csv',[['Date','Libellé','Type','Variation'],...filtres.map(m=>[m.dateISO,m.libelle,noms[m.nature],m.montant])])}/>:null}<LienFiche label="Revenir aux options principales" onPress={()=>setMenu(0)}/></>:vue==='sens'?<>
  {(['tout','entrees','sorties'] as const).map(s=><Choix key={s} label={s==='tout'?'Tous les mouvements':s==='entrees'?'Entrées seulement':'Sorties seulement'} actif={sens===s} onPress={()=>{setSens(s);setNature(undefined);aller('liste');}}/>)}</>:vue==='granularite'?<>
  {(['jour','mois','periode'] as const).map(g=><Choix key={g} label={g==='jour'?'Jour':g==='mois'?'Mois':'Période personnalisée'} actif={gran===g} onPress={()=>{setGran(g);aller('dates');}}/>)}</>:vue==='dates'?<>
  {gran==='periode'?<><DateProgramme label="Début de l’historique" value={debut} onChange={setDebut}/><DateProgramme label="Fin de l’historique" value={fin} onChange={setFin}/></>:<DateProgramme label={gran==='jour'?'Jour à consulter':'Consulter le mois de cette date'} value={date} onChange={setDate}/>}
  <Action label="Afficher cette période" onPress={()=>{if(!dateValide(bornes.debut)||!dateValide(bornes.fin)||gran!=='periode'&&!dateValide(date)||bornes.fin<bornes.debut){setErreur('Choisissez une période valide.');return;}if(periodeJournal)setFiltresJournal(true);aller(periodeJournal?'journal':'liste');}}/>
 </>:vue==='journal'?<>
  {!journaux.length?<Text style={u.texte}>Aucune modification enregistrée dans cet espace.</Text>:journaux.slice(page*3,page*3+3).map(j=><LienFiche key={j.id} label={j.libelle} detail={formaterDate(dateOperationLocale(j.dateHeure))} onPress={()=>{setJournal(j);setPageDetails(0);setVue('journalDetail');}}/>)}
  {page>0?<LienFiche label="Modifications précédentes" onPress={precedent}/>:null}{journaux.length>(page+1)*3?<LienFiche label="Modifications suivantes" onPress={suivant}/>:null}
  {filtresJournal?<LienFiche label="Revenir à toute la chronologie" onPress={()=>{setFiltresJournal(false);setPage(0);}}/>:null}{Platform.OS==='web'?<LienFiche label="Exporter le journal en CSV" onPress={()=>exporter('journal-f4.csv',[['Date','Type','Libellé','Avant','Après','Commentaire'],...journaux.map(j=>[j.dateHeure,j.typeObjet,j.libelle,JSON.stringify(j.ancienneValeur)||'',JSON.stringify(j.nouvelleValeur)||'',j.commentaire||''])])}/>:null}
 </>:vue==='journalDetail'?<>
  <Text style={u.section}>{journal?.libelle}</Text>{details.length?details.slice(pageDetails*3,pageDetails*3+3).map(d=><View key={d.label}><Text style={u.meta}>{d.label}</Text><Text style={u.texte}>{d.valeur}</Text></View>):<Text style={u.texte}>{journal?.commentaire||'Cette décision est conservée dans le journal.'}</Text>}
  {pageDetails>0?<LienFiche label="Détails précédents" onPress={()=>setPageDetails(p=>p-1)}/>:null}{details.length>(pageDetails+1)*3?<LienFiche label="Voir les autres changements" onPress={()=>setPageDetails(p=>p+1)}/>:null}
 </>:selection?<>
  <Text style={u.section}>{selection.libelle}</Text><Text style={u.texte}>{selection.montant>0?'+':''}{formatMontant(selection.montant)} · {formaterDate(selection.dateISO)}</Text><Text style={u.meta}>{noms[selection.nature]}{selection.soldeAvant!==undefined?' · Solde lors de l’enregistrement : '+formatMontant(selection.soldeAvant)+' → '+formatMontant(selection.soldeApres!):' · Ancienne écriture identifiable ; ancien solde non reconstitué.'}</Text>
  {contexte!=='personnel'&&root.programmes.operations.some(o=>selection.references.includes(o.id)&&!o.annulationDe&&!root.programmes.operations.some(a=>a.annulationDe===o.id))?<LienFiche label="Modifier cette opération du projet" onPress={()=>setMiniCorrection(root.programmes.operations.find(o=>selection.references.includes(o.id))!.id)}/>:null}
  <LienFiche label="Consulter le journal" onPress={()=>aller('journal')}/>
 </>:null}
 </View>}/>;
}
export function JournalPlanFenetre({onClose,references}:{onClose:()=>void;references?:string[]}){return <HistoriqueSoldeFenetre journalInitial references={references} onClose={onClose}/>;}
