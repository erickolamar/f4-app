/**
 * Icônes vectorielles — une seule famille (Ionicons) pour toute l'application.
 * Les écrans utilisent des noms sémantiques, jamais le nom brut de l'icône :
 * on peut ainsi changer de famille sans toucher aux écrans.
 */
import React from 'react';
import { Ionicons,MaterialCommunityIcons } from '@expo/vector-icons';
import {View} from 'react-native';
import {useAppStore} from '../store/useAppStore';
import {styleIcones,dessinCategorie,type StyleIcones,type DessinCategorie} from '../domain/icones';
import { Colors } from '../constants/theme';

export type NomIcone =
  | 'cible'|'ajustement'|'simulation'|'tirelire'|'emprunt'|'programme'|'calcul'|'monnaie'|'fleche-bas'|'fleche-haut'|'drapeau'
  | 'suspendre'|'fractionner'|'decaler'|'fiche'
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
  | 'compte'
  | 'sortie'
  | 'fleche';

const CORRESPONDANCE: Record<NomIcone, keyof typeof Ionicons.glyphMap> = {
  cible:'locate-outline',ajustement:'options-outline',simulation:'bar-chart-outline',tirelire:'wallet-outline',emprunt:'people-outline',programme:'layers-outline',calcul:'calculator-outline',monnaie:'cash-outline','fleche-bas':'arrow-down-outline','fleche-haut':'arrow-up-outline',drapeau:'flag-outline',
  suspendre:'pause-circle-outline',fractionner:'cut-outline',decaler:'calendar-outline',fiche:'document-text-outline',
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
  compte: 'person-outline',
  sortie: 'log-out-outline',
  fleche: 'chevron-forward',
};

const indispensables=new Set<NomIcone>(['ajouter','fermer','retour','valider','modifier','supprimer','rechercher','reglage','fleche','info']);
/** Les pictogrammes déjà satisfaisants restent inchangés en mode Élégant.
 * Les dessins spécialisés proviennent de la bibliothèque Expo existante. */
export function Icone({nom,taille=20,couleur=Colors.inkSoft,essentielle=false,apercuStyle,decorative=false}:{nom:NomIcone;taille?:number;couleur?:string;essentielle?:boolean;apercuStyle?:StyleIcones;decorative?:boolean}){
 const pref=useAppStore().preferencesIcones,mode=apercuStyle||styleIcones(pref);
 if(mode==='sans'&&!essentielle&&(decorative||!indispensables.has(nom)))return <View testID="f4-icone-masquee" style={{width:taille,height:taille}} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"/>;
 const color=mode==='minimal'?(couleur===Colors.canvas?Colors.canvas:Colors.inkSoft):couleur;
 if(nom==='cible')return <MaterialCommunityIcons name="bullseye-arrow" size={taille} color={color} allowFontScaling={false}/>;
 if(nom==='tirelire'||nom==='emprunt')return <MaterialCommunityIcons name={nom==='tirelire'?(mode==='ludique'?'piggy-bank':'piggy-bank-outline'):(mode==='ludique'?'handshake':'handshake-outline')} size={taille} color={color} allowFontScaling={false}/>;
 let glyph=CORRESPONDANCE[nom];if(mode==='ludique'){const rempli=glyph.replace(/-outline$/,'') as keyof typeof Ionicons.glyphMap;if(rempli in Ionicons.glyphMap)glyph=rempli;}
 return <Ionicons name={glyph} size={taille} color={color} allowFontScaling={false}/>;
}
const categories:Record<DessinCategorie,keyof typeof Ionicons.glyphMap>={repas:'restaurant-outline',voiture:'car-outline',bus:'bus-outline',moto:'bicycle-outline',taxi:'car-sport-outline',logement:'home-outline',internet:'wifi-outline',sante:'medical-outline',education:'book-outline',portefeuille:'wallet-outline',vente:'trending-up-outline',tirelire:'wallet-outline',coffre:'lock-closed-outline',emprunt:'people-outline',engagement:'document-text-outline',programme:'layers-outline',courses:'cart-outline',autre:'receipt-outline'};
export function IconeCategorie({categorie,taille=24,couleur=Colors.accent,dessin,apercuStyle}:{categorie:string;taille?:number;couleur?:string;dessin?:DessinCategorie;apercuStyle?:StyleIcones}){
 const pref=useAppStore().preferencesIcones,mode=apercuStyle||styleIcones(pref),cle=dessin||dessinCategorie(categorie,pref);
 if(mode==='sans')return <View style={{width:taille,height:taille}} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"/>;
 const color=mode==='minimal'?Colors.inkSoft:couleur;
 if(cle==='tirelire'||cle==='emprunt')return <Icone nom={cle} taille={taille} couleur={color} apercuStyle={mode}/>;
 if(cle==='moto')return <MaterialCommunityIcons name="motorbike" size={taille} color={color} allowFontScaling={false}/>;
 let glyph=categories[cle];if(mode==='ludique'){const rempli=glyph.replace(/-outline$/,'') as keyof typeof Ionicons.glyphMap;if(rempli in Ionicons.glyphMap)glyph=rempli;}
 return <Ionicons name={glyph} size={taille} color={color} allowFontScaling={false}/>;
}

export default Icone;
