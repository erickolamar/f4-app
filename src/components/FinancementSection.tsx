/**
 * Financement — épargne et placements.
 *
 * Ce n'est pas une dépense de gestion quotidienne : on le règle une fois puis
 * on le suit. D'où sa place dans les réglages, et non dans la saisie.
 */
import MontantAnime from './MontantAnime';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors, Radius, Spacing, Typography, Weight } from '../constants/theme';
import { BottomSheet } from '../shared/UI';
import { EpargneTransfertForm, InvestissementForm } from '../components/ConsultationScreen';
import { formatMontant } from '../utils/finance';
import { useAppStore } from '../store/useAppStore';
import { Icone } from '../components/Icone';

type Feuille = null | 'vers_epargne' | 'vers_solde' | 'investissement';

export default function FinancementSection() {
  const store = useAppStore();
  const [feuille, setFeuille] = useState<Feuille>(null);

  return (
    <View style={s.carte}>
      <Text style={s.carteTitre}>FINANCEMENT</Text>
      <Text style={s.aide}>
        Votre réserve et vos placements. Ce qui se règle une fois, puis se suit dans les projections.
      </Text>

      <View style={s.duo}>
        <View style={s.sousCarte}>
          <Text style={s.sousTitre}>ÉPARGNE</Text>
          <MontantAnime valeur={store.epargne.solde} identite="reserve" style={s.valeur}/>
        </View>
        <View style={s.sousCarte}>
          <Text style={s.sousTitre}>PLACEMENTS</Text>
          <Text style={s.valeur}>{String(store.investissements.length)}</Text>
        </View>
      </View>

      <View style={s.actions}>
        <TouchableOpacity style={s.action} onPress={() => setFeuille('vers_epargne')}>
          <Icone nom="epargne" taille={14} couleur={Colors.accent} />
          <Text style={s.actionTexte}>Vers l'épargne</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.action} onPress={() => setFeuille('vers_solde')}>
          <Icone nom="revenu" taille={14} couleur={Colors.accent} />
          <Text style={s.actionTexte}>Vers le solde</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={s.actionPleine} onPress={() => setFeuille('investissement')}>
        <Icone nom="investissement" taille={14} couleur={Colors.white} />
        <Text style={s.actionPleineTexte}>Ajouter un placement</Text>
      </TouchableOpacity>

      {store.investissements.length > 0 ? (
        <View style={{ gap: 6, marginTop: 4 }}>
          {store.investissements.map((investissement) => (
            <View key={investissement.id} style={s.ligne}>
              <Text style={s.ligneLibelle} numberOfLines={1}>
                {investissement.libelle}
              </Text>
              <Text style={s.ligneMontant}>{formatMontant(investissement.montantPeriodique)}</Text>
              <TouchableOpacity onPress={() => store.deleteInvestissement(investissement.id)}>
                <Icone nom="supprimer" taille={14} couleur={Colors.inkMuted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : null}

      <BottomSheet visible={feuille === 'vers_epargne'} onClose={() => setFeuille(null)} title="Solde → Épargne">
        <EpargneTransfertForm
          sens="vers_epargne"
          soldeDisponible={store.soldeActuel}
          soldeEpargne={store.epargne.solde}
          onSave={(montant,type,commentaire,options)=>store.transfererVersEpargne(montant,type,commentaire,options)}
          onClose={() => setFeuille(null)}
        />
      </BottomSheet>

      <BottomSheet visible={feuille === 'vers_solde'} onClose={() => setFeuille(null)} title="Épargne → Solde">
        <EpargneTransfertForm
          sens="vers_solde"
          soldeDisponible={store.soldeActuel}
          soldeEpargne={store.epargne.solde}
          onSave={(montant,_type,commentaire,options)=>store.transfererVersDisponible(montant,commentaire,options)}
          onClose={() => setFeuille(null)}
        />
      </BottomSheet>

      <BottomSheet visible={feuille === 'investissement'} onClose={() => setFeuille(null)} title="Nouveau placement">
        <InvestissementForm
          onSave={(investissement) => store.addInvestissement(investissement)}
          onClose={() => setFeuille(null)}
        />
      </BottomSheet>
    </View>
  );
}

const s = StyleSheet.create({
  carte: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
    gap: 8,
  },
  carteTitre: { fontSize: 12, letterSpacing: 1.2, fontWeight: Weight.heavy, color: Colors.inkMuted },
  aide: { fontSize: 12, color: Colors.inkMuted, lineHeight: 18 },

  duo: { flexDirection: 'row', gap: 8 },
  sousCarte: {
    flex: 1,
    backgroundColor: Colors.canvas,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    gap: 2,
  },
  sousTitre: { fontSize: 12, letterSpacing: 1, fontWeight: Weight.heavy, color: Colors.inkMuted },
  valeur: { fontSize: Typography.base, fontWeight: '600', color: Colors.ink },

  actions: { flexDirection: 'row', gap: 8 },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: Radius.md,
    backgroundColor: Colors.accentSoft,
  },
  actionTexte: { fontSize: 12, fontWeight: Weight.heavy, color: Colors.accent },

  actionPleine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.darkSoft,
  },
  actionPleineTexte: { fontSize: 12.5, fontWeight: Weight.heavy, color: Colors.white },

  ligne: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ligneLibelle: { flex: 1, fontSize: Typography.xs, color: Colors.ink },
  ligneMontant: { fontSize: Typography.xs, fontWeight: Weight.heavy, color: Colors.ink },
});
