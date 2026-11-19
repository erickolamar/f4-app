import {construireBilan} from '../domain/bilan';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import BilanEcheances from './BilanEcheances';
import EspaceExplication from './EspaceExplication';
import FichePaiement from './FichePaiement';
import type {CibleAjustement} from '../domain/exploration';
import {Action} from '../programmes/ui';
import {bornesPeriode} from '../domain/periode';
import {jourISO,dateValide} from '../programmes/finance';
import Modal from '../jyo/FinancialModal';
/**
 * Rapport de respect du planning : ce qui était prévu, ce qui a été dépensé,
 * ce qui était imprévu, et ce que cela change pour la suite.
 */
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View, TextInput } from 'react-native';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';
import { construireRapport } from '../domain/rapport';
import { depensesPrevues, type PeriodeVue } from '../domain/periode';
import { evaluerCapaciteATenir, formaterDate } from '../domain/diagnostic';
import { formatMontant } from '../utils/finance';
import { useAppStore } from '../store/useAppStore';
import FicheInfo from './FicheInfo';

const VUES: { cle: PeriodeVue; label: string }[] = [
  { cle: 'jour', label: "Aujourd'hui" },
  { cle: 'semaine', label: 'Cette semaine' },
  { cle: 'mois', label: 'Ce mois' },
];

