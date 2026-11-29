import ModaleCorrection from './ModaleCorrection';
import ComptesFenetre from './ComptesFenetre';
import Modal from '../jyo/FinancialModal';
/**
 * Rapprochement de solde (spec S01–S03).
 *
 * Deux modes d'entrée :
 *  A. « Je connais mon nouveau solde » → l'écart est calculé.
 *  B. « Je connais l'écart à expliquer » → on choisit le sens (manquant / excédent).
 *
 * Puis une séance de justification ligne à ligne (saisie naturelle « Transport 8000 »),
 * avec le reste à justifier recalculé à chaque ligne. Le solde n'est modifié qu'à la
 * validation finale, et une seule fois.
 */
import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { useAppStore } from '../store/useAppStore';

const formatMontant = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} FCFA`;

type Mode = 'A' | 'B';
type Ligne = { id: string; libelle: string; montant: number; chargeId?: string; type: 'depense' | 'entree' };

function analyser(texte: string): { libelle: string; montant: number } {
  const chiffres = (texte.match(/\d[\d\s.,]*/g) || []).join(' ');
  const nettoye = chiffres.replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
  const montant = parseFloat(nettoye);
  const libelle = texte.replace(/\d[\d\s.,]*/g, ' ').replace(/\s+/g, ' ').trim();
  return {
    libelle: libelle || 'Dépense retrouvée',
    montant: Number.isFinite(montant) ? montant : 0,
  };
}

export default function RapprochementSolde(props:{visible:boolean;onClose:()=>void}){
 const store=useAppStore();
 // Un solde ventilé se rapproche par compte, jamais sur le compte par défaut par déduction.
 if(!props.visible)return null;
 return store.comptabilite?<ComptesFenetre onClose={props.onClose}/>:<RapprochementSoldeClassique {...props}/>;
}
function RapprochementSoldeClassique({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const store = useAppStore();
  const [erreur,setErreur]=useState('');
  const [mode, setMode] = useState<Mode>('A');
  const [montantTexte, setMontantTexte] = useState('');
  const [sens, setSens] = useState<'manquant' | 'excedent'>('manquant');
  const [lignes, setLignes] = useState<Ligne[]>([]);
  const [brouillon, setBrouillon] = useState('');
  const [typeLigne, setTypeLigne] = useState<'depense' | 'entree'>('depense');
  const [etape, setEtape] = useState<'saisie' | 'justification' | 'rapport'>('saisie');
  const [rapport, setRapport] = useState<{ justifie: number; reliquat: number; nouveau: number } | null>(null);

  const soldeEnregistre = store.soldeActuel;
  const montant = useMemo(() => {
    const valeur = parseFloat(montantTexte.replace(/\s/g, '').replace(',', '.'));
    return Number.isFinite(valeur) ? valeur : 0;
  }, [montantTexte]);

  const ecart = mode === 'A' ? montant - soldeEnregistre : sens === 'manquant' ? -montant : montant;
  const nouveauSolde = soldeEnregistre + ecart;
  const justifie = lignes.reduce((total, ligne) => total + ligne.montant, 0);
  const reste = Math.abs(ecart) - justifie;

  const reinitialiser = () => {
    setMode('A');
    setMontantTexte('');
    setSens('manquant');
    setLignes([]);
    setBrouillon('');
    setEtape('saisie');
  };

  const fermer = () => {
    reinitialiser();
    onClose();
  };

  const ajouterLigne = () => {
    if (!brouillon.trim()) return;
    const { libelle, montant: valeur } = analyser(brouillon);
    if (valeur <= 0) return;

    // Rapprochement automatique : si le libellé correspond à une dépense du plan,
    // la ligne justifie cette dépense prévue au lieu de créer un imprévu.
    const correspondance = store.charges.find(
      (charge) => charge.libelle.toLowerCase() === libelle.toLowerCase(),
    );

    setLignes((liste) => [
      ...liste,
      {
        id: `${Date.now()}-${liste.length}`,
        libelle,
        montant: valeur,
        chargeId: typeLigne === 'depense' ? correspondance?.id : undefined,
        type: typeLigne,
      },
    ]);
    setBrouillon('');
  };

  const valider = () => {
    setErreur('');
    // L'ancien rapprochement ne porte pas l'affectation de période d'une enveloppe.
    // Refuser avant toute écriture évite de doubler le disponible prévisionnel du budget.
    if(lignes.some(l=>l.chargeId&&store.charges.find(c=>c.id===l.chargeId)?.budget)){
      setErreur('Cette dépense utilise une enveloppe. Enregistrez-la depuis « + » ou sa fiche avant de rapprocher le solde.');return;
    }
    // Écriture unique : le solde est ajusté du seul écart, pas de double débit.
    store.ajusterSolde(nouveauSolde, `Rapprochement — ${lignes.map((l) => l.libelle).join(', ')}`);

    const aujourdhui = new Date();
    const dateISO = `${aujourdhui.getFullYear()}-${String(aujourdhui.getMonth() + 1).padStart(2, '0')}-${String(aujourdhui.getDate()).padStart(2, '0')}`;

    for (const ligne of lignes) {
      if (ligne.type === 'entree') {
        store.addEntree({
          libelle: ligne.libelle,
          montant: ligne.montant,
          periode: 'N/A',dejaRecue:true,
          dateSpecifique: dateISO,
          certain: true,
        });
      } else if (ligne.chargeId) {
        // Ligne rattachée à une dépense prévue : c'est un règlement, pas un imprévu.
        store.addValidation({
          date: dateISO,
          chargeId: ligne.chargeId,
          libelle: ligne.libelle,
          montantPrevu: ligne.montant,
          montantReel: ligne.montant,
          imprévu: false,
        });
        store.crediterEcheance(ligne.chargeId, dateISO, ligne.montant);
      } else {
        store.addImprevu({
          date: dateISO,
          libelle: ligne.libelle,
          montant: ligne.montant,
          converti: false,
        });
      }
    }

    // Reliquat non justifié : conservé dans l'historique pour être traité plus tard.
    if (reste > 0) {
      store.ajouterEcartNonJustifie(reste, ecart > 0 ? 'entree' : 'sortie');
    }

    setRapport({ justifie: Math.abs(ecart) - Math.max(0, reste), reliquat: Math.max(0, reste), nouveau: nouveauSolde });
    setEtape('rapport');
  };

  const peutContinuer = montant > 0;

  return (
    <ModaleCorrection visible={visible} titre="Rapprochement du solde" sousTitre="Comprendre l’écart et justifier la mise à jour" icone="calcul" etape={'rapprochement-'+etape} onClose={fermer} onRetour={etape==='justification'?()=>setEtape('saisie'):undefined} pied={<View style={s.pied}>
          {etape === 'saisie' ? (
            <TouchableOpacity
              onPress={() => setEtape('justification')}
              disabled={!peutContinuer}
              style={[s.bouton, !peutContinuer && { opacity: 0.4 }]}
            >
              <Text style={s.boutonTexte}>Commencer la justification</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ gap: 8 }}>
              <TouchableOpacity onPress={valider} style={s.bouton}>
                <Text style={s.boutonTexte}>
                  {reste > 0 ? 'Valider et appliquer le reste' : 'Valider le rapprochement'}
                </Text>
              </TouchableOpacity>
              {reste > 0 ? (
                <Text style={s.aideCentre}>
                  Le reliquat non justifié sera enregistré comme dépense non justifiée.
                </Text>
              ) : null}
            </View>
          )}
        </View>}>
          {erreur?<Text style={{color:Colors.negative,fontSize:16,lineHeight:23}}>{erreur}</Text>:null}
          {etape === 'rapport' ? (
            <>
              <Text style={s.surtitre}>RAPPROCHEMENT TERMINÉ</Text>
              <Text style={s.titre}>Voilà ce qui a changé</Text>

              <View style={s.carte}>
                <LigneRapport label="Nouveau solde" valeur={formatMontant(rapport?.nouveau || 0)} />
                <LigneRapport
                  label="Écart justifié"
                  valeur={formatMontant(rapport?.justifie || 0)}
                  couleur={Colors.positive}
                />
                <LigneRapport
                  label="Reliquat non justifié"
                  valeur={formatMontant(rapport?.reliquat || 0)}
                  couleur={(rapport?.reliquat || 0) > 0 ? Colors.caution : Colors.positive}
                />
                <Text style={s.aide}>
                  {(rapport?.reliquat || 0) > 0
                    ? 'Le reliquat est conservé dans l’historique des écarts non justifiés : vous pourrez le traiter plus tard.'
                    : 'Tout l’écart a été justifié.'}
                </Text>
              </View>

              <TouchableOpacity onPress={fermer} style={s.bouton}>
                <Text style={s.boutonTexte}>Terminer</Text>
              </TouchableOpacity>
            </>
          ) : etape === 'saisie' ? (
            <>
              <Text style={s.surtitre}>AJUSTER MON SOLDE</Text>
              <Text style={s.titre}>Que savez-vous ?</Text>

              <View style={s.carte}>
                <Text style={s.label}>Solde enregistré</Text>
                <Text style={s.soldeActuel}>{formatMontant(soldeEnregistre)}</Text>
              </View>

              <TouchableOpacity
                onPress={() => setMode('A')}
                style={[s.modeCarte, mode === 'A' && s.modeCarteActive]}
              >
                <View style={[s.radio, mode === 'A' && s.radioActif]}>
                  {mode === 'A' ? <View style={s.radioPoint} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.modeTitre}>Je connais mon nouveau solde</Text>
                  <Text style={s.modeSous}>Saisie du solde vérifié</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setMode('B')}
                style={[s.modeCarte, mode === 'B' && s.modeCarteActive]}
              >
                <View style={[s.radio, mode === 'B' && s.radioActif]}>
                  {mode === 'B' ? <View style={s.radioPoint} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.modeTitre}>Je connais l'écart à expliquer</Text>
                  <Text style={s.modeSous}>Saisie directe du montant</Text>
                </View>
              </TouchableOpacity>

              <Text style={s.champLabel}>
                {mode === 'A' ? 'Nouveau solde constaté (FCFA)' : 'Montant de l’écart (FCFA)'}
              </Text>
              <TextInput
                value={montantTexte}
                onChangeText={setMontantTexte}
                keyboardType="numeric"
                placeholder={mode === 'A' ? '120000' : '30000'}
                placeholderTextColor={Colors.inkMuted}
                style={s.champ}
              />

              {mode === 'B' ? (
                <View style={s.segmented}>
                  <TouchableOpacity
                    onPress={() => setSens('manquant')}
                    style={[s.segment, sens === 'manquant' && s.segmentActif]}
                  >
                    <Text style={[s.segmentTexte, sens === 'manquant' && s.segmentTexteActif]}>
                      Il manque de l'argent
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setSens('excedent')}
                    style={[s.segment, sens === 'excedent' && s.segmentActif]}
                  >
                    <Text style={[s.segmentTexte, sens === 'excedent' && s.segmentTexteActif]}>
                      Il y a un excédent
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {peutContinuer ? (
                <View style={s.carte}>
                  <Text style={s.label}>À justifier</Text>
                  <Text style={[s.ecart, { color: ecart < 0 ? Colors.negative : Colors.positive }]}>
                    {ecart < 0 ? '−' : '+'} {formatMontant(Math.abs(ecart))}
                  </Text>
                  <Text style={s.aide}>
                    Nouveau solde : {formatMontant(nouveauSolde)} · rien n'est enregistré avant la
                    validation finale.
                  </Text>
                </View>
              ) : null}
            </>
          ) : (
            <>
              <Text style={s.surtitre}>JUSTIFIER L'ÉCART</Text>
              <Text style={s.titre}>D'où vient la différence ?</Text>

              <View style={s.carte}>
                <Text style={s.label}>Objectif à justifier</Text>
                <Text style={s.ecart}>{formatMontant(Math.abs(ecart))}</Text>
                <Text style={[s.aide, { color: reste > 0 ? Colors.caution : Colors.positive }]}>
                  {reste > 0
                    ? `Reste ${formatMontant(reste)} à expliquer`
                    : reste < 0
                      ? `Vous avez dépassé de ${formatMontant(Math.abs(reste))}`
                      : 'Écart entièrement justifié'}
                </Text>
              </View>

              <View style={s.carte}>
                {lignes.map((ligne) => (
                  <View key={ligne.id} style={s.ligneBloc}>
                    <View style={s.ligne}>
                      <Text style={s.ligneTexte}>{ligne.libelle}</Text>
                      <Text style={s.ligneMontant}>{formatMontant(ligne.montant)}</Text>
                      <TouchableOpacity
                        onPress={() => setLignes((liste) => liste.filter((l) => l.id !== ligne.id))}
                      >
                        <Text style={s.supprimer}>✕</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={[s.rattachement, ligne.chargeId ? s.rattachementActif : null]}>
                      {ligne.chargeId ? '↳ rattachée à une dépense prévue' : '↳ dépense unique (hors plan)'}
                    </Text>
                  </View>
                ))}

                <View style={s.typeRow}>
                  <TouchableOpacity
                    onPress={() => setTypeLigne('depense')}
                    style={[s.typeChip, typeLigne === 'depense' && s.typeChipActif]}
                  >
                    <Text style={[s.typeChipTexte, typeLigne === 'depense' && s.typeChipTexteActif]}>
                      Dépense
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setTypeLigne('entree')}
                    style={[s.typeChip, typeLigne === 'entree' && s.typeChipActif]}
                  >
                    <Text style={[s.typeChipTexte, typeLigne === 'entree' && s.typeChipTexteActif]}>
                      Entrée
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={s.saisieLigne}>
                  <TextInput
                    value={brouillon}
                    onChangeText={setBrouillon}
                    onSubmitEditing={ajouterLigne}
                    placeholder="Transport 8000"
                    placeholderTextColor={Colors.inkMuted}
                    style={s.saisieChamp}
                    returnKeyType="done"
                    blurOnSubmit={false}
                  />
                  <TouchableOpacity onPress={ajouterLigne} style={s.saisieBouton}>
                    <Text style={s.saisieBoutonTexte}>↵</Text>
                  </TouchableOpacity>
                </View>
                <Text style={s.aide}>Tape « Transport 8000 » puis Entrée pour ajouter une ligne.</Text>
              </View>
            </>
          )}

    </ModaleCorrection>
  );
}

function LigneRapport({ label, valeur, couleur }: { label: string; valeur: string; couleur?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
      <Text style={{ fontSize: 14, color: Colors.inkSoft }}>{label}</Text>
      <Text style={{ fontSize: 14, fontWeight: '600', color: couleur || Colors.ink }}>{valeur}</Text>
    </View>
  );
}

const s = StyleSheet.create({  racine: { flex: 1, backgroundColor: Colors.canvas },
  barreHaut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
  },
  retour: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gray100,
  },
  retourTexte: { fontSize: 18, color: Colors.inkSoft, marginTop: -2 },
  titreBarre: { fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.ink },
  fermer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gray100,
  },
  fermerTexte: { fontSize: 15, color: Colors.inkSoft, fontWeight: Weight.heavy },

  contenu: { padding: Spacing.lg, paddingBottom: 32, gap: Spacing.md },
  surtitre: { fontSize: 12, letterSpacing: 1.5, fontWeight: Weight.heavy, color: Colors.accent },
  titre: { fontSize: 22, fontWeight: Weight.heavy, color: Colors.ink, letterSpacing: -0.5, marginTop: -6 },

  carte: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.lg,
    gap: 4,
    ...Shadow.card,
  },
  label: { fontSize: Typography.xs, color: Colors.inkMuted, fontWeight: Weight.strong },
  soldeActuel: { fontSize: 24, fontWeight: '600', color: Colors.ink, letterSpacing: -0.6 },
  ecart: { fontSize: 22, fontWeight: '600', color: Colors.ink, letterSpacing: -0.5 },
  aide: { fontSize: Typography.xs, color: Colors.inkMuted, lineHeight: 18 },
  aideCentre: { fontSize: 12, color: Colors.inkMuted, textAlign: 'center' },

  modeCarte: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.hairline,
    padding: Spacing.md,
  },
  modeCarteActive: { borderColor: Colors.accent, backgroundColor: Colors.accentSoft },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActif: { borderColor: Colors.accent },
  radioPoint: { width: 9, height: 9, borderRadius: 5, backgroundColor: Colors.darkSoft },
  modeTitre: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.ink },
  modeSous: { fontSize: 12, color: Colors.inkMuted },

  champLabel: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.inkSoft },
  champ: {
    borderWidth: 1.5,
    borderColor: Colors.hairline,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
    fontSize: Typography.lg,
    fontWeight: Weight.strong,
    color: Colors.ink,
    backgroundColor: Colors.card,
  },

  segmented: { flexDirection: 'row', gap: 8 },
  segment: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.hairline,
    backgroundColor: Colors.card,
    alignItems: 'center',
  },
  segmentActif: { backgroundColor: Colors.darkSoft, borderColor: Colors.ink },
  segmentTexte: { fontSize: Typography.xs, fontWeight: Weight.strong, color: Colors.inkSoft },
  segmentTexteActif: { color: Colors.white },

  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  ligneTexte: { flex: 1, fontSize: Typography.sm, color: Colors.ink },
  ligneMontant: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.ink },
  supprimer: { color: Colors.inkMuted, fontSize: 14, paddingHorizontal: 4 },
  ligneBloc: { borderBottomWidth: 1, borderBottomColor: Colors.gray100, paddingBottom: 6, marginBottom: 2 },
  rattachement: { fontSize: 12, color: Colors.inkMuted, marginTop: -2 },
  rattachementActif: { color: Colors.accent, fontWeight: Weight.strong },
  typeRow: { flexDirection: 'row', gap: 6, marginTop: 8 },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  typeChipActif: { backgroundColor: Colors.darkSoft, borderColor: Colors.ink },
  typeChipTexte: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkSoft },
  typeChipTexteActif: { color: Colors.white },

  saisieLigne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    backgroundColor: Colors.canvas,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.hairline,
    paddingLeft: Spacing.md,
    paddingRight: 5,
    paddingVertical: 4,
  },
  saisieChamp: { flex: 1, paddingVertical: 7, fontSize: Typography.sm, color: Colors.ink },
  saisieBouton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.darkSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saisieBoutonTexte: { color: Colors.white, fontSize: 15, fontWeight: Weight.heavy },

  pied: { padding: Spacing.lg, paddingTop: 0, paddingBottom: 24 },
  bouton: {
    backgroundColor: Colors.darkSoft,
    borderRadius: Radius.lg,
    paddingVertical: 15,
    alignItems: 'center',
    ...Shadow.raised,
  },
  boutonTexte: { color: Colors.white, fontSize: Typography.base, fontWeight: Weight.strong },
});
