import {useAppStore} from '../../store/useAppStore';
import {totalEntreesNormalise} from '../../domain/diagnostic';
/**
 * Écrans de résultat du parcours : train de vie, indice de sécurité,
 * jours difficiles, puis récapitulatif d'actions.
 */
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../../constants/theme';
import { Icone, type NomIcone } from '../../components/Icone';
import { Donut, Echelle, Jauge } from '../../components/Charts';
import { formatMontant, formaterDate, type Diagnostic } from '../../domain/diagnostic';

const ORANGE = '#E8853D';
const BLEU = '#3B6FE0';
const VERT = '#F1C777';
const ROUGE = '#D64545';
const JAUNE = '#E8B23D';

const pourcentageAffichage = (valeur: number) => Math.round(valeur);

function Cadre({
  surtitre,
  titre,
  sousTitre,
  children,
  pied,
}: {
  surtitre: string;
  titre: string;
  sousTitre: string;
  children: React.ReactNode;
  pied?: React.ReactNode;
}) {
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={s.contenu} showsVerticalScrollIndicator={false}>
        <View style={s.entete}>
          <Text style={s.surtitre}>{surtitre}</Text>
          <Text style={s.titre}>{titre}</Text>
          <Text style={s.sousTitre}>{sousTitre}</Text>
        </View>
        {children}
      </ScrollView>
      {pied ? <View style={s.pied}>{pied}</View> : null}
    </View>
  );
}

function BoutonPlein({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={s.bouton} activeOpacity={0.85}>
      <Text style={s.boutonTexte}>{label}</Text>
    </TouchableOpacity>
  );
}

function BoutonLigne({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={s.boutonLigne} activeOpacity={0.8}>
      <Text style={s.boutonLigneTexte}>{label}</Text>
    </TouchableOpacity>
  );
}

// ────────────────────────────────────────────────────────────
// 1. Train de vie / revenus
// ────────────────────────────────────────────────────────────

export function EcranTrainDeVie({
  diagnostic,
  onSuite,
}: {
  diagnostic: Diagnostic;
  onSuite: () => void;
}) {
  const store=useAppStore();
  const revenus=totalEntreesNormalise(store.entrees,'mois');
  const depenses=diagnostic.trainDeVie===null?0:revenus*diagnostic.trainDeVie;
  const reste = revenus - depenses;
  const part = diagnostic.trainDeVie===null?0:Math.min(100,diagnostic.trainDeVie*100);
  if(diagnostic.trainDeVie===null)return <Cadre surtitre="DIAGNOSTIC · TRAIN DE VIE" titre="Train de vie à préciser" sousTitre={diagnostic.trainDeVieExplication} pied={<BoutonPlein label="Continuer" onPress={onSuite}/>}><View style={s.carte}><Text style={s.bandeauTexte}>La comparaison nécessite des revenus normalisables. Aucun pourcentage positif n’est déduit d’informations manquantes.</Text></View></Cadre>;

  const niveau =
    part < 60
      ? { label: 'Très bon', couleur: VERT, texte: 'Vous consommez une part raisonnable de vos revenus.' }
      : part <= 75
        ? { label: 'Correct', couleur: VERT, texte: 'Votre équilibre est correct, avec une marge de manœuvre.' }
        : part <= 90
          ? { label: 'Attention', couleur: ORANGE, texte: 'Vous prévoyez d’utiliser une part élevée de vos revenus. Votre marge restante limite votre capacité d’épargne.' }
          : { label: 'Risque', couleur: ROUGE, texte: 'Vous consommez l’essentiel de vos revenus : le moindre imprévu passe mal.' };

  return (
    <Cadre
      surtitre="DIAGNOSTIC · TRAIN DE VIE"
      titre="Projection financière"
      sousTitre="Dépenses et revenus ramenés au même mois, selon la règle F4."
      pied={<BoutonPlein label="Continuer" onPress={onSuite} />}
    >
      <View style={[s.carte, { alignItems: 'center', gap: Spacing.sm }]}>
        <Text style={s.carteTitreCentre}>Part des revenus consommée</Text>
        <Text style={s.carteSousTitreCentre}>(Dépenses / Revenus)</Text>

        <View style={s.donutZone}>
          <View style={s.donutCote}>
            <View style={[s.point, { backgroundColor: Colors.cautionSoft }]} />
            <Text style={s.coteValeur}>{pourcentageAffichage(part)}%</Text>
            <Text style={s.coteLabel}>Dépenses</Text>
            <Text style={s.coteMontant}>{formatMontant(depenses)}</Text>
          </View>

          <Donut pourcentage={part} taille={180} epaisseur={24} couleur={ORANGE} couleurFond="#E9EDF5" libelle="de vos revenus" sousLibelle="utilisés" />

          <View style={s.donutCote}>
            <View style={[s.point, { backgroundColor: Colors.accentSoft }]} />
            <Text style={s.coteValeur}>{pourcentageAffichage(100 - part)}%</Text>
            <Text style={s.coteLabel}>Reste disponible</Text>
            <Text style={s.coteMontant}>{formatMontant(Math.max(0, reste))}</Text>
          </View>
        </View>

        <View style={[s.bandeau, { backgroundColor: `${niveau.couleur}14`, borderColor: `${niveau.couleur}40` }]}>
          <Text style={[s.bandeauTitre, { color: niveau.couleur }]}>⚠ {niveau.label}</Text>
          <Text style={s.bandeauTexte}>{niveau.texte}</Text>
        </View>
      </View>

      <View style={s.carte}>
        <Text style={s.carteTitre}>Détails de la simulation</Text>
        <Ligne icone="revenu" titre="Revenus prévus" sousTitre="Total des entrées" valeur={formatMontant(revenus)} couleur={VERT} />
        <Ligne icone="depense" titre="Dépenses prévues" sousTitre="Total des charges" valeur={formatMontant(depenses)} couleur={ORANGE} />
        <Ligne
          icone="investissement"
          titre="Reste disponible"
          sousTitre="Épargne prévisionnelle"
          valeur={formatMontant(reste)}
          couleur={reste >= 0 ? BLEU : ROUGE}
        />
      </View>

      <View style={s.carte}>
        <Text style={s.carteTitre}>Interprétation</Text>
        <Echelle
          valeur={part}
          min={0}
          max={100}
          paliers={[
            { label: 'Très bon', sousLabel: '< 60 %', couleur: VERT },
            { label: 'Correct', sousLabel: '60 %', couleur: JAUNE },
            { label: 'Attention', sousLabel: '75 %', couleur: ORANGE },
            { label: 'Risque', sousLabel: '> 90 %', couleur: ROUGE },
          ]}
        />
      </View>
    </Cadre>
  );
}

