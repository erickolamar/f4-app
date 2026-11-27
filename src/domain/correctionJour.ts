import type {AppStore} from '../store/useAppStore';
import type {ResultatsFinanciers} from './resultats';
import {fluxExplication} from './exploration';
import {arrondi,dateLocale,jourISO,occurrencesProgramme} from '../programmes/finance';
import {configurationEntreePourDate,entreeApplicable} from './versionsFinancieres';

/** Lecture du même diagnostic, sans nouvelle formule de déficit. Les totaux
 * de l'épisode ne remplacent jamais la chronologie précédant son premier jour. */
export function syntheseCorrection(vue:AppStore,r:ResultatsFinanciers,root=vue,fenetre?:{debutISO:string;finISO:string}){
 const date=r.analyse.dateRisqueISO,episode=r.diagnostic.joursDifficiles.find(e=>date&&e.debutISO<=date&&e.finISO>=date);
 const debutISO=fenetre?.debutISO||date||r.referenceISO,finISO=fenetre?.finISO||episode?.finISO||date||r.finISO;
 const flux=fluxExplication(vue,r).filter(f=>f.dateISO>=debutISO&&f.dateISO<=finISO);
 const depenses=flux.filter(f=>f.sens==='sortie'),entrees=flux.filter(f=>f.sens==='entree');
 const groupes=new Map<string,{id:string;libelle:string;montant:number;flux:typeof flux}>();
 for(const f of depenses){const key=f.categorie||f.rubrique,g=groupes.get(key)||{id:key,libelle:key,montant:0,flux:[]};g.montant=arrondi(g.montant+f.montant);g.flux.push(f);groupes.set(key,g);}
 let annoncees=0;
 const entreesAExaminer:{id:string;libelle:string;dateISO:string;montant:number;certain:boolean;source?:import('./exploration').CibleAjustement}[]=[];
 const mini=vue.contexteMini&&root.programmes.items.find(p=>p.id===vue.contexteMini!.id);
 if(mini)for(const o of occurrencesProgramme(root.programmes,mini).filter(o=>o.ligne.nature==='entree'&&o.dateISO>=debutISO&&o.dateISO<=finISO&&o.reste>0)){annoncees+=o.reste;entreesAExaminer.push({id:o.ligne.id+'|'+o.dateISO,libelle:o.ligne.libelle,dateISO:o.dateISO,montant:o.reste,certain:o.ligne.certain!==false,source:{type:'entree',id:o.ligne.id,dateISO:o.dateISO}});}
 else for(let d=dateLocale(debutISO);jourISO(d)<=finISO;d.setDate(d.getDate()+1))for(const e of vue.entrees){const iso=jourISO(d),cfg=configurationEntreePourDate(vue,e,iso),rs=(e.receptions||[]).filter(x=>x.occurrenceISO===iso);if(!e.dejaRecue&&!rs.some(x=>x.soldee)&&entreeApplicable(cfg,iso)){const montant=Math.max(0,cfg.montant-rs.reduce((n,x)=>n+x.montant,0));annoncees+=montant;if(montant>0)entreesAExaminer.push({id:e.id+'|'+iso,libelle:e.libelle,dateISO:iso,montant,certain:cfg.certain!==false,source:{type:'entree',id:e.id,dateISO:iso}});}}
 for(const f of entrees)if(f.rubrique==='programme'||!entreesAExaminer.some(e=>e.libelle===f.libelle&&e.dateISO===f.dateISO)){annoncees+=f.montant;entreesAExaminer.push({id:f.cle,libelle:f.libelle,dateISO:f.dateISO,montant:f.montant,certain:true,source:f.source});}
 const index=r.diagnostic.serie.findIndex(j=>j.iso===debutISO);
 return {soldesEpisode:r.diagnostic.serie.filter(j=>j.iso>=debutISO&&j.iso<=finISO).map(j=>[j.iso,j.solde] as [string,number]),manqueEpisode:episode?.montantNecessaire??r.analyse.manquePremier,debutISO,finISO,manque:r.analyse.manquePremier,dateRisque:date,soldeDisponible:vue.soldeActuel,soldeProjection:r.diagnostic.soldeInitial,soldeAvant:index>0?r.diagnostic.serie[index-1].solde:r.diagnostic.soldeInitial,depenses,entrees,totalDepenses:arrondi(depenses.reduce((n,f)=>n+f.montant,0)),entreesAExaminer,totalEntrees:arrondi(entrees.reduce((n,f)=>n+f.montant,0)),entreesAnnoncees:arrondi(annoncees),groupes:[...groupes.values()].sort((a,b)=>b.montant-a.montant)};
}

