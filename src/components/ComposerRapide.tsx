import TextInputIntelligent from './TextInputIntelligent';
import {classerPhrase,enregistrerClassement,type ChoixRangement} from '../domain/rangement';
import ApercuRangement from './depenses/ApercuRangement';
import Modal from '../jyo/FinancialModal';
/**
 * Composer de saisie rapide, ancré en bas de l'écran de consultation.
 *
 * Principe validé : une seule zone, deux informations dans n'importe quel ordre
 * (« Loyer 85000 » ou « 85000 Loyer »), Entrée ajoute la ligne, et deux pastilles
 * discrètes pour la catégorie et la fréquence. Le détail se règle après, en
 * touchant la ligne créée.
 */
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { format } from 'date-fns';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { useAppStore } from '../store/useAppStore';

const CATEGORIES = ['Alimentation', 'Transport', 'Logement', 'Famille', 'Santé', 'Loisirs', 'Épargne', 'Autres'];
const FREQUENCES_SORTIE = ['Tous les jours', 'Lun-Ven', 'Sam-Dim', 'Mensuel', 'Ponctuel'];
const FREQUENCES_ENTREE = ['Mensuel', 'Ponctuel'];

/** « Loyer 85000 » ou « 85000 Loyer » → { libelle, montant } */
export function analyserSaisie(texte: string): { libelle: string; montant: number } | null {
  const propre = texte.trim();
  if (!propre) return null;

  const chiffres = (propre.match(/\d[\d\s.,]*/g) || []).join(' ');
  const nettoye = chiffres.replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
  const montant = parseFloat(nettoye);
  if (!Number.isFinite(montant) || montant <= 0) return null;

  const libelle = propre.replace(/\d[\d\s.,]*/g, ' ').replace(/\s+/g, ' ').trim();
  if (!libelle) return null;
  return { libelle, montant };
}

