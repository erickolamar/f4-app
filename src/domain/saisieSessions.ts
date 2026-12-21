import type {VoteSuggestion} from './suggestionsSaisie';
import type {SuggestionTexte} from './saisieIntelligente';
/** Votes provisoires : jamais d'apprentissage persistant à chaque frappe. */
const sessions=new Map<string,VoteSuggestion[]>();
export function noterChoixSuggestion(zone:string,type:'acceptation'|'rejet',candidat:SuggestionTexte){
 const votes=sessions.get(zone)||[];
 if(type==='rejet'){let i=votes.length-1;for(;i>=0;i--)if(votes[i].type==='acceptation'&&votes[i].texte===candidat.replacement)break;if(i>=0)votes.splice(i,1);}
 votes.push({texte:candidat.replacement,type});sessions.set(zone,votes.slice(-50));
}
export function consommerChoixSuggestions(zone:string){const votes=sessions.get(zone)||[];sessions.delete(zone);return votes;}
export function oublierChoixSuggestions(zone:string){sessions.delete(zone);}
