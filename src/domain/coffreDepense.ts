/** Un paiement de la liste du coffre est une dépense comme une autre : il se lit dans les saisies et l’analyse,
 *  et clôture sa ligne dans le Mast-Plan. Seule différence : ce que le coffre paie ne sort pas du compte courant. */
import type {AppStore,ValidationSuivi} from '../store/useAppStore';
import type {CoffreF4,LigneCoffre} from './coffre';
import type {PlanF4} from './coffrePlan';
import type {QualificationPaiement} from './ecarts';
import {montantInitialSource} from './echeances';
import {arrondi} from '../programmes/finance';

export function enregistrerDepensesCoffre(root:AppStore,plan:PlanF4,avant:CoffreF4|undefined,apres:CoffreF4,commande:string,now:string,date:string){
 let {besoins,engagements,investissements}=plan,validations=root.validations||[],reglements=root.reglements||[];const ids:string[]=[];
 const anciens=new Map((avant?.liste||[]).map(l=>[l.id,l]));
 let n=0;const nouvelId=()=>n++?commande+'-v'+n:commande;
 for(const l of apres.liste||[]){
  const deja=anciens.get(l.id)?.paiements||[],neufs=(l.paiements||[]).filter(p=>!deja.some(a=>a.id===p.id)&&!p.id.startsWith('ancien-'));
  const retires=deja.filter(a=>!(l.paiements||[]).some(p=>p.id===a.id));
  // Un paiement annulé se défait comme il a été écrit : contre-écriture, et la ligne du plan retrouve son reste.
  if(retires.length)for(const v of validations.filter(v=>v.coffre?.ligneId===l.id&&!v.annulePar&&!v.annulationDe&&v.coffre.paiements.some(id=>retires.some(p=>p.id===id)))){
   const id=nouvelId(),m=v.montantReel,cle=v.coffre!.plan;ids.push(id);
   validations=[...validations.map(x=>x.id===v.id?{...x,annulePar:id}:x),{...v,id,date,montantReel:-m,...(v.effetSoldeGestion===0?{effetSoldeGestion:0}:{}),annulationDe:v.id,annulePar:undefined}];reglements=reglements.filter(r=>r.id!==v.id);
   if(cle?.type==='besoin')besoins=besoins.map(x=>x.id!==cle.id?x:{...x,montant:arrondi(x.montant+m),realise:false});
   if(cle?.type==='engagement')engagements=engagements.map(x=>x.id!==cle.id?x:{...x,montant:arrondi(x.montant+m)});
   if(cle?.type==='investissement')investissements=investissements.map(x=>x.id!==cle.id?x:{...x,montantPeriodique:cle.montant!,statut:cle.statut as typeof x.statut});
  }
  const montant=arrondi(neufs.reduce((t,p)=>t+p.montant,0));if(!montant)continue;
  const type=l.nature||'besoin',objet=l.source&&(type==='besoin'?besoins:type==='engagement'?engagements:investissements).find(x=>x.id===l.source!.id) as any;
  const jour:string=String((type==='besoin'?objet?.datePrevue:type==='engagement'?objet?.datePrevueRemb:undefined)||'').slice(0,10);
  const source=objet&&type!=='investissement'&&jour?{type,id:objet.id as string,dateISO:jour}:undefined;
  const plafond=source?montantInitialSource({...root,besoins,engagements},source):montant;
  const qualification:QualificationPaiement={version:1,origine:objet?'prevu':'indetermine',dateDecision:now,affectations:source?[{source,plafond,montant}]:[]};
  const id=nouvelId();ids.push(id);
  const v:ValidationSuivi={id,date,chargeId:objet?type+':'+objet.id:'coffre:'+l.id,libelle:l.libelle,montantPrevu:objet?plafond:0,montantReel:montant,imprévu:false,
   typeSource:source?.type,occurrenceISO:source?.dateISO,affectations:source?[{source,montant}]:undefined,qualificationInitiale:qualification,
   // Avancé par le courant : le solde a bougé. Payé par le coffre : il n’a pas bougé.
   ...(neufs.every(p=>p.mode==='courant')?{compteGestionId:neufs[0].compteId}:{effetSoldeGestion:0,compteGestionId:neufs[0].compteId}),
   coffre:{nom:apres.nom,ligneId:l.id,commande,paiements:neufs.map(p=>p.id),...(objet?{plan:{type,id:objet.id,...(type==='investissement'?{montant:objet.montantPeriodique,statut:objet.statut}:{})}}:{})}};
  validations=[...validations,v];
  if(objet)reglements=[...reglements,{id,chargeId:type+':'+objet.id,libelle:l.libelle,dateISO:source?.dateISO||date,montant,regleLe:now}];
  if(objet&&type==='besoin')besoins=besoins.map(x=>x.id!==objet.id?x:{...x,montantInitial:x.montantInitial??x.montant,montant:Math.max(0,arrondi(x.montant-montant)),realise:x.montant-montant<=0});
  if(objet&&type==='engagement')engagements=engagements.map(x=>x.id!==objet.id?x:{...x,montantInitial:x.montantInitial??x.montant,montant:Math.max(0,arrondi(x.montant-montant))});
  if(objet&&type==='investissement')investissements=investissements.map(x=>x.id!==objet.id?x:montant>=x.montantPeriodique?{...x,statut:'termine'}:{...x,montantPeriodique:arrondi(x.montantPeriodique-montant)});
 }
 return{plan:{besoins,engagements,investissements},validations,reglements,ids};
}