function Ligne({
  icone,
  titre,
  sousTitre,
  valeur,
  couleur,
}: {
  icone: NomIcone;
  titre: string;
  sousTitre: string;
  valeur: string;
  couleur: string;
}) {
  return (
    <View style={s.ligne}>
      <View style={s.ligneIcone}>
        <Icone nom={icone} taille={15} couleur={Colors.inkSoft} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={s.ligneTitre}>{titre}</Text>
        <Text style={s.ligneSousTitre}>{sousTitre}</Text>
      </View>
      <Text style={[s.ligneValeur, { color: couleur }]}>{valeur}</Text>
    </View>
  );
}

// ────────────────────────────────────────────────────────────
// 2. Indice de sécurité financière
// ────────────────────────────────────────────────────────────

export function EcranISF({
  diagnostic,
  onSuite,
}: {
  diagnostic: Diagnostic;
  onSuite: () => void;
}) {
  const isf = diagnostic.isf;
  const premiereDifficulte=diagnostic.serie.find(j=>j.solde<0);
  const sorties = diagnostic.totalSorties + diagnostic.totalPlacements + diagnostic.totalEpargne;
  const ressources=diagnostic.ressourcesMini??diagnostic.totalEntrees;
  const marge = ressources-sorties;

  if(diagnostic.isfCalculable===false)return <Cadre surtitre="DIAGNOSTIC · SÉCURITÉ" titre="Indice de sécurité financière" sousTitre="Renseignez les entrées certaines pour calculer la marge de l’horizon." pied={<BoutonPlein label="Continuer" onPress={onSuite}/>}><View style={s.carte}><Text style={s.carteTitre}>Non calculable</Text><Text style={s.bandeauTexte}>Les ressources nécessaires au calcul de cet indice ne sont pas renseignées. Les dépenses prévues restent prises en compte dans les jours difficiles.</Text><Text style={s.trioValeur}>{formatMontant(sorties)} de dépenses prévues</Text></View></Cadre>;

  const appreciation =
    isf < 0
      ? { label: 'Critique', couleur: ROUGE }
      : isf < 20
        ? { label: 'Insuffisant', couleur: ORANGE }
        : isf < 40
          ? { label: 'Acceptable', couleur: JAUNE }
          : isf < 60
            ? { label: 'Bon', couleur: VERT }
            : { label: 'Excellent', couleur: VERT };

  return (
    <Cadre
      surtitre="DIAGNOSTIC · SÉCURITÉ"
      titre="Indice de sécurité financière"
      sousTitre="Cet indice mesure votre marge de sécurité, c'est-à-dire la différence entre vos entrées et vos sorties financières."
      pied={<BoutonPlein label="Continuer" onPress={onSuite} />}
    >
      {premiereDifficulte&&<View style={s.carte}><Text style={[s.carteTitre,{color:Colors.negative}]}>Difficulté le {formaterDate(premiereDifficulte.iso)}</Text><Text style={s.bandeauTexte}>Le solde devient négatif dans la période. Un bon ISF global ne supprime pas ce risque de calendrier.</Text></View>}
      <View style={[s.carte, { alignItems: 'center' }]}>
        <Jauge
          valeur={isf}
          min={-20}
          max={60}
          segments={[
            { jusqua: 0, couleur: ROUGE },
            { jusqua: 20, couleur: ORANGE },
            { jusqua: 40, couleur: JAUNE },
            { jusqua: 60, couleur: VERT },
          ]}
        />
        <Text style={s.grandChiffre}>
          {isf >= 0 ? '+' : ''}
          {pourcentageAffichage(isf)}%
        </Text>
        <View style={[s.badge, { backgroundColor: Colors.card }]}>
          <Text style={[s.badgeTexte, { color: appreciation.couleur }]}>{appreciation.label}</Text>
        </View>
        <Text style={s.centreTexte}>
          Votre marge de sécurité est de {isf >= 0 ? '+' : ''}
          {pourcentageAffichage(isf)}%.
        </Text>
        <Text style={s.centreSousTexte}>L'idéal est d'atteindre au moins +20%.</Text>

        <View style={[s.bandeau, { backgroundColor: Colors.card, borderColor: Colors.hairline }]}>
          <Text style={[s.bandeauTitre, { color: Colors.accent }]}>🛡 Marge de sécurité</Text>
          <Text style={s.bandeauTexte}>
            Plus cet indice est élevé, plus vous êtes protégé contre les imprévus financiers.
          </Text>
        </View>
      </View>

      <View style={s.carte}>
        <Text style={s.carteTitre}>Détails financiers</Text>
        <View style={s.trio}>
          <View style={s.trioItem}>
            <Text style={s.trioIcone}>⬇</Text>
            <Text style={s.trioLabel}>{diagnostic.ressourcesMini===undefined?'Entrées totales':'Ressources du projet'}</Text>
            <Text style={s.trioValeur}>{Math.round(ressources).toLocaleString('fr-FR')}</Text>
            <Text style={s.trioUnite}>FCFA</Text>
          </View>
          <View style={s.trioItem}>
            <Text style={s.trioIcone}>⬆</Text>
            <Text style={s.trioLabel}>Sorties totales</Text>
            <Text style={s.trioValeur}>{Math.round(sorties).toLocaleString('fr-FR')}</Text>
            <Text style={s.trioUnite}>FCFA</Text>
          </View>
          <View style={s.trioItem}>
            <Text style={s.trioIcone}>📊</Text>
            <Text style={s.trioLabel}>Solde (Marge)</Text>
            <Text style={[s.trioValeur, { color: marge >= 0 ? Colors.positive : Colors.negative }]}>
              {marge >= 0 ? '+' : '−'}
              {Math.round(Math.abs(marge)).toLocaleString('fr-FR')}
            </Text>
            <Text style={s.trioUnite}>FCFA</Text>
          </View>
        </View>
      </View>

      <View style={[s.carte, { backgroundColor: Colors.card, borderColor: Colors.cautionSoft }]}>
        <Text style={[s.carteTitre, { color: Colors.caution }]}>💡 Interprétation</Text>
        <Text style={s.bandeauTexte}>
          {isf < 20
            ? 'Votre marge de sécurité est actuellement insuffisante. Essayez d’augmenter vos revenus ou de réduire vos dépenses pour atteindre au moins +20% et mieux faire face aux imprévus.'
            : 'Votre marge est confortable : vous pouvez absorber un imprévu sans mettre en péril votre équilibre.'}
        </Text>
      </View>

      <View style={s.carte}>
        <Text style={s.carteTitre}>Échelle d'appréciation</Text>
        <Echelle
          valeur={isf}
          min={-20}
          max={60}
          paliers={[
            { label: 'Critique', sousLabel: '< 0 %', couleur: ROUGE },
            { label: 'Insuffisant', sousLabel: '0-20', couleur: ORANGE },
            { label: 'Acceptable', sousLabel: '20-40', couleur: JAUNE },
            { label: 'Bon', sousLabel: '40-60', couleur: VERT },
            { label: 'Excellent', sousLabel: '> 60', couleur: '#F1C777' },
          ]}
        />
      </View>
    </Cadre>
  );
}

