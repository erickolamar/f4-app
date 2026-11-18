import type {Besoin,Charge,Engagement,ValidationSuivi} from '../store/useAppStore';
import type {Programme,ProgrammesState} from './types';
import {arrondi} from './finance';
export interface RacineSource {charges:Charge[];besoins:Besoin[];engagements:Engagement[];validations:ValidationSuivi[];reglements?:{id:string;chargeId:string;dateISO:string;montant:number}[]}
export function paiementSource(root:RacineSource,p:Programme) {
 const s=p.source;if(!s)return {montant:0,ids:[] as string[]};
 const ids=[s.id,s.type+':'+s.id];
 const regles=(root.reglements||[]).filter(r=>ids.includes(r.chargeId)&&r.dateISO===s.dateISO);
 const validations=root.validations.filter(v=>!v.programmeId&&ids.includes(v.chargeId)&&v.date===s.dateISO);
 const objet=s.type==='charge'?root.charges.find(x=>x.id===s.id):s.type==='besoin'?root.besoins.find(x=>x.id===s.id):root.engagements.find(x=>x.id===s.id);
 const avances=s.type==='charge'?(objet as Charge|undefined)?.avances?.filter(a=>a.date===s.dateISO).reduce((n,a)=>n+a.montant,0)||0:0;
 const realise=s.type==='besoin'&&(objet as Besoin|undefined)?.realise?p.budget:0;
 const total=Math.max(regles.reduce((n,r)=>n+r.montant,0),validations.reduce((n,v)=>n+v.montantReel,0),avances,realise);
 return {montant:arrondi(Math.min(p.budget,total)),ids:[...new Set([...regles.map(r=>r.id),...validations.map(v=>v.id)])]};
}
export function montantAffecteSource(state:ProgrammesState,p:Programme) {return arrondi(state.mouvements.filter(m=>m.destination===p.id&&m.sourceF4&&m.statut==='confirme').reduce((n,m)=>n+m.montant,0));}
