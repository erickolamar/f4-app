import {evolutionCapital} from './patrimoine';
import {fiabiliteEcheances} from './suiviEcheances';
import type {AppStore} from '../store/useAppStore';
import {construireBilan} from './bilan';
import {historiqueSolde} from './historiqueSolde';
import {historiqueOperations,type ActiviteF4} from './historiqueOperations';
import {calculerResultats} from './resultats';
import {resoudreHorizon} from './horizon';
import {creerVueF4} from '../programmes/vueF4';
import {arrondi,dateLocale,dateValide,jourISO,fondsProgramme} from '../programmes/finance';

export interface RevuePeriode {version:1;id:string;contexte:string;debutISO:string;finISO:string;dateHeure:string;numero:number;empreinte:string;observation:string;soldeVerifie:boolean;snapshot:ApercuRevue}
export interface ApercuRevue {version:1;contexte:string;debutISO:string;finISO:string;referenceISO:string;fiabilite:ReturnType<typeof fiabiliteEcheances>;bilan:ReturnType<typeof construireBilan>;operations:ActiviteF4[];tresorerie:{debut:number;entrees:number;sorties:number;fin:number;actuel:number;autresMouvements:number;courbe:{iso:string;valeur:number}[]};situation:ReturnType<typeof calculerResultats>;qualite:string[];capital:{evolution?:ReturnType<typeof evolutionCapital>;epargne:number|null;versementsPlacements:number;retoursPlacements:number;avertissement:string};empreinte:string}
export type CommandeRevue={id:string;contexte:string;debutISO:string;finISO:string;empreinte:string;soldeVerifie:boolean;observation?:string;now?:string};
const somme=(ns:number[])=>arrondi(ns.reduce((a,b)=>a+b,0));
export function empreinteSnapshot(v:unknown){const t=JSON.stringify(v);let h=2166136261;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return t.length+':'+(h>>>0).toString(16);}
const clone=<T,>(v:T):T=>JSON.parse(JSON.stringify(v));
function vuePourRevue(root:AppStore,contexte:string){if(contexte==='personnel')return root;const p=root.programmes.items.find(p=>p.id===contexte);if(!p)throw Error('Projet introuvable.');return creerVueF4(root,p,()=>{},()=>{});}
/** Une restitution à partir de l'ancre actuelle, toujours qualifiée de reconstitution.
 * Les transferts restent des flux de trésorerie et ne deviennent jamais une consommation. */
