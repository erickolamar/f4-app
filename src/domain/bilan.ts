import type {AppStore} from '../store/useAppStore';
import {enumererEcheances,configurationChargePourDate} from './echeances';
import {calculerEcartsPeriode} from './ecarts';
import {arrondi,jourISO,budgetProgramme,validationsConsommation} from '../programmes/finance';

/** Un rapport n'assimile jamais la différence prévu/réel à une économie. */
export function construireBilan(root:AppStore,debutISO:string,finISO:string,referenceISO=jourISO()){
 const echeances=root.contexteMini?(root.echeancesMini||[]).filter(e=>e.dateInitialeISO>=debutISO&&e.dateInitialeISO<=finISO):enumererEcheances(root,debutISO,finISO,referenceISO);
 const validations=validationsConsommation(root.validations,root.programmes).filter(v=>v.date>=debutISO&&v.date<=finISO);
 const ecarts=calculerEcartsPeriode(root,debutISO,finISO);
 const lignes=new Map<string,{id?:string;libelle:string;prevu:number;reel:number;source?:import('./exploration').CibleAjustement;validationIds?:string[]}>();
 const origine=(type:string,id:string)=>type==='engagement'?root.engagements.find(x=>x.id===id)?.sourceEcheance:undefined;
 const dansLaPeriode=(o:ReturnType<typeof origine>)=>o&&o.dateISO>=debutISO&&o.dateISO<=finISO;
 for(const e of echeances){if(dansLaPeriode(origine(e.source.type,e.source.id)))continue;const cle=e.source.type+':'+e.source.id,ligne=lignes.get(cle)||{libelle:e.libelle,prevu:0,reel:0};ligne.id=cle;ligne.source={type:e.source.type,id:e.source.id};ligne.prevu=e.source.type==='besoin'?Math.max(ligne.prevu,e.prevu):ligne.prevu+e.prevu;lignes.set(cle,ligne);}
 // Le rapport personnel suit les achats des projets liés, jamais leurs transferts.
 for(const p of root.programmes.items.filter(p=>p.liaison!=='independant'))for(const o of budgetProgramme(root.programmes,p).occurrences){if(o.ligne.nature!=='depense'||o.dateISO<debutISO||o.dateISO>finISO)continue;const cle='programme:'+p.id+':'+o.ligne.id,ligne=lignes.get(cle)||{libelle:p.titre+' · '+o.ligne.libelle,prevu:0,reel:0};ligne.prevu+=o.prevu;lignes.set(cle,ligne);}
 for(const v of validations){const programme=v.programmeId?root.programmes.items.find(p=>p.id===v.programmeId):undefined;const report=origine(v.typeSource||'',v.typeSource==='engagement'?v.chargeId.slice(11):v.chargeId);const cle=dansLaPeriode(report)?report!.type+':'+report!.id:v.programmeId?'programme:'+v.programmeId+':'+(root.programmes.operations.find(o=>o.id===v.operationProgrammeId)?.ligneId||v.id):v.typeSource?v.typeSource+':'+(v.typeSource==='charge'?v.chargeId:v.chargeId.slice(v.typeSource.length+1)):root.charges.some(c=>c.id===v.chargeId)?'charge:'+v.chargeId:'libre:'+v.chargeId;const ligne=lignes.get(cle)||{libelle:programme?programme.titre+' · '+v.libelle:v.libelle,prevu:0,reel:0};ligne.id=cle;ligne.validationIds=[...(ligne.validationIds||[]),v.id];if(!v.programmeId&&v.typeSource)ligne.source={type:v.typeSource,id:v.typeSource==='charge'?v.chargeId:v.chargeId.slice(v.typeSource.length+1)};ligne.reel+=v.montantReel;lignes.set(cle,ligne);}
 for(const o of ecarts.observations.filter(o=>o.imprevuId)){const cle='declaration:'+o.id;lignes.set(cle,{id:cle,libelle:o.libelle,prevu:0,reel:o.montant});}
 const liste=[...lignes.values()].sort((a,b)=>Math.abs(b.reel-b.prevu)-Math.abs(a.reel-a.prevu));
 const prevu=arrondi(liste.reduce((n,l)=>n+l.prevu,0)),reel=ecarts.depensesReelles;
 const impayes=echeances.filter(e=>!e.dateInactive&&e.reste>0&&(e.dateISO<referenceISO||e.persistante&&e.dateInitialeISO<referenceISO)&&(root.contexteMini||e.paye>0||e.source.type!=='charge'||[configurationChargePourDate(root,e.source.id,e.source.dateISO)].some(c=>c&&(c.echelonne||['Mensuel','Ponctuel'].includes(c.periode)))));
 const economies=ecarts.economiesConfirmees,reste=arrondi(echeances.reduce((n,e)=>n+e.reste,0)),reports=echeances.filter(e=>e.statut==='reportee').length;
 const imprevisibles=ecarts.observations.filter(v=>v.horsPlan+v.depassement>0),montantImprevus=ecarts.imprevusGlobaux;
 return {ecarts,debutISO,finISO,prevu,reel,ecart:arrondi(reel-prevu),tauxRespect:prevu>0?Math.round(100*reel/prevu):0,nbImprevus:imprevisibles.length,montantImprevus,lignes:liste,echeances,economies,reste,reports,impayes:arrondi(impayes.reduce((n,e)=>n+e.reste,0)),conclusion:impayes.length?'Des obligations restent impayées':reste>0?'Des échéances restent à exécuter':echeances.length?'Échéances traitées sur les données disponibles':'Aucune échéance datée sur la période',recommandation:impayes.length?'Traiter les échéances échues avant de conclure à une économie.':montantImprevus>economies?'Les imprévus dépassent les économies confirmées : examiner les dépenses à ajuster.':'Poursuivre le suivi des échéances et des entrées réellement reçues.'};
}