export default function RapportPeriode({
  visible,
  onClose,
  vueInitiale = 'jour',periodeInitiale,
}: {
  visible: boolean;
  onClose: () => void;
  vueInitiale?: PeriodeVue;periodeInitiale?:{du:string;au:string};
}) {
  const store = useAppStore();
  const [ajustement,setAjustement]=useState<CibleAjustement>(),[paiement,setPaiement]=useState<string>();
  const [ecartsOuverts,setEcartsOuverts]=useState<'imprevus'|'economies-reelles'>();
  const resultat=useResultatsFinanciers();
  const [libre,setLibre]=useState(!!periodeInitiale),[du,setDu]=useState(periodeInitiale?.du||''),[au,setAu]=useState(periodeInitiale?.au||''),[composition,setComposition]=useState(false);
  const grand = estGrandEcran(useBreakpoint());
  const [vue, setVue] = useState<PeriodeVue>(vueInitiale);
  const [ligneActive, setLigneActive] = useState<ReturnType<typeof construireBilan>['lignes'][number] | null>(null);

  const bornes=bornesPeriode(vue,new Date());
  const rapport=construireBilan(store,libre&&dateValide(du)?du:jourISO(bornes.debut),libre&&dateValide(au)&&au>=du?au:jourISO(bornes.fin));

  const prevuReste = useMemo(
    () => depensesPrevues(store.charges, store.engagements, store.besoins, vue, new Date(), store.programmes),
    [store.charges, store.engagements, store.besoins, vue, store.programmes],
  );

  const capacite={statut:resultat.tenue.etat==='risque'?'rupture':resultat.tenue.etat==='couvert'?'couvert':'fragile',dateRisqueISO:resultat.tenue.dateRisqueISO,manque:resultat.tenue.manque,horizonISO:resultat.tenue.horizonISO};

  const ecartPositif = rapport.ecart > 0;

  // Montants semaine / mois / année pour la ligne interrogée (E)
  const montantsLigne = useMemo(() => {
    if (!ligneActive?.source) return null;
    const source=ligneActive.source;
    const somme = (valeur: PeriodeVue, reference = new Date()) =>
      depensesPrevues(store.charges, store.engagements, store.besoins, valeur, reference, store.programmes)
        .items.filter(item=>item.type===source.type&&(item.sourceId||item.chargeId)===source.id)
        .reduce((total, item) => total + item.montant, 0);

    let annee = 0;
    for (let mois = 0; mois < 12; mois++) {
      const reference = new Date();
      reference.setMonth(reference.getMonth() + mois);
      annee += somme('mois', reference);
    }

    return { semaine: somme('semaine'), mois: somme('mois'), annee };
  }, [ligneActive, store.charges, store.engagements, store.besoins, store.programmes]);

  // Replanification (F) : aligner la prévision sur le réel, avec consentement explicite
  const replanifier=()=>{if(ligneActive?.source)setAjustement(ligneActive.source);setLigneActive(null);};
  const couleurEcart =
    rapport.ecart === 0 ? Colors.positive : ecartPositif ? Colors.negative : Colors.positive;

  return (
    <><Modal visible={visible&&!ecartsOuverts&&!ajustement&&!paiement} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.fond} onPress={onClose} />
      <View style={grand ? s.centreur : s.ancrageBas} pointerEvents="box-none">
      <View style={[s.feuille, grand && s.feuilleCentre]}>
        <View style={s.poignee} />
        <View style={s.entete}>
          <Text style={s.titre}>Rapport de la période</Text>
          <TouchableOpacity onPress={onClose} style={s.fermer}>
            <Text style={s.fermerTexte}>✕</Text>
          </TouchableOpacity>
        </View>

        <View style={s.pastilles}>
          {VUES.map((option) => (
            <TouchableOpacity
              key={option.cle}
              onPress={() => {setVue(option.cle);setLibre(false);}}
              style={[s.pastille, vue === option.cle && s.pastilleActive]}
            >
              <Text style={[s.pastilleTexte, vue === option.cle && s.pastilleTexteActif]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity accessibilityRole="button" style={{minHeight:48,justifyContent:'center'}} onPress={()=>setLibre(!libre)}><Text style={s.sectionTitre}>Période personnalisée ›</Text></TouchableOpacity>
        {libre&&<View style={{gap:8}}><Text style={s.respectSous}>Du (AAAA-MM-JJ)</Text><TextInput accessibilityLabel="Début du rapport" value={du} onChangeText={setDu} style={{fontSize:16,color:Colors.ink,minHeight:44}}/><Text style={s.respectSous}>Au (AAAA-MM-JJ)</Text><TextInput accessibilityLabel="Fin du rapport" value={au} onChangeText={setAu} style={{fontSize:16,color:Colors.ink,minHeight:44}}/></View>}
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.md }}>
          <Text style={[s.titre,{paddingVertical:8}]}>{rapport.conclusion}</Text><Text style={s.respectSous}>{rapport.recommandation}</Text>
          <View style={s.carteRespect}>
            <Text style={s.respectLabel}>MONTANTS RÉALISÉS / PRÉVUS</Text>
            <Text
              style={[
                s.respectValeur,
                {
                  color:Colors.inkSoft,
                },
              ]}
            >
              {rapport.tauxRespect} %
            </Text>
            <Text style={s.respectSous}>
              Du {formaterDate(rapport.debutISO)} au {formaterDate(rapport.finISO)}
            </Text>
          </View>

          <View style={s.carte}>
            <Ligne label="Prévu" valeur={formatMontant(rapport.prevu)} />
            <Ligne label="Économies confirmées" valeur={formatMontant(rapport.economies)} /><Action secondaire label="Expliquer ces économies" onPress={()=>setEcartsOuverts('economies-reelles')}/>
            <Ligne label="Encore dû" valeur={formatMontant(rapport.reste)} /><Ligne label="Occurrences" valeur={String(rapport.echeances.length)}/>
            <Ligne label="Dont impayés" valeur={formatMontant(rapport.impayes)} />
            <TouchableOpacity accessibilityRole="button" style={{minHeight:48,justifyContent:'center'}} onPress={()=>setComposition(true)}><Text style={s.sectionTitre}>Détailler les échéances et agir ›</Text></TouchableOpacity>
            <Ligne label="Dépensé" valeur={formatMontant(rapport.reel)} />
            <Ligne
              label="Écart"
              valeur={`${rapport.ecart > 0 ? '+' : ''}${formatMontant(rapport.ecart)}`}
              couleur={couleurEcart}
              fort
            />
            <Ligne
              label="Imprévus"
              valeur={`${rapport.nbImprevus} · ${formatMontant(rapport.montantImprevus)}`}
              couleur={rapport.nbImprevus > 0 ? Colors.caution : Colors.inkSoft}
            />
          </View>

          <Action secondaire label="Expliquer les imprévus de cette période" onPress={()=>setEcartsOuverts('imprevus')}/>
          <View style={s.carte}>
            <Text style={s.sectionTitre}>CE QUI RESTE À VENIR</Text>
            <Ligne label="Encore prévu sur la période" valeur={formatMontant(rapport.reste)} />
            <Ligne
              label="Capacité à tenir"
              valeur={
                capacite.statut === 'rupture'
                  ? `risque le ${formaterDate(capacite.dateRisqueISO || '')}`
                  : capacite.statut === 'fragile'
                    ? 'marge fragile'
                    : 'vous tenez'
              }
              couleur={capacite.statut === 'rupture' ? Colors.negative : Colors.positive}
            />
            {capacite.manque > 0 ? (
              <Ligne label="Manque prévu" valeur={formatMontant(capacite.manque)} couleur={Colors.negative} />
            ) : null}
            <Ligne label="Horizon" valeur={formaterDate(capacite.horizonISO)} />
          </View>

          {rapport.lignes.length > 0 ? (
            <View style={s.carte}>
              <Text style={s.sectionTitre}>DÉTAIL PAR LIGNE</Text>
              {rapport.lignes.slice(0, 10).map((ligne, index) => (
                <TouchableOpacity
                  key={`${ligne.libelle}-${index}`}
                  style={s.ligne}
                  onPress={() => setLigneActive(ligne)}
                >
                  <Text style={s.ligneLibelle} numberOfLines={1}>
                    {ligne.libelle}
                  </Text>
                  <Text style={s.lignePrevu}>{ligne.prevu > 0 ? formatMontant(ligne.prevu) : '—'}</Text>
                  <Text
                    style={[
                      s.ligneReel,
                      {
                        color:
                          ligne.reel > ligne.prevu
                            ? Colors.negative
                            : ligne.reel < ligne.prevu
                              ? Colors.caution
                              : Colors.positive,
                      },
                    ]}
                  >
                    {ligne.reel > 0 ? formatMontant(ligne.reel) : '—'}
                  </Text>
                </TouchableOpacity>
              ))}
              <View style={s.enteteColonnes}>
                <Text style={s.enteteColonne}>PRÉVU</Text>
                <Text style={s.enteteColonne}>RÉEL</Text>
              </View>
            </View>
          ) : null}
        </ScrollView>

        <BilanEcheances visible={composition} onClose={()=>setComposition(false)} echeances={rapport.echeances}/>
        <FicheInfo
          visible={ligneActive !== null&&!paiement&&!ajustement}
          onClose={() => setLigneActive(null)}
          titre={ligneActive?.libelle || ''}
          valeur={formatMontant(ligneActive?.reel || 0)} unite=""
          explication="Ce que vous avez réellement dépensé pour cette ligne, comparé à ce qui était prévu."
          details={
            montantsLigne
              ? [
                  { label: 'Prévu sur la période', valeur: formatMontant(ligneActive?.prevu || 0) },
                  { label: 'Réel sur la période', valeur: formatMontant(ligneActive?.reel || 0), couleur: (ligneActive?.reel || 0) > (ligneActive?.prevu || 0) ? Colors.negative : Colors.positive },
                  { label: 'Cette semaine', valeur: formatMontant(montantsLigne.semaine) },
                  { label: 'Ce mois', valeur: formatMontant(montantsLigne.mois) },
                  { label: 'Sur l’année', valeur: formatMontant(montantsLigne.annee) },
                ]
              : undefined
          }
          contenuApres={<View style={{gap:8}}>{ligneActive?.validationIds?.map(id=><Action key={id} secondaire label="Consulter le paiement source" onPress={()=>setPaiement(id)}/>)}</View>}
          actions={
            ligneActive?.source && ligneActive.reel > 0 && ligneActive.reel !== ligneActive.prevu
              ? [
                  {
                    label:'Ajuster les prévisions de ce poste',
                    onPress: replanifier,
                    principale: true,
                  },
                ]
              : undefined
          }
        />
      </View>
      </View>
    </Modal>{ecartsOuverts?<EspaceExplication initial={ecartsOuverts} periodeEcarts={{debutISO:rapport.debutISO,finISO:rapport.finISO}} onClose={()=>setEcartsOuverts(undefined)}/>:null}{ajustement?<EspaceExplication mode="plan" cible={ajustement} onClose={()=>setAjustement(undefined)}/>:null}{paiement?<FichePaiement id={paiement} onClose={()=>setPaiement(undefined)}/>:null}</>
  );
}

function Ligne({
  label,
  valeur,
  couleur,
  fort,
}: {
  label: string;
  valeur: string;
  couleur?: string;
  fort?: boolean;
}) {
  return (
    <View style={s.ligneSimple}>
      <Text style={[s.ligneSimpleLabel, fort && { fontWeight: Weight.heavy, color: Colors.ink }]}>
        {label}
      </Text>
      <Text style={[s.ligneSimpleValeur, couleur ? { color: couleur } : null]}>{valeur}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  fond: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(11,18,32,0.45)' },
  ancrageBas: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  centreur: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  feuilleCentre: {
    position: 'relative',
    left: undefined,
    right: undefined,
    bottom: undefined,
    width: 620,
    maxWidth: '100%',
    borderRadius: Radius.xl,
    paddingBottom: Spacing.lg,
  },
  feuille: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '88%',
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.lg,
    paddingBottom: 24,
    gap: 10,
    ...Shadow.card,
  },
  poignee: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gray200,
    marginBottom: 4,
  },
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

  pastilles: { flexDirection: 'row', gap: 6 },
  pastille: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  pastilleActive: { backgroundColor: Colors.darkSoft, borderColor: Colors.ink },
  pastilleTexte: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkSoft },
  pastilleTexteActif: { color: Colors.white },

  carteRespect: {
    backgroundColor: Colors.canvas,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  respectLabel: { fontSize: 12, letterSpacing: 1.2, fontWeight: Weight.heavy, color: Colors.inkMuted },
  respectValeur: { fontSize: 34, fontWeight: '600', letterSpacing: -1 },
  respectSous: { fontSize: 12, color: Colors.inkMuted },

  carte: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
    gap: 6,
  },
  sectionTitre: { fontSize: 12, letterSpacing: 1.2, fontWeight: Weight.heavy, color: Colors.inkMuted },

  ligneSimple: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  ligneSimpleLabel: { fontSize: Typography.sm, color: Colors.inkSoft },
  ligneSimpleValeur: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.ink },

  ligne: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  ligneLibelle: { flex: 1, fontSize: 13, color: Colors.ink },
  lignePrevu: { width: 74, textAlign: 'right', fontSize: 12, color: Colors.inkMuted },
  ligneReel: { width: 74, textAlign: 'right', fontSize: 12, fontWeight: Weight.strong },
  enteteColonnes: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 2 },
  enteteColonne: { width: 74, textAlign: 'right', fontSize: 12, letterSpacing: 1, color: Colors.inkMuted },
});
