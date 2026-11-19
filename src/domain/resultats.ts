import type {AppStore,EntreeFinanciere,Charge} from '../store/useAppStore';
import {construireDiagnostic,detecterJoursDifficiles,type Diagnostic,type EntreesDiagnostic} from './diagnostic';
import {enumererEcheances,type EcheanceResultat} from './echeances';
import {arrondi,jourISO,dateLocale,dateValide,validationsConsommation} from '../programmes/finance';
import {getMontantChargePourDate} from './charges';
import type {CommandeFinanciere} from './resultatsTypes';
import {appliquerCommandeFinanciere} from './operations';
import {registreVide} from './resultatsTypes';
export type EtatResultat='couvert'|'fragile'|'risque'|'incomplet';
export interface ScenarioImprevus {nom:'Favorable'|'Central'|'Prudent';montant:number;soldeMinimum:number;premierRisqueISO:string|null;hypotheses:{dateISO:string;montant:number}[]}
export interface RisquesImprevus {observations:{dateISO:string;libelle:string;montant:number}[];nombre:number;montant:number;joursObserves:number;fiable:boolean;message:string;scenarios:ScenarioImprevus[];poids:number|null;economies:number;degradationNette:number}
export interface ResultatsFinanciers {referenceISO:string;finISO:string;perimetre:string;diagnostic:Diagnostic;analyse:{etat:EtatResultat;conclusion:string;dateRisqueISO:string|null;manquePremier:number;manque:number;soldeMinimum:number};tenue:{etat:EtatResultat;conclusion:string;horizonISO:string;revenuConnu:boolean;soldeMinimum:number;dateRisqueISO:string|null;manque:number};sante:{etat:EtatResultat;conclusion:string};imprevus:RisquesImprevus;plan:{etat:EtatResultat;conclusion:string;echeances:EcheanceResultat[];resteDu:number;impayes:number;economies:number;reports:number;payes:number};causes:{libelle:string;montant:number;dateISO:string}[];action:string;qualite:string[]}
type Source=AppStore;
const joursEntre=(a:string,b:string)=>Math.round((dateLocale(b).getTime()-dateLocale(a).getTime())/86400000)+1;
const decaler=(iso:string,n:number)=>{const d=dateLocale(iso);d.setDate(d.getDate()+n);return jourISO(d);};
export function donneesDiagnostic(root:Source,debutISO?:string,finISO?:string):EntreesDiagnostic {
 const es=debutISO&&finISO&&!root.contexteMini?enumererEcheances(root,debutISO,finISO,debutISO):[];
 const adapterEcheances=(liste:NonNullable<Charge['echeances']>,propres:EcheanceResultat[])=>{const cibles=new Map(propres.map(e=>[e.dateInitialeISO,e.reste]));return liste.map(x=>{const cle=x.date.slice(0,10),cible=cibles.get(cle);if(cible===undefined)return x;const montant=Math.min(x.payee?0:x.montant,cible);cibles.set(cle,arrondi(cible-montant));return {...x,montant,payee:montant<=0};});};
 const charges=root.charges.map(c=>{const propres=es.filter(e=>e.source.type==='charge'&&e.source.id===c.id);if(c.echelonne)return {...c,echeances:adapterEcheances(c.echeances||[],propres)};const avances=[...(c.avances||[])];for(const e of propres){const residuel=getMontantChargePourDate(c,dateLocale(e.dateInitialeISO)),reduction=Math.max(0,arrondi(residuel-e.reste));if(reduction>0)avances.push({date:e.dateInitialeISO,montant:reduction});}return {...c,avances};});
 const engagements=root.engagements.map(x=>{const propres=es.filter(e=>e.source.type==='engagement'&&e.source.id===x.id);if(x.echelonne)return {...x,echeances:adapterEcheances(x.echeances||[],propres)};const e=propres[0];return e?{...x,montant:Math.min(x.montant,e.reste)}:x;});
 const besoins=root.besoins.map(x=>{const e=es.find(e=>e.source.type==='besoin'&&e.source.id===x.id);return e?{...x,montant:Math.min(x.montant,e.reste),realise:e.reste===0}:x;});
 return {charges,entrees:root.entrees,engagements,besoins,investissements:root.investissements,epargnesRegulieres:root.epargnesRegulieres,soldeInitial:root.soldeActuel,programmes:root.programmes};
}

