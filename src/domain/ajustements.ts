import {verifierRessource,epargneDisponible,affecterComptesRessource,type RessourceCorrection} from './ressourcesCorrection';
import {habitudes} from './habitudesFinancieres';
import type {AppStore,Charge,Engagement,Besoin,EntreeFinanciere} from '../store/useAppStore';
import {archiverFlux,fluxExplication,type ArchiveFlux,type CibleAjustement} from './exploration';
import {calculerResultats,type ResultatsFinanciers} from './resultats';
import {appliquerCommandeFinanciere} from './operations';
import {appliquerCommandeProgramme} from '../programmes/commands';
import {creerVueF4,ligneDepuisF4} from '../programmes/vueF4';
import {dateValide,dateLocale,jourISO,arrondi} from '../programmes/finance';
import {resoudreHorizon} from './horizon';
export type ContexteAjustement='personnel'|string;
export interface MesuresAjustement {baseISF?:(Omit<import('./isfPlan').BaseISF,'flux'>&{composition:ArchiveFlux});minimumPrudent:number|null;soldesJournaliers:[string,number][];soldeInitial:number;isf:number|null;joursDifficiles:number;premierRisque:string|null;manque:number;minimum:number;soldeFinal:number;depenses:number;epargne:number;placements:number;entrees:number;etat:string}
export interface ModificationPlan {ressource?:RessourceCorrection;durable?:{dateEffet:string;periode?:string;jourDuMois?:number};parametresAvant?:unknown;qualification?:'reduction'|'report'|'fractionnement'|'suspension'|'epargne'|'placement'|'ressource';id:string;cible:CibleAjustement;libelle:string;montant:number;nouvelleDateISO?:string;motif:string;regle?:{remplacement?:{periode:string;jourDuMois?:number};conserverPlanning?:boolean;type:'exclusion'|'exception';debutISO:string;finISO:string;jours?:import('../store/useAppStore').TrancheHebdo['jours'];sansObligation?:boolean};fractions?:{dateISO:string;montant:number}[]}
export interface RapportAjustement {impactsPostes?:{cible:CibleAjustement;avant:number;apres:number;parametresApres:unknown;debutISO:string;finISO:string}[];calculeLe?:string;habitudes?:{avant:ReturnType<typeof habitudes>;apres:ReturnType<typeof habitudes>};limites?:string[];effets?:{depenses:number;epargne:number;placements:number;entrees:number};composition:ArchiveFlux;date:string;avant:MesuresAjustement;apres:MesuresAjustement;economiesEnvisagees:number;conclusion:string}
export interface PlanAjustement {episodeISO?:string;dernierRapport?:RapportAjustement;etape?:'tenir'|'avenir'|'isf'|'habitudes';acceptations?:string[];referencesPrecedentes?:{date:string;avant:MesuresAjustement;composition:ArchiveFlux;empreinte:string;acceptations?:string[];rapport?:RapportAjustement}[];mode?:'specifique'|'complet';cibleInitiale?:CibleAjustement;calculVersion?:2|3;composition:ArchiveFlux;id:string;contexte:ContexteAjustement;titre:string;objectif:'isf'|'jours'|'economies'|'imprevus';debutISO:string;finISO:string;commenceLe:string;actualiseLe:string;empreinte:string;phase:'brouillon'|'applique'|'abandonne';modifications:ModificationPlan[];avant:MesuresAjustement;rapport?:RapportAjustement}
function exige(ok:unknown,message:string):asserts ok{if(!ok)throw Error(message);}
const copie=<T,>(x:T):T=>JSON.parse(JSON.stringify(x));
export function vueAjustement(root:AppStore,contexte:ContexteAjustement):AppStore{if(contexte==='personnel')return root;const p=root.programmes.items.find(p=>p.id===contexte);exige(p,'Ce projet n’existe plus.');return creerVueF4(root,p,message=>{throw Error(message);},()=>{});}
export function empreinteAjustement(root:AppStore,contexte:ContexteAjustement):string{
 // Les paramètres d'affichage et les brouillons ne font pas partie des finances.
 // Un ancien essai Mini doit être recalculé après correction du moteur, sans réécrire son rapport.
 return JSON.stringify({moteurProgrammes:root.programmes.items.length?2:undefined,comptabilite:root.comptabilite,contexte,solde:root.soldeActuel,charges:root.charges,entrees:root.entrees,engagements:root.engagements,besoins:root.besoins,epargnes:root.epargnesRegulieres,investissements:root.investissements,validations:root.validations,reglements:root.reglements,programmes:root.programmes,suivi:root.suiviFinancier,imprevus:root.imprevus,epargne:root.epargne,ecarts:root.ecartsNonJustifies,versions:root.journal.filter(j=>j.periodeDebut&&['charge','entree'].includes(j.typeObjet))});
}
export function mesuresAjustement(r:ResultatsFinanciers):MesuresAjustement{const base=r.diagnostic.baseISF,{flux,...valeurs}=base||{flux:[]};return{baseISF:base?{...valeurs,composition:archiverFlux(flux)} as MesuresAjustement['baseISF']:undefined,minimumPrudent:r.imprevus.scenarios.find(s=>s.nom==='Prudent')?.soldeMinimum??null,soldesJournaliers:r.diagnostic.serie.map(j=>[j.iso,j.solde]),soldeInitial:r.diagnostic.soldeInitial,isf:r.diagnostic.isfCalculable===false?null:r.diagnostic.isf,joursDifficiles:r.diagnostic.serie.filter(j=>j.solde<0).length,premierRisque:r.analyse.dateRisqueISO,manque:r.analyse.manque,minimum:r.diagnostic.soldeMin,soldeFinal:r.diagnostic.soldeFinal,depenses:r.diagnostic.totalSorties,epargne:r.diagnostic.totalEpargne,placements:r.diagnostic.totalPlacements,entrees:r.diagnostic.totalEntrees,etat:r.analyse.etat};}
export function commencerAjustement(root:AppStore,contexte:ContexteAjustement,id:string,now=new Date().toISOString(),objectif:PlanAjustement['objectif']='isf'):PlanAjustement{
 const vue=vueAjustement(root,contexte),reference=jourISO(new Date(now)),fin=resoudreHorizon(vue.horizonResultats,reference,vue.contexteMini?.finISO),r=calculerResultats(vue,fin,reference);
 return{calculVersion:3,composition:archiverFlux(fluxExplication(vue,r)),id,contexte,titre:contexte==='personnel'?'Mon F4':vue.contexteMini!.titre,objectif,debutISO:reference,finISO:r.finISO,commenceLe:now,actualiseLe:now,empreinte:empreinteAjustement(root,contexte),phase:'brouillon',modifications:[],avant:mesuresAjustement(r)};
}
export function cibleConfig(vue:AppStore,c:CibleAjustement):any{return(c.type==='charge'?vue.charges:c.type==='engagement'?vue.engagements:c.type==='besoin'?vue.besoins:c.type==='entree'?vue.entrees:c.type==='epargne'?vue.epargnesRegulieres:c.type==='investissement'?vue.investissements:[]).find(x=>x.id===c.id);}
function verifierActualite(root:AppStore,p:PlanAjustement,now:string){exige(p.phase==='brouillon','Ce plan est déjà terminé.');exige(p.calculVersion===3,'Le calcul des écarts a évolué (ISF du plan). Actualisez le départ du plan avant de comparer ou confirmer.');exige(jourISO(new Date(now))===p.debutISO,'Le jour a changé. Actualisez le départ du plan avant de confirmer.');exige(empreinteAjustement(root,p.contexte)===p.empreinte,'Vos finances ont changé. Actualisez le départ du plan pour comparer les mêmes informations.');const vue=vueAjustement(root,p.contexte);exige(resoudreHorizon(vue.horizonResultats,p.debutISO,vue.contexteMini?.finISO)===p.finISO,'La période a changé. Actualisez le départ du plan.');}
function corrigerFractions(cfg:Charge|Engagement,date:string,montant:number,nouvelleDate:string){const cible=(cfg.echeances||[]).filter(e=>e.date.slice(0,10)===date&&!e.payee);exige(cible.length,'Échéance introuvable.');let reste=montant,total=cible.reduce((n,e)=>n+e.montant,0),index=0;return{...cfg,echeances:(cfg.echeances||[]).map(e=>{if(!cible.includes(e))return e;const n=++index===cible.length?reste:arrondi(montant*e.montant/total);reste=arrondi(reste-n);return{...e,date:nouvelleDate,montant:n,montantInitial:n};})};}
function exceptionCharge(cfg:Charge,m:ModificationPlan,date:string):Charge{return{...cfg,periodesException:[{id:'ajustement-'+m.id,dateDebut:date,dateFin:date,recurrentAnnuel:false,tranches:[{id:m.id,jours:'Tous les jours',montant:m.montant}]},...(cfg.periodesException||[])]};}
/** Prévisions seules : aucun paiement, aucune réception ni économie réalisée ne sont créés. */
export function preparerAjustements(root:AppStore,p:PlanAjustement,now=p.actualiseLe):AppStore{
 let travail=root;
 const vueInitiale=vueAjustement(root,p.contexte),original=calculerResultats(vueInitiale,p.finISO,p.debutISO);
 const correspondJour=(iso:string,jours?:NonNullable<ModificationPlan['regle']>['jours'])=>{const j=dateLocale(iso).getDay();return !jours||jours==='Tous les jours'||jours==='Lun-Ven'&&j>=1&&j<=5||jours==='Sam-Dim'&&(j===0||j===6)||['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'][j]===jours;};
 for(const [i,a] of p.modifications.entries())for(const b of p.modifications.slice(i+1)){
  if(a.cible.type!==b.cible.type||a.cible.id!==b.cible.id||a.regle?.type!=='exception'||b.regle?.type!=='exception')continue;
  const ga=a.regle,gb=b.regle,debut=ga.debutISO>gb.debutISO?ga.debutISO:gb.debutISO,fin=ga.finISO<gb.finISO?ga.finISO:gb.finISO;
  let superpose=false;
  for(let d=dateLocale(debut);jourISO(d)<=fin;d.setDate(d.getDate()+1)){const iso=jourISO(d);if(correspondJour(iso,ga.jours)&&correspondJour(iso,gb.jours)&&(!(ga.conserverPlanning&&gb.conserverPlanning)||original.plan.echeances.some(e=>e.source.type===a.cible.type&&e.source.id===a.cible.id&&e.dateInitialeISO===iso))){superpose=true;break;}}
  if(superpose)exige(a.montant===b.montant&&!!ga.conserverPlanning===!!gb.conserverPlanning,'Deux règles contradictoires se superposent. Modifiez ou retirez le premier essai avant de poursuivre.');
 }
 const developpees=p.modifications.flatMap(m=>{if(m.durable||m.regle||m.fractions||m.cible.type!=='charge'||m.cible.dateISO)return[m];const es=original.plan.echeances.filter(e=>e.source.type==='charge'&&e.source.id===m.cible.id&&e.dateISO>=p.debutISO&&e.reste>0&&e.paye===0);exige(es.length,'Aucune échéance future sans paiement à ajuster pour ce poste.');return es.map(e=>({...m,id:m.id+'-'+e.source.dateISO,cible:{...m.cible,dateISO:e.source.dateISO}}));});
 let numeroCalendrier=0;
 const sauver=(type:CibleAjustement['type'],config:any,id:string,payeur?:'principal'|'programme')=>{
  if(p.contexte==='personnel'){
   const cle=type==='charge'?'charges':type==='engagement'?'engagements':'besoins';
   const liste=travail[cle] as any[];travail={...travail,[cle]:liste.some(x=>x.id===id)?liste.map(x=>x.id===id?config:x):[...liste,config]};
  }else{
   const pr=travail.programmes.items.find(x=>x.id===p.contexte)!;
   const ligne=ligneDepuisF4(pr,type as any,{...config,id});
   travail={...travail,...appliquerCommandeProgramme(travail,{id:p.id+'-calendrier-'+(++numeroCalendrier)+'-'+id,programmeId:pr.id,type:'ligne',ligne:{...ligne,payeur:payeur||'programme'},now})};
  }
 };
 for(const [index,m] of developpees.entries()){
  exige(Number.isFinite(m.montant)&&m.montant>=0&&m.motif.trim(),'Montant positif ou nul et raison de l’ajustement requis.');
  if(m.ressource){
   const r=p.contexte==='personnel'?affecterComptesRessource(travail,m.ressource,m.montant):m.ressource;verifierRessource(r,m.montant,p.debutISO,p.finISO);
   exige(m.cible.type==='entree'&&m.cible.id&&m.libelle.trim(),'Référence et libellé de la ressource requis.');
   const id=m.cible.id,engagementId=r.nature==='emprunt'?id+'-remboursement':undefined;
   const entree:EntreeFinanciere={id,compteDefaut:r.compteGestionId,libelle:m.libelle.trim(),montant:arrondi(m.montant),periode:'Ponctuel',dateSpecifique:r.dateISO,certain:r.certain,financement:{...r,planId:p.id,engagementId},planification:{etat:'confirmee'}};
   if(p.contexte==='personnel'){
    exige(!travail.entrees.some(e=>e.id===id)&&!travail.engagements.some(e=>e.id===engagementId),'Cette ressource existe déjà.');
    if(r.nature==='epargne')exige(m.montant<=epargneDisponible(travail),'Cette épargne n’est pas disponible ou finance déjà une autre mobilisation prévue.');
    travail={...travail,entrees:[...travail.entrees,entree],engagements:engagementId?[...travail.engagements,{id:engagementId,libelle:'Remboursement prévu · '+m.libelle,montant:m.montant,montantInitial:m.montant,datePrevueRemb:r.remboursementISO,preteur:r.source,dateAlerte:r.alerteISO,financementEntreeId:id,planification:{etat:'confirmee'}}]:travail.engagements};
   }else{
    exige(r.nature!=='epargne','Ce projet ne possède pas de compte d’épargne distinct. Prévoyez un apport externe.');
    const pr=travail.programmes.items.find(x=>x.id===p.contexte)!;exige(pr,'Mini F4 introuvable.');
    exige(!travail.programmes.lignes.some(l=>l.programmeId===pr.id&&(l.id===id||l.id===engagementId)),'Cette ressource existe déjà dans le projet.');
    const configurations:{type:'entree'|'engagement';cfg:EntreeFinanciere|Engagement}[]=[{type:'entree',cfg:entree}];
    if(engagementId)configurations.push({type:'engagement',cfg:{id:engagementId,libelle:'Remboursement prévu · '+m.libelle,montant:m.montant,datePrevueRemb:r.remboursementISO,preteur:r.source,dateAlerte:r.alerteISO,financementEntreeId:id}});
    for(const [n,x]of configurations.entries())travail={...travail,...appliquerCommandeProgramme(travail,{id:p.id+'-ressource-'+m.id+'-'+n,programmeId:pr.id,type:'ligne',ligne:ligneDepuisF4(pr,x.type,x.cfg),now})};
   }
   travail={...travail,journal:[...travail.journal,{id:p.id+'-ressource-'+m.id,dateHeure:now,typeObjet:'entree',libelle:m.libelle,nouvelleValeur:entree,commentaire:'Ressource prévue dans le plan ; aucun encaissement ni transfert effectué.'}]};
   continue;
  }
  const ligneCourante=p.contexte!=='personnel'?travail.programmes.lignes.find(l=>l.id===m.cible.id&&l.programmeId===p.contexte):undefined;
  const cfg=p.contexte==='personnel'?cibleConfig(travail,m.cible):ligneCourante?.configuration||cibleConfig(vueInitiale,m.cible);exige(cfg,'Le poste à ajuster n’existe plus.');
  exige(!cfg.budget,'Une enveloppe se révise dans la Consultation, avec son impact global. Ses utilisations ne se décalent pas comme des dettes.');
  if(m.durable){
   exige(p.contexte==='personnel'&&['charge','entree'].includes(m.cible.type),'Cette révision durable concerne un poste personnel récurrent.');
   const effet=m.durable.dateEffet;
   exige(!root.programmes.items.some(pr=>pr.source?.type===m.cible.type&&pr.source.id===cfg.id&&pr.source.dateISO>=effet),'Une échéance de ce poste finance une Mini F4. Ajustez d’abord son projet.');
   const revisions=root.journal.filter(j=>j.typeObjet===m.cible.type&&j.ancienneValeur?.id===cfg.id&&j.periodeDebut).map(j=>j.periodeDebut!.slice(0,10));
   exige(!revisions.some(d=>d>effet),'Une révision existe déjà à une date ultérieure. Choisissez cette date ou une date suivante.');
   if(m.durable.jourDuMois!==undefined)exige(Number.isInteger(m.durable.jourDuMois)&&m.durable.jourDuMois>=1&&m.durable.jourDuMois<=31,'Jour mensuel de 1 à 31 requis.');
   if(m.durable.periode)exige(['Tous les jours','Lun-Ven','Sam-Dim','Mensuel','Hebdomadaire','Ponctuel'].includes(m.durable.periode),'Fréquence non prise en charge par cette révision.');
   exige(dateValide(effet)&&effet>=p.debutISO&&effet<=p.finISO,'La date d’effet doit appartenir à la période du plan.');
   // Un montant donné pour certains jours suit la révision, dans la même proportion ; une nouvelle fréquence le remplace.
   const tranches=cfg.tranchesHebdo?.length?{tranchesHebdo:m.durable.periode?undefined:cfg.tranchesHebdo.map((t:any)=>({...t,montant:arrondi(cfg.montant?t.montant*m.montant/cfg.montant:m.montant)}))}:{};
   const nouveau={...cfg,...tranches,montant:m.montant,dateEffet:effet,...(m.durable.periode?{periode:m.durable.periode}:{}),...(m.durable.jourDuMois!==undefined?{jourDuMois:m.durable.jourDuMois}:{})};
   const cle=m.cible.type==='charge'?'charges':'entrees';
   travail={...travail,[cle]:travail[cle].map((x:any)=>x.id===cfg.id?nouveau:x),journal:[...travail.journal,{id:p.id+'-revision-'+m.id,typeObjet:m.cible.type,libelle:cfg.libelle,dateHeure:now,periodeDebut:effet,ancienneValeur:copie(cfg),nouvelleValeur:copie(nouveau),commentaire:m.motif}]};
   continue;
  }
  if(m.regle){
   const g=m.regle;
   exige(m.cible.type==='charge'&&!cfg.echelonne,'Une règle de période concerne une charge récurrente sans échéancier.');
   exige(dateValide(g.debutISO)&&dateValide(g.finISO)&&g.debutISO>=p.debutISO&&g.finISO<=p.finISO&&g.finISO>=g.debutISO,'La règle doit être bornée dans la période du plan.');
   if(g.remplacement){
    exige(g.type==='exception'&&!g.conserverPlanning,'Le remplacement temporaire doit substituer son calendrier.');
    exige(['Tous les jours','Lun-Ven','Sam-Dim','Hebdomadaire','Mensuel'].includes(g.remplacement.periode),'Fréquence de remplacement non prise en charge.');
    if(g.remplacement.periode==='Mensuel')exige(Number.isInteger(g.remplacement.jourDuMois)&&g.remplacement.jourDuMois!>=1&&g.remplacement.jourDuMois!<=31,'Jour mensuel de 1 à 31 requis.');
   }
   const concernees=original.plan.echeances.filter(e=>e.source.type==='charge'&&e.source.id===cfg.id&&e.dateInitialeISO>=g.debutISO&&e.dateInitialeISO<=g.finISO&&(g.type==='exclusion'||correspondJour(e.dateInitialeISO,g.jours)));
   exige(!concernees.some(e=>e.paye>0||e.statut==='impayee'),'Une règle de période ne peut effacer un paiement ou une obligation échue.');
   exige(g.type!=='exclusion'||g.sansObligation,'Confirmez qu’aucune obligation ne subsiste sur la période suspendue.');
   if(p.contexte==='personnel')exige(!root.programmes.items.some(pr=>pr.source?.type==='charge'&&pr.source.id===cfg.id&&pr.source.dateISO>=g.debutISO&&pr.source.dateISO<=g.finISO),'Une occurrence de cette charge finance une Mini F4. Ajustez son projet.');
   const nouveau=g.type==='exclusion'?{...cfg,periodesExclusion:[{id:'exclusion-'+m.id,dateDebut:g.debutISO,dateFin:g.finISO,recurrentAnnuel:false},...(cfg.periodesExclusion||[])]}:{...cfg,periodesException:[...(g.conserverPlanning?concernees.map(e=>({id:'exception-'+m.id+'-'+e.source.dateISO,dateDebut:e.source.dateISO,dateFin:e.source.dateISO,recurrentAnnuel:false,tranches:[{id:m.id,jours:'Tous les jours' as const,montant:m.montant}]})):[{id:'exception-'+m.id,dateDebut:g.debutISO,dateFin:g.finISO,recurrentAnnuel:false,remplacement:g.remplacement,tranches:[{id:m.id,jours:g.jours||'Tous les jours',montant:m.montant}]}]),...(cfg.periodesException||[])]};
   sauver('charge',nouveau,cfg.id,ligneCourante?.payeur);continue;
  }
  const date=m.cible.dateISO||p.debutISO,nouvelleDate=m.nouvelleDateISO||date;
  exige(dateValide(date)&&date>=p.debutISO&&date<=p.finISO,'Choisissez une échéance à venir dans la période du plan.');
  exige(dateValide(nouvelleDate)&&nouvelleDate>=p.debutISO&&nouvelleDate<=p.finISO,'La nouvelle date doit appartenir à la période du plan.');
  const correspond=(e:ResultatsFinanciers['plan']['echeances'][number])=>e.source.type===m.cible.type&&e.source.id===m.cible.id&&e.source.dateISO===date;
  const e=original.plan.echeances.find(correspond)||(m.cible.type==='charge'||m.cible.type==='besoin'||m.cible.type==='engagement'?calculerResultats(vueAjustement(travail,p.contexte),p.finISO,p.debutISO).plan.echeances.find(correspond):undefined);
  if(['charge','besoin','engagement'].includes(m.cible.type)){exige(e&&e.reste>0,'Cette échéance n’est plus à payer.');exige(e.paye===0,'Cette échéance possède déjà des paiements. Utilisez son détail pour préserver le règlement et le reste dû.');}
  if(p.contexte==='personnel'&&e)exige(!root.programmes.items.some(pr=>pr.source?.type===e.source.type&&pr.source.id===e.source.id&&pr.source.dateISO===date),'Cette ligne est gérée dans sa Mini F4. Ouvrez le projet pour l’ajuster.');
  if(m.fractions){
   exige(e&&m.fractions.length>=2&&m.fractions.every(f=>dateValide(f.dateISO)&&f.dateISO>=p.debutISO&&f.dateISO<=p.finISO&&Number.isFinite(f.montant)&&f.montant>0),'Précisez au moins deux échéances positives dans la période.');
   exige(arrondi(m.fractions.reduce((n,f)=>n+f.montant,0))===arrondi(e.reste),'Le fractionnement doit conserver la totalité du montant dû.');
   const fractions=m.fractions.map((f,i)=>({id:m.id+'-'+i,date:f.dateISO,montant:f.montant,montantInitial:f.montant}));
   if(cfg.echelonne&&['charge','engagement'].includes(m.cible.type)){
    sauver(m.cible.type,{...cfg,echeances:[...(cfg.echeances||[]).filter((x:any)=>x.date.slice(0,10)!==date||x.payee),...fractions]},cfg.id,ligneCourante?.payeur);
   }else{
    const original=m.cible.type==='charge'?exceptionCharge(cfg,{...m,montant:0},date):{...cfg,montant:0,montantInitial:0};
    sauver(m.cible.type,original,cfg.id,ligneCourante?.payeur);
    const id='fraction-'+p.id+'-'+m.id;
    sauver('charge',{id,libelle:cfg.libelle+' · échéancier',montant:e.reste,type:'Fixe',periode:'Ponctuel',dateSpecifique:date,echelonne:true,echeances:fractions,reportDe:e.source},id,ligneCourante?.payeur);
   }
   continue;
  }
  let nouveau:any={...cfg};
  if(m.cible.type==='charge'){nouveau=cfg.echelonne?corrigerFractions(cfg,date,m.montant,nouvelleDate):exceptionCharge(cfg,m,date);}
  else if(m.cible.type==='engagement'){nouveau=cfg.echelonne?corrigerFractions(cfg,date,m.montant,nouvelleDate):{...cfg,montant:m.montant,montantInitial:m.montant,datePrevueRemb:nouvelleDate};}
  else if(m.cible.type==='besoin')nouveau={...cfg,montant:m.montant,montantInitial:m.montant,datePrevue:nouvelleDate};
  else if(m.cible.type==='entree'){exige(!cfg.dejaRecue&&cfg.periode!=='N/A'&&!(cfg.receptions||[]).some((x:any)=>x.occurrenceISO>=p.debutISO),'Une entrée déjà reçue ou partiellement reçue se corrige dans son historique.');exige(cfg.periode==='Ponctuel'||nouvelleDate===date,'Seule la date d’une entrée ponctuelle peut être déplacée ici.');nouveau={...cfg,montant:m.montant,...(cfg.periode==='Ponctuel'?{dateSpecifique:nouvelleDate}:{})};}
  else if(m.cible.type==='epargne')nouveau={...cfg,montant:m.montant};
  else if(m.cible.type==='investissement')nouveau={...cfg,montantPeriodique:m.montant};
  else throw Error('Ouvrez le programme pour ajuster ce mouvement.');
  if(p.contexte!=='personnel'){
   const pr=travail.programmes.items.find(x=>x.id===p.contexte)!,ligne=travail.programmes.lignes.find(l=>l.id===m.cible.id&&l.programmeId===p.contexte);exige(ligne,'Poste du projet introuvable.');exige(['charge','entree','engagement','besoin'].includes(m.cible.type),'Ce type de poste n’appartient pas au projet.');
   if(m.cible.type==='charge')nouveau.avances=(ligne.configuration as Charge|undefined)?.avances;
   const changer=(id:string,conf:any)=>{const l=ligneDepuisF4(pr,m.cible.type as any,{...conf,id});travail={...travail,...appliquerCommandeProgramme(travail,{id:p.id+'-'+index+'-'+id,programmeId:pr.id,type:'ligne',ligne:{...l,payeur:ligne.payeur},now})};};
   if(m.cible.type==='charge'&&!cfg.echelonne&&nouvelleDate!==date){exige(m.montant>0,'Un montant nul ne peut pas être reporté.');changer(cfg.id,exceptionCharge(nouveau,{...m,montant:0},date));changer(p.id+'-report-'+index,{id:p.id+'-report-'+index,libelle:cfg.libelle+' (report)',montant:m.montant,type:'Fixe',periode:'Ponctuel',dateSpecifique:nouvelleDate});}
   else changer(cfg.id,nouveau);
  }else{
   const cle=m.cible.type==='charge'?'charges':m.cible.type==='engagement'?'engagements':m.cible.type==='besoin'?'besoins':m.cible.type==='entree'?'entrees':m.cible.type==='epargne'?'epargnesRegulieres':'investissements';
   travail={...travail,[cle]:(travail[cle] as any[]).map(x=>x.id===cfg.id?nouveau:x)};
   if(m.cible.type==='charge'&&!cfg.echelonne&&nouvelleDate!==date){exige(m.montant>0,'Un montant nul ne peut pas être reporté.');travail={...travail,...appliquerCommandeFinanciere(travail,{id:p.id+'-report-'+index,type:'reporter_echeance',source:{type:'charge',id:cfg.id,dateISO:date},nouvelleDateISO:nouvelleDate,motif:m.motif,now})};}
  }
 }
 return travail;
}
export function simulerAjustement(root:AppStore,p:PlanAjustement,now=new Date().toISOString()){
 verifierActualite(root,p,now);const propose=preparerAjustements(root,p,now),vue=vueAjustement(propose,p.contexte),resultats=calculerResultats(vue,p.finISO,p.debutISO),apres=mesuresAjustement(resultats);
 const rapport:RapportAjustement={habitudes:p.contexte==='personnel'?{avant:habitudes(vueAjustement(root,p.contexte),p.finISO),apres:habitudes(vue,p.finISO)}:undefined,limites:[...resultats.qualite,...p.modifications.filter(m=>m.ressource?.remboursementISO&&m.ressource.remboursementISO>p.finISO).map(m=>'Remboursement du '+m.ressource!.remboursementISO+' hors horizon analysé : '+m.libelle),...(vue.entrees.some(e=>e.certain===false)?['Les revenus incertains sont exclus du plan certain.']:[]),...(resultats.imprevus.scenarios.length?['Les hypothèses d’imprévus ne sont pas des paiements réels.']:[])],effets:{depenses:arrondi(p.avant.depenses-apres.depenses),epargne:arrondi(p.avant.epargne-apres.epargne),placements:arrondi(p.avant.placements-apres.placements),entrees:arrondi(apres.entrees-p.avant.entrees)},composition:archiverFlux(fluxExplication(vue,resultats)),date:now,avant:p.avant,apres,economiesEnvisagees:arrondi(p.avant.depenses-apres.depenses),conclusion:apres.premierRisque?'Une difficulté reste à traiter.':apres.etat==='incomplet'?'Des informations restent à compléter.':apres.etat==='fragile'?'La marge reste fragile.':'Le plan couvre les engagements datés.'};
 const postes=new Map(p.modifications.filter(m=>['charge','besoin','engagement'].includes(m.cible.type)).map(m=>[m.cible.type+'|'+m.cible.id,m.cible]));
 const somme=(composition:ArchiveFlux,cible:CibleAjustement)=>composition.filter(g=>g.poste.source?.type===cible.type&&g.poste.source.id===cible.id).reduce((n,g)=>n+g.dates.reduce((total,date)=>total+date[1],0),0);
 rapport.impactsPostes=[...postes.values()].flatMap(cible=>{
  const mesures=p.modifications.filter(m=>m.cible.type===cible.type&&m.cible.id===cible.id);
  if(mesures.some(m=>m.nouvelleDateISO||m.fractions))return [];
  const avant=somme(p.composition,cible),apres=somme(rapport.composition,cible);
  if(avant<=apres)return [];
  return [{cible:{type:cible.type,id:cible.id},avant:arrondi(avant),apres:arrondi(apres),parametresApres:copie(cibleConfig(vue,cible)||null),debutISO:p.debutISO,finISO:p.finISO}];
 });
 return{propose,vue,resultats,rapport};
}
/** Une nouvelle référence se conserve même si un ancien essai doit être retiré ou revu. */
export function actualiserAjustement(root:AppStore,p:PlanAjustement,now=new Date().toISOString()):PlanAjustement{
 exige(p.phase==='brouillon','Ce plan est déjà terminé.');
 const base=commencerAjustement(root,p.contexte,p.id,now,p.objectif);
 if(p.calculVersion===base.calculVersion&&p.debutISO===base.debutISO&&p.finISO===base.finISO&&p.empreinte===base.empreinte)return p;
 const prochain:PlanAjustement={...p,...base,mode:p.mode,cibleInitiale:p.cibleInitiale,etape:p.mode==='complet'?'tenir':undefined,episodeISO:undefined,acceptations:[],dernierRapport:undefined,commenceLe:p.commenceLe,modifications:p.modifications,referencesPrecedentes:[...(p.referencesPrecedentes||[]),{date:p.actualiseLe,avant:p.avant,composition:p.composition,empreinte:p.empreinte,acceptations:p.acceptations,rapport:p.dernierRapport}]};
 try{prochain.dernierRapport=simulerAjustement(root,prochain,now).rapport;}catch{/* Les essais incompatibles restent visibles, mais ne peuvent être appliqués. */}
 return prochain;
}
export function terminerAjustement(root:AppStore,id:string,appliquer:boolean,now=new Date().toISOString()):Partial<AppStore>{
 const plans=root.plansAjustement||[],p=plans.find(p=>p.id===id);exige(p,'Plan introuvable.');if(p.phase!=='brouillon')return {};
 let simulation:ReturnType<typeof simulerAjustement>|null=null;
 if(appliquer)simulation=simulerAjustement(root,p,now);else{try{simulation=simulerAjustement(root,p,now);}catch{}}
 const sauvegarde=simulation?.rapport||p.dernierRapport;
 const rapport:RapportAjustement=sauvegarde?{...sauvegarde,calculeLe:sauvegarde.calculeLe||sauvegarde.date,date:now,limites:[...(sauvegarde.limites||[]),...(!simulation?['Dernier essai conservé sans actualisation des finances ; scénario non appliqué.']:[])],conclusion:appliquer?sauvegarde.conclusion:'Scénario conservé, sans application. '+sauvegarde.conclusion}:{composition:p.composition,date:now,avant:p.avant,apres:p.avant,economiesEnvisagees:0,limites:['Le brouillon n’a pas de simulation actuelle vérifiable. Aucune mesure n’est appliquée.'],conclusion:'Brouillon terminé sans appliquer de modification.'};
 const termine:PlanAjustement={...p,dernierRapport:undefined,phase:appliquer?'applique':'abandonne',actualiseLe:now,rapport};
 const propose=appliquer&&simulation?simulation.propose:root;
 const avant=appliquer?vueAjustement(root,p.contexte):root,apres=simulation?.vue||root;
 const decisions=appliquer?p.modifications.map(m=>({
  id:'decision-'+p.id+'-'+m.id,dateHeure:now,typeObjet:'validation' as const,
  libelle:'Ajustement confirmé · '+m.libelle,
  ancienneValeur:{cible:m.cible,configuration:copie(m.parametresAvant??cibleConfig(avant,m.cible)??null)},
  nouvelleValeur:{action:copie(m),configuration:copie(cibleConfig(apres,m.cible)||null),impact:rapport.impactsPostes?.find(i=>i.cible.type===m.cible.type&&i.cible.id===m.cible.id),debutISO:m.durable?.dateEffet||m.regle?.debutISO||m.cible.dateISO||p.debutISO,finISO:m.regle?.finISO||p.finISO,dateValidation:now},
  commentaire:m.motif
 })):[];
 return{...propose,plansAjustement:plans.map(x=>x.id===id?termine:x),journal:[...propose.journal,...decisions,{id:'rapport-'+id,dateHeure:now,typeObjet:'validation',libelle:'Rapport d’ajustement · '+p.titre,ancienneValeur:p.avant,nouvelleValeur:rapport,commentaire:appliquer?'Prévisions confirmées ; aucun paiement créé.':'Simulation non appliquée.'}]};
}
export function ajouterModificationPlan(p:PlanAjustement,m:ModificationPlan):PlanAjustement{const cle=(x:ModificationPlan)=>x.cible.type+'|'+x.cible.id+'|'+x.cible.dateISO+(x.regle?'|'+x.regle.type+'|'+x.regle.debutISO+'|'+x.regle.finISO+'|'+(x.regle.type==='exception'?x.regle.jours||'Tous les jours':''):'');return{...p,modifications:[...p.modifications.filter(x=>x.id!==m.id&&cle(x)!==cle(m)),copie(m)]};}
