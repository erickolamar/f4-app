import FocusEssentiel from './FocusEssentiel';
import {useWindowDimensions,Platform} from 'react-native';
import {donneesDiagnostic,projectionCommune} from '../domain/resultats';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import SyntheseResultats from './SyntheseResultats';
import {useProgrammesNavigation} from '../programmes/navigation';
import {diagnosticProgramme} from '../programmes/projection';
import Modal from '../jyo/FinancialModal';
import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Pressable, TextInput, Alert,
} from 'react-native';
import { useAppStore } from '../store/useAppStore';
import { Colors, Spacing, Typography, Radius } from '../constants/theme';
import { formatMontant } from '../utils/finance';
import { construireDiagnostic, evaluerCapaciteATenir, formaterDate } from '../domain/diagnostic';
import RapprochementSolde from './RapprochementSolde';
import FicheInfo from './FicheInfo';
import PrevuPeriode from './PrevuPeriode';
import ImpayesSheet from './ImpayesSheet';
import { echeancesEchues } from '../domain/impayes';
import { depensesPrevues } from '../domain/periode';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { Icone } from './Icone';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const WHITE = '#FFFFFF';
const BLACK = '#000000';
const DARK = '#1A1A1A';
const GRAY_100 = '#F5F5F5';
const GRAY_200 = '#E5E5E5';
const GRAY_300 = '#D4D4D4';
const GRAY_400 = '#A3A3A3';
const GRAY_500 = '#737373';
const GRAY_600 = '#525252';
const GRAY_700 = '#404040';
const GRAY_800 = '#262626';
const GRAY_900 = '#171717';

const GREEN = '#22C55E';
const GREEN_DIM = '#16A34A';
const ORANGE = '#F97316';
const RED = '#EF4444';

interface Props {
  onGoConsultation: () => void;
  onGoAnalyse: () => void;
  onGoDeclaration: () => void;
  onGoAjustement: () => void;
  onGoSuivi: () => void;
  onRefaireParcours?: () => void;
  onGoReglages?: () => void;
}

