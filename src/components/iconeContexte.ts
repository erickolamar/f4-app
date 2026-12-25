import type {NomIcone} from './Icone';
/** Pictogramme sémantique partagé par les titres et commandes des fiches. */
export function iconeContexte(titre:string):NomIcone{
 const texte=titre.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const regles:[RegExp,NomIcone][]=[
  [/^mon compte$/,'compte'],[/icone|apparence|reglage|parametr|style|categorie|options/,'reglage'],[/historique|journal|trace/,'journal'],
  [/solde|finance|compte/,'finances'],[/date|periode|echeance|calendrier/,'calendrier'],
  [/entree|revenu|recevoir|encaisse/,'revenu'],[/epargne|reserve/,'tirelire'],
  [/emprunt|dette|engagement/,'emprunt'],[/simulation|impact|diagnostic|resultat/,'simulation'],
  [/ajust|reduire|decaler|suspendre|exception/,'ajustement'],[/depense|charge|besoin|paiement|payer/,'depense'],
  [/programme|projet|mini/,'programme'],[/modifier|corriger/,'modifier'],
  [/ajouter|preparer/,'ajouter'],[/rapport|feuille|plan/,'plan']
 ];
 return regles.find(([regle])=>regle.test(texte))?.[1]||'info';
}
