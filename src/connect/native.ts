import type {AppStore} from '../store/useAppStore';
import {arrondi,fondsProgramme,jourISO} from '../programmes/finance';
import {diagnosticProgramme} from '../programmes/projection';
import type {Programme,ProgrammesState} from '../programmes/types';
import type {Snapshot,Line} from './model';

export interface NativeInfo {
 key:string;budget:number;start:string;end:string;funds:number;spent:number;received:number;
 history:{label:string;date:string;n:number;kind:string}[];
 isf:number|null;risk:string|null;gap:number;days:number;projected:number;partial:boolean;
 stamp?:string;closed:boolean;fresh?:boolean;
}
export function nativeSnapshot(root:AppStore,p:Programme){
 const state=root.programmes;
 const diag=diagnosticProgramme(state,p,root.soldeActuel);
 // Les écritures reçues de Connect sont déjà dans son journal et ne doivent pas être créditées de nouveau.
 const own=state.operations.filter(o=>o.programmeId===p.id&&!o.id.startsWith('connect-'));
 const valid=own.filter(o=>!o.annulationDe&&!own.some(a=>a.annulationDe===o.id));
 const movements=state.mouvements.filter(m=>!m.id.startsWith('connect-')&&(m.destination===p.id||m.source===p.id));
 const funds=fondsProgramme({...state,operations:own,mouvements:movements},p.id);
 const history=[...own.map(o=>({label:o.libelle,n:o.montant,date:o.dateISO,kind:o.annulationDe?'Correction':o.nature==='entree'?'Entrée':'Dépense'})),
 ...movements.map(m=>({label:m.destination===p.id?'Financement':'Restitution',n:m.montant,date:m.dateISO,kind:m.statut==='confirme'?'Confirmé':'Prévu'}))].sort((a,b)=>b.date.localeCompare(a.date));
 const sum=(nature:string)=>arrondi(valid.filter(o=>o.nature===nature).reduce((n,o)=>n+o.montant,0));
 const info:NativeInfo={key:p.id,budget:p.budget,start:p.debutISO,end:p.finISO,funds,spent:sum('depense'),received:sum('entree'),history,
  isf:diag.isf,risk:diag.dateRisque,gap:diag.manque,days:diag.serie.filter(j=>j.solde<0).length,
  projected:diag.serie.at(-1)?.solde??diag.fonds,partial:!diag.complet,closed:p.statut==='termine'};
 const lines:Line[]=diag.occurrences.filter(o=>o.reste>0).map(o=>{
  const original=o.originalDate||o.dateISO;
  return {id:o.ligne.id+'@'+original,source:o.ligne.id,original,label:o.ligne.libelle,due:o.dateISO,n:o.reste,paid:0,
   kind:o.ligne.nature==='depense'?'expense':'income',certain:o.ligne.certain,personal:o.ligne.payeur==='principal'};
 });
 return {name:p.titre,info,lines};
}

// Rattachement des règlements à l’occurrence d’origine, sans toucher au compte personnel.
export function mergeNative(state:ProgrammesState,data:Snapshot):ProgrammesState{
 let next=state;
 for(const space of data.spaces){
  if(!space.native||space.owner!==data.uid)continue;
  const id=space.native.key;
  const project=next.items.find(p=>p.id===id);
  if(!project)continue;
  for(const e of data.events){
   if(e.space!==space.id||e.state!=='confirmed'||!['pay','receive','fund','defer','plan'].includes(e.kind))continue;
   const ref='connect-'+e.id;
   if(next.evenements.some(x=>x.id===ref))continue;
   const line=space.lines.find(l=>l.id===e.line);
   const source=e.source||line?.source||e.line;
   const original=e.original||line?.original||e.before||e.due;
   const dateISO=jourISO(new Date(e.confirmed||e.created));
   const shared={id:ref,programmeId:id};
   if(e.kind==='fund'){
    next={...next,mouvements:[...next.mouvements,{...shared,nature:'apport',source:e.actor===data.uid?'principal':'externe',destination:id,montant:e.n,dateISO,statut:'confirme',certain:true}]};
   }else if(e.kind==='plan'&&e.line&&e.planned&&e.due){
    next={...next,lignes:[...next.lignes,{id:e.line,programmeId:id,nature:e.lineKind==='income'?'entree':'depense',libelle:e.title,dateISO:e.due,montant:e.planned,frequence:'Ponctuel',payeur:'programme',certain:true}]};
   }else if(e.kind==='pay'||e.kind==='receive'){
    next={...next,operations:[...next.operations,{...shared,nature:e.kind==='pay'?'depense':'entree',libelle:e.title,ligneId:source,occurrenceISO:original,montant:e.n,compte:'programme',dateISO,createdAt:e.created,soldeOccurrence:e.left===0,imprevuOrigine:false}]};
   }
   if(source&&original&&e.due&&e.before!==e.due&&(e.kind==='defer'||!!e.left)){
    next={...next,items:next.items.map(item=>item.id!==id?item:{...item,reportsConnect:{...item.reportsConnect,[source+'@'+original]:e.due!}})};
   }
   next={...next,evenements:[...next.evenements,{...shared,dateHeure:e.created,action:'Connect · '+e.title}]};
  }
 }
 return next;
}
