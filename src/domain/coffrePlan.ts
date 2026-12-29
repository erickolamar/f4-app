/** Liste du coffre et plan : une ligne n’existe qu’à un endroit. Ce que le coffre prend en charge quitte le
 *  compte du plan ; ce qu’il rend y revient. Rien n’est recopié, rien n’est donc compté deux fois. */
import type {AppStore} from '../store/useAppStore';
import {arrondi} from '../programmes/finance';
import {coffresActifs,resteLigne,type LigneCoffre,type NatureLigne} from './coffre';

export type PlanF4=Pick<AppStore,'besoins'|'engagements'|'investissements'>;
export interface LignePlan{type:NatureLigne;id:string;libelle:string;montant:number;dateISO?:string}

const paye=(root:Pick<AppStore,'validations'>,type:NatureLigne,id:string)=>(root.validations||[]).some(v=>!v.annulePar&&!v.annulationDe&&v.chargeId===type+':'+id);
/** Les lignes du plan que le coffre peut prendre : une seule échéance, rien de déjà payé. */
export function lignesPlanDisponibles(root:PlanF4&Pick<AppStore,'validations'>):LignePlan[]{
 const jour=(d?:string)=>d?d.slice(0,10):undefined;
 return [
  ...root.besoins.filter(b=>!b.realise&&b.montant>0&&!paye(root,'besoin',b.id)).map(b=>({type:'besoin' as const,id:b.id,libelle:b.libelle,montant:b.montant,dateISO:jour(b.datePrevue)})),
  ...root.engagements.filter(e=>!e.echelonne&&e.montant>0&&!e.id.startsWith('rendre-')&&!paye(root,'engagement',e.id)).map(e=>({type:'engagement' as const,id:e.id,libelle:e.libelle,montant:e.montant,dateISO:jour(e.datePrevueRemb)})),
  ...root.investissements.filter(i=>i.frequence==='Ponctuel'&&i.statut!=='termine'&&i.montantPeriodique>0&&!i.retourMontant&&!paye(root,'investissement',i.id)).map(i=>({type:'investissement' as const,id:i.id,libelle:i.libelle,montant:i.montantPeriodique,dateISO:jour(i.dateDebut)})),
 ];
}
const listes={besoin:'besoins',engagement:'engagements',investissement:'investissements'} as const;
const champ=(t:NatureLigne)=>t==='investissement'?'montantPeriodique':'montant';
const chiffre=(x:any,t:NatureLigne,montant:number,delta:number)=>({...x,[champ(t)]:montant,...(x.montantInitial!==undefined?{montantInitial:arrondi(Math.max(0,x.montantInitial+delta))}:{})});

/** Le coffre prend `montant` sur une ligne du plan : le reste demeure dans le plan. */
export function prendreDuPlan(plan:PlanF4,type:NatureLigne,id:string,montant:number):{plan:PlanF4;ligne:Omit<LigneCoffre,'id'>}{
 const liste=plan[listes[type]] as any[],x=liste.find(y=>y.id===id);
 if(!x)throw Error('Cette ligne n’est plus dans le plan.');
 const total=x[champ(type)];if(!(montant>0)||montant>total||arrondi(montant)!==montant)throw Error('Indiquez un montant jusqu’à '+total+'.');
 const reste=arrondi(total-montant),date=String((type==='besoin'?x.datePrevue:type==='engagement'?x.datePrevueRemb:x.dateDebut)||'').slice(0,10);
 return{plan:{...plan,[listes[type]]:reste?liste.map(y=>y.id===id?chiffre(y,type,reste,-montant):y):liste.filter(y=>y.id!==id)},
  ligne:{libelle:x.libelle,montant,nature:type,dateISO:date||undefined,source:{id,total,objet:{...x}}}};
}
/** Ce que la ligne du coffre n’a pas payé revient dans le plan et y compte de nouveau. */
export function rendreAuPlan(plan:PlanF4,l:LigneCoffre):PlanF4{
 const reste=resteLigne(l);if(!reste)return plan;
 const type=l.nature||'besoin',liste=plan[listes[type]] as any[],id=l.source?.id||'coffre-ligne-'+l.id,present=liste.find(y=>y.id===id);
 if(present)return{...plan,[listes[type]]:liste.map(y=>y.id===id?chiffre(y,type,arrondi(y[champ(type)]+reste),reste):y)};
 const base:any=l.source?{...l.source.objet}:{id,libelle:l.libelle};
 const neuf:any=type==='besoin'?{...base,montant:reste,datePrevue:l.dateISO}
  :type==='engagement'?{...base,echelonne:false,montant:reste,datePrevueRemb:l.dateISO}
  :{type:'cotisation',...base,montantPeriodique:reste,frequence:'Ponctuel',dateDebut:l.dateISO||'',statut:l.dateISO?'actif':'en_attente'};
 if(!l.source||base.montantInitial!==undefined)neuf.montantInitial=type==='investissement'?undefined:reste;
 return{...plan,[listes[type]]:[...liste,neuf]};
}

const plat=(t:string)=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase();
/** La dépense qu’on écrit est-elle une ligne d’un coffre ? Même nom, ou début du même nom, et rien au-delà du reste. */
export function ligneCoffrePour(root:Pick<AppStore,'comptabilite'>,libelle:string,montant:number){
 const lib=plat(libelle);if(lib.length<3||!(montant>0))return;
 const debut=(a:string,b:string)=>a===b||a.startsWith(b+' ')||a.startsWith(b+',');
 for(const c of coffresActifs(root.comptabilite))for(const l of c.liste||[]){const nom=plat(l.libelle);
  if(montant<=resteLigne(l)&&(debut(nom,lib)||debut(lib,nom)))return{coffreId:c.id,coffre:c.nom,ligneId:l.id,ligne:l.libelle};}
}