// ────────────────────────────────────────────────────────────
// 3. Jours difficiles
// ────────────────────────────────────────────────────────────

export function EcranJours({ diagnostic, onSuite }: { diagnostic: Diagnostic; onSuite: () => void }) {
  const [toutVoir, setToutVoir] = useState(false);
  const periodes = diagnostic.joursDifficiles;
  const prochain = diagnostic.prochainJourDifficile;
  const dureeTotale = periodes.reduce((a, p) => a + p.jours, 0);
  const montantTotal = periodes.reduce((a, p) => a + p.montantNecessaire, 0);
  const affichees = toutVoir ? periodes : periodes.slice(0, 4);

  return (
    <Cadre
      surtitre="DIAGNOSTIC · JOURS DIFFICILES"
      titre="Jours difficiles (JD)"
      sousTitre="Jours où le solde devient négatif"
      pied={<BoutonPlein label="Continuer" onPress={onSuite} />}
    >
      {prochain ? (
        <View style={[s.carte, { alignItems: 'center' }]}>
          <Text style={s.carteTitreCentre}>📅 PROCHAIN JOUR DIFFICILE</Text>
          <Text style={s.dateGeante}>{formaterDate(prochain.debutISO)}</Text>
          <Text style={s.centreSousTexte}>Date prévue du prochain solde négatif</Text>
          <View style={[s.bandeau, { backgroundColor: Colors.card, borderColor: Colors.negativeSoft }]}>
            <Text style={[s.bandeauTitre, { color: Colors.negative }]}>↘ À partir de cette date</Text>
            <Text style={s.bandeauTexte}>Votre solde deviendra négatif si rien ne change.</Text>
          </View>
        </View>
      ) : (
        <View style={[s.carte, { alignItems: 'center' }]}>
          <Text style={s.dateGeante}>Aucun</Text>
          <Text style={s.centreSousTexte}>Votre solde reste positif sur toute la période.</Text>
        </View>
      )}

      <View style={s.carte}>
        <View style={s.trio}>
          <View style={s.trioItem}>
            <Text style={s.trioIcone}>⏱</Text>
            <Text style={s.trioValeur}>{dureeTotale}</Text>
            <Text style={s.trioLabel}>jour(s)</Text>
            <Text style={s.trioUnite}>Durée totale</Text>
          </View>
          <View style={s.trioItem}>
            <Text style={s.trioIcone}>💳</Text>
            <Text style={s.trioValeur}>{Math.round(montantTotal).toLocaleString('fr-FR')}</Text>
            <Text style={s.trioLabel}>FCFA</Text>
            <Text style={s.trioUnite}>Montant à prévoir</Text>
          </View>
          <View style={s.trioItem}>
            <Text style={s.trioIcone}>📅</Text>
            <Text style={s.trioValeur}>{periodes.length}</Text>
            <Text style={s.trioLabel}>période(s)</Text>
            <Text style={s.trioUnite}>Identifiées</Text>
          </View>
        </View>
      </View>

      {periodes.length > 0 ? (
        <>
          <BoutonLigne
            label={toutVoir ? 'Réduire la liste' : 'Afficher toutes les périodes difficiles'}
            onPress={() => setToutVoir(!toutVoir)}
          />
          <View style={s.carte}>
            <Text style={s.carteTitre}>⚠ PÉRIODES DIFFICILES IDENTIFIÉES</Text>
            {affichees.map((periode, index) => (
              <View key={index} style={s.periodeLigne}>
                <View style={[s.periodeBarre, { backgroundColor: Colors.negativeSoft }]} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.periodeDate}>
                    {formaterDate(periode.debutISO)}
                    {periode.finISO !== periode.debutISO ? ` → ${formaterDate(periode.finISO)}` : ''}
                  </Text>
                  <Text style={s.periodeLibelle}>{periode.libelle || 'Solde négatif'}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={s.periodeMontant}>−{Math.round(periode.montantNecessaire).toLocaleString('fr-FR')}</Text>
                  <Text style={s.periodeSous}>Solde prévu</Text>
                </View>
              </View>
            ))}
          </View>
        </>
      ) : null}

      <View style={[s.carte, { backgroundColor: Colors.card, borderColor: Colors.hairline }]}>
        <Text style={[s.carteTitre, { color: Colors.accent }]}>💡 Conseil</Text>
        <Text style={s.bandeauTexte}>
          Préparez-vous à ces périodes en ajustant vos dépenses ou en augmentant vos revenus pour
          maintenir un solde positif.
        </Text>
      </View>
    </Cadre>
  );
}