export function prochaineEntreeCertaine(entrees:EntreeFinanciere[],referenceISO:string,maxISO:string):string|null {
 const ds:string[]=[];
 for(const e of entrees){if(e.certain===false||e.dejaRecue||e.periode==='N/A')continue;for(let d=dateLocale(referenceISO),n=0;jourISO(d)<=maxISO&&n<731;d.setDate(d.getDate()+1),n++){
  const iso=jourISO(d);if(e.periode==='Ponctuel'?e.dateSpecifique?.slice(0,10)!==iso:e.periode==='Mensuel'?e.jourDuMois!==d.getDate():true)continue;
  const rs=(e.receptions||[]).filter(r=>r.occurrenceISO===iso);if(!rs.some(r=>r.soldee)&&e.montant-rs.reduce((n,r)=>n+r.montant,0)>0){ds.push(iso);break;}
 }}return ds.sort()[0]||null;
}
function etatDiagnostic(d:Diagnostic,complet=true):EtatResultat {return d.soldeMin<0||d.serie.some(j=>j.solde<0)||!!d.dateRisqueMini?'risque':!complet?'incomplet':d.isfCalculable!==false&&d.isf<20?'fragile':'couvert';}
export function analyserImprevus(root:Source,diagnostic:Diagnostic,referenceISO:string,finISO:string):RisquesImprevus {
 const ns=root.suiviFinancier||registreVide(),observation=ns.observation;
 const historiques=validationsConsommation(root.validations,root.programmes).filter(v=>v.imprévu&&v.date<=referenceISO&&(!observation||v.date>=observation.debutISO&&v.date<=observation.finISO));
 const miroirsUtilises=new Set<number>();
 const standalone=root.imprevus.filter(i=>i.date<=referenceISO&&(!observation||i.date>=observation.debutISO&&i.date<=observation.finISO)&&(()=>{const index=historiques.findIndex((v,index)=>!miroirsUtilises.has(index)&&(v.id===i.id||v.date===i.date&&v.libelle===i.libelle&&v.montantReel===i.montant));if(index<0)return true;miroirsUtilises.add(index);return false;})());
 const items=[...historiques.map(v=>({id:v.id,date:v.date,montant:v.montantReel,libelle:v.libelle})),...standalone];
 const montant=arrondi(items.reduce((n,i)=>n+i.montant,0)),joursObserves=observation?joursEntre(observation.debutISO,observation.finISO):0;
 const fiable=!!observation&&observation.finISO<=referenceISO&&joursObserves>=28&&items.length>=4&&observation.finISO>=decaler(referenceISO,-35);
 const depense=validationsConsommation(root.validations,root.programmes).filter(v=>v.date<=referenceISO&&(!observation||v.date>=observation.debutISO&&v.date<=observation.finISO)).reduce((n,v)=>n+v.montantReel,0);
 const economies=arrondi(ns.decisions.filter(d=>!d.annulePar&&d.dateHeure.slice(0,10)<=referenceISO&&(!observation||d.dateHeure.slice(0,10)>=observation.debutISO&&d.dateHeure.slice(0,10)<=observation.finISO)).reduce((n,d)=>n+d.economieConfirmee,0));
 const scenarios:ScenarioImprevus[]=[];
 if(fiable){
  // Rééchantillonnage explicite des dates observées : aucune soustraction d'une moyenne au seul minimum.
  const residuels=items.filter(i=>!root.imprevus.some(x=>x.id===i.id&&x.converti)&&!root.charges.some(c=>c.origineImprevuId===i.id));
  const duree=joursEntre(referenceISO,finISO);
  for(const [nom,facteur] of [['Favorable',0],['Central',1],['Prudent',1.5]] as const){
   const hypotheses:{dateISO:string;montant:number}[]=[];
   if(facteur)for(let offset=0;offset<duree;offset+=joursObserves)for(const i of residuels){const rang=joursEntre(observation!.debutISO,i.date)-1,jour=offset+rang;if(jour<duree)hypotheses.push({dateISO:decaler(referenceISO,jour),montant:arrondi(i.montant*facteur)});}
   let cumul=0;const serie=diagnostic.serie.map(j=>{cumul+=hypotheses.filter(h=>h.dateISO===j.iso).reduce((n,h)=>n+h.montant,0);return {...j,solde:arrondi(j.solde-cumul)};});
   scenarios.push({nom,montant:arrondi(hypotheses.reduce((n,h)=>n+h.montant,0)),soldeMinimum:Math.min(diagnostic.soldeInitial,...serie.map(j=>j.solde)),premierRisqueISO:serie.find(j=>j.solde<0)?.iso||null,hypotheses});
  }
 }
 return {observations:items.map(i=>({dateISO:i.date,libelle:i.libelle,montant:i.montant})),nombre:items.length,montant,joursObserves,fiable,message:fiable?'Hypothèses datées issues de la période déclarée complète. Le scénario prudent majore les montants de 50 %.':'Historique insuffisant ou non déclaré complet : résistance aux imprévus indéterminée.',scenarios,poids:depense+standalone.reduce((n,i)=>n+i.montant,0)>0?arrondi(100*montant/(depense+standalone.reduce((n,i)=>n+i.montant,0))):null,economies,degradationNette:arrondi(montant-economies)};
}
/** Même résultat pour un même périmètre, une même référence et une même fin. ISF historique conservé. */
export function calculerResultats(root:Source,finISO:string,referenceISO=jourISO()):ResultatsFinanciers {
 const qualite:string[]=[];if(root.contexteMini&&finISO>root.contexteMini.finISO)finISO=root.contexteMini.finISO;if(!dateValide(finISO)||finISO<referenceISO)finISO=referenceISO;
 if(joursEntre(referenceISO,finISO)>731){finISO=decaler(referenceISO,730);qualite.push('Horizon limité à 731 jours.');}
 const data=donneesDiagnostic(root,referenceISO,finISO>decaler(referenceISO,92)?finISO:decaler(referenceISO,92)),mini=root.contexteMini;
 const diag=root.diagnosticMiniPourHorizon?.(finISO,referenceISO)||root.diagnosticMini||construireDiagnostic(data,dateLocale(referenceISO),dateLocale(finISO));
 const startHistorique=decaler(referenceISO,-30);
 const datesAnciennes=[...root.charges.flatMap(c=>c.echelonne?(c.echeances||[]).map(e=>e.date.slice(0,10)):c.periode==='Ponctuel'&&c.dateSpecifique?[c.dateSpecifique.slice(0,10)]:[]),...root.engagements.flatMap(e=>e.echelonne?(e.echeances||[]).map(x=>x.date.slice(0,10)):e.datePrevueRemb?[e.datePrevueRemb.slice(0,10)]:[]),...root.besoins.flatMap(b=>b.datePrevue?[b.datePrevue.slice(0,10)]:[])].filter(d=>d<startHistorique);
 const echeances=mini?(root.echeancesMini||[]).filter(e=>e.dateISO<=finISO):[...enumererEcheances(root,startHistorique,decaler(referenceISO,-1),referenceISO),...enumererEcheances(root,referenceISO,finISO,referenceISO),...[...new Set(datesAnciennes)].flatMap(d=>enumererEcheances(root,d,d,referenceISO).filter(e=>e.source.type!=='charge'||root.charges.some(c=>c.id===e.source.id&&(c.echelonne||c.periode==='Ponctuel'))))];
 const impayes=echeances.filter(e=>e.reste>0&&e.dateISO<referenceISO&&e.statut!=='reportee'&&(e.source.type!=='charge'||root.charges.some(c=>c.id===e.source.id&&(c.echelonne||['Mensuel','Ponctuel'].includes(c.periode)))));
 // Les impayés connus sont reportés au point de départ de la projection, sans les transformer en paiement.
 const diagnostic=!mini&&impayes.length?construireDiagnostic({...data,charges:[...data.charges,...impayes.map(e=>({id:'impaye:'+e.cle,libelle:e.libelle+' · impayé',montant:e.reste,type:'Fixe' as const,periode:'Ponctuel',dateSpecifique:referenceISO}))]},dateLocale(referenceISO),dateLocale(finISO)):diag;
 if(diagnostic.isfCalculable===undefined)diagnostic.isfCalculable=diagnostic.totalEntrees>0;
 const nonDates=[...root.besoins.filter(b=>!b.realise&&!b.datePrevue),...root.engagements.filter(e=>e.echelonne?!e.echeances?.length:!e.datePrevueRemb),...root.charges.filter(c=>c.echelonne?!c.echeances?.length:c.periode==='Ponctuel'?!c.dateSpecifique:c.periode==='Mensuel'?!c.jourDuMois:!['Tous les jours','Lun-Ven','Sam-Dim'].includes(c.periode)),...root.entrees.filter(e=>e.certain!==false&&!e.dejaRecue&&(e.periode==='Ponctuel'?!e.dateSpecifique:e.periode==='Mensuel'?!e.jourDuMois:e.periode!=='N/A'))];
 if(nonDates.length)qualite.push(nonDates.length+' élément(s) dont la date ou la périodicité reste à préciser, hors couverture complète.');
 if(root.ecartsNonJustifies?.length)qualite.push('Des écarts de solde restent à justifier.');
 const aDesDonnees=!!mini||[root.charges,root.engagements,root.besoins,root.entrees,root.investissements,root.epargnesRegulieres].some(a=>a.length>0);
 const complet=(mini?root.diagnosticMini?.projectionComplete!==false:nonDates.length===0)&&aDesDonnees;if(!aDesDonnees)qualite.push('Déclarez vos informations pour commencer le diagnostic.');
 const revenu=mini?null:prochaineEntreeCertaine(root.entrees,referenceISO,decaler(referenceISO,730));
 const horizon=mini?mini.finISO:revenu&&revenu<=decaler(referenceISO,92)?revenu:decaler(referenceISO,92);
 const dTenue=mini?(root.diagnosticMini||diagnostic):construireDiagnostic({...data,charges:[...data.charges,...impayes.map(e=>({id:'impaye:'+e.cle,libelle:e.libelle+' · impayé',montant:e.reste,type:'Fixe' as const,periode:'Ponctuel',dateSpecifique:referenceISO}))]},dateLocale(referenceISO),dateLocale(horizon));
 const risque=analyserImprevus(root,diagnostic,referenceISO,finISO);
 const risqueCourt=horizon===finISO?risque:analyserImprevus(root,dTenue,referenceISO,horizon);
 const prudent=risqueCourt.scenarios.find(s=>s.nom==='Prudent');
 const premiere=dTenue.dateRisqueMini||(dTenue.soldeInitial<0?referenceISO:dTenue.serie.find(j=>j.solde<0)?.iso)||null;
 const tenueEtat:EtatResultat=premiere?'risque':!complet?'incomplet':prudent&&prudent.soldeMinimum<0?'fragile':'couvert';
 const santeEtat=etatDiagnostic(diagnostic,complet);
 const resteDu=arrondi(echeances.filter(e=>e.dateISO>=referenceISO||impayes.includes(e)).reduce((n,e)=>n+e.reste,0)),economies=arrondi(echeances.reduce((n,e)=>n+e.economie,0));
 const planEtat:EtatResultat=santeEtat==='risque'?'risque':impayes.length||santeEtat==='fragile'?'fragile':!complet?'incomplet':'couvert';
 const jourRisque=diagnostic.serie.find(j=>j.solde<0),causes=(jourRisque?.details||[]).filter(d=>d.type!=='entree').sort((a,b)=>b.montant-a.montant).slice(0,3).map(d=>({libelle:d.libelle,montant:d.montant,dateISO:jourRisque!.iso}));
 // Le Focus dépend de l'horizon choisi ; la tenue court terme est conservée séparément.
 const dateAnalyse=diagnostic.dateRisqueMini||(diagnostic.soldeInitial<0?referenceISO:diagnostic.serie.find(j=>j.solde<0)?.iso)||null;
 const analyseEtat:EtatResultat=dateAnalyse?'risque':!complet?'incomplet':risque.scenarios.some(s=>s.nom==='Prudent'&&s.soldeMinimum<0)?'fragile':santeEtat;
 const manquePremier=dateAnalyse?Math.max(0,-(dateAnalyse===referenceISO&&diagnostic.soldeInitial<0?diagnostic.soldeInitial:diagnostic.serie.find(j=>j.iso===dateAnalyse)?.solde||0)):0;
 return {referenceISO,finISO,analyse:{etat:analyseEtat,dateRisqueISO:dateAnalyse,manquePremier,manque:Math.max(0,-diagnostic.soldeMin,diagnostic.manqueMini||0),soldeMinimum:diagnostic.soldeMin,conclusion:dateAnalyse?'Une difficulté est prévue':!complet?'Diagnostic à compléter':analyseEtat==='fragile'?'Marge à renforcer':'Engagements couverts selon le plan'},perimetre:mini?mini.titre:'Mon F4',diagnostic,tenue:{etat:tenueEtat,conclusion:premiere?'Risque de rupture le '+premiere:!complet?'Diagnostic à compléter':prudent&&prudent.soldeMinimum<0?'Plan couvert, marge fragile face aux imprévus':'Vous pouvez tenir selon votre plan',horizonISO:horizon,revenuConnu:!!revenu&&horizon===revenu,soldeMinimum:dTenue.soldeMin,dateRisqueISO:premiere,manque:Math.max(0,-dTenue.soldeMin,dTenue.manqueMini||0)},sante:{etat:santeEtat,conclusion:santeEtat==='risque'?'Une difficulté apparaît dans la période':santeEtat==='incomplet'?'Des informations restent à préciser':santeEtat==='fragile'?'Marge financière à renforcer':'Période couverte selon le plan'},imprevus:risque,plan:{etat:planEtat,conclusion:impayes.length?impayes.length+' échéance(s) restent impayées':planEtat==='risque'?'Certaines échéances sont compromises':planEtat==='fragile'?'Écarts à surveiller':planEtat==='incomplet'?'Plan à compléter':'Obligations couvertes sur les informations datées',echeances,resteDu,impayes:arrondi(impayes.reduce((n,e)=>n+e.reste,0)),economies,reports:echeances.filter(e=>e.statut==='reportee').length,payes:arrondi(echeances.reduce((n,e)=>n+e.paye,0))},causes,action:impayes.length?'Traiter les échéances impayées':premiere?'Ajuster les dépenses avant la difficulté':!complet?'Compléter les dates du plan':prudent&&prudent.soldeMinimum<0?'Renforcer la marge contre les imprévus':'Suivre les prochaines échéances',qualite};
}
export function simulerDepense(root:Source,montant:number,finISO:string,referenceISO=jourISO()) {const avant=calculerResultats(root,finISO,referenceISO),apres=calculerResultats({...root,soldeActuel:arrondi(root.soldeActuel-montant)},finISO,referenceISO);return {avant,apres,significative:impactSignificatif(avant,apres)};}

