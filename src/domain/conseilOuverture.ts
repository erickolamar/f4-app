/** Conseil d’ouverture : général, tourné vers l’avenir, jamais un ordre ni un montant. Calculé sur l’appareil. */
export type SituationOuverture='debut'|'echeances'|'difficulte'|'confirmer'|'rentree'|'couvert';
export const CONSEILS:Record<SituationOuverture,{repere:string;phrases:string[]}>={
 debut:{repere:'Pour commencer',phrases:['Un avenir se prépare mieux quand le point de départ est connu.','Prévoir commence par savoir où l’on en est.']},
 echeances:{repere:'À venir',phrases:['Des dépenses prévues approchent. Les voir venir évite les surprises.','Une échéance connue à l’avance pèse moins lourd.']},
 difficulte:{repere:'Projection',phrases:['Une période serrée se dessine. Il reste du temps pour ajuster.','Voir la difficulté tôt laisse plus de choix.']},
 confirmer:{repere:'Bon à savoir',phrases:['Ce qui est confirmé à temps rend la projection plus juste.','Quelques confirmations, et votre vue redevient fidèle.']},
 rentree:{repere:'Bon à savoir',phrases:['Tant qu’une rentrée n’est pas reçue, elle reste une prévision.','Une rentrée attendue se prévoit, sans la dépenser d’avance.']},
 couvert:{repere:'Projection',phrases:['Votre plan tient sur la période. La régularité fait la différence.','L’horizon est dégagé. Bon moment pour penser plus loin.']},
};
const plusJours=(iso:string,n:number)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
export function situationOuverture(x:{aujourdhui:string;vide:boolean;risque:boolean;echeances:{dateISO:string;reste:number}[];rentrees:string[];dernierMouvement?:string}):SituationOuverture{
 if(x.vide)return 'debut';
 const dues=x.echeances.filter(e=>e.reste>0),bientot=plusJours(x.aujourdhui,3);
 if(dues.some(e=>e.dateISO>=x.aujourdhui&&e.dateISO<=bientot))return 'echeances';
 if(x.risque)return 'difficulte';
 if(dues.some(e=>e.dateISO<x.aujourdhui)||!!x.dernierMouvement&&x.dernierMouvement<plusJours(x.aujourdhui,-2))return 'confirmer';
 const semaine=plusJours(x.aujourdhui,7);
 if(x.rentrees.some(d=>d>x.aujourdhui&&d<=semaine))return 'rentree';
 return 'couvert';
}
