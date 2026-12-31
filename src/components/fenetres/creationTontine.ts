import {useAppStore,type Charge} from '../../store/useAppStore';
import {jourISO} from '../../programmes/finance';
import {classerPhrase} from '../../domain/rangement';
import * as P from '../../domain/parametrageDepense';
import {montantLisible as f} from '../../domain/montants';
import {dateDuRang,type Plus} from './FicheCotisation';

const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
/** La phrase : la partie « je reçois … [en mois] » est mise à part, le reste est lu par le lecteur de Consultation. */
export function lireTontine(t:string,aujourdhui:string){
 const x=t.replace(/(\d)[ \u00a0\u202f](?=\d{3}\b)/g,'$1');
 const m=x.match(/[,;]?\s*(?:et\s+)?(?:je\s+)?(?:re[çc]ois|retour|touche)\s+(\d+)(?:\s+(?:en|au mois de)\s+([a-zéûè]+))?/i);
 let reste=(m?x.replace(m[0],' '):x);
 const g=reste.match(/[,;]?\s*(\d{1,2})\s*(?:personnes|membres|pers\b)/i);if(g)reste=reste.replace(g[0],' ');
 const rg=reste.match(/[,;]?\s*(?:je\s+suis\s+(?:le\s+|la\s+)?|mon\s+rang\s*(?:est\s*)?|rang\s+)(\d{1,2})\s*(?:er|ère|eme|ème|e)?(?![\wéè])/i);if(rg)reste=reste.replace(rg[0],' ');
 reste=reste.trim();
 if(!/tontine|cotisation/i.test(reste))return{erreur:'Commencez par « tontine » ou « cotisation ».'};
 const c=classerPhrase(reste,aujourdhui);
 if(c.erreur)return{erreur:c.erreur};
 if(c.reperes)return{erreur:'Une tontine a besoin d’un rythme : chaque vendredi, chaque mois le 5…'};
 if(!c.charge)return{erreur:'À quel rythme ? Chaque semaine, chaque vendredi, chaque mois le 5…'};
 const charge:Charge={...c.charge,id:'tontine',dateEffet:c.charge.dateEffet||aujourdhui};
 let date='',jourPropose=false;const mois=m?.[2]?MOIS.indexOf(m[2].toLowerCase()):-1;
 if(mois>=0){const an=Number(aujourdhui.slice(0,4)),y=mois<Number(aujourdhui.slice(5,7))-1||mois===Number(aujourdhui.slice(5,7))-1?an+1:an;
  for(let j=1;j<=31&&!date;j++){const d=y+'-'+String(mois+1).padStart(2,'0')+'-'+String(j).padStart(2,'0');if(P.simuler(charge,d,d).total>0){date=d;jourPropose=true;}}
  if(!date){date=y+'-'+String(mois+1).padStart(2,'0')+'-01';jourPropose=true;}}
 const membres=g?Number(g[1]):0,rang=rg?Number(rg[1]):0;
 if(rang){date=dateDuRang(charge,rang,aujourdhui);jourPropose=false;}
 const retour=m?Number(m[1]):membres*(c.charge.montant||0);
 const plus:Plus={retour,date,jourPropose,sur:true,membres,noms:[],dispo:1,rang,retourCalcule:!m};
 return{charge,plus,resume:c.nom+' · '+P.lignes(charge,aujourdhui).map(l=>P.texteLigne(charge,l,aujourdhui)).join(' et ')+(membres?' · '+membres+' personnes':'')+(rang?' · rang '+rang:'')+(plus.retour?' · je reçois '+f(plus.retour)+(mois>=0&&!rang?' en '+MOIS[mois]:''):'')};
}
export function creerTontine(x:ReturnType<typeof lireTontine>){
 if(!x.charge||!x.plus)throw Error(x.erreur||'Précisez la tontine.');
 const aujourdhui=jourISO(),c=x.charge,plus=x.plus,places=plus.membres||(plus.retour?Math.round(plus.retour/c.montant):0),montant=P.lignes(c,aujourdhui)[0]?.montant||c.montant,r=P.rythme(c);
 let debut=aujourdhui;for(let n=0;n<400;n++){const d=P.plusJours(aujourdhui,n);if(P.simuler(c,d,d).total>0){debut=d;break;}}
 useAppStore.getState().addInvestissement({libelle:c.libelle,type:'cotisation',statut:'actif',montantPeriodique:montant,frequence:r==='mois'||c.periode==='Mensuel'?'Mensuel':'Hebdomadaire',planning:{...c,montant},dateDebut:debut,dateFin:c.dateFin,commentaire:c.commentaire,groupe:c.groupe,categorie:c.categorie,retourMontant:plus.retour||undefined,retourDate:plus.date||undefined,retourSur:plus.retour?plus.sur:undefined,tontine:{membres:places||undefined,noms:[],dispo:plus.dispo}});
}