export default function ComposerRapide({
  mode,
  onAjout,
}: {
  mode: 'sortie' | 'entree';
  onAjout?: () => void;
}) {
  const store = useAppStore();
  const [texte, setTexte] = useState('');
  const [categorie, setCategorie] = useState<string | undefined>(undefined);
  const [frequence, setFrequence] = useState(store.contexteMini?'Ponctuel':'Mensuel');
  const [jour, setJour] = useState(String(new Date().getDate()));
  const [moment, setMoment] = useState<'matin' | 'midi' | 'soir' | undefined>(undefined);
  const [datePonctuelle, setDatePonctuelle] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [reglage, setReglage] = useState<null | 'categorie' | 'frequence' | 'jour' | 'moment'>(null);

  const [rangement, setRangement] = useState<ChoixRangement>();
  // La règle commune vaut quand la dépense ne revient pas : pastille « Ponctuel » ou durée limitée écrite.
  const lue = mode === 'sortie' && !store.contexteMini && texte.trim() ? classerPhrase(texte, format(new Date(), 'yyyy-MM-dd'), { choix: rangement, dateDefaut: datePonctuelle }) : undefined;
  const lecture = lue && !lue.erreur && !lue.recurrent && (frequence === 'Ponctuel' || lue.limite) ? lue : undefined;

  const ajouter = () => {
    if (lecture) {
      if (lecture.rangement === 'a_choisir') return;
      enregistrerClassement(lecture, store);
      useAppStore.getState().memoriserSuggestion('personnel|consultation.composition', texte);
      setTexte(''); setRangement(undefined); onAjout?.(); return;
    }
    const analyse = analyserSaisie(texte);
    if (!analyse) return;

    if (mode === 'sortie') {
      store.addCharge({
        libelle: analyse.libelle,
        montant: analyse.montant,
        type: 'Fixe',
        periode: frequence,
        categorie,
        moment,
        jourDuMois: frequence === 'Mensuel' ? parseInt(jour, 10) || new Date().getDate() : undefined,
        dateSpecifique: frequence === 'Ponctuel' ? datePonctuelle : undefined,
      });
    } else {
      store.addEntree({
        libelle: analyse.libelle,
        montant: analyse.montant,
        periode: frequence,
        jourDuMois: frequence === 'Mensuel' ? parseInt(jour, 10) || new Date().getDate() : undefined,
        dateSpecifique: frequence === 'Ponctuel' ? datePonctuelle : undefined,
        certain: true,
      });
    }

    useAppStore.getState().memoriserSuggestion((store.contexteMini?.id||'personnel')+'|consultation.composition',texte);
    setTexte('');
    onAjout?.();
  };

  const frequences = mode === 'entree' ? FREQUENCES_ENTREE : FREQUENCES_SORTIE;

  return (
    <View style={s.barre}>
      {lecture ? <ApercuRangement classement={lecture} choix={rangement} onChoix={setRangement} /> : null}
      <View style={s.pastilles}>
        {mode === 'sortie' ? (
          <TouchableOpacity onPress={() => setReglage('categorie')} style={s.pastille}>
            <Text style={s.pastilleCle}>Catégorie</Text>
            <Text style={s.pastilleVal}>{categorie || '—'}</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity onPress={() => setReglage('frequence')} style={s.pastille}>
          <Text style={s.pastilleCle}>Fréquence</Text>
          <Text style={s.pastilleVal}>{frequence}</Text>
        </TouchableOpacity>
        {frequence === 'Mensuel' ? (
          <TouchableOpacity onPress={() => setReglage('jour')} style={s.pastille}>
            <Text style={s.pastilleCle}>Jour</Text>
            <Text style={s.pastilleVal}>{jour}</Text>
          </TouchableOpacity>
        ) : null}
        {mode === 'sortie' ? (
          <TouchableOpacity onPress={() => setReglage('moment')} style={s.pastille}>
            <Text style={s.pastilleCle}>Moment</Text>
            <Text style={s.pastilleVal}>{moment ? moment : '—'}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={s.ligne}>
        <TextInputIntelligent zoneId="consultation.composition"
          value={texte}
          onChangeText={setTexte}
          onSubmitEditing={ajouter}
          placeholder={mode === 'sortie' ? 'Loyer 85000' : 'Salaire 250000'}
          placeholderTextColor={Colors.inkMuted}
          style={s.champ}
          returnKeyType="done"
          blurOnSubmit={false}
        />
        <TouchableOpacity onPress={ajouter} style={s.bouton} accessibilityLabel="Ajouter">
          <Text style={s.boutonTexte}>↵</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={reglage !== null} transparent animationType="fade" onRequestClose={() => setReglage(null)}>
        <Pressable style={s.fond} onPress={() => setReglage(null)}>
          <Pressable testID="f4-reading-sheet" style={s.feuille} onPress={() => {}}>
            <Text style={s.feuilleTitre}>
              {reglage === 'categorie' ? 'Catégorie' : reglage === 'frequence' ? 'Fréquence' : 'Jour du mois'}
            </Text>

            {reglage === 'categorie'
              ? CATEGORIES.map((item) => (
                  <TouchableOpacity
                    key={item}
                    onPress={() => {
                      setCategorie(item);
                      setReglage(null);
                    }}
                    style={s.option}
                  >
                    <Text style={[s.optionTexte, categorie === item && s.optionTexteActif]}>{item}</Text>
                  </TouchableOpacity>
                ))
              : null}

            {reglage === 'frequence'
              ? frequences.map((item) => (
                  <TouchableOpacity
                    key={item}
                    onPress={() => {
                      setFrequence(item);
                      setReglage(null);
                    }}
                    style={s.option}
                  >
                    <Text style={[s.optionTexte, frequence === item && s.optionTexteActif]}>{item}</Text>
                  </TouchableOpacity>
                ))
              : null}

            {reglage === 'jour' ? (
              <TextInput
                value={jour}
                onChangeText={setJour}
                keyboardType="numeric"
                style={s.champFeuille}
                placeholder="5"
                placeholderTextColor={Colors.inkMuted}
              />
            ) : null}

            {reglage === 'moment'
              ? (['matin', 'midi', 'soir'] as const).map((valeur) => (
                  <TouchableOpacity
                    key={valeur}
                    onPress={() => {
                      setMoment(moment === valeur ? undefined : valeur);
                      setReglage(null);
                    }}
                    style={s.option}
                  >
                    <Text style={[s.optionTexte, moment === valeur && s.optionTexteActif]}>
                      {valeur.charAt(0).toUpperCase() + valeur.slice(1)}
                      {moment === valeur ? ' ✓' : ''}
                    </Text>
                  </TouchableOpacity>
                ))
              : null}

            <TouchableOpacity onPress={() => setReglage(null)} style={s.fermer}>
              <Text style={s.fermerTexte}>Fermer</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  barre: {
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
    paddingHorizontal: Spacing.md,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 6,
    ...Shadow.card,
  },
  pastilles: { flexDirection: 'row', gap: 12, paddingHorizontal: 2 },
  pastille: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  pastilleCle: { fontSize: 12, fontWeight: Weight.heavy, color: Colors.inkMuted, letterSpacing: 0.4 },
  pastilleVal: { fontSize: Typography.xs, fontWeight: Weight.strong, color: Colors.accent },

  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.canvas,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    paddingLeft: Spacing.md,
    paddingRight: 5,
    paddingVertical: 5,
  },
  champ: { flex: 1, paddingVertical: 8, fontSize: Typography.base, color: Colors.ink },
  bouton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.darkSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boutonTexte: { color: Colors.white, fontSize: 16, fontWeight: Weight.heavy },

  fond: { flex: 1, backgroundColor: 'rgba(11,18,32,0.45)', justifyContent: 'flex-end' },
  feuille: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.lg,
    paddingBottom: 30,
    gap: 2,
  },
  feuilleTitre: { fontSize: Typography.base, fontWeight: Weight.heavy, color: Colors.ink, marginBottom: 8 },
  option: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  optionTexte: { fontSize: Typography.base, color: Colors.ink },
  optionTexteActif: { color: Colors.accent, fontWeight: Weight.heavy },
  champFeuille: {
    borderWidth: 1.5,
    borderColor: Colors.hairline,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    fontSize: Typography.base,
    color: Colors.ink,
    backgroundColor: Colors.card,
  },
  fermer: { alignItems: 'center', paddingTop: 12 },
  fermerTexte: { fontSize: Typography.sm, color: Colors.inkSoft, fontWeight: Weight.strong },
});
