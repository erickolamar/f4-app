import {Share} from 'react-native';
import type {PlanAjustement} from '../domain/ajustements';
/** Le partage natif reste annoncé comme texte ; le PDF téléchargeable concerne la publication web. */
export async function exporterAjustement(p:PlanAjustement){
 if(!p.rapport||p.phase==='brouillon')throw Error('Terminez le plan avant de partager son rapport.');
 await Share.share({title:'Rapport F4 - '+p.titre,message:p.titre+'\n'+p.debutISO+' au '+p.finISO+'\n'+(p.phase==='applique'?'Prévisions confirmées':'Scénario non appliqué')+'\n'+p.rapport.conclusion+'\nManque maximal : '+p.rapport.avant.manque+' vers '+p.rapport.apres.manque+' FCFA. Aucun paiement créé.'});
}
