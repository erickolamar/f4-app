import {dateOperationLocale} from './dateOperation';
import {MOTIF_RETRAIT_LISTE} from './operations';
import {configurationChargePourDate} from './echeances';
import type {AppStore,JournalEntry,ValidationSuivi} from '../store/useAppStore';
import type {MouvementSolde,NatureMouvement} from './revisionTypes';
import {arrondi,fondsProgramme,jourISO} from '../programmes/finance';
const uid=()=> 'flux-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
const net=(n:number)=>Math.abs(n)<.005?0:arrondi(n);
function naturePaiement(root:AppStore,v:ValidationSuivi):NatureMouvement {
 if(v.imprévu||v.qualificationInitiale?.origine==='hors_plan')return 'imprevu';
 const s=v.qualificationCourante?.affectations[0]?.source||v.qualificationInitiale?.affectations[0]?.source;
 if(s?.type==='besoin'||s?.type==='engagement')return s.type;
 const c=configurationChargePourDate(root,s?.id||v.chargeId,v.occurrenceISO||v.date);
 return c?.reportDe?'engagement':c?.periode==='Ponctuel'?'besoin':'charge';
}
function depuisJournal(root:AppStore,j:JournalEntry):Pick<MouvementSolde,'nature'|'source'|'dateISO'> {
 const c=j.nouvelleValeur,v=root.validations.find(v=>v.id===(c?.paiementId||j.id)),e=root.suiviFinancier.encaissements.find(e=>e.id===(c?.receptionId||j.id));
 if(c?.type==='transfert'&&root.comptabilite?.commandes.includes(c.id))return{nature:'transfert',source:{type:'journal',id:j.id},dateISO:c.dateISO};
 if(c?.type==='inclure'&&root.comptabilite?.commandes.includes(c.id))return{nature:'perimetre',source:{type:'journal',id:j.id},dateISO:dateOperationLocale(j.dateHeure)};
 if(v)return{nature:naturePaiement(root,v),source:{type:'paiement',id:v.id},dateISO:v.date};
 if(e)return{nature:'entree',source:{type:'entree',id:e.id},dateISO:e.dateISO};
 // Une régularisation Mini indépendante n'a pas de validation personnelle miroir.
 // Sa date réelle vient donc de l'opération, jamais de la date de journalisation.
 if(j.typeObjet==='programme'){const commande=c?.commande,op=root.programmes.operations.find(o=>o.id===j.id||commande?.type==='ajuster_operation'&&o.id===commande.operationId);return{nature:'mini',source:{type:'journal',id:j.id},dateISO:op?.dateISO||commande?.operation?.dateISO||commande?.mouvement?.dateISO||commande?.dateISO||dateOperationLocale(j.dateHeure)};}
 return{nature:j.typeObjet==='epargne'?'epargne':j.typeObjet==='investissement'?'investissement':'solde',source:{type:'journal',id:j.id},dateISO:dateOperationLocale(j.dateHeure,j.nouvelleValeur?.dateISO)};
}
/** Écritures de trésorerie observées au même set que le solde. Les prévisions ne sont jamais des flux. */
export function tracerVariationsSolde(avant:AppStore,apres:AppStore):MouvementSolde[] {
 if(apres.soldeActuel===avant.soldeActuel&&apres.programmes===avant.programmes&&apres.validations===avant.validations&&apres.suiviFinancier===avant.suiviFinancier)return [];
 const nouveaux=(a:{id:string}[],b:{id:string}[])=>{const ids=new Set(a.map(v=>v.id));return b.filter(v=>!ids.has(v.id)).map(v=>v.id);};
 const idsJournal=new Set(avant.journal.map(j=>j.id));
 const ajoutes=apres.journal.filter(j=>!idsJournal.has(j.id));
 const references=[...ajoutes.map(j=>j.id),...nouveaux(avant.validations,apres.validations),...nouveaux(avant.suiviFinancier.encaissements,apres.suiviFinancier.encaissements),...nouveaux(avant.ajustementsSolde,apres.ajustementsSolde),...nouveaux(avant.epargne.transferts,apres.epargne.transferts),...nouveaux(avant.programmes.operations,apres.programmes.operations),...apres.programmes.mouvements.filter(m=>JSON.stringify(avant.programmes.mouvements.find(a=>a.id===m.id))!==JSON.stringify(m)).map(m=>m.id)];
 const now=new Date().toISOString(),flux:MouvementSolde[]=[],delta=net(apres.soldeActuel-avant.soldeActuel);
 // Une même écriture de liste peut rendre un montant à une opération et l’ajouter à une autre : le solde ne bouge pas, les deux gestes restent écrits.
 const echange=!delta&&ajoutes.some(j=>j.nouvelleValeur?.type==='ajuster_paiement'&&Math.abs(j.differenceEstimee||0)>.005);
 if(delta||echange){
  // Une liste qui suit un paiement peut noter des lignes sans effet sur le solde : elles ne nomment jamais ce mouvement.
  const utiles=ajoutes.filter(j=>j.nouvelleValeur?.type!=='ajuster_paiement'||Math.abs(j.differenceEstimee||0)>.005);
  const j=utiles.filter(j=>j.nouvelleValeur?.paiementId||j.nouvelleValeur?.receptionId).slice(-1)[0]||utiles.filter(j=>Number.isFinite(j.differenceEstimee)).slice(-1)[0]||utiles.slice(-1)[0],transfert=apres.epargne.transferts.find(t=>!avant.epargne.transferts.some(a=>a.id===t.id));
  const inv=apres.investissements.find(i=>i.retourRecu&&!avant.investissements.find(a=>a.id===i.id)?.retourRecu);
  const info=j?depuisJournal(apres,j):{nature:transfert?'epargne' as const:inv?'investissement' as const:'solde' as const,dateISO:jourISO()};
  const unitaires=ajoutes.filter(j=>Number.isFinite(j.differenceEstimee)&&Math.abs(j.differenceEstimee||0)>.005),correction=String(j?.nouvelleValeur?.type||'').startsWith('corriger_');
  if(!correction&&unitaires.length>1&&Math.abs(unitaires.reduce((n,j)=>n+j.differenceEstimee!,0)-delta)<.005){let solde=avant.soldeActuel;for(const ligne of unitaires){const part=ligne.differenceEstimee!,fin=arrondi(solde+part);flux.push({id:uid(),contexte:'personnel',dateHeure:ligne.dateHeure,libelle:ligne.libelle,montant:part,soldeAvant:solde,soldeApres:fin,...depuisJournal(apres,ligne),references:[ligne.id],preuve:'ecriture'});solde=fin;}}
  else {
  flux.push({id:uid(),contexte:'personnel',dateHeure:now,libelle:j?.libelle|| (transfert?transfert.sens==='vers_solde'?'Retrait de l’épargne':'Transfert vers l’épargne':inv?'Retour reçu · '+inv.libelle:'Mise à jour du solde'),montant:delta,soldeAvant:avant.soldeActuel,soldeApres:apres.soldeActuel,...info,references,preuve:'ecriture'});
  }
 }
 for(const p of apres.programmes.items){const a=fondsProgramme(avant.programmes,p.id),b=fondsProgramme(apres.programmes,p.id),d=net(b-a);
  if(!d){
   // Même échange dans un projet : un paiement repris d’un côté, ajouté de l’autre, garde ses deux mouvements.
   const connues=new Set(avant.programmes.operations.map(o=>o.id)),nouvelles=apres.programmes.operations.filter(o=>o.programmeId===p.id&&o.compte!=='principal'&&!connues.has(o.id));
   if(nouvelles.length<2||!nouvelles.some(o=>o.annulationDe&&ajoutes.some(j=>j.id===o.id&&j.nouvelleValeur?.commande?.motif===MOTIF_RETRAIT_LISTE)))continue;
   const effets=nouvelles.map(o=>({o,montant:(o.nature==='entree'?1:-1)*o.montant}));if(net(effets.reduce((n,x)=>n+x.montant,0)))continue;
   let solde=a;for(const {o,montant} of effets){const fin=arrondi(solde+montant);flux.push({id:uid(),contexte:p.id,dateISO:o.dateISO,dateHeure:now,libelle:o.libelle,montant,soldeAvant:solde,soldeApres:fin,nature:o.imprevuOrigine?'imprevu':'charge',references:[o.id],source:{type:'paiement',id:o.id},preuve:'ecriture'});solde=fin;}
   continue;
  }
  const ev=apres.programmes.evenements.filter(e=>e.programmeId===p.id&&!avant.programmes.evenements.some(a=>a.id===e.id)).slice(-1)[0];
  const suite=(ev?.apres as {commande?:{operationId?:string;type?:string}}|undefined)?.commande,op=apres.programmes.operations.find(o=>o.id===ev?.id||suite?.type==='ajuster_operation'&&o.id===suite.operationId)||apres.programmes.operations.filter(o=>o.programmeId===p.id&&!avant.programmes.operations.some(a=>a.id===o.id)).slice(-1)[0];
  flux.push({id:uid(),contexte:p.id,dateISO:op?.dateISO||jourISO(),dateHeure:now,libelle:op?.libelle||ev?.commentaire||'Mouvement de fonds · '+p.titre,montant:d,soldeAvant:a,soldeApres:b,nature:op?.nature==='entree'?'entree':op?.imprevuOrigine?'imprevu':op?.nature==='depense'?'charge':'mini',references:[...references,...(op?[op.id]:[]),...(ev?[ev.id]:[])],source:op?{type:op.nature==='entree'?'entree':'paiement',id:op.id}:undefined,preuve:'ecriture'});
 }
 return flux;
}
/** Les anciennes lignes n’annoncent un débit/crédit que si une preuve comptable existe. */
export function historiqueSolde(root:AppStore,contexte='personnel'):MouvementSolde[]{
 const connus=(root.mouvementsSolde||[]).filter(m=>m.contexte===contexte).map(m=>{if(contexte!=='personnel'||m.nature!=='epargne')return m;const t=root.epargne.transferts.find(t=>m.references.includes(t.id));return t?{...m,dateISO:dateOperationLocale(t.date,t.dateISO)}:m;}),couverts=new Set(connus.flatMap(m=>m.references));const result=[...connus];
 const ajouter=(m:MouvementSolde)=>{if(!couverts.has(m.id)){result.push(m);couverts.add(m.id);}};
 if(contexte==='personnel'){
  for(const v of root.validations)if(!v.programmeId&&!couverts.has(v.id)&&root.suiviFinancier.commandes.includes(v.id))ajouter({id:v.id,contexte,dateISO:v.date,dateHeure:root.journal.find(j=>j.id===v.id)?.dateHeure||v.date,libelle:v.annulationDe?'Annulation · '+v.libelle:v.libelle,
   // Une différence écrite ensuite pour ce paiement a déjà son mouvement : elle n’est pas comptée deux fois.
   montant:(v.effetSoldeGestion??-v.montantReel)-connus.reduce((n,m)=>n+(m.source?.type==='paiement'&&m.source.id===v.id?m.montant:0),0),nature:naturePaiement(root,v),references:[v.id],source:{type:'paiement',id:v.id},preuve:'historique'});
  for(const e of root.suiviFinancier.encaissements)if(!couverts.has(e.id))ajouter({id:e.id,contexte,dateISO:e.dateISO,dateHeure:root.journal.find(j=>j.id===e.id)?.dateHeure||e.dateISO,libelle:e.annulationDe?'Annulation · '+e.libelle:e.libelle,montant:e.effetSoldeGestion??e.montant,nature:'entree',references:[e.id],source:{type:'entree',id:e.id},preuve:'historique'});
  for(const a of root.ajustementsSolde)if(!couverts.has(a.id))ajouter({id:a.id,contexte,dateISO:dateOperationLocale(a.date),dateHeure:a.date,libelle:'Ajustement du solde',montant:a.nouveauSolde-a.ancienSolde,soldeAvant:a.ancienSolde,soldeApres:a.nouveauSolde,nature:'solde',references:[a.id],preuve:'historique'});
  for(const j of root.journal)if(j.typeObjet==='programme'&&Number.isFinite(j.differenceEstimee)&&j.differenceEstimee&&!couverts.has(j.id))ajouter({id:j.id,contexte,dateISO:j.nouvelleValeur?.commande?.operation?.dateISO||j.nouvelleValeur?.commande?.mouvement?.dateISO||dateOperationLocale(j.dateHeure,j.nouvelleValeur?.dateISO),dateHeure:j.dateHeure,libelle:j.libelle,montant:j.differenceEstimee,nature:'mini',references:[j.id],source:{type:'journal',id:j.id},preuve:'historique'});
  for(const t of root.epargne.transferts)if(!couverts.has(t.id))ajouter({id:t.id,contexte,dateISO:dateOperationLocale(t.date,t.dateISO),dateHeure:t.date,libelle:t.sens==='vers_solde'?'Retrait de l’épargne':'Transfert vers l’épargne',montant:t.effetSoldeGestion??(t.sens==='vers_solde'?t.montant:-t.montant),nature:'epargne',references:[t.id],preuve:'historique'});
 }else{
  for(const j of root.journal){if(j.typeObjet!=='programme'||!root.programmes.evenements.some(e=>e.id===j.id&&e.programmeId===contexte)||couverts.has(j.id))continue;const avant=j.ancienneValeur?.fonds??(j.nouvelleValeur?.commande?.type==='creer'?0:undefined),apres=j.nouvelleValeur?.fonds;if(typeof avant!=='number'||typeof apres!=='number'||Math.abs(apres-avant)<.005)continue;ajouter({id:j.id,contexte,dateISO:j.nouvelleValeur?.commande?.operation?.dateISO||j.nouvelleValeur?.commande?.mouvement?.dateISO||dateOperationLocale(j.dateHeure,j.nouvelleValeur?.dateISO),dateHeure:j.dateHeure,libelle:j.libelle,montant:apres-avant,soldeAvant:avant,soldeApres:apres,nature:'mini',references:[j.id],source:{type:'journal',id:j.id},preuve:'historique'});}
  for(const o of root.programmes.operations.filter(o=>o.programmeId===contexte&&o.compte!=='principal'))if(!couverts.has(o.id))ajouter({id:o.id,contexte,dateISO:o.dateISO,dateHeure:o.createdAt,libelle:o.libelle,montant:o.nature==='entree'?o.montant:-o.montant,nature:o.nature==='entree'?'entree':o.imprevuOrigine?'imprevu':'charge',references:[o.id],source:{type:o.nature==='entree'?'entree':'paiement',id:o.id},preuve:'historique'});
 }
 return result.filter(m=>net(m.montant)!==0).sort((a,b)=>b.dateISO.localeCompare(a.dateISO)||b.dateHeure.localeCompare(a.dateHeure)||b.id.localeCompare(a.id));
}
