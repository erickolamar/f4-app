import {montantLisible} from './montants';
/**
 * Règles de périodicité et de montant d'une charge — fonctions pures.
 *
 * Extraites du store pour être testables sans React Native ni persistance.
 * Le store les ré-exporte pour conserver les imports existants.
 */
import type { Charge, TrancheHebdo } from '../store/useAppStore';
import {etatBudget,type ChargeBudget} from './budgets';

const JOURS_FR = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const RANGS={1:'1er',2:'2e',3:'3e',dernier:'Dernier'} as const;
export function libelleCadence(c:Pick<Charge,'cadence'>){const k=c.cadence;return !k?'':k.semaines?'une semaine sur '+k.semaines:k.mois?'tous les '+k.mois+' mois':'tous les '+k.jours+' jours';}
/** La date est-elle dans le bon cycle (un sur N) ? */
export function dansCadence(c:Pick<Charge,'cadence'>,date:Date){
  const k=c.cadence;if(!k)return true;const a=parseJourLocal(k.ancre);if(!a||toISODate(date)<k.ancre)return false;
  const jours=(x:Date)=>Math.round(Date.UTC(x.getFullYear(),x.getMonth(),x.getDate())/86400000),lundi=(x:Date)=>jours(x)-(x.getDay()+6)%7;
  if(k.semaines)return (lundi(date)-lundi(a))/7%k.semaines===0;
  if(k.mois)return ((date.getFullYear()-a.getFullYear())*12+date.getMonth()-a.getMonth())%k.mois===0;
  return (jours(date)-jours(a))%(k.jours||1)===0;
}
export function libelleRegleMensuelle(c:Pick<Charge,'regleMensuelle'|'jourDuMois'>){return c.regleMensuelle?.type==='fin_mois'?'Fin du mois':c.regleMensuelle?.type==='jour_classe'?RANGS[c.regleMensuelle.rang]+' '+JOURS_FR[c.regleMensuelle.jour].toLowerCase()+' du mois':c.jourDuMois?'Le '+c.jourDuMois+' du mois':'Jour à préciser';}

/**
 * Parse une date « AAAA-MM-JJ » à minuit **local**.
 * `new Date('2026-03-05')` donne minuit UTC, soit 01:00 en UTC+1 : comparer cette
 * valeur à un minuit local décalait les échéances d'un jour.
 */
