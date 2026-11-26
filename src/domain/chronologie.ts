import type {FluxExplication} from './exploration';
import {arrondi,dateLocale,jourISO} from '../programmes/finance';

export function titreJour(iso:string,reference=jourISO()){
 if(!iso)return 'Date non renseignée';
 const d=dateLocale(reference),suivant=(n:number)=>{const x=new Date(d);x.setDate(x.getDate()+n);return jourISO(x);};
 return iso===reference?'Aujourd’hui':iso===suivant(-1)?'Hier':iso===suivant(1)?'Demain':iso===suivant(2)?'Après-demain':dateLocale(iso).toLocaleDateString('fr-FR',{weekday:'long'});
}
/** Conserve l’ordre du moteur. Un solde intermédiaire n’est affichable que si
 * les mouvements expliquent exactement le passage entre ses deux soldes. */
export function chronologieProjection(flux:FluxExplication[],soldes:[string,number][],initial:number){
 let precedent=initial;
 const parDate=new Map<string,FluxExplication[]>();
 for(const f of flux){const g=parDate.get(f.dateISO)||[];g.push(f);parDate.set(f.dateISO,g);}
 return soldes.map(([dateISO,soldeFinal])=>{
  const mouvements=parDate.get(dateISO)||[],net=arrondi(mouvements.reduce((n,f)=>n+(f.sens==='entree'?f.montant:-f.montant),0));
  const rapproche=Math.abs(arrondi(precedent+net-soldeFinal))<.005;
  let courant=precedent;
  const lignes=mouvements.map(f=>{courant=arrondi(courant+(f.sens==='entree'?f.montant:-f.montant));return {...f,soldeApres:rapproche?courant:null};});
  const jour={dateISO,soldeInitial:precedent,soldeFinal,variation:arrondi(soldeFinal-precedent),rapproche,lignes};
  precedent=soldeFinal;return jour;
 });
}
