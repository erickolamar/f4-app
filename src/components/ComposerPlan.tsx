import useValidationFinanciere from './useValidationFinanciere';
import {enumererEcheances} from '../domain/echeances';
/**
 * Saisie rapide du plan : une seule zone, en bas, comme la déclaration simplifiée.
 * Deux modes : « À gérer » (la dépense entre dans le plan) et « Déjà géré »
 * (elle est enregistrée comme un paiement normal, donc synchronisée partout).
 */
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { analyserSaisie } from './ComposerRapide';
import { useAppStore } from '../store/useAppStore';

type Mode = 'a_gerer' | 'deja_gere';

const isoAujourdhui = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export default function ComposerPlan() {
  const store = useAppStore();
  const {proposer,confirmation:confirmationFinanciere}=useValidationFinanciere();
  const [origineImprevue,setOrigineImprevue]=useState(false);
  const [mode, setMode] = useState<Mode>('a_gerer');
  const [texte, setTexte] = useState('');
  const [deplie, setDeplie] = useState(false);
  const [dateISO, setDateISO] = useState(isoAujourdhui());
  const [dateOuverte, setDateOuverte] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const ajouter = () => {
    const analyse = analyserSaisie(texte);
    if (!analyse) return;

    const date = dateISO;
    if(mode==='deja_gere'&&store.enregistrerOperationMini){store.enregistrerOperationMini(analyse.libelle,analyse.montant,dateISO);setTexte('');return;}
    if (mode === 'a_gerer') {      store.addCharge({
        libelle: analyse.libelle,
        montant: analyse.montant,
        type: 'Fixe',imprevuOrigine:origineImprevue,
        periode: 'Ponctuel',
        dateSpecifique: dateISO,
      });
      setConfirmation(`${analyse.libelle} ajoutée au plan du jour`);
    } else {
      const charge = store.charges.find(
        (item) => item.libelle.toLowerCase() === analyse.libelle.toLowerCase(),
      );

      const correspondance=charge?enumererEcheances(store,dateISO,dateISO).find(e=>e.source.id===charge.id&&e.reste>0):undefined;
      proposer([{id:'plan-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),type:'payer',libelle:analyse.libelle,montant:analyse.montant,dateISO,source:correspondance?.source,imprevuOrigine:!charge}],()=>{setTexte('');setDeplie(false);});

      setConfirmation(`${analyse.libelle} enregistrée comme payée`);
    }

    if(mode==='a_gerer'){setTexte('');setDeplie(false);}
  };

  if (!deplie) {
    return (
      <><TouchableOpacity accessibilityRole="button" testID="f4-add-expense-toggle" style={s.replie} onPress={() => setDeplie(true)} activeOpacity={0.85}>
        <Text style={s.repliePlus}>＋</Text>
        <Text style={s.replieTexte}>Ajouter une dépense</Text>
      </TouchableOpacity>{confirmationFinanciere}</>
    );
  }

  return (
    <View nativeID="f4-plan-composer" style={s.barre}>
      {confirmationFinanciere}
      <View style={s.modes}>
        <TouchableOpacity
          onPress={() => setMode('a_gerer')}
          style={[s.mode, mode === 'a_gerer' && s.modeActif]}
        >
          <Text style={[s.modeTexte, mode === 'a_gerer' && s.modeTexteActif]}>À gérer</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setMode('deja_gere')}
          style={[s.mode, mode === 'deja_gere' && s.modeActif]}
        >
          <Text style={[s.modeTexte, mode === 'deja_gere' && s.modeTexteActif]}>Déjà géré</Text>
        </TouchableOpacity>
        {confirmation ? <Text style={s.confirmation}>{confirmation}</Text> : null}
        <TouchableOpacity accessibilityRole="button" onPress={() => setDeplie(false)} style={s.reduire}>
          <Text style={s.reduireTexte}>▾</Text>
        </TouchableOpacity>
      </View>

      <View style={s.dateRow}>
        <TouchableOpacity accessibilityRole="button" onPress={() => setDateOuverte(!dateOuverte)} style={s.dateChip}>
          <Text style={s.dateChipCle}>Date</Text>
          <Text style={s.dateChipVal}>
            {dateISO === isoAujourdhui() ? "aujourd'hui" : dateISO}
          </Text>
        </TouchableOpacity>

        {mode==='a_gerer'&&<TouchableOpacity accessibilityRole="button" accessibilityState={{selected:origineImprevue}} onPress={()=>setOrigineImprevue(!origineImprevue)} style={s.mode}><Text style={s.modeTexte}>{origineImprevue?'✓ Origine imprévue':'Origine imprévue ?'}</Text></TouchableOpacity>}
        {dateOuverte ? (
          <View style={s.dateOptions}>
            <TouchableOpacity
              onPress={() => {
                setDateISO(isoAujourdhui());
                setDateOuverte(false);
              }}
              style={s.dateOption}
            >
              <Text style={s.dateOptionTexte}>Aujourd'hui</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                const demain = new Date();
                demain.setDate(demain.getDate() + 1);
                setDateISO(
                  `${demain.getFullYear()}-${String(demain.getMonth() + 1).padStart(2, '0')}-${String(demain.getDate()).padStart(2, '0')}`,
                );
                setDateOuverte(false);
              }}
              style={s.dateOption}
            >
              <Text style={s.dateOptionTexte}>Demain</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                const semaine = new Date();
                semaine.setDate(semaine.getDate() + 7);
                setDateISO(
                  `${semaine.getFullYear()}-${String(semaine.getMonth() + 1).padStart(2, '0')}-${String(semaine.getDate()).padStart(2, '0')}`,
                );
                setDateOuverte(false);
              }}
              style={s.dateOption}
            >
              <Text style={s.dateOptionTexte}>Dans 7 jours</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      <View style={s.ligne}>
        <TextInput          value={texte}
          onChangeText={setTexte}
          onSubmitEditing={ajouter}
          placeholder={mode === 'a_gerer' ? 'Dépense prévue 20000' : 'Transport 4000'}
          placeholderTextColor={Colors.inkMuted}
          style={s.champ}
          returnKeyType="done"
          blurOnSubmit={false}
        />
        <TouchableOpacity accessibilityRole="button" onPress={ajouter} style={s.bouton} accessibilityLabel="Ajouter">
          <Text style={s.boutonTexte}>↵</Text>
        </TouchableOpacity>
      </View>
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
  modes: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mode: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  modeActif: { backgroundColor: Colors.darkSoft, borderColor: Colors.ink },
  modeTexte: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkSoft },
  modeTexteActif: { color: Colors.white },
  confirmation: { flex: 1, fontSize: 12, color: Colors.positive, textAlign: 'right' },
  reduire: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  reduireTexte: { fontSize: 15, color: Colors.inkMuted },
  replie: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
  },
  repliePlus: { fontSize: 18, fontWeight: '600', color: Colors.accent },
  replieTexte: { fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.accent },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.accentSoft,
  },
  dateChipCle: { fontSize: 12, fontWeight: Weight.heavy, color: Colors.inkMuted },
  dateChipVal: { fontSize: 12, fontWeight: Weight.heavy, color: Colors.accent },
  dateOptions: { flexDirection: 'row', gap: 5 },
  dateOption: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.hairline,
    backgroundColor: Colors.canvas,
  },
  dateOptionTexte: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkSoft },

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
});
