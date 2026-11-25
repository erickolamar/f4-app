import type {AppStore,EntreeFinanciere} from '../store/useAppStore';
import {dateValide,dateLocale,jourISO} from '../programmes/finance';

/** Les anciennes configurations viennent du journal, jamais d'un passé inventé. */
export function configurationEntreePourDate(root:Pick<AppStore,'journal'>,courante:EntreeFinanciere,dateISO:string):EntreeFinanciere{
 let cfg=courante;
 const versions=(root.journal||[]).filter(j=>j.typeObjet==='entree'&&j.ancienneValeur?.id===courante.id&&j.nouvelleValeur?.id===courante.id);
 for(let i=versions.length-1;i>=0;i--){const j=versions[i],effet=(j.periodeDebut||j.dateHeure).slice(0,10);if(!dateValide(effet))continue;if(dateISO>=effet)break;cfg=j.ancienneValeur;}
 return cfg;
}

/** Dates réellement prévues proches d'une réception ; révisions à date d'effet comprises. */
export function datesEntreeProches(root:Pick<AppStore,'journal'>,entree:EntreeFinanciere,reference:string):string[]{
 if(!dateValide(reference))return[];
 const journal=(root.journal||[]).filter(j=>j.typeObjet==='entree'&&j.ancienneValeur?.id===entree.id),scope={journal},dates=new Set<string>();
 const debut=dateLocale(reference);debut.setDate(1);debut.setMonth(debut.getMonth()-1);const fin=dateLocale(reference);fin.setDate(1);fin.setMonth(fin.getMonth()+2);fin.setDate(0);
 for(let d=new Date(debut);d<=fin;d.setDate(d.getDate()+1)){const iso=jourISO(d),cfg=configurationEntreePourDate(scope,entree,iso);if(cfg.periode==='Mensuel'&&cfg.jourDuMois===d.getDate())dates.add(iso);}
 for(const cfg of [entree,...journal.flatMap(j=>[j.ancienneValeur,j.nouvelleValeur])]){const iso=cfg?.dateSpecifique?.slice(0,10);if(iso&&dateValide(iso)){const applicable=configurationEntreePourDate(scope,entree,iso);if(applicable.periode==='Ponctuel'&&applicable.dateSpecifique?.slice(0,10)===iso)dates.add(iso);}}
 return [...dates].sort((a,b)=>Math.abs(Date.parse(a)-Date.parse(reference))-Math.abs(Date.parse(b)-Date.parse(reference))||a.localeCompare(b));
}