// ────────────────────────────────────────────────────────────
// 4. Récapitulatif d'actions
// ────────────────────────────────────────────────────────────

function CarteAction({
  numero,
  titre,
  valeur,
  statut,
  statutCouleur,
  description,
  bouton,
  onPress,
  icone,
}: {
  numero: number;
  titre: string;
  valeur: string;
  statut: string;
  statutCouleur: string;
  description: string;
  bouton: string;
  onPress: () => void;
  icone: string;
}) {
  return (
    <View style={s.carte}>
      <View style={s.actionEntete}>
        <Text style={[s.actionNumero, { color: statutCouleur }]}>{numero}.</Text>
        <Text style={s.actionTitre}>{titre}</Text>
      </View>
      <View style={s.actionCorps}>
        <View style={[s.actionCercle, { borderColor: statutCouleur }]}>
          <Text style={[s.actionCercleTexte, { color: statutCouleur }]}>{valeur}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={[s.statutPastille, { backgroundColor: `${statutCouleur}1A` }]}>
            <Text style={[s.statutTexte, { color: statutCouleur }]}>{statut}</Text>
          </View>
          <Text style={s.actionDescription}>{description}</Text>
        </View>
      </View>
      <View style={s.actionPied}>
        <Text style={s.actionLevier}>💡 Leviers d'action</Text>
        <TouchableOpacity onPress={onPress} style={[s.actionBouton, { backgroundColor: statutCouleur }]}>
          <Text style={s.actionBoutonTexte}>{bouton}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function EcranRecap({
  diagnostic,
  onAjuster,
  onTerminer,
}: {
  diagnostic: Diagnostic;
  onAjuster: () => void;
  onTerminer: () => void;
}) {
  if(diagnostic.isfCalculable===false)return <Cadre surtitre="RÉCAPITULATIF" titre="Ressources à compléter" sousTitre="Le diagnostic conserve vos dépenses et leurs dates. L’ISF sera calculable lorsque les ressources seront renseignées." pied={<View style={{gap:8}}><BoutonPlein label="Dessiner mes ajustements" onPress={onAjuster}/><BoutonLigne label="Ouvrir le Focus du projet" onPress={onTerminer}/></View>}><View style={s.carte}><Text style={s.carteTitre}>Projet à financer</Text><Text style={s.bandeauTexte}>{diagnostic.joursDifficiles.reduce((n,j)=>n+j.jours,0)} jour(s) difficile(s) sur les informations datées.</Text></View></Cadre>;
  const part=diagnostic.trainDeVie===null?0:Math.min(100,diagnostic.trainDeVie*100);
  const isf = diagnostic.isf;
  const duree = diagnostic.joursDifficiles.reduce((a, p) => a + p.jours, 0);

  const statutPart = part >= 90 ? ROUGE : part > 75 ? ORANGE : VERT;
  const statutISF = isf < 20 ? ORANGE : VERT;
  const statutJD = diagnostic.joursDifficiles.length > 0 ? ROUGE : VERT;

  return (
    <Cadre
      surtitre="RÉCAPITULATIF"
      titre="Réajustement"
      sousTitre="Ajustez vos indicateurs pour améliorer votre situation financière et éviter les jours difficiles."
      pied={
        <View style={{ gap: 8 }}>
          <BoutonPlein label="Dessiner mes ajustements" onPress={onAjuster} />
          <TouchableOpacity onPress={onTerminer} style={{ alignItems: 'center', paddingVertical: 6 }}>
            <Text style={s.boutonLigneTexte}>Commencer quand même</Text>
          </TouchableOpacity>
        </View>
      }
    >
      <View style={[s.carte, { backgroundColor: Colors.dark, borderColor: Colors.dark }]}>
        <Text style={s.surtitreSombre}>VOTRE SITUATION ACTUELLE</Text>
        <View style={s.recapChiffres}>
          <View>
            <Text style={s.recapGrandTexte}>
              {isf >= 0 ? '+' : ''}
              {pourcentageAffichage(isf)}%
            </Text>
            <Text style={s.recapSousTexte}>indice de sécurité</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={s.recapGrandTexte}>
              {Math.round((diagnostic.ressourcesMini??diagnostic.totalEntrees) - diagnostic.totalSorties).toLocaleString('fr-FR')}
            </Text>
            <Text style={s.recapSousTexte}>marge estimée (FCFA)</Text>
          </View>
        </View>
      </View>

      <Text style={s.sectionTitre}>{diagnostic.ressourcesMini===undefined?3:2} actions pour améliorer votre situation</Text>

      {diagnostic.ressourcesMini===undefined&&<CarteAction
        numero={1}
        icone="👛"
        titre="Revoir votre train de vie (TV/R)"
        valeur={`${pourcentageAffichage(part)}%`}
        statut={part >= 90 ? 'RISQUE' : part > 75 ? 'ATTENTION' : 'CORRECT'}
        statutCouleur={statutPart}
        description={`Vous dépensez ${pourcentageAffichage(part)}% de vos revenus. Objectif recommandé : ≤ 75 %.`}
        bouton="Ajuster mes dépenses"
        onPress={onAjuster}
      />}

      <CarteAction
        numero={2}
        icone="🛡"
        titre="Améliorer votre indice de sécurité (ISF)"
        valeur={`${isf >= 0 ? '+' : ''}${pourcentageAffichage(isf)}%`}
        statut={isf >= 20 ? 'BON' : 'INSUFFISANT'}
        statutCouleur={statutISF}
        description={`Votre marge de sécurité est de ${isf >= 0 ? '+' : ''}${pourcentageAffichage(isf)}%. Objectif recommandé : ≥ +20 %.`}
        bouton="Améliorer ma marge"
        onPress={onAjuster}
      />

      <CarteAction
        numero={3}
        icone="📅"
        titre="Éviter les jours difficiles (JD)"
        valeur={`${duree}`}
        statut={diagnostic.joursDifficiles.length > 0 ? 'RISQUE' : 'AUCUN'}
        statutCouleur={statutJD}
        description={
          diagnostic.joursDifficiles.length > 0
            ? `${duree} jour(s) en solde négatif. Prochain : ${formaterDate(diagnostic.joursDifficiles[0].debutISO)}.`
            : 'Aucun jour difficile détecté sur la période.'
        }
        bouton="Corriger les périodes"
        onPress={onAjuster}
      />

      <View style={[s.carte, { backgroundColor: Colors.card, borderColor: Colors.hairline, flexDirection: 'row', gap: 10 }]}>
        <Text style={{ fontSize: 16 }}>🎯</Text>
        <Text style={s.bandeauTexte}>
          En améliorant ces indicateurs, vous renforcez votre stabilité financière et sécurisez
          votre avenir.
        </Text>
      </View>
    </Cadre>
  );
}

const s = StyleSheet.create({
  contenu: { padding: Spacing.md, paddingBottom: 32, gap: Spacing.md },
  entete: { gap: 4, marginBottom: 4 },
  surtitre: { fontSize: 12, letterSpacing: 1.5, fontWeight: Weight.heavy, color: Colors.accent },
  titre: { fontSize: 22, fontWeight: Weight.heavy, color: Colors.ink, letterSpacing: -0.5 },
  sousTitre: { fontSize: Typography.sm, color: Colors.inkSoft, lineHeight: 18 },

  carte: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.lg,
    gap: 10,
    ...Shadow.card,
  },
  carteTitre: { fontSize: Typography.base, fontWeight: Weight.heavy, color: Colors.ink },
  carteTitreCentre: { fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.ink, textAlign: 'center' },
  carteSousTitreCentre: { fontSize: 12, color: Colors.inkMuted, textAlign: 'center' },
  sectionTitre: { fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.inkSoft },

  donutZone: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  donutCote: { flex: 1, alignItems: 'center', gap: 1 },
  point: { width: 8, height: 8, borderRadius: 4 },
  coteValeur: { fontSize: Typography.base, fontWeight: Weight.heavy, color: Colors.ink },
  coteLabel: { fontSize: 12, color: Colors.inkMuted, textAlign: 'center' },
  coteMontant: { fontSize: 12, color: Colors.inkSoft, textAlign: 'center' },

  bandeau: { borderRadius: Radius.md, borderWidth: 1, padding: Spacing.md, gap: 3, width: '100%' },
  bandeauTitre: { fontSize: Typography.sm, fontWeight: Weight.heavy },
  bandeauTexte: { fontSize: Typography.xs, color: Colors.inkSoft, lineHeight: 18, flex: 1 },

  ligne: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  ligneIcone: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.gray50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ligneTitre: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.ink },
  ligneSousTitre: { fontSize: 12, color: Colors.inkMuted },
  ligneValeur: { fontSize: Typography.sm, fontWeight: Weight.heavy },

  grandChiffre: { fontSize: 40, fontWeight: '600', color: Colors.accent, letterSpacing: -1.5, marginTop: -6 },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: Radius.full },
  badgeTexte: { fontSize: Typography.xs, fontWeight: Weight.heavy },
  centreTexte: { fontSize: Typography.sm, color: Colors.inkSoft, textAlign: 'center' },
  centreSousTexte: { fontSize: Typography.xs, color: Colors.inkMuted, textAlign: 'center' },

  trio: { flexDirection: 'row', alignItems: 'flex-start' },
  trioItem: { flex: 1, alignItems: 'center', gap: 2 },
  trioIcone: { fontSize: 16 },
  trioLabel: { fontSize: 12, color: Colors.inkMuted },
  trioValeur: { fontSize: Typography.base, fontWeight: Weight.heavy, color: Colors.ink },
  trioUnite: { fontSize: 12, color: Colors.inkMuted },

  dateGeante: { fontSize: 26, fontWeight: '600', color: Colors.ink, marginTop: 4 },

  boutonLigne: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    backgroundColor: Colors.card,
    paddingVertical: 12,
    alignItems: 'center',
  },
  boutonLigneTexte: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.accent },

  periodeLigne: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  periodeBarre: { width: 4, height: 28, borderRadius: 2 },
  periodeDate: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.ink },
  periodeLibelle: { fontSize: 12, color: Colors.inkMuted },
  periodeMontant: { fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.negative },
  periodeSous: { fontSize: 12, color: Colors.inkMuted },

  surtitreSombre: { fontSize: 12, letterSpacing: 1.4, fontWeight: Weight.heavy, color: 'rgba(255,255,255,0.55)' },
  recapChiffres: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  recapGrandTexte: { fontSize: 28, fontWeight: '600', color: Colors.white, letterSpacing: -1 },
  recapSousTexte: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },

  actionEntete: { flexDirection: 'row', gap: 6, alignItems: 'baseline' },
  actionNumero: { fontSize: Typography.sm, fontWeight: Weight.heavy },
  actionTitre: { flex: 1, fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.ink },
  actionCorps: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  actionCercle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCercleTexte: { fontSize: 15, fontWeight: Weight.heavy },
  statutPastille: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statutTexte: { fontSize: 12, fontWeight: Weight.heavy, letterSpacing: 0.4 },
  actionDescription: { fontSize: 12, color: Colors.inkSoft, marginTop: 4, lineHeight: 18 },
  actionPied: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  actionLevier: { fontSize: 12, color: Colors.inkMuted, flex: 1 },
  actionBouton: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: Radius.md },
  actionBoutonTexte: { color: Colors.white, fontSize: 12, fontWeight: Weight.heavy },

  pied: { padding: Spacing.md, paddingTop: 0, paddingBottom: 20 },
  bouton: {
    backgroundColor: Colors.darkSoft,
    borderRadius: Radius.lg,
    paddingVertical: 15,
    alignItems: 'center',
    ...Shadow.raised,
  },
  boutonTexte: { color: Colors.white, fontSize: Typography.base, fontWeight: Weight.strong },
});
