/**
 * Icônes vectorielles — une seule famille (Ionicons) pour toute l'application.
 * Les écrans utilisent des noms sémantiques, jamais le nom brut de l'icône :
 * on peut ainsi changer de famille sans toucher aux écrans.
 */
import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../constants/theme';

export type NomIcone =
  | 'focus'
  | 'finances'
  | 'prevoir'
  | 'plan'
  | 'ajouter'
  | 'depense'
  | 'revenu'
  | 'alerte'
  | 'risque'
  | 'succes'
  | 'epargne'
  | 'investissement'
  | 'calendrier'
  | 'journal'
  | 'imprevu'
  | 'economie'
  | 'historique'
  | 'reglage'
  | 'fermer'
  | 'retour'
  | 'valider'
  | 'modifier'
  | 'supprimer'
  | 'rechercher'
  | 'info'
  | 'fleche';

const CORRESPONDANCE: Record<NomIcone, keyof typeof Ionicons.glyphMap> = {
  focus: 'home-outline',
  finances: 'wallet-outline',
  prevoir: 'trending-up-outline',
  plan: 'map-outline',
  ajouter: 'add',
  depense: 'arrow-down-circle-outline',
  revenu: 'arrow-up-circle-outline',
  alerte: 'alert-circle-outline',
  risque: 'warning-outline',
  succes: 'checkmark-circle-outline',
  epargne: 'shield-checkmark-outline',
  investissement: 'stats-chart-outline',
  calendrier: 'calendar-outline',
  journal: 'journal-outline',
  imprevu: 'flash-outline',
  economie: 'cash-outline',
  historique: 'time-outline',
  reglage: 'settings-outline',
  fermer: 'close',
  retour: 'chevron-back',
  valider: 'checkmark',
  modifier: 'create-outline',
  supprimer: 'trash-outline',
  rechercher: 'search-outline',
  info: 'information-circle-outline',
  fleche: 'chevron-forward',
};

export function Icone({
  nom,
  taille = 20,
  couleur = Colors.inkSoft,
}: {
  nom: NomIcone;
  taille?: number;
  couleur?: string;
}) {
  return <Ionicons name={CORRESPONDANCE[nom]} size={taille} color={couleur} />;
}

export default Icone;
