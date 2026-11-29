import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import useValidationFinanciere from './useValidationFinanciere';
import {jourISO} from '../programmes/finance';
import ModaleCorrection,{ActionCorrection} from './ModaleCorrection';
import Modal from '../jyo/FinancialModal';
/**
 * Échéances passées sans règlement : l'utilisateur choisit, ligne par ligne,
 * s'il les marque payées, les transforme en dette, ou les ignore.
 * La politique par défaut est réglable pour ne pas répéter le choix.
 */
import {MontantListe} from './MontantAnime';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { echeancesEchues, type PolitiqueImpayes } from '../domain/impayes';
import { formaterDate } from '../domain/diagnostic';
import { formatMontant } from '../utils/finance';
import { useAppStore } from '../store/useAppStore';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';

const POLITIQUES: { cle: PolitiqueImpayes; titre: string; sous: string }[] = [
  {
    cle: 'auto_echeance',
    titre: 'Automatique',
    sous: 'La dépense manquée devient une dette, reportée sur la prochaine échéance.',
  },
  {
    cle: 'confirmation',
    titre: 'Me demander',
    sous: 'Je choisis pour chaque ligne : payée, en dette ou ignorée.',
  },
  {
    cle: 'ignorer',
    titre: 'Ignorer',
    sous: 'Masquer leurs alertes. Les sommes dues restent dans le plan.',
  },
];

export default function ImpayesSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const store = useAppStore();
  const grand = estGrandEcran(useBreakpoint());

  const r=useResultatsFinanciers(),{proposer,confirmation}=useValidationFinanciere();
  const impayes=r.plan.impayesEcheances.filter(e=>!store.impayesIgnores.includes(e.cle)&&!store.impayesIgnores.includes(e.source.id+'|'+e.dateInitialeISO)).map(e=>({...e,dateISO:e.dateInitialeISO,montant:e.reste,chargeId:e.source.id,variable:e.source.type==='charge'&&store.charges.find(c=>c.id===e.source.id)?.type==='Variable'}));
  const total=impayes.reduce((n,e)=>n+e.montant,0),uid=()=> 'impaye-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const marquerPayee=(item:typeof impayes[number])=>proposer([{id:uid(),type:'payer',source:item.source,libelle:item.libelle,montant:item.reste,dateISO:jourISO()}]);
  const passerEnDette=(item:typeof impayes[number])=>{const d=new Date();d.setDate(d.getDate()+7);proposer([{id:uid(),type:'reporter_echeance',source:item.source,nouvelleDateISO:jourISO(d),motif:'Report de la somme encore due'}]);};

  const appliquerPolitiqueATous = () => {
    if (store.politiqueImpayes === 'ignorer') {
      impayes.forEach((item) => store.ignorerImpaye(item.cle));
      return;
    }
    if (store.politiqueImpayes === 'auto_echeance') {
      impayes.forEach(passerEnDette);
    }
  };

  return (
    <><ModaleCorrection visible={visible} titre="Échéances non réglées" sousTitre="Conserver les sommes dues et décider de la suite" icone="historique" etape="echeances-impayees" onClose={onClose} pied={<ActionCorrection secondaire label="Fermer" icone="fermer" onPress={onClose}/>}>
          <MontantListe valeur={total} label="Échéances en attente de règlement"/>
          <Text style={s.resume}>
            {impayes.length === 0
              ? 'Aucune échéance en attente. Tout est réglé.'
              : `${impayes.length} échéance(s) passée(s) sans règlement`}
          </Text>

          <View style={{gap:10}}>
            {impayes.length > 0 ? (
              <>
                <View style={s.carte}>
                  <Text style={s.sectionTitre}>QUE FAIRE PAR DÉFAUT ?</Text>
                  {POLITIQUES.map((politique) => {
                    const active = store.politiqueImpayes === politique.cle;
                    return (
                      <TouchableOpacity
                        key={politique.cle}
                        onPress={() => store.setPolitiqueImpayes(politique.cle)}
                        style={[s.politique, active && s.politiqueActive]}
                      >
                        <View style={[s.radio, active && s.radioActif]}>
                          {active ? <View style={s.radioPoint} /> : null}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={s.politiqueTitre}>{politique.titre}</Text>
                          <Text style={s.politiqueSous}>{politique.sous}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}

                  {store.politiqueImpayes !== 'confirmation' ? (
                    <TouchableOpacity style={s.appliquerTous} onPress={appliquerPolitiqueATous}>
                      <Text style={s.appliquerTousTexte}>Appliquer à toutes les lignes</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {impayes.slice(0, 12).map((item) => (
                  <View key={item.cle} style={s.ligne}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={s.ligneLibelle} numberOfLines={1}>
                        {item.libelle}
                        {item.variable ? ' · variable' : ''}
                      </Text>
                      <Text style={s.ligneDate}>{formaterDate(item.dateISO)}</Text>
                    </View>
                    <Text style={s.ligneMontant}>{formatMontant(item.montant)}</Text>

                    <View style={s.actions}>
                      <TouchableOpacity style={s.action} onPress={() => marquerPayee(item)}>
                        <Text style={s.actionTexte}>Payée</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={s.action} onPress={() => passerEnDette(item)}>
                        <Text style={s.actionTexte}>En dette</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={s.actionNeutre}
                        onPress={() => store.ignorerImpaye(item.cle)}
                      >
                        <Text style={s.actionNeutreTexte}>Masquer l’alerte</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </>
            ) : null}
          </View>
    </ModaleCorrection>{confirmation}</>
  );
}

const s = StyleSheet.create({
  fond: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(11,18,32,0.45)' },
  ancrageBas: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  centreur: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  feuille: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.lg,
    paddingBottom: 26,
    maxHeight: '86%',
    gap: 8,
    ...Shadow.card,
  },
  feuilleCentre: { width: 640, maxWidth: '100%', borderRadius: Radius.xl },
  poignee: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.gray200 },
  entete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titre: { fontSize: Typography.base, fontWeight: Weight.heavy, color: Colors.ink },
  fermer: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fermerTexte: { fontSize: 14, fontWeight: Weight.heavy, color: Colors.inkSoft },
  resume: { fontSize: Typography.xs, color: Colors.inkSoft },

  carte: {
    backgroundColor: Colors.canvas,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
    gap: 8,
  },
  sectionTitre: { fontSize: 12, letterSpacing: 1.2, fontWeight: Weight.heavy, color: Colors.inkMuted },
  politique: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  politiqueActive: {},
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  radioActif: { borderColor: Colors.accent },
  radioPoint: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.darkSoft },
  politiqueTitre: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.ink },
  politiqueSous: { fontSize: 12, color: Colors.inkMuted, lineHeight: 18 },
  appliquerTous: {
    marginTop: 4,
    paddingVertical: 9,
    borderRadius: Radius.md,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
  },
  appliquerTousTexte: { fontSize: 12.5, fontWeight: Weight.heavy, color: Colors.accent },

  ligne: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
    gap: 6,
  },
  ligneLibelle: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.ink },
  ligneDate: { fontSize: 12, color: Colors.inkMuted },
  ligneMontant: { fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.ink },
  actions: { flexDirection: 'row', gap: 6, marginTop: 2 },
  action: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: Radius.md,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
  },
  actionTexte: { fontSize: 12, fontWeight: Weight.heavy, color: Colors.accent },
  actionNeutre: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: Radius.md,
    backgroundColor: Colors.canvas,
    alignItems: 'center',
  },
  actionNeutreTexte: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkMuted },
});