// ── Ajustement manuel du solde ────────────────────────────
function AjustementSoldeModal({
  visible, soldeActuel, onClose, onConfirm,
}: {
  visible: boolean;
  soldeActuel: number;
  onClose: () => void;
  onConfirm: (nouveauSolde: number, motif: string) => void;
}) {
  const [valeur, setValeur] = useState('');
  const [motif, setMotif] = useState('');

  const diff = parseFloat(valeur) - soldeActuel;
  const isPositif = diff > 0;

  const confirmer = () => {
    const n = parseFloat(valeur);
    if (isNaN(n) || n < 0) return Alert.alert('Valeur invalide', 'Entrez un montant positif.');
    onConfirm(n, motif.trim() || (isPositif ? 'Entrée à justifier' : 'Dépense non justifiée'));
    setValeur('');
    setMotif('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={m.overlay} onPress={onClose} />
      <View style={m.sheet}>
        <View style={m.handle} />
        <Text style={m.title}>Ajuster le solde</Text>
        <Text style={m.sub}>Solde actuel : {formatMontant(soldeActuel)}</Text>

        <Text style={m.label}>Nouveau solde réel (FCFA)</Text>
        <TextInput
          value={valeur}
          onChangeText={setValeur}
          keyboardType="numeric"
          placeholder="Ex: 150000"
          placeholderTextColor={GRAY_400}
          style={m.input}
          autoFocus
        />

        {valeur !== '' && !isNaN(parseFloat(valeur)) && (
          <View style={[m.diffBox, { backgroundColor: isPositif ? Colors.card : Colors.card }]}>
            <Text style={[m.diffText, { color: isPositif ? Colors.positive : Colors.negative }]}>
              {isPositif ? '↑ Entrée à justifier' : '↓ Dépense non justifiée'} :{' '}
              {formatMontant(Math.abs(diff))}
            </Text>
          </View>
        )}

        <Text style={m.label}>Motif (optionnel)</Text>
        <TextInput
          value={motif}
          onChangeText={setMotif}
          placeholder="Ex: Virement reçu, oubli de dépense…"
          placeholderTextColor={GRAY_400}
          style={m.input}
        />

        <TouchableOpacity onPress={confirmer} style={m.btn}>
          <Text style={m.btnText}>Valider l'ajustement</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

// ── Mini bar chart d'évolution (sparkline) ────────────────
function SparkBars({ values }: { values: number[] }) {
  const max = Math.max(...values.map(Math.abs), 1);
  return (
    <View style={spark.row} accessibilityLabel="Solde projeté sur 60 jours">
      {values.map((v, i) => (
        <View key={i} style={spark.barWrap}>
          <View style={[spark.bar, { height: Math.max(v === 0 ? 1 : 4, (Math.abs(v) / max) * 32), backgroundColor: v < 0 ? Colors.negative : Colors.positive, opacity: i === values.length - 1 ? 1 : 0.55 }]} />
        </View>
      ))}
    </View>
  );
}

// ── Flux bar (entrées vs sorties) ─────────────────────────
function FluxBar({ entrees, sorties }: { entrees: number; sorties: number }) {
  const total = entrees + sorties;
  if (total === 0) return null;
  const pctEntrees = entrees / total;
  return (
    <View style={flux.barWrap}>
      <View style={[flux.segGreen, { flex: pctEntrees }]} />
      <View style={[flux.segRed, { flex: 1 - pctEntrees }]} />
    </View>
  );
}

export default function HomeScreen({ onGoConsultation, onGoDeclaration, onGoAjustement, onGoAnalyse, onGoSuivi, onRefaireParcours, onGoReglages }: Props) {
  const store = useAppStore();
  const {width}=useWindowDimensions();
  const navProgrammes=useProgrammesNavigation();
  const mini=store.contexteMini,dm=store.diagnosticMini;
  const resultats=useResultatsFinanciers();
  const [showAjustement, setShowAjustement] = useState(false);
  const [ficheSolde, setFicheSolde] = useState(false);
  const [ficheISF, setFicheISF] = useState(false);
  const [ficheProjection, setFicheProjection] = useState(false);
  const bp = useBreakpoint();
  const ordi = bp === 'ordi';
  const [impayesOuvert, setImpayesOuvert] = useState(false);

  if(Platform.OS!=='web'||width<=480)return <FocusEssentiel resultats={resultats} onGoConsultation={onGoConsultation} onGoDeclaration={onGoDeclaration} onGoAjustement={onGoAjustement} onGoAnalyse={onGoAnalyse} onGoSuivi={onGoSuivi} onRefaireParcours={onRefaireParcours}/>;

  // Calculs principaux — délégués au moteur unique
  const maintenant = new Date();
  const debutMois = new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
  const finMois = new Date(maintenant.getFullYear(), maintenant.getMonth() + 1, 0);
  const diagnosticMois = resultats.diagnostic;

  const totalEntrees = diagnosticMois.totalEntrees;
  const totalCharges = diagnosticMois.totalSorties;
  const totalSorties =
    diagnosticMois.totalSorties + diagnosticMois.totalPlacements + diagnosticMois.totalEpargne;

  // Capacité à tenir : horizon = prochain revenu sûr (spec F04/F05)
  const capacite={statut:resultats.tenue.etat==='risque'?'rupture':resultats.tenue.etat==='couvert'?'couvert':'fragile',dateRisqueISO:resultats.tenue.dateRisqueISO,manque:resultats.tenue.manque,soldeMin:resultats.tenue.soldeMinimum,horizonISO:resultats.tenue.horizonISO,horizonSource:resultats.tenue.revenuConnu?'revenu':'projection'};

  // Échéances passées sans règlement
  const impayes = mini?[]:echeancesEchues(store.charges, store.validations, store.impayesIgnores, new Date(), 30, store.programmes);

  // Aperçu compact : total prévu aujourd'hui (la liste complète est dans Plan).
  const isoJour=format(new Date(),'yyyy-MM-dd'),projectionJour=donneesDiagnostic(store,isoJour,isoJour);
  const totalJour = (store.previsionsMini?.('jour',new Date())??depensesPrevues(projectionJour.charges, projectionJour.engagements, projectionJour.besoins, 'jour', new Date(), store.programmes
  )).total;

  // Projection à 60 jours pour la fiche du solde (courbe du futur)
  const courbeSolde = (() => {
    const debut = new Date();
    debut.setHours(0, 0, 0, 0);
    const fin = new Date(debut);
    fin.setDate(fin.getDate() + 60);
    const projection = dm||projectionCommune(store,
      {
        charges: store.charges,
        entrees: store.entrees,
        engagements: store.engagements,
        besoins: store.besoins,
        investissements: store.investissements,
        epargnesRegulieres: store.epargnesRegulieres,
        soldeInitial: store.soldeActuel,
       programmes: store.programmes },
      debut,
      fin,
    );
    return projection.serie
      .filter((_, index) => index % 3 === 0)
      .map((jourProjete) => ({ iso: jourProjete.iso.slice(5), valeur: jourProjete.solde }));
  })();

  // ISF = marge conservée sur le mois en cours
  const isf = diagnosticMois.isf;
  const isfColor = isf >= 20 ? GREEN : isf >= 5 ? ORANGE : RED;
  const isfLabel = isf >= 20 ? 'Bon' : isf >= 5 ? 'Attention' : 'Critique';

  // Projection : jours de solde restants au rythme du mois
  const depenseJournaliere = diagnosticMois.nbJours > 0 ? totalSorties / diagnosticMois.nbJours : 0;
  const joursRestants = depenseJournaliere > 0
    ? Math.floor(store.soldeActuel / depenseJournaliere)
    : 999;
  const dateRupture = new Date();
  dateRupture.setDate(dateRupture.getDate() + joursRestants);

  const projectionMois = dm?(dm.budgetMini||0)-(dm.depensesMini||0):totalEntrees-totalSorties;
  // État de présentation uniquement ; le moteur reste inchangé.
  const aDesDonnees = [store.charges, store.entrees, store.engagements, store.besoins,
    store.investissements, store.epargnesRegulieres, store.programmes].some(items => Array.isArray(items) ? items.length > 0 : items.items.length > 0);


  // Même projection réelle que la fiche du solde : aucune série décorative.
  const sparkValues = courbeSolde.filter((_, index) => index % 3 === 0).map(point => point.valeur);

  const handleAjustement = (nouveauSolde: number, motif: string) => {
    // §2 de la spec : la différence devient une dépense non justifiée
    // ou une entrée à justifier, tracée dans le journal et les ajustements.
    store.ajusterSolde(nouveauSolde, motif);
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.card }}>
      <ScrollView contentContainerStyle={ux.contenu} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={ux.soldeCarte} onPress={() => setFicheSolde(true)}
          accessibilityRole="button" accessibilityLabel="Consulter le solde disponible" activeOpacity={0.88}>
          <View style={ux.ligne}><Text style={ux.meta}>Solde disponible</Text><Icone nom="fleche" taille={18} couleur={Colors.inkSoft} /></View>
          <Text style={ux.solde} adjustsFontSizeToFit numberOfLines={1}>
            {store.soldeActuel.toLocaleString('fr-FR', { maximumFractionDigits: 0 })}<Text style={ux.devise}> FCFA</Text>
          </Text>
          {aDesDonnees ? <View style={ux.capacite}>
            <View style={{ flex: 1 }}>
              <Text style={[ux.resultat, { color: capacite.statut === 'rupture' ? Colors.negative : capacite.statut === 'fragile' ? Colors.caution : Colors.positive }]}>
                {resultats.tenue.conclusion}
              </Text>
              <Text style={ux.meta}>{capacite.statut === 'rupture' ? 'Manque prévu : ' + formatMontant(capacite.manque) : 'Solde minimum : ' + formatMontant(capacite.soldeMin)}</Text>
              <Text style={ux.meta}>Jusqu'au {formaterDate(capacite.horizonISO)} · {mini?'fin du projet':capacite.horizonSource === 'revenu' ? 'prochain revenu sûr' : 'horizon explicite de 92 jours'}</Text>
            </View>
            <SparkBars values={sparkValues} />
          </View> : <Text style={ux.meta}>Déclarez vos revenus et dépenses pour évaluer votre capacité.</Text>}
        </TouchableOpacity>
        <View style={{paddingHorizontal:16}}><SyntheseResultats resultats={resultats} onAjuster={resultats.tenue.etat==='risque'?onGoAjustement:undefined}/></View>
        <View style={[ux.corps, ordi && ux.colonnes]}>
          <View style={[ux.guide, ordi && { flex: 1 }]} nativeID="f4-focus-guide">
            <Text style={ux.titre}>Dessiner votre avenir</Text>
            <Text style={ux.sousTitre}>Un cap clair, une étape à la fois.</Text>
            {([
              { numero: '1', titre: 'Déclarer', detail: 'Revenus, dépenses et engagements', action: onGoDeclaration },
              { numero: '2', titre: 'Comprendre', detail: 'Vos prévisions et votre capacité', action: onGoAnalyse },
              { numero: '3', titre: 'Ajuster', detail: 'Vos résultats et les actions à mener', action: onGoAjustement },
            ]).map(etape => <TouchableOpacity key={etape.numero} style={ux.etape} onPress={etape.action}
              accessibilityRole="button" accessibilityLabel={etape.titre} activeOpacity={0.8}>
              <View style={ux.numero}><Text style={ux.numeroTexte}>{etape.numero}</Text></View>
              <View style={{ flex: 1 }}><Text style={ux.etapeTitre}>{etape.titre}</Text><Text style={ux.meta}>{etape.detail}</Text></View>
              <Icone nom="fleche" taille={18} couleur={Colors.inkMuted} />
            </TouchableOpacity>)}
            {onRefaireParcours ? <TouchableOpacity style={ux.principal} onPress={onRefaireParcours} accessibilityRole="button">
              <Text style={ux.principalTexte}>Faire mon diagnostic</Text><Icone nom="fleche" taille={19} couleur={Colors.canvas} />
            </TouchableOpacity> : null}
          </View>
          <View style={[ux.quotidien, ordi && { flex: 1 }]}>
            <Text style={ux.section}>{mini?'Mon projet':'Mon quotidien'}</Text>
            {store.programmes.items.length>0&&<TouchableOpacity accessibilityRole="button" accessibilityLabel="Ouvrir mes programmes" onPress={()=>navProgrammes.ouvrir()} style={ux.plan}><View style={{flex:1}}><Text style={ux.etapeTitre}>Mes programmes</Text><Text style={ux.meta}>{store.programmes.items.filter(p=>p.statut!=='termine').length} en cours · {store.programmes.items.filter(p=>p.statut!=='termine'&&diagnosticProgramme(store.programmes,p,store.soldeActuel, undefined, store).dateRisque).length} à surveiller</Text></View><Text style={ux.lien}>Ouvrir ›</Text></TouchableOpacity>}
            <TouchableOpacity style={ux.plan} onPress={onGoConsultation} accessibilityRole="button" activeOpacity={0.85}>
              <View style={{ flex: 1 }}><Text style={ux.meta}>À payer aujourd’hui</Text><Text style={ux.valeur}>{formatMontant(totalJour)}</Text></View>
              <Text style={ux.lien}>Ouvrir le plan ›</Text>
            </TouchableOpacity>
            {impayes.length > 0 ? <TouchableOpacity style={s.impayesCarte} onPress={() => setImpayesOuvert(true)} accessibilityRole="button">
              <View style={{ flex: 1 }}><Text style={s.impayesTitre}>{impayes.length} échéance{impayes.length > 1 ? 's' : ''} non réglée{impayes.length > 1 ? 's' : ''}</Text>
              <Text style={s.impayesSous}>{formatMontant(impayes.reduce((somme, item) => somme + item.montant, 0))}</Text></View>
              <Text style={s.impayesAction}>Traiter ›</Text>
            </TouchableOpacity> : null}
            <View style={ux.indicateurs}>
              <TouchableOpacity style={ux.indicateur} onPress={() => setFicheISF(true)} accessibilityRole="button" accessibilityLabel="Consulter l'indice de sécurité financière">
                <Text style={ux.meta}>Sécurité financière</Text><Text style={[ux.valeur, { color: aDesDonnees ? isfColor : Colors.inkSoft }]}>{diagnosticMois.isfCalculable===false?'À financer':isf.toFixed(1)+' %'}</Text>
                <Text style={ux.meta}>{aDesDonnees ? isfLabel : 'À compléter'} · ISF</Text>
              </TouchableOpacity>
              <TouchableOpacity style={ux.indicateur} onPress={() => setFicheProjection(true)} accessibilityRole="button" accessibilityLabel={mini?'Consulter l’enveloppe du projet':'Consulter le flux prévu sur l’horizon'}>
                <Text style={ux.meta}>{mini?'Reste de l’enveloppe':'Flux de l’horizon'}</Text><Text style={[ux.valeur, { color: aDesDonnees ? projectionMois >= 0 ? Colors.positive : Colors.negative : Colors.inkSoft }]}>{projectionMois > 0 ? '+' : ''}{projectionMois.toLocaleString('fr-FR')}</Text>
                <Text style={ux.meta}>FCFA · {aDesDonnees ? 'prévision' : 'À compléter'}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={ux.secondaire} onPress={()=>mini?onGoSuivi():setShowAjustement(true)} accessibilityRole="button">
              <Icone nom="modifier" taille={19} couleur={Colors.inkSoft} /><Text style={ux.secondaireTexte}>{mini?'Enregistrer une opération':'Ajuster le solde manuellement'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <FicheInfo
        visible={ficheISF}
        onClose={() => setFicheISF(false)}
        titre="Indice de sécurité financière"
        valeur={diagnosticMois.isfCalculable===false?'Non calculable':isf.toFixed(1)}
        unite="%"
        explication={mini?'Part des ressources du projet restant après les dépenses prévues. Les ressources comprennent le solde disponible et les entrées certaines attendues.':'Part de vos revenus qui reste après toutes vos sorties (dépenses, épargne, placements). Sous 20 %, un imprévu passe mal.'}
        details={[
          { label: mini?'Ressources du projet':'Entrées de la période', valeur: formatMontant(dm?.ressourcesMini??totalEntrees) },
          { label: 'Sorties de la période', valeur: formatMontant(totalSorties), couleur: '#C2334D' },
          { label: 'Épargne constituée', valeur: formatMontant(diagnosticMois.totalEpargne) },
          { label: 'Placements', valeur: formatMontant(diagnosticMois.totalPlacements) },
          { label: 'Appréciation', valeur: aDesDonnees ? isfLabel : 'À compléter', couleur: aDesDonnees ? isfColor : Colors.inkSoft },
        ]}
      />

      <FicheInfo
        visible={ficheProjection}
        onClose={() => setFicheProjection(false)}
        titre={mini?'Enveloppe du projet':'Flux prévu sur l’horizon'}
        valeur={projectionMois.toLocaleString('fr-FR')}
        explication={mini?'Différence entre l’enveloppe fixée et les dépenses réellement enregistrées. La disponibilité de l’argent est évaluée séparément.':'Différence entre ce que vous encaisserez et ce que vous dépenserez sur l’horizon choisi, selon votre plan actuel.'}
        details={[
          { label: mini?'Enveloppe fixée':'Entrées prévues', valeur: formatMontant(dm?.budgetMini??totalEntrees), couleur: '#12805C' },
          { label: mini?'Dépenses réalisées':'Sorties prévues', valeur: formatMontant(dm?.depensesMini??totalSorties), couleur: '#C2334D' },
          { label: 'Minimum jusqu’au '+formaterDate(capacite.horizonISO), valeur: formatMontant(capacite.soldeMin) },
        ]}
      />

      <FicheInfo
        visible={ficheSolde}
        onClose={() => setFicheSolde(false)}
        titre="Solde disponible"
        valeur={store.soldeActuel.toLocaleString('fr-FR')}
        explication="C'est l'argent réellement disponible aujourd'hui. Il ne dit pas si vous tiendrez : c'est la projection qui répond à cette question."
        courbe={courbeSolde}
        courbeTitre={mini?'Projection jusqu’à la fin du projet':'Projection du solde sur 60 jours'}
        details={[
          {
            label: 'Solde minimum projeté',
            valeur: formatMontant(capacite.soldeMin),
            couleur: capacite.soldeMin < 0 ? '#C2334D' : '#12805C',
          },
          { label: 'Horizon de tenue', valeur: formaterDate(capacite.horizonISO) },
          { label: 'Indice de sécurité', valeur: `${isf.toFixed(1)} %` },
        ]}
        actions={[
          { label: mini?'Enregistrer une opération':'Mettre à jour mon solde', onPress: () => {if(mini){setFicheSolde(false);onGoSuivi();}else setShowAjustement(true);}, principale: true },
        ]}
      />

      <ImpayesSheet visible={impayesOuvert} onClose={() => setImpayesOuvert(false)} />

      <RapprochementSolde visible={showAjustement} onClose={() => setShowAjustement(false)} />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────
const s = StyleSheet.create({
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerSub: {
    fontSize: 12,
    color: Colors.inkSoft,
    letterSpacing: 1.5,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: Typography['2xl'],
    fontWeight: '600',
    color: Colors.ink,
    marginTop: 2,
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: Colors.ink,
    fontSize: Typography.sm,
    fontWeight: '600',
  },

  // Carte Solde
  soldeCard: {
    backgroundColor: Colors.darkSoft,
    marginHorizontal: Spacing.md,
    borderRadius: 20,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  soldeCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  soldeLabel: {
    fontSize: 12,
    color: Colors.inkSoft,
    letterSpacing: 1.5,
    fontWeight: '600',
  },
  gainBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  gainText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  solde: {
    fontSize: 36,
    fontWeight: '600',
    color: Colors.white,
    letterSpacing: -1,
    marginBottom: 16,
  },
  soldeCur: {
    fontSize: Typography.sm,
    fontWeight: '600',
    color: Colors.inkSoft,
  },
  porteeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  porteeLabel: {
    fontSize: 12,
    color: Colors.inkSoft,
    letterSpacing: 1.5,
    fontWeight: '600',
  },
  porteeJours: {
    fontSize: Typography.xl,
    fontWeight: '600',
    color: Colors.positive,
    marginTop: 2,
  },
  capaciteStatut: { fontSize: Typography.lg, fontWeight: '600', marginTop: 2 },
  capaciteDetail: { fontSize: Typography.xs, color: Colors.white, marginTop: 1 },
  porteeDate: {
    fontSize: Typography.xs,
    color: Colors.inkSoft,
    marginBottom: 2,
  },
  porteeAlert: {
    fontSize: 12,
    color: Colors.inkSoft,
    marginTop: 6,
    lineHeight: 18,
  },

  // KPI Row
  kpiRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  kpiCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  kpiDot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  kpiCardSub: {
    fontSize: 12,
    color: Colors.inkSoft,
    fontWeight: '600',
  },
  kpiCardVal: {
    fontSize: Typography.xl,
    fontWeight: '600',
    letterSpacing: -0.5,
  },
  kpiCardLabel: {
    fontSize: 12,
    color: Colors.inkSoft,
    marginTop: 2,
  },

  // Section
  section: {
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkSoft,
    letterSpacing: 1.2,
  },
  sectionLink: {
    fontSize: Typography.xs,
    color: Colors.ink,
    fontWeight: '600',
  },

  // Flux
  fluxCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  fluxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  fluxItem: {
    flex: 1,
  },
  fluxSep: {
    width: 1,
    height: 40,
    backgroundColor: Colors.card,
    marginHorizontal: Spacing.md,
  },
  fluxDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  fluxItemLabel: {
    fontSize: Typography.xs,
    color: Colors.inkSoft,
    fontWeight: '600',
  },
  fluxItemVal: {
    fontSize: Typography.base,
    fontWeight: '600',
    color: Colors.ink,
  },

  // Ajuster btn
  grille: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', paddingHorizontal: 2 },
  colonne: { flex: 1, minWidth: 0 },
  prevuCompact: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.hairline,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  prevuCompactTitre: { fontSize: 12, letterSpacing: 1.1, fontWeight: '600', color: Colors.inkMuted },
  prevuCompactValeur: { fontSize: Typography.lg, fontWeight: '600', color: Colors.ink, marginTop: 1 },
  prevuCompactLien: { fontSize: 12, fontWeight: '600', color: Colors.accent },
  impayesCarte: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    backgroundColor: Colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.cautionSoft,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  impayesTitre: { fontSize: Typography.sm, fontWeight: '600', color: Colors.caution },
  impayesSous: { fontSize: 12, color: Colors.caution, marginTop: 1 },
  impayesAction: { fontSize: 12.5, fontWeight: '600', color: Colors.caution },

  ajustBtn: {    marginHorizontal: Spacing.md,
    marginTop: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.hairline,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.card,
  },
  ajustBtnText: {
    fontSize: Typography.sm,
    color: Colors.inkSoft,
    fontWeight: '600',
  },

  parcoursBtn: {
    marginHorizontal: Spacing.md,
    marginTop: 8,
    marginBottom: 24,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  parcoursBtnText: {
    fontSize: Typography.sm,
    color: Colors.blue,
    fontWeight: '600',
  },
});

const spark = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 36,
  },
  barWrap: {
    justifyContent: 'flex-end',
    height: 36,
  },
  bar: {
    width: 5,
    backgroundColor: Colors.positiveSoft,
    borderRadius: 3,
  },
});

const flux = StyleSheet.create({
  barWrap: {
    flexDirection: 'row',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    gap: 2,
  },
  segGreen: {
    backgroundColor: Colors.positiveSoft,
    borderRadius: 3,
  },
  segRed: {
    backgroundColor: Colors.negativeSoft,
    borderRadius: 3,
  },
});

const m = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: Spacing.lg, paddingBottom: 40,
  },
  handle: { width: 40, height: 4, backgroundColor: Colors.card, borderRadius: 2, alignSelf: 'center', marginBottom: Spacing.md },
  title: { fontSize: Typography.xl, fontWeight: '600', color: Colors.ink, marginBottom: 4 },
  sub: { fontSize: Typography.sm, color: Colors.inkSoft, marginBottom: Spacing.md },
  label: { fontSize: Typography.sm, fontWeight: '600', color: Colors.ink, marginBottom: 6, marginTop: Spacing.sm },
  input: {
    backgroundColor: Colors.card, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: 12,
    fontSize: Typography.base, color: Colors.ink,
  },
  diffBox: { borderRadius: Radius.md, padding: 10, marginTop: 8 },
  diffText: { fontSize: Typography.sm, fontWeight: '600' },
  btn: {
    backgroundColor: Colors.darkSoft, borderRadius: Radius.md,
    paddingVertical: 16, alignItems: 'center', marginTop: Spacing.lg,
  },
  btnText: { color: Colors.white, fontSize: Typography.base, fontWeight: '600' },
});
// Direction Accompagné : présentation seule, fenêtres F4 conservées.
const ux = StyleSheet.create({
  contenu: { padding: 16, paddingBottom: 28, gap: 24 },
  soldeCarte: { padding: 18, backgroundColor: Colors.darkSoft, borderRadius: 20, gap: 7 },
  ligne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  meta: { fontSize: 13, lineHeight: 19, color: Colors.inkSoft, fontWeight: '400' },
  solde: { fontSize: 34, lineHeight: 43, fontWeight: '600', color: Colors.ink, letterSpacing: -1 },
  devise: { fontSize: 14, fontWeight: '400', letterSpacing: 0, color: Colors.inkSoft },
  capacite: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  resultat: { fontSize: 16, fontWeight: '500', marginBottom: 4 },
  corps: { gap: 24 }, colonnes: { flexDirection: 'row', gap: 32 },
  guide: { minWidth: 0 }, quotidien: { minWidth: 0, gap: 14 },
  titre: { fontSize: 24, lineHeight: 31, fontWeight: '600', color: Colors.ink, letterSpacing: -0.5 },
  sousTitre: { fontSize: 15, lineHeight: 22, color: Colors.inkSoft, marginTop: 4, marginBottom: 14 },
  etape: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 65, paddingVertical: 9 },
  numero: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: Colors.accentSoft },
  numeroTexte: { fontSize: 15, fontWeight: '500', color: Colors.accent },
  etapeTitre: { fontSize: 16, lineHeight: 24, fontWeight: '500', color: Colors.ink },
  principal: { marginTop: 14, minHeight: 50, borderRadius: 14, backgroundColor: Colors.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 12 },
  principalTexte: { fontSize: 16, fontWeight: '600', color: Colors.canvas },
  section: { fontSize: 18, fontWeight: '600', color: Colors.ink },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 74, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  valeur: { fontSize: 22, fontWeight: '600', lineHeight: 30, color: Colors.ink },
  lien: { fontSize: 13, fontWeight: '500', color: Colors.accent },
  indicateurs: { flexDirection: 'row', gap: 16 }, indicateur: { flex: 1, minHeight: 96, gap: 3, paddingVertical: 6 },
  secondaire: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  secondaireTexte: { color: Colors.inkSoft, fontSize: 14, flexShrink: 1 },
});