export function parseJourLocal(valeur?: string | null): Date | null {
  if (!valeur) return null;
  const correspondance = /^(\d{4})-(\d{2})-(\d{2})/.exec(valeur);
  if (!correspondance) {
    const date = new Date(valeur);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const [, annee, mois, jour] = correspondance;
  return new Date(Number(annee), Number(mois) - 1, Number(jour));
}

export function dateInRange(date: Date, debut: string, fin: string, recurrentAnnuel: boolean): boolean {
  const d = debut.length === 5 ? `${date.getFullYear()}-${debut}` : debut;
  const f = fin.length === 5 ? `${date.getFullYear()}-${fin}` : fin;
  const dDebut = parseJourLocal(d);
  const dFin = parseJourLocal(f);
  if (!dDebut || !dFin) return false;
  if (recurrentAnnuel) {
    const md = (x: Date) => x.getMonth() * 100 + x.getDate();
    const cur = md(date);
    const start = md(dDebut);
    const end = md(dFin);
    if (start <= end) return cur >= start && cur <= end;
    return cur >= start || cur <= end;
  }
  const jour=new Date(date.getFullYear(),date.getMonth(),date.getDate());
  return jour >= dDebut && jour <= dFin;
}

type Regle=NonNullable<Charge['periodesException']>[number]|NonNullable<Charge['periodesExclusion']>[number];
export function regleCouvre(p:Regle,date:Date):boolean{
  if(!p.recurrence)return dateInRange(date,p.dateDebut,p.dateFin,p.recurrentAnnuel);
  const debut=parseJourLocal(p.dateDebut);if(!debut||date<debut&&toISODate(date)<p.dateDebut)return false;
  if(p.recurrence.type==='semaine')return p.recurrence.jours.includes(date.getDay());
  const {du,au}=p.recurrence,q=date.getDate();return du<=au?q>=du&&q<=au:q>=du||q<=au;
}
/** La règle qui s'applique ce jour : ajustements d'abord (exclusion puis exception), puis la priorité la plus haute. */
export function regleDuJour(charge:Charge,date:Date){
  const rang=(p:Regle,type:'exclusion'|'exception')=>p.priorite??(type==='exclusion'?Infinity:Number.MAX_VALUE);
  let choix:{type:'exclusion';regle:NonNullable<Charge['periodesExclusion']>[number]}|{type:'exception';regle:NonNullable<Charge['periodesException']>[number]}|undefined,meilleur=-Infinity;
  for(const regle of charge.periodesExclusion||[])if(rang(regle,'exclusion')>meilleur&&regleCouvre(regle,date)){choix={type:'exclusion',regle};meilleur=rang(regle,'exclusion');}
  for(const regle of charge.periodesException||[])if(rang(regle,'exception')>meilleur&&regleCouvre(regle,date)){choix={type:'exception',regle};meilleur=rang(regle,'exception');}
  return choix;
}
const sansRegles=(c:Charge):Charge=>({...c,periodesException:[],periodesExclusion:[]});
/** Montant d'un jour quand l'exception porte sur un total de période, arrondi à 5 inférieur. */
export function repartitionPeriode(charge:Charge,p:NonNullable<Charge['periodesException']>[number],reference:Date){
  const jours:Date[]=[];
  if(p.recurrence?.type==='semaine'){for(let i=0;i<7;i++){const d=new Date(reference.getFullYear(),reference.getMonth(),reference.getDate()-((reference.getDay()+6)%7)+i);if(p.recurrence.jours.includes(d.getDay()))jours.push(d);}}
  else if(p.recurrence?.type==='mois'){const {du,au}=p.recurrence,m=reference.getMonth()-(du>au&&reference.getDate()<=au?1:0),a=reference.getFullYear();for(let d=new Date(a,m,du);d<=new Date(a,m+(du>au?1:0),au);d.setDate(d.getDate()+1))jours.push(new Date(d));}
  else{let a=parseJourLocal(p.dateDebut)!,z=parseJourLocal(p.dateFin)!;if(p.recurrentAnnuel){const n=reference.getFullYear()-a.getFullYear()-(z.getFullYear()>a.getFullYear()&&reference.getMonth()<a.getMonth()?1:0);a=new Date(a.getFullYear()+n,a.getMonth(),a.getDate());z=new Date(z.getFullYear()+n,z.getMonth(),z.getDate());}
    for(let d=new Date(a);d<=z&&jours.length<731;d.setDate(d.getDate()+1))jours.push(new Date(d));}
  const base=sansRegles(charge),habituels=jours.map(d=>chargeEstApplicableLeJour(base,d)?montantBrutCharge(base,d):0),habituel=habituels.reduce((n,x)=>n+x,0);
  const total=p.totalPeriode!.montant,marge=Math.min(p.totalPeriode!.marge||0,total),dispo=total-marge;
  const montants=jours.map((_,i)=>Math.floor((habituel?habituels[i]*dispo/habituel:dispo/jours.length)/5)*5);
  return {jours:jours.map(toISODate),montants,habituel,marge:total-montants.reduce((n,x)=>n+x,0)};
}

export function montantDepuisTranches(tranches: TrancheHebdo[], date: Date): number {
  const jourSemaine = JOURS_FR[date.getDay()];
  let total = 0;
  for (const tranche of tranches) {
    if (tranche.jours === 'Tous les jours') total += tranche.montant;
    else if (tranche.jours === 'Lun-Ven' && date.getDay() >= 1 && date.getDay() <= 5) total += tranche.montant;
    else if (tranche.jours === 'Sam-Dim' && (date.getDay() === 0 || date.getDay() === 6)) total += tranche.montant;
    else if (tranche.jours === jourSemaine) total += tranche.montant;
  }
  return total;
}

/** Montant d'une charge pour une date : exclusion > exception > tranches > montant simple. */
export function getMontantChargePourDate(charge: Charge, date: Date): number {
  if(charge.budget)return etatBudget(charge as ChargeBudget,toISODate(date))?.occurrences.find(o=>o.dateISO===toISODate(date))?.montant||0;
  const montant = montantBrutCharge(charge, date);
  if (montant <= 0) return 0;

  // Une avance déjà payée vient en déduction de l'échéance correspondante.
  const jour = toISODate(date);
  const credit = (charge.avances || [])
    .filter((avance) => avance.date === jour)
    .reduce((total, avance) => total + avance.montant, 0);

  return Math.max(0, montant - credit);
}

function montantBrutCharge(charge: Charge, date: Date): number {
  if (charge.dateEffet) {
    const effet = parseJourLocal(charge.dateEffet);
    if (effet && date < effet) return 0;
  }

  if (charge.dateFin && toISODate(date) > charge.dateFin) return 0;
  if (!dansSaison(charge,date)) return 0;
  if (!dansCadence(charge,date)) return 0;
  const regle = regleDuJour(charge, date);
  if (regle?.type === 'exclusion') return 0;
  const exception = regle?.type === 'exception' ? regle.regle : undefined;
  if (exception?.totalPeriode) {
    const r = repartitionPeriode(charge, exception, date);
    return r.montants[r.jours.indexOf(toISODate(date))] || 0;
  }
  if (exception) {
    if(exception.conserverPlanning&&!chargeEstApplicableLeJour({...charge,periodesException:[]},date))return 0;
    return montantDepuisTranches(exception.tranches, date);
  }

  if (charge.tranchesHebdo && charge.tranchesHebdo.length > 0) {
    return montantDepuisTranches(charge.tranchesHebdo, date);
  }
  if (charge.periode === 'Mensuel' && charge.joursMois?.length) {
    return charge.joursMois.filter(j=>jourDuMoisAtteint(j.jour,date)).reduce((n,j)=>n+j.montant,0);
  }

  return charge.montant;
}

/** La charge tombe-t-elle ce jour-là (au sens de la périodicité) ? */
export function chargeEstApplicableLeJour(charge: Charge, date: Date): boolean {
  if(charge.dateEffet&&toISODate(date)<charge.dateEffet.slice(0,10))return false;
  if(charge.dateFin&&toISODate(date)>charge.dateFin)return false;
  if(!dansSaison(charge,date))return false;
  if(!dansCadence(charge,date))return false;
  const regle=regleDuJour(charge,date);
  if(regle?.type==='exclusion')return false;
  const exception=regle?.type==='exception'?regle.regle:undefined;
  if(exception){
    if(exception.totalPeriode){const r=repartitionPeriode(charge,exception,date);return (r.montants[r.jours.indexOf(toISODate(date))]||0)>0;}
    // Un montant temporaire mensuel/hebdomadaire ne crée pas une occurrence quotidienne.
    if(exception.conserverPlanning&&!chargeEstApplicableLeJour({...charge,periodesException:[]},date))return false;
    if(exception.remplacement){
      return chargeEstApplicableLeJour({
        ...charge,periode:exception.remplacement.periode,
        jourDuMois:exception.remplacement.jourDuMois,
        dateDebut:exception.dateDebut,dateSpecifique:exception.dateDebut,
        periodesException:[],periodesExclusion:[]
      },date);
    }
    const jour=['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'][date.getDay()];
    return exception.tranches.some(t=>t.jours==='Tous les jours'||t.jours===jour||t.jours==='Lun-Ven'&&date.getDay()>=1&&date.getDay()<=5||t.jours==='Sam-Dim'&&(date.getDay()===0||date.getDay()===6));
  }
  const dow = date.getDay();
  switch (charge.periode) {
    case 'Tous les jours':
      return true;
    case 'Lun-Ven':
      return dow >= 1 && dow <= 5;
    case 'Sam-Dim':
      return dow === 0 || dow === 6;
    case 'Mensuel':
      if(charge.regleMensuelle?.type==='fin_mois')return date.getDate()===new Date(date.getFullYear(),date.getMonth()+1,0).getDate();
      if(charge.regleMensuelle?.type==='jour_classe')return dow===charge.regleMensuelle.jour&&(charge.regleMensuelle.rang==='dernier'?date.getDate()+7>new Date(date.getFullYear(),date.getMonth()+1,0).getDate():Math.ceil(date.getDate()/7)===charge.regleMensuelle.rang);
      if(charge.joursMois?.length)return charge.joursMois.some(j=>jourDuMoisAtteint(j.jour,date));
      return charge.jourDuMois === date.getDate();
    case 'Hebdomadaire': {
      const debut=charge.dateDebut?.slice(0,10)||charge.dateSpecifique;
      const ancre=debut?parseJourLocal(debut):null;
      const jour=new Date(date.getFullYear(),date.getMonth(),date.getDate());
      return !!ancre&&toISODate(date)>=debut!&&Math.round((jour.getTime()-ancre.getTime())/86400000)%7===0;
    }
    case 'Ponctuel': {
      if (!charge.dateSpecifique) return false;
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      return charge.dateSpecifique === `${y}-${m}-${d}`;
    }
    default:
      return false;
  }
}

/** Le 31 d'un mois court tombe son dernier jour (règle des jours multiples). */
function dansSaison(c:Pick<Charge,'saison'>,date:Date){if(!c.saison)return true;const j=toISODate(date).slice(5),{debut,fin}=c.saison;return debut<=fin?j>=debut&&j<=fin:j>=debut||j<=fin;}
function jourDuMoisAtteint(jour:number,date:Date){return date.getDate()===Math.min(jour,new Date(date.getFullYear(),date.getMonth()+1,0).getDate());}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Décrit le paramétrage d'une dépense en une ligne lisible (filigrane du planning). */
export function descriptionParametrage(charge: Charge): string {
  const fin=charge.dateFin?` · jusqu’au ${charge.dateFin.slice(8,10)}/${charge.dateFin.slice(5,7)}/${charge.dateFin.slice(0,4)}`:'';
  const jm=(x:string)=>x.slice(3)+'/'+x.slice(0,2);
  return rythmeDeCharge(charge)+(charge.cadence?' · '+libelleCadence(charge):'')+fin+(charge.saison?` · chaque année du ${jm(charge.saison.debut)} au ${jm(charge.saison.fin)}`:'');
}
function rythmeDeCharge(charge: Charge): string {
  const montant = (valeur: number) => `${montantLisible(valeur)} FCFA`;
  if(charge.joursMois?.length&&!charge.budget)return charge.joursMois.map(j=>`${montant(j.montant)} le ${j.jour}`).join(' · ')+' de chaque mois';
  if(charge.budget)return 'Budget '+montant(charge.montant)+(charge.budget.periode==='semaine'?' / semaine':charge.budget.periode==='mois'?' / mois':' sur la période');

  if (charge.tranchesHebdo && charge.tranchesHebdo.length > 0) {
    const morceaux = charge.tranchesHebdo
      .filter((tranche) => tranche.montant > 0)
      .map((tranche) => {
        const jours =
          tranche.jours === 'Tous les jours'
            ? 'tous les jours'
            : tranche.jours === 'Lun-Ven'
              ? 'lun-ven'
              : tranche.jours === 'Sam-Dim'
                ? 'sam-dim'
                : tranche.jours.toLowerCase();
        return `${montant(tranche.montant)}/${jours}`;
      });
    const base = morceaux.join(' · ');
    if (charge.periode === 'Mensuel' && charge.jourDuMois) {
      return `${base} · le ${charge.jourDuMois} du mois`;
    }
    return base;
  }

  switch (charge.periode) {
    case 'Tous les jours':
      return `${montant(charge.montant)} par jour`;
    case 'Lun-Ven':
      return `${montant(charge.montant)} par jour, lun-ven`;
    case 'Sam-Dim':
      return `${montant(charge.montant)} le sam-dim`;
    case 'Mensuel':
      if(charge.regleMensuelle?.type==='fin_mois')return `${montant(charge.montant)} en fin de mois`;
      if(charge.regleMensuelle?.type==='jour_classe')return `${montant(charge.montant)} · ${RANGS[charge.regleMensuelle.rang]} ${JOURS_FR[charge.regleMensuelle.jour].toLowerCase()} du mois`;
      return `${montant(charge.montant)}${charge.jourDuMois ? ` le ${charge.jourDuMois}` : ''} de chaque mois`;
    case 'Ponctuel':
      return `${montant(charge.montant)} une fois${charge.dateSpecifique ? ` le ${charge.dateSpecifique}` : ''}`;
    default:
      return montant(charge.montant);
  }
}

/** Total d'une charge sur un mois donné, tranches/exceptions/exclusions incluses. */
export function calculerTotalMensuelCharge(charge: Charge, moisRef: Date): number {
  if (charge.periode === 'Mensuel'&&!charge.regleMensuelle&&!charge.cadence&&!charge.joursMois?.length&&!charge.saison&&!charge.periodesException?.some(p=>p.priorite!==undefined)) {
    if (!charge.jourDuMois) return 0;
    const occ = new Date(moisRef.getFullYear(), moisRef.getMonth(), charge.jourDuMois);
    if (occ.getMonth() !== moisRef.getMonth()) return 0;
    return getMontantChargePourDate(charge, occ);
  }

  if (charge.periode === 'Ponctuel') {
    if (!charge.dateSpecifique) return 0;
    const d = new Date(charge.dateSpecifique);
    if (d.getFullYear() !== moisRef.getFullYear() || d.getMonth() !== moisRef.getMonth()) return 0;
    return getMontantChargePourDate(charge, d);
  }

  const annee = moisRef.getFullYear();
  const mois = moisRef.getMonth();
  const nbJours = new Date(annee, mois + 1, 0).getDate();
  let total = 0;
  for (let jour = 1; jour <= nbJours; jour++) {
    const d = new Date(annee, mois, jour);
    if (chargeEstApplicableLeJour(charge, d)) {
      total += getMontantChargePourDate(charge, d);
    }
  }
  return total;
}
