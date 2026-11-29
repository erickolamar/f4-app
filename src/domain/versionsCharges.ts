import type {Charge} from '../store/useAppStore';
import type {DonneesEcheances} from './echeances';
import {dateValide,programmePourSource} from '../programmes/finance';

/** Configuration prouvée par le journal à la date demandée ; le passé reste intact. */
export function configurationChargePourDate(root:DonneesEcheances,id:string,dateISO:string,courante?:Charge):Charge|undefined {
 const actuelle=courante||root.charges.find(c=>c.id===id);let cfg=actuelle;
 if(programmePourSource(root.programmes,'charge',id,dateISO))return cfg;
 const versions=(root.journal||[]).filter(j=>j.typeObjet==='charge'&&j.ancienneValeur?.id===id&&j.nouvelleValeur?.id===id&&typeof j.ancienneValeur.montant==='number');
 for(let i=versions.length-1;i>=0;i--){const j=versions[i],effet=(j.periodeDebut||j.dateHeure).slice(0,10);if(!dateValide(effet))continue;if(dateISO>=effet)break;cfg=j.ancienneValeur;}
 if(cfg&&actuelle&&cfg!==actuelle){
  const exceptions=(actuelle.periodesException||[]).filter(e=>/^(ajustement|exception)-/.test(e.id)&&!cfg!.periodesException?.some(x=>x.id===e.id));
  const exclusions=(actuelle.periodesExclusion||[]).filter(e=>e.id.startsWith('exclusion-')&&!cfg!.periodesExclusion?.some(x=>x.id===e.id));
  if(exceptions.length||exclusions.length)cfg={...cfg,periodesException:[...exceptions,...(cfg.periodesException||[])],periodesExclusion:[...exclusions,...(cfg.periodesExclusion||[])]};
 }
 return cfg;
}