export function preparerRevue(root:AppStore,contexte:string,debutISO:string,finISO:string,referenceISO=jourISO()):ApercuRevue {
 if(root.contexteRevision||!dateValide(debutISO)||!dateValide(finISO)||!dateValide(referenceISO)||debutISO>finISO||finISO>referenceISO)throw Error('Choisissez une période passée ou arrêtée à aujourd’hui.');
 if(Math.round((dateLocale(finISO).getTime()-dateLocale(debutISO).getTime())/86400000)>365)throw Error('Limitez le bilan à une année.');
 const vue=vuePourRevue(root,contexte),flux=historiqueSolde(root,contexte),periodiques=flux.filter(f=>f.dateISO>=debutISO&&f.dateISO<=finISO),actuel=contexte==='personnel'?root.soldeActuel:fondsProgramme(root.programmes,contexte),fin=arrondi(actuel-somme(flux.filter(f=>f.dateISO>finISO).map(f=>f.montant))),debut=arrondi(fin-somme(periodiques.map(f=>f.montant))),operations=historiqueOperations(root,contexte,debutISO,finISO),bilan=construireBilan(vue,debutISO,finISO,referenceISO);
 let cumul=debut;const courbe:{iso:string;valeur:number}[]=[];
 for(let d=dateLocale(debutISO);d<=dateLocale(finISO);d.setDate(d.getDate()+1)){const iso=jourISO(d);cumul=arrondi(cumul+somme(periodiques.filter(f=>f.dateISO===iso).map(f=>f.montant)));courbe.push({iso,valeur:cumul});}
 const entrees=somme(periodiques.filter(f=>f.montant>0).map(f=>f.montant)),sorties=somme(periodiques.filter(f=>f.montant<0).map(f=>-f.montant));
 const qualite=[...bilan.ecarts.alertesQualite];
 if(root.ecartsNonJustifies?.length&&contexte==='personnel')qualite.push('Des écarts de solde restent à justifier.');
 if(operations.some(o=>o.statut==='a_verifier'))qualite.push('Des opérations attendues restent à vérifier.');
 if(!flux.some(f=>f.soldeAvant!==undefined))qualite.push('Le solde est reconstitué depuis le disponible actuel et les flux enregistrés ; aucune valeur bancaire passée n’est supposée.');
 const certains=operations.filter(o=>o.statut==='effectuee'),versements=contexte==='personnel'?root.epargne.transferts.filter(t=>t.type==='investissement'&&(t.dateISO||t.date.slice(0,10))>=debutISO&&(t.dateISO||t.date.slice(0,10))<=finISO):[];
 const retours=contexte==='personnel'?root.journal.filter(j=>j.typeObjet==='investissement'&&j.id.startsWith('retour-')&&j.nouvelleValeur?.retourRecu&&(j.nouvelleValeur.dateISO||j.dateHeure.slice(0,10))>=debutISO&&(j.nouvelleValeur.dateISO||j.dateHeure.slice(0,10))<=finISO):[];
 // Le stock d'épargne au contrôle est réel ; il ne devient pas une valorisation inventée des placements.
 const capital={evolution:contexte==='personnel'?evolutionCapital(root,debutISO,finISO):undefined,epargne:contexte==='personnel'?root.epargne.solde:null,versementsPlacements:somme(versements.map(t=>(t.sens==='vers_epargne'?1:-1)*t.montant)),retoursPlacements:somme(retours.map(j=>j.nouvelleValeur.montantRecu||0)),avertissement:'L’épargne est celle du contrôle. Les versements et retours sont des flux de la période. Le capital utilise les valeurs explicitement déclarées, sans double compter les placements déjà compris dans l’épargne et sans rendement supposé.'};
 if(capital.evolution?.fin.aActualiser.length)qualite.push('Capital à préciser : '+capital.evolution.fin.aActualiser.join(' · '));
 const fiabilite=fiabiliteEcheances(vue,debutISO,finISO,referenceISO);
 const situation=calculerResultats(vue,resoudreHorizon(vue.horizonResultats,referenceISO,vue.contexteMini?.finISO),referenceISO);
 // Empreinte limitée aux faits de la période. Une opération normale postérieure ne périme pas un mois clos.
 const empreinte=empreinteSnapshot({contexte,debutISO,finISO,bilan,fiabilite,operations,capital:capital.evolution,soldeDebut:debut,soldeFin:fin,versements:versements.map(t=>[t.id,t.montant,t.sens]),retours:retours.map(j=>[j.id,j.nouvelleValeur.montantRecu]),qualite});
 return{version:1,contexte,debutISO,finISO,referenceISO,fiabilite,bilan,operations:clone(operations),tresorerie:{debut,entrees,sorties,fin,actuel,autresMouvements:somme(certains.filter(o=>['transfert','epargne','mini','perimetre','solde','investissement'].includes(o.type||'')).map(o=>o.effetSolde)),courbe},situation,qualite,capital,empreinte};
}
export function etatRevue(root:AppStore,r:RevuePeriode){try{return{aRevoir:preparerRevue(root,r.contexte,r.debutISO,r.finISO,r.snapshot.referenceISO).empreinte!==r.empreinte};}catch{return{aRevoir:true};}}
export function appliquerRevue(root:AppStore,c:CommandeRevue):Partial<AppStore>{
 if(root.contexteMini||root.contexteRevision)throw Error('Validez le rapport depuis le registre réel de F4.');
 const anciens=root.revuesPeriodiques||[];if(anciens.some(r=>r.id===c.id))return {};
 if(!c.id?.trim()||root.journal.some(j=>j.id===c.id))throw Error('Référence de bilan déjà utilisée ou manquante.');
 const now=c.now||new Date().toISOString();if(!Number.isFinite(new Date(now).getTime())||typeof c.soldeVerifie!=='boolean'||!c.soldeVerifie)throw Error('Vérifiez les opérations et le solde avant de valider.');
 const p=preparerRevue(root,c.contexte,c.debutISO,c.finISO,jourISO(new Date(now)));
 if(p.empreinte!==c.empreinte)throw Error('Les informations ont changé. Vérifiez à nouveau le bilan.');
 if((c.observation||'').length>2000)throw Error('Limitez l’observation à 2 000 caractères.');
 const meme=anciens.filter(r=>r.contexte===c.contexte&&r.debutISO===c.debutISO&&r.finISO===c.finISO),dernier=meme.slice(-1)[0];
 if(dernier&&dernier.empreinte===p.empreinte&&dernier.observation===(c.observation||'').trim())return {};
 const revue:RevuePeriode={version:1,id:c.id,contexte:c.contexte,debutISO:c.debutISO,finISO:c.finISO,dateHeure:now,numero:meme.length+1,empreinte:p.empreinte,observation:(c.observation||'').trim(),soldeVerifie:true,snapshot:clone(p)};
 return{revuesPeriodiques:[...anciens,revue],journal:[...root.journal,{id:c.id,dateHeure:now,typeObjet:'validation',libelle:'Bilan de période validé · '+(c.contexte==='personnel'?'Mon F4':root.programmes.items.find(p=>p.id===c.contexte)!.titre),nouvelleValeur:{type:'valider_revue',revueId:c.id,contexte:c.contexte,debutISO:c.debutISO,finISO:c.finISO,numero:revue.numero,empreinteSnapshot:empreinteSnapshot(revue.snapshot)},differenceEstimee:0,commentaire:'Photographie validée des informations enregistrées ; aucune opération monétaire créée. Versions précédentes conservées.'}]};
}
export function verifierRevues(root:AppStore){const rs=root.revuesPeriodiques;if(rs===undefined)return;if(!Array.isArray(rs)||new Set(rs.map(r=>r.id)).size!==rs.length)throw Error('Registre des bilans invalide.');const numeros=new Map<string,number>();for(const r of rs){const p=r?.snapshot,k=[r?.contexte,r?.debutISO,r?.finISO].join('|'),numero=(numeros.get(k)||0)+1;numeros.set(k,numero);if(r?.version!==1||!r.id||r.contexte!=='personnel'&&!root.programmes.items.some(p=>p.id===r.contexte)||!dateValide(r.debutISO)||!dateValide(r.finISO)||r.debutISO>r.finISO||!p||p.version!==1||p.contexte!==r.contexte||p.debutISO!==r.debutISO||p.finISO!==r.finISO||p.empreinte!==r.empreinte||r.numero!==numero||!r.soldeVerifie||!Number.isFinite(new Date(r.dateHeure).getTime())||typeof r.observation!=='string'||!Array.isArray(p.operations)||!Array.isArray(p.tresorerie?.courbe)||Math.abs(arrondi(p.tresorerie.debut+p.tresorerie.entrees-p.tresorerie.sorties)-p.tresorerie.fin)>.005||!root.journal.some(j=>j.id===r.id&&j.nouvelleValeur?.revueId===r.id&&j.nouvelleValeur.empreinteSnapshot===empreinteSnapshot(p)))throw Error('Bilan validé incohérent dans la sauvegarde.');}}