/** Les indicateurs sont jugés séparément : un bon ISF peut coexister avec un
 * jour difficile, et un horizon positif ne gomme pas ce jour. */
export function alertesCartes(r:ResultatsFinanciers){return {securite:r.diagnostic.isfCalculable!==false&&r.diagnostic.isf<20,horizon:r.diagnostic.soldeFinal<0};}

export function proximiteDifficulte(debut:string,fin:string,reference=jourISO()){
 if(reference>fin)return 'Période terminée';
 if(reference>debut)return 'En cours';
 const civil=(v:string)=>Date.UTC(Number(v.slice(0,4)),Number(v.slice(5,7))-1,Number(v.slice(8,10)));
 const jours=Math.round((civil(debut)-civil(reference))/86400000);
 return jours<=0?'Aujourd’hui':jours===1?'Demain':'Dans '+jours+' jours';
}
/** Compare le scénario à l'épisode INITIAL, même si la première difficulté
 * simulée change de date. Aucun résultat de trésorerie n'est réécrit ici. */
export function resultatCorrection(initial:ReturnType<typeof syntheseCorrection>,vue:AppStore,r:ResultatsFinanciers){
 const points=r.diagnostic.serie.filter(j=>j.iso>=initial.debutISO&&j.iso<=initial.finISO);
 // Un compte payeur Mini peut manquer de fonds malgré un total agrégé positif.
 const financementASecuriser=!!r.diagnostic.dateRisqueMini&&r.diagnostic.dateRisqueMini>=initial.debutISO&&r.diagnostic.dateRisqueMini<=initial.finISO;
 const initialNegatif=initial.debutISO===r.referenceISO?Math.min(0,r.diagnostic.soldeInitial):0;
 const minimum=points.length?Math.min(initialNegatif<0?initialNegatif:Infinity,...points.map(j=>j.solde)):null;
 const reste=minimum===null?null:Math.max(0,-minimum);
 const fin=points.find(j=>j.iso===initial.finISO)?.solde??null;
 const minimumAvant=initial.manqueEpisode;
 const progression=points.some(j=>initial.soldesEpisode.some(([iso,s])=>iso===j.iso&&s<0&&j.solde>s+.005));
 const premiere=r.diagnostic.serie.find(j=>j.iso>initial.finISO&&j.solde<0);
 const dateMini=r.diagnostic.dateRisqueMini;
 const risqueFinancementFutur=!!dateMini&&dateMini>initial.finISO&&(!premiere||dateMini<=premiere.iso)&&!((r.diagnostic.serie.find(j=>j.iso===dateMini)?.solde??0)<0);
 const dateFuture=risqueFinancementFutur?dateMini!:premiere?.iso||null;
 const flux=fluxExplication(vue,r).filter(f=>f.dateISO<=initial.finISO);
 const entrees=arrondi(flux.filter(f=>f.sens==='entree').reduce((n,f)=>n+f.montant,0)),depenses=arrondi(flux.filter(f=>f.sens==='sortie').reduce((n,f)=>n+f.montant,0));
 const rapproche=fin!==null&&Math.abs(arrondi(r.diagnostic.soldeInitial+entrees-depenses-fin))<.005;
 return {reste,minimum,financementASecuriser,soldeFin:fin,soldeDepart:r.diagnostic.soldeInitial,entrees,depenses,flux,rapproche,premiereDifficulteFuture:dateFuture,risqueFinancementFutur,manqueFutur:risqueFinancementFutur?r.diagnostic.manqueMini||0:premiere?-premiere.solde:0,etat:reste===null||financementASecuriser&&reste===0?'incomplet':reste===0?'corrigee':reste<minimumAvant||reste===minimumAvant&&progression?'partielle':'non_corrigee',datePremiereInitiale:r.diagnostic.serie.find(j=>j.iso>=initial.debutISO&&j.iso<=initial.finISO&&j.solde<0)?.iso||null};
}
