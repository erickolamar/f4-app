/** Liste du coffre et plan : la ligne reste dans le Mast-Plan. Le coffre ne fait que financer : la part qu’il
 *  couvre ne pèse plus sur le compte courant. Rien n’est recopié, rien n’est donc compté deux fois. */
import type {AppStore} from '../store/useAppStore';
import {arrondi} from '../programmes/finance';
import {coffresActifs,resteLigne,type LigneCoffre,type NatureLigne} from './coffre';

export type PlanF4=Pick<AppStore,'besoins'|'engagements'|'investissements'>;
export interface LignePlan{type:NatureLigne;id:string;libelle:string;montant:number;dateISO?:string}

const paye=(root:Pick<AppStore,'validations'>,type:NatureLigne,id:string)=>(root.validations||[]).some(v=>!v.annulePar&&!v.annulationDe&&v.chargeId===type+':'+id);
type Registre=AppStore['comptabilite'];
const lignesDe=(b:Registre,type:NatureLigne,id:string)=>coffresActifs(b).flatMap(c=>(c.liste||[]).filter(l=>l.source?.id===id&&(l.nature||'besoin')===type).map(l=>({coffre:c.nom,l})));
/** Ce que les coffres couvrent encore sur une ligne du plan. */
export const couvertCoffre=(b:Registre,type:NatureLigne,id:string)=>arrondi(lignesDe(b,type,id).reduce((n,x)=>n+resteLigne(x.l),0));
/** La mention portée par la ligne du plan ; rien quand aucun coffre ne la couvre. */
export function mentionCoffre(b:Registre,type:NatureLigne,id:string,montant:number):string|undefined{
 const lignes=lignesDe(b,type,id).filter(x=>resteLigne(x.l)>0);if(!lignes.length)return;
 const noms=Array.from(new Set(lignes.map(x=>'« '+x.coffre+' »'))).join(', '),part=couvertCoffre(b,type,id);
 return part<montant?part.toLocaleString('fr-FR')+' dans le coffre '+noms:'dans le coffre '+noms;
}
const listes={besoin:'besoins',engagement:'engagements',investissement:'investissements'} as const;
const champ=(t:NatureLigne)=>t==='investissement'?'montantPeriodique':'montant';
/** Les lignes du plan qu’un coffre peut encore prendre : une seule échéance, rien de déjà payé ni déjà couvert. */
export function lignesPlanDisponibles(root:PlanF4&Pick<AppStore,'validations'|'comptabilite'>):LignePlan[]{
 const jour=(d?:string)=>d?d.slice(0,10):undefined;
 return [
  ...root.besoins.filter(b=>!b.realise&&b.montant>0&&!paye(root,'besoin',b.id)).map(b=>({type:'besoin' as const,id:b.id,libelle:b.libelle,montant:b.montant,dateISO:jour(b.datePrevue)})),
  ...root.engagements.filter(e=>!e.echelonne&&e.montant>0&&!e.id.startsWith('rendre-')&&!paye(root,'engagement',e.id)).map(e=>({type:'engagement' as const,id:e.id,libelle:e.libelle,montant:e.montant,dateISO:jour(e.datePrevueRemb)})),
  ...root.investissements.filter(i=>i.frequence==='Ponctuel'&&i.statut!=='termine'&&i.montantPeriodique>0&&!i.retourMontant&&!paye(root,'investissement',i.id)).map(i=>({type:'investissement' as const,id:i.id,libelle:i.libelle,montant:i.montantPeriodique,dateISO:jour(i.dateDebut)})),
 ].map(x=>({...x,montant:arrondi(x.montant-couvertCoffre(root.comptabilite,x.type,x.id))})).filter(x=>x.montant>0);
}
/** Le coffre couvre `montant` sur une ligne du plan, qui ne bouge pas. */
export function prendreDuPlan(plan:PlanF4,b:Registre,type:NatureLigne,id:string,montant:number):Omit<LigneCoffre,'id'>{
 const x=(plan[listes[type]] as any[]).find(y=>y.id===id);
 if(!x)throw Error('Cette ligne n’est plus dans le plan.');
 const libre=arrondi(x[champ(type)]-couvertCoffre(b,type,id));if(!(montant>0)||montant>libre||arrondi(montant)!==montant)throw Error('Indiquez un montant jusqu’à '+libre+'.');
 const date=String((type==='besoin'?x.datePrevue:type==='engagement'?x.datePrevueRemb:x.dateDebut)||'').slice(0,10);
 return{libelle:x.libelle,montant,nature:type,dateISO:date||undefined,source:{id,total:x[champ(type)],objet:{...x}}};
}
/** Une ligne écrite dans la liste du coffre est un ajout exprès au Mast-Plan, côté investissements. */
export function ajouterAuPlan(plan:PlanF4,id:string,libelle:string,montant:number):PlanF4{
 return{...plan,investissements:[...plan.investissements,{type:'cotisation',id,libelle,montantPeriodique:montant,frequence:'Ponctuel',dateDebut:'',statut:'en_attente'}]};
}
/** Une ligne écrite avant le Mast-Plan n’y est pas encore : quand elle quitte le coffre, son reste y entre. */
export function verserAuPlan(plan:PlanF4,l:LigneCoffre):PlanF4{
 const reste=resteLigne(l);if(l.source||!reste)return plan;
 const type=l.nature||'besoin',id='coffre-ligne-'+l.id;
 if(type==='investissement')return ajouterAuPlan(plan,id,l.libelle,reste);
 return{...plan,[listes[type]]:[...(plan[listes[type]] as any[]),{id,libelle:l.libelle,montant:reste,montantInitial:reste,...(type==='besoin'?{datePrevue:l.dateISO}:{echelonne:false,datePrevueRemb:l.dateISO})}]};
}
/** Nom et date appartiennent au plan : la liste du coffre les montre et les modifie là. */
export function ligneAJour<T extends LigneCoffre>(plan:PlanF4,l:T):T{
 if(!l.source)return l;const type=l.nature||'besoin',x=(plan[listes[type]] as any[]).find(y=>y.id===l.source!.id);if(!x)return l;
 const date=String((type==='besoin'?x.datePrevue:type==='engagement'?x.datePrevueRemb:x.dateDebut)||'').slice(0,10);
 return{...l,libelle:x.libelle,dateISO:date||undefined};
}
export function modifierDansPlan(plan:PlanF4,l:LigneCoffre,libelle?:string,dateISO?:string):PlanF4{
 if(!l.source)return plan;const type=l.nature||'besoin',cle=type==='besoin'?'datePrevue':type==='engagement'?'datePrevueRemb':'dateDebut';
 return{...plan,[listes[type]]:(plan[listes[type]] as any[]).map(x=>x.id!==l.source!.id?x:{...x,...(libelle?{libelle}:{}),...(dateISO!==undefined?{[cle]:dateISO||(type==='investissement'?'':undefined),...(type==='investissement'?{statut:dateISO?'actif':'en_attente'}:{})}:{})})};
}

const plat=(t:string)=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase();
/** La dépense qu’on écrit est-elle une ligne d’un coffre ? Même nom, ou début du même nom, et rien au-delà du reste. */
export function ligneCoffrePour(root:Pick<AppStore,'comptabilite'>,libelle:string,montant:number){
 const lib=plat(libelle);if(lib.length<3||!(montant>0))return;
 const debut=(a:string,b:string)=>a===b||a.startsWith(b+' ')||a.startsWith(b+',');
 for(const c of coffresActifs(root.comptabilite))for(const l of c.liste||[]){const nom=plat(l.libelle);
  if(montant<=resteLigne(l)&&(debut(nom,lib)||debut(lib,nom)))return{coffreId:c.id,coffre:c.nom,ligneId:l.id,ligne:l.libelle};}
}
