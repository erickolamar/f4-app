import type {ValidationServeur} from '../domain/validationListe';
import {mergeNative,type NativeInfo} from './native';
import {arrondi,jourISO,programmesVides} from '../programmes/finance';
import {diagnosticProgramme} from '../programmes/projection';
import type {AppStore} from '../store/useAppStore';
import {synchroniserComptes} from '../domain/comptes';
import type {Programme} from '../programmes/types';

export type Role='read'|'pay'|'manage'|'none';
export type Kind='house'|'shared'|'mandate';
export interface Line{source?:string;original?:string;certain?:boolean;personal?:boolean;id:string;label:string;n:number;paid:number;due:string;kind:'expense'|'income'}
export interface Space{native?:NativeInfo;version?:number;id:string;owner:string;peer:string;name:string;state:'invited'|'active'|'refused';closed:boolean;lines:Line[];created:string;role:Role;kind:Kind;guests?:Record<string,Role>;guest?:boolean}
export interface ShareLink{id:string;space:string;token?:string;until:number;role:Role;message:string;target?:string;claimant?:string;status:'pending'|'accepted'|'expired'|'revoked'|'refused'}
export interface Entry{
 source?:string;original?:string;line?:string;lineKind?:'income'|'expense';
 id:string;space:string|null;actor:string;reviewer:string|null;title:string;n:number;created:string;
 confirmed?:string;state:'pending'|'confirmed'|'refused'|'cancelled';
 kind:'gift'|'pay'|'receive'|'fund'|'return'|'close'|'plan'|'defer'|'access';
 before?:string;due?:string;after?:string;left?:number;planned?:number;
}
export interface Snapshot{
 shares?:ShareLink[];
 validations?:ValidationServeur[];
 uid:string;login:string;users:{id:string;name:string;login:string}[];spaces:Space[];events:Entry[];
 contacts:{sender:string;recipient:string;id:string;state:'accepted'|'pending'}[];
}
export const types={house:'Foyer',shared:'Programme partagé',mandate:'Programme confié'};
export const roles={read:'Consulter',pay:'Enregistrer des paiements',manage:'Gérer les échéances',none:'Accès retiré'};
export const actions={gift:'Don personnel',pay:'Paiement',fund:'Contribution',receive:'Entrée reçue',return:'Restitution',close:'Clôture',plan:'Planification',defer:'Report',access:'Changement d’accès'};
export function rights(s:Space,uid:string){
 const owner=uid===s.owner,active=!s.closed&&s.state==='active';
 const manage=active&&(s.kind==='mandate'?uid===s.peer:owner||uid===s.peer&&s.role==='manage');
 return {owner,manage,pay:manage||active&&uid===s.peer&&s.kind!=='mandate'&&s.role==='pay',
 fund:active&&(!s.native||owner||s.role!=='read')&&s.role!=='none'&&(owner||s.kind!=='mandate'&&s.peer===uid)};
}
export function situation(p:Space,data:Snapshot,ref=jourISO()){
 const log=data.events.filter(e=>e.space===p.id);
 const total=(kind:Entry['kind'])=>log.reduce((n,e)=>n+(e.kind===kind&&e.state==='confirmed'?e.n:0),0);
 const base=p.native;
 const fund=total('fund')+(base?base.funds+base.spent-base.received:0),spent=total('pay')+(base?.spent||0),received=total('receive')+(base?.received||0),returned=total('return');
 const balance=fund+received-spent-returned;
 const due=p.closed?[]:p.lines.filter(l=>l.n>l.paid).sort((a,b)=>a.due.localeCompare(b.due));
 const rest=due.reduce((n,l)=>n+(l.kind==='expense'?l.n-l.paid:0),0);
 const expected=due.reduce((n,l)=>n+(l.kind==='income'?l.n-l.paid:0),0);
 // Isolation stricte. Le moteur Mini F4 ne reçoit que les fonds et les lignes de cet espace.
 const state=programmesVides();
 const end=due.reduce((d,l)=>d>l.due?d:l.due,ref);
 const program:Programme={id:p.id,titre:p.name,budget:spent+rest,debutISO:ref,finISO:end,mode:'transfert',statut:p.closed?'termine':'en_cours',reserve:0,liaison:'independant',interfaceF4:true,createdAt:p.created,updatedAt:p.created};
 state.items=[program];
 state.lignes=due.map(l=>({id:l.id,programmeId:p.id,libelle:l.label,dateISO:l.due<ref?ref:l.due,nature:l.kind==='income'?'entree':'depense',payeur:'programme',certain:true,frequence:'Ponctuel',montant:l.n-l.paid}));
 state.mouvements=log.filter(e=>e.state==='confirmed'&&['fund','return'].includes(e.kind)).map(e=>({id:e.id,programmeId:p.id,nature:e.kind==='return'?'restitution':'apport',source:e.kind==='return'?p.id:'externe',destination:e.kind==='return'?'principal':p.id,montant:e.n,dateISO:jourISO(new Date(e.confirmed!)),statut:'confirme',certain:true}));
 state.operations=log.filter(e=>e.state==='confirmed'&&['pay','receive'].includes(e.kind)).map(e=>({id:e.id,programmeId:p.id,nature:e.kind==='pay'?'depense':'entree',compte:'programme',libelle:e.title,montant:e.n,dateISO:jourISO(new Date(e.confirmed!)),soldeOccurrence:false,imprevuOrigine:false,createdAt:e.created}));
 if(base&&base.funds)state.mouvements.push({id:'base',programmeId:p.id,nature:'apport',source:'externe',destination:p.id,montant:base.funds,dateISO:ref,statut:'confirme',certain:true});
 const diagnostic=diagnosticProgramme(state,program,0,ref);
 if(base?.fresh)Object.assign(diagnostic,{isf:base.isf,dateRisque:base.risk,manque:base.gap,horizonTronque:base.partial});
 return {balance,rest,expected,spent,received,returned,fund,log,due,diagnostic,projected:base?.fresh?base.projected:balance+expected-rest};
}
export function impact(e:Entry,u:string){
 if(e.kind==='gift')return e.actor===u?-e.n:e.reviewer===u?e.n:0;
 if(e.kind==='fund'&&e.actor===u)return -e.n;
 if(e.kind==='return'&&e.reviewer===u)return e.n;
 return 0;
}
// Même référence pour le journal, l'historique et le compte de gestion.
// Les écritures sont acquises avec le marqueur de synchronisation dans un seul set.
export function reconcile(root:AppStore,data:Snapshot,initial=false):Partial<AppStore>{
 const previous=root.programmes.connect;
 if(root.contexteMini||previous&&previous.uid!==data.uid||!previous&&!initial)throw Error('Compte différent du F4 associé.');
 const pending=data.events.filter(e=>e.state==='pending'&&impact(e,data.uid)<0);
 const attentes=pending.map(e=>({id:e.id,dateISO:jourISO(new Date(e.created)),montant:e.n,libelle:'Connect · '+e.title}));
 const existing=new Set(root.journal.map(j=>j.id));
 const fresh=data.events.filter(e=>e.state==='confirmed'&&impact(e,data.uid)&&!existing.has('connect-'+e.id)&&!previous?.anterieures?.includes(e.id))
  .sort((a,b)=>a.confirmed!.localeCompare(b.confirmed!));
 const programmes=mergeNative(root.programmes,data);
 if(previous&&programmes===root.programmes&&!fresh.length&&JSON.stringify(previous.attentes)===JSON.stringify(attentes))return {};
 const connect={uid:data.uid,attentes,anterieures:previous?.anterieures??(initial?fresh.map(e=>e.id):[])};
 const patch:Partial<AppStore>={programmes:{...programmes,connect}};
 // Première association sur un autre appareil : préserver le solde déjà déclaré.
 if(!previous)return patch;
 for(const e of fresh){
  const before={...root,...patch},id='connect-'+e.id,delta=impact(e,data.uid),dateHeure=e.confirmed!,dateISO=jourISO(new Date(dateHeure));
  const soldeActuel=arrondi(before.soldeActuel+delta);
  const libelle='Connect · '+(e.kind==='gift'?'Don '+(delta>0?'reçu de ':'à ')+(data.users.find(x=>x.id===(delta>0?e.actor:e.reviewer))?.name||'un proche'):actions[e.kind]+' · '+e.title);
  const journal=[...before.journal,{id,dateHeure,typeObjet:'programme' as const,libelle,differenceEstimee:delta,nouvelleValeur:{type:'connect',reference:e.id,dateISO}}];
  const mouvement={id,contexte:'personnel',dateISO,dateHeure,libelle,montant:delta,soldeAvant:before.soldeActuel,soldeApres:soldeActuel,nature:'transfert' as const,references:[id],source:{type:'journal' as const,id},preuve:'ecriture' as const};
  Object.assign(patch,synchroniserComptes(before,{journal,soldeActuel,mouvementsSolde:[...(before.mouvementsSolde||[]),mouvement]},{id,now:dateHeure,dateISO,libelle}));
 }
 return patch;
}