export function simulerCommande(root:Source,commande:CommandeFinanciere,finISO:string,referenceISO=jourISO()){const avant=calculerResultats(root,finISO,referenceISO),proposition={...root,...appliquerCommandeFinanciere(root,commande)},apres=calculerResultats(proposition,finISO,referenceISO);return {avant,apres,significative:impactSignificatif(avant,apres)};}

/** Adaptateur des anciens écrans : calcul depuis le solde actuel, jamais depuis un passé reconstruit. */
export function projectionCommune(root:AppStore,data:EntreesDiagnostic,_debut:Date,fin:Date):Diagnostic {return calculerResultats({...root,...data,soldeActuel:data.soldeInitial},jourISO(fin)).diagnostic;}

/** Alerte si verdict changé, risque avancé, marge positive divisée par deux, ou manque aggravé de plus de 20 %. */
export function impactSignificatif(avant:ResultatsFinanciers,apres:ResultatsFinanciers):boolean{return avant.analyse.etat!==apres.analyse.etat||!!(apres.analyse.dateRisqueISO&&avant.analyse.dateRisqueISO&&apres.analyse.dateRisqueISO<avant.analyse.dateRisqueISO)||avant.analyse.soldeMinimum>0&&apres.analyse.soldeMinimum<avant.analyse.soldeMinimum/2||apres.analyse.manque>avant.analyse.manque*1.2||avant.tenue.etat!==apres.tenue.etat||avant.sante.etat!==apres.sante.etat||!!(apres.tenue.dateRisqueISO&&avant.tenue.dateRisqueISO&&apres.tenue.dateRisqueISO<avant.tenue.dateRisqueISO)||avant.tenue.soldeMinimum>0&&apres.tenue.soldeMinimum<avant.tenue.soldeMinimum/2||apres.tenue.manque>avant.tenue.manque*1.2;}
