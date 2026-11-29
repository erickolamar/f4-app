import type {AppStore} from '../store/useAppStore';
import type {CibleAjustement} from './exploration';
import {configurationChargePourDate} from './echeances';
import {configurationEntreePourDate} from './versionsFinancieres';
import {dateValide} from '../programmes/finance';
import {arrondi} from '../programmes/finance';

/** Effet net affichable avant confirmation, en distinguant compte et solde suivi. */
export function effetCorrectionGestion(root:AppStore,avant:number,apres:number,nature:'sortie'|'entree',ancienCompte?:string,nouveauCompte=ancienCompte):number|undefined {
 if(!Number.isFinite(avant)||!Number.isFinite(apres))return;
 const b=root.comptabilite;
 if(!b)return arrondi((nature==='sortie'?1:-1)*(avant-apres));
 const ancien=b.comptes.find(c=>c.id===(ancienCompte||b.gestionDefaut)),nouveau=b.comptes.find(c=>c.id===(nouveauCompte||b.gestionDefaut));
 if(!ancien||!nouveau||ancien.nature!=='gestion'||nouveau.nature!=='gestion')return;
 return arrondi((nature==='sortie'?1:-1)*((ancien.inclus?avant:0)-(nouveau.inclus?apres:0)));
}

/** Même affectation datée pour le formulaire, l'écriture et la projection. */
export function compteSourcePourDate(root:AppStore,source?:CibleAjustement):string|undefined {
 if(!source?.dateISO)return;
 if(source.type==='charge')return configurationChargePourDate(root,source.id,source.dateISO)?.compteDefaut;
 if(source.type==='entree'){
  const e=root.entrees.find(e=>e.id===source.id);
  return e?configurationEntreePourDate(root,e,source.dateISO).compteDefaut:undefined;
 }
 if(source.type!=='engagement'&&source.type!=='besoin')return;
 let poste=(source.type==='engagement'?root.engagements:root.besoins).find(p=>p.id===source.id);
 const versions=root.journal.filter(j=>j.typeObjet===source.type&&j.ancienneValeur?.id===source.id&&j.nouvelleValeur?.id===source.id);
 for(let i=versions.length-1;i>=0;i--){const j=versions[i],date=(j.periodeDebut||j.dateHeure).slice(0,10);if(!dateValide(date))continue;if(source.dateISO>=date)break;poste=j.ancienneValeur;}
 return poste?.compteDefaut;
}
