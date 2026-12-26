import {ListePoste,useListeSaisie} from './ListePoste';
import {AccesListe} from './ListeDepenses';
import ValidationBesoins from './ValidationBesoins';
import BesoinsPayes from './BesoinsPayes';
import {attendGroupe} from '../domain/validationGroupe';
import type {TypePoste} from '../domain/listesPostes';
import TextInputIntelligent from './TextInputIntelligent';
import ZoneSaisie from './ZoneSaisie';
import DepensesHabituelles from './depenses/DepensesHabituelles';
import RubriqueSommes from './depenses/RubriqueSommes';
import RubriqueRythmes from './depenses/RubriqueRythmes';
import ApercuRangement from './depenses/ApercuRangement';
import {classerPhrase,enregistrerClassement,type ChoixRangement} from '../domain/rangement';
import RegleSuiviEcheance from './RegleSuiviEcheance';
import RecevoirRetourCotisation from './RecevoirRetourCotisation';
import BudgetParametres from './BudgetParametres';
import {verifierParametrageBudget} from '../domain/budgetsFinanciers';
import {verifierBudget,etatBudget,type ChargeBudget} from '../domain/budgets';
import {Keyboard} from 'react-native';
import {libelleRegleMensuelle} from '../domain/charges';
import {formaterDate} from '../domain/diagnostic';
import {useRacineF4} from '../store/useAppStore';
import MontantAnime from './MontantAnime';
import {appliquerTransfertEpargne,disponiblePourEpargne,versementsEpargnePrevus,type OptionsTransfertEpargne} from '../domain/transfertsEpargne';
import {epargneDisponible} from '../domain/ressourcesCorrection';
import {empreinteAjustement} from '../domain/ajustements';
import {calculerResultats} from '../domain/resultats';
import {resoudreHorizon} from '../domain/horizon';
import {TouchableDepense} from './ActionsDepense';
import FeuilleGuidee from './FeuilleGuidee';
import {ActionCorrection,mc} from './ModaleCorrection';
import {EpargneRegleForm} from '../screens/ParcoursScreen';
import {Action,Champ,Choix,Message,u} from '../programmes/ui';
import DateProgramme from '../programmes/DateProgramme';
import CompteSelecteur from './CompteSelecteur';
import DateFinIntelligente from './DateFinIntelligente';
import RegleMensuelle from './RegleMensuelle';
import {engagementsActifs,besoinsActifs,restesDusConsultation} from '../domain/consultationActualisee';
import ReglesChargeGuidees from './ReglesChargeGuidees';
import {useWindowDimensions} from 'react-native';
import {expenseList,ExpenseSurface} from '../shared/ExpenseList';
import EspaceExplication from './EspaceExplication';
import type {CibleAjustement} from '../domain/exploration';
import RestesEngagements,{restesPaiements} from './RestesEngagements';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import FicheInfo from './FicheInfo';
import {LienFiche} from './NavigationFiche';
import EntreesReelles from './EntreesReelles';
import {useProgrammesNavigation} from '../programmes/navigation';
import {programmePourSource,jourISO,dateLocale} from '../programmes/finance';
import Modal from '../jyo/FinancialModal';
import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Alert, TextInput, Pressable, KeyboardAvoidingView, Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  useAppStore, Charge, Engagement, Besoin, EntreeFinanciere,
  Echeance, TrancheHebdo, PeriodeException, PeriodeExclusion,
  Investissement, TypeInvestissement,
  getMontantChargePourDate, chargeEstApplicableLeJour, calculerTotalMensuelCharge, // ← nouveau
} from '../store/useAppStore';
import { Button, Input, Card, BottomSheet, SelectPill, Divider, EmptyState, Badge, FAB, Toggle } from '../shared/UI';
import { Colors, Spacing, Typography, Radius } from '../constants/theme';
import { formatMontant } from '../utils/finance';
import { construireDiagnostic } from '../domain/diagnostic';
import ComposerRapide from './ComposerRapide';
import { Icone, type NomIcone } from './Icone';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const PERIODES = ['Lun-Ven', 'Sam-Dim', 'Tous les jours', 'Mensuel', 'Ponctuel'];
const PERIODES_ENTREE = ['Mensuel', 'Ponctuel', 'N/A'];
const CATEGORIES_CHARGE = ['Alimentation', 'Transport', 'Logement', 'Santé', 'Éducation', 'Loisirs', 'Autre'];
const FREQ_INVEST = ['Hebdomadaire', 'Mensuel', 'Trimestriel', 'Annuel'];

const HEADER_COLOR = '#1A1A2E';

type MainTab = 'ENTREES' | 'SORTIES';
type ActiveTab = 'TOUTES' | 'CHARGES' | 'ENGAGEMENT' | 'BESOINS' | 'EPARGNE' | 'INVESTISSEMENT';

const uidLocal = () => Math.random().toString(36).slice(2, 10);

// ===================================================================
//  SAISIE RAPIDE (façon "Rappels") — pour booster l'enregistrement
//  des sorties : on tape "Libellé Montant" (ex: "Loyer 100000"),
//  on valide, et l'élément est créé instantanément avec des valeurs
//  par défaut raisonnables. Les détails avancés (fréquence, tranches,
//  échéances, exceptions…) se règlent ensuite en ouvrant l'élément
//  (✏️ modifier), exactement comme on complète un rappel après coup
//  (date d'échéance, répétition, note…).
// ===================================================================

// Parse "Loyer 100000" / "Loyer 100 000" / "Loyer 100.000" → { libelle, montant }
function parseQuickInput(raw: string): { libelle: string; montant: number } | null {
  const txt = raw.trim();
  if (!txt) return null;

  // On cherche le DERNIER nombre présent dans la saisie (espaces/points comme séparateurs de milliers tolérés)
  const match = txt.match(/(-?\d[\d\s.,]*\d|\d)(?!.*\d)/);
  if (!match) return null;

  const montantStr = match[0].replace(/[\s.]/g, '').replace(',', '.');
  const montant = parseFloat(montantStr);
  if (isNaN(montant) || montant <= 0) return null;

  const libelle = (txt.slice(0, match.index) + txt.slice((match.index || 0) + match[0].length))
    .replace(/\s+/g, ' ')
    .trim();

  if (!libelle) return null;
  return { libelle, montant };
}

function QuickAddBar({
  placeholder,
  onAdd,
  accentColor = Colors.blue,
  rubrique,
}: {
  placeholder: string;
  onAdd: (libelle: string, montant: number) => void;
  accentColor?: string;
  /** Rubrique d’où l’on écrit : elle tient lieu de choix quand la phrase n’en dit rien. */
  rubrique?: 'charge' | 'engagement' | 'besoin';
}) {
  const [text, setText] = useState('');
  const contexteSaisie = useAppStore();
  const inputRef = useRef<TextInput>(null);

  const [choix, setChoix] = useState<ChoixRangement>();
  const lecture = rubrique && !contexteSaisie.contexteMini && text.trim()
    ? classerPhrase(text, jourISO(), { choix: choix || (rubrique === 'charge' ? undefined : rubrique) }) : undefined;

  const submit = (montant?: number) => {
    if (lecture) {
      const c = montant ? { ...lecture, montant, charge: lecture.charge && { ...lecture.charge, montant }, echeances: lecture.echeances.map(e => ({ ...e, montant })) } : lecture;
      try { enregistrerClassement(c, contexteSaisie, { gardeSansDate: rubrique !== 'charge' }); }
      catch (e) { Alert.alert('À compléter', (e as Error).message); return false; }
      useAppStore.getState().memoriserSuggestion('personnel|consultation.rapide', text);
      setText(''); setChoix(undefined); inputRef.current?.focus(); return true;
    }
    const parsed = parseQuickInput(text);
    if (!parsed) {
      Alert.alert(
        'Format non reconnu',
        "Tapez le nom suivi du montant, par exemple : « Loyer 100000 ».",
      );
      return false;
    }
    onAdd(parsed.libelle, parsed.montant);useAppStore.getState().memoriserSuggestion((contexteSaisie.contexteMini?.id||'personnel')+'|consultation.rapide',text);
    setText('');
    // On garde le focus pour permettre une saisie en rafale, comme dans Rappels
    inputRef.current?.focus();
    return true;
  };
  const liste = useListeSaisie(lecture && lecture.rangement !== 'a_choisir' && !lecture.erreur ? lecture.nom : undefined, lecture?.montant ?? 0, submit);

  return (
    <View>
    <View testID="f4-quick-add" style={{ marginVertical: 6 }}>
      <ZoneSaisie zoneId="consultation.rapide" ref={inputRef} accessibilityLabel={placeholder} value={text} onChangeText={setText}
        placeholder={placeholder} onSubmitEditing={() => submit()} compris={!!lecture && !lecture.erreur}
        onListe={rubrique && !contexteSaisie.contexteMini ? () => { liste.ouvrir(); } : undefined} libelleListe="Détailler en liste" testListe="f4-saisie-liste" />
    </View>
    {lecture ? <ApercuRangement classement={lecture} sansDate={rubrique !== 'charge' && lecture.sansDate} choix={choix} onChoix={setChoix} /> : null}
    {liste.fenetre}
    </View>
  );
}

// ===================================================================
//  WIZARD HELPERS (multi-étapes + récapitulatif)
// ===================================================================

// ---- Barre de progression / étapes ----
function StepHeader({ steps, current }: { steps: string[]; current: number }) {
  return (
    <View style={wiz.headerWrap}>
      <View style={wiz.dotsRow}>
        {steps.map((label, i) => (
          <React.Fragment key={i}>
            <View style={wiz.dotCol}>
              <View style={[
                wiz.dot,
                i === current && wiz.dotActive,
                i < current && wiz.dotDone,
              ]}>
                <Text style={[wiz.dotText, (i <= current) && wiz.dotTextActive]}>
                  {i < current ? '✓' : i + 1}
                </Text>
              </View>
              <Text style={[wiz.dotLabel, i === current && wiz.dotLabelActive]} numberOfLines={1}>
                {label}
              </Text>
            </View>
            {i < steps.length - 1 && (
              <View style={[wiz.connector, i < current && wiz.connectorDone]} />
            )}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
}

// ---- Barre de navigation bas de formulaire (Retour / Suivant) ----
function WizardNav({
  onBack,
  onNext,
  backLabel = 'Retour',
  nextLabel = 'Suivant',
  nextDisabled = false,
  isFirst = false,
}: {
  onBack: () => void;
  onNext: () => void;
  backLabel?: string;
  nextLabel?: string;
  nextDisabled?: boolean;
  isFirst?: boolean;
}) {
  return (
    <View style={wiz.navRow}>
      {!isFirst && (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} activeOpacity={0.7} style={wiz.backBtn}>
          <Text style={wiz.backBtnText}>‹ {backLabel}</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        accessibilityRole="button" accessibilityLabel={nextLabel}
        onPress={nextDisabled ? undefined : onNext}
        activeOpacity={0.85}
        disabled={nextDisabled}
        style={[
          wiz.nextBtn,
          isFirst && { flex: undefined, width: '100%' },
          nextDisabled && wiz.nextBtnDisabled,
        ]}
      >
        <Text style={[wiz.nextBtnText, nextDisabled && wiz.nextBtnTextDisabled]}>
          {nextLabel}
        </Text>
        {!nextDisabled && <Text style={wiz.nextBtnIcon}>→</Text>}
      </TouchableOpacity>
    </View>
  );
}

// ---- Ligne de récapitulatif (clé / valeur) ----
function RecapRow({ label, value, highlight, sub }: { label: string; value: string; highlight?: boolean; sub?: string }) {
  if (!value) return null;
  return (
    <View style={wiz.recapRow}>
      <Text style={wiz.recapLabel}>{label}</Text>
      <View style={{ alignItems: 'flex-end', flexShrink: 1 }}>
        <Text style={[wiz.recapValue, highlight && wiz.recapValueHighlight]}>{value}</Text>
        {sub ? <Text style={wiz.recapSub}>{sub}</Text> : null}
      </View>
    </View>
  );
}

// ---- Section de récapitulatif (titre + carte) ----
function RecapSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={wiz.recapSection}>
      <Text style={wiz.recapSectionTitle}>{title}</Text>
      <View style={wiz.recapCard}>{children}</View>
    </View>
  );
}

// ---- En-tête générique de récapitulatif ----
function RecapHeader({ icone, montant, sousTitre }: { icone: NomIcone; montant: number; sousTitre: string }) {
  return (
    <View style={wiz.recapHeaderWrap}>
      <View style={wiz.recapHeaderEmoji}><Icone nom={icone} taille={30} couleur={Colors.ink} /></View>
      <Text style={wiz.recapHeaderMontant}>{formatMontant(montant)}</Text>
      <Text style={wiz.recapHeaderSub}>{sousTitre}</Text>
      <View style={wiz.recapBanner}>
        <Text style={wiz.recapBannerText}>✓ Vérifiez les informations avant de valider</Text>
      </View>
    </View>
  );
}

// ---- DatePickerField ----
function DatePickerField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label?: string;
  value: string;
  onChange: (date: string) => void;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  const date = value ? new Date(value) : new Date();

  const onPickerChange = (_: any, selected?: Date) => {
    if (Platform.OS === 'android') setShow(false);
    if (selected) onChange(format(selected, 'yyyy-MM-dd'));
  };

  if (Platform.OS === 'web') {
    return (
      <View style={{ marginBottom: Spacing.sm }}>
        {label && <Text style={dpf.label}>{label}</Text>}
        <DateTimePicker value={date} mode="date" onChange={onPickerChange} />
      </View>
    );
  }

  return (
    <View style={{ marginBottom: Spacing.sm }}>
      {label && <Text style={dpf.label}>{label}</Text>}
      <TouchableOpacity style={dpf.btn} onPress={() => setShow(true)}>
        <Text style={[dpf.btnText, !value && { color: Colors.gray400 }]}>
          {value
            ? format(new Date(value), 'EEEE d MMMM yyyy', { locale: fr })
            : placeholder || 'Choisir une date'}
        </Text>
        <Text style={dpf.icon}>📅</Text>
      </TouchableOpacity>
      {show && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onPickerChange}
          locale="fr-FR"
        />
      )}
      {show && Platform.OS === 'ios' && (
        <TouchableOpacity style={dpf.iosConfirm} onPress={() => setShow(false)}>
          <Text style={{ color: Colors.blue, fontWeight: '600' }}>Confirmer</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ---- WeekPreview ----
function WeekPreview({ periode }: { periode: string }) {
  const today = new Date();
  const startOfWeek = new Date(today);
  /* ergo mobile: le dimanche appartient à la semaine affichée, sans saut au lundi suivant. */
  startOfWeek.setDate(today.getDate() - (today.getDay()+6)%7);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });
  const isActive = (dayIndex: number) => {
    if (periode === 'Lun-Ven') return dayIndex < 5;
    if (periode === 'Sam-Dim') return dayIndex >= 5;
    if (periode === 'Tous les jours') return true;
    return false;
  };
  const labels = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  return (
    <View style={wpv.row}>
      {days.map((d, i) => (
        <View key={i} style={[wpv.day, isActive(i) && wpv.dayActive]}>
          <Text style={[wpv.dayLabel, isActive(i) && wpv.dayLabelActive]}>{labels[i]}</Text>
          <Text style={[wpv.dayNum, isActive(i) && wpv.dayNumActive]}>{d.getDate()}</Text>
        </View>
      ))}
    </View>
  );
}

// ---- FormHeader ----
function FormHeader({ icone, title, subtitle }: { icone: NomIcone; title: string; subtitle: string }) {
  return (
    <View style={fh.container}>
      <Icone nom={icone} taille={30} couleur={Colors.ink} />
      <Text style={fh.title}>{title}</Text>
      <Text style={fh.subtitle}>{subtitle}</Text>
    </View>
  );
}

// ---- Petit panneau d'impact (fenêtre d'impact avant validation, simplifiée) ----
function ImpactBanner({ ancien, nouveau, label }: { ancien: number; nouveau: number; label: string }) {
  const diff = nouveau - ancien;
  if (ancien === nouveau) return null;
  return (
    <View style={imp.box}>
      <Text style={imp.title}>Impact de la modification</Text>
      <Text style={imp.line}>{label} : {formatMontant(ancien)} → {formatMontant(nouveau)}</Text>
      <Text style={[imp.diff, { color: diff < 0 ? Colors.positive : Colors.negative }]}>
        {diff < 0 ? 'Économie estimée ' : 'Surcoût estimé '} {formatMontant(Math.abs(diff))}
      </Text>
    </View>
  );
}

// ===================================================================
//  GESTION DES ÉCHÉANCES (paiement échelonné) — réutilisable
// ===================================================================
function EcheancesEditor({total,echeances,onAdd,onRemove}:{total:number;echeances:Echeance[];onAdd:(e:Omit<Echeance,'id'>)=>void;onRemove:(id:string)=>void}){
 const [ouvert,setOuvert]=useState(false),[date,setDate]=useState(''),[montant,setMontant]=useState(''),[page,setPage]=useState(0),[erreur,setErreur]=useState(''),[retrait,setRetrait]=useState<string>();
 const somme=echeances.reduce((n,e)=>n+e.montant,0);
 return <View style={{gap:12}}><Text style={u.meta}>Réparti : {formatMontant(somme)} sur {formatMontant(total)}</Text>{echeances.slice(page*3,page*3+3).map(e=><View key={e.id}><Text style={u.texte}>{formatDateDisplay(e.date)} · {formatMontant(e.montant)}</Text>{!e.payee&&(e.montantInitial===undefined||e.montantInitial===e.montant)?<LienFiche label="Retirer ce paiement prévu" onPress={()=>setRetrait(e.id)}/>:<Text style={u.meta}>Règlement existant conservé.</Text>}</View>)}{page>0?<LienFiche label="Paiements prévus précédents" onPress={()=>setPage(p=>p-1)}/>:null}{echeances.length>(page+1)*3?<LienFiche label="Autres paiements prévus" onPress={()=>setPage(p=>p+1)}/>:null}<LienFiche label={echeances.length?'Prévoir un autre paiement':'Répartir en paiements'} onPress={()=>{setDate('');setMontant('');setErreur('');setOuvert(true);}}/>
 <FicheInfo visible={ouvert||!!retrait} onClose={()=>{setOuvert(false);setRetrait(undefined);}} titre={retrait?'Retirer ce paiement prévu ?':'Prévoir un paiement'} valeur="" unite="" explication="" contenuApres={<View style={{gap:12}}>{erreur?<Message erreur texte={erreur}/>:null}{retrait?<><Text style={u.texte}>Ce retrait concerne la préparation, pas un paiement déjà effectué.</Text><Action label="Confirmer le retrait prévu" onPress={()=>{onRemove(retrait);setRetrait(undefined);setPage(0);}}/></>:<><DateProgramme label="Date du paiement prévu" value={date} onChange={setDate}/><Champ label="Montant du paiement prévu (FCFA)" value={montant} onChange={setMontant} clavier="decimal-pad"/><Action label="Garder ce paiement prévu" onPress={()=>{const n=Number(montant.replace(',','.'));if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(n)||n<=0){setErreur('Choisissez une date et un montant positif.');return;}onAdd({date,montant:n});setOuvert(false);setPage(0);}}/></>}</View>}/></View>;
}

// ===================================================================
//  CHARGE FORM — Wizard multi-étapes avec récapitulatif final
// ===================================================================
const CHARGE_STEPS = ['Infos', 'Fréquence', 'Avancé', 'Résumé'];

export function ChargeForm({ initial, onSave, onClose }: {
  initial?: Partial<Charge>;
  onSave: (c: Omit<Charge, 'id'>) => void;
  onClose: () => void;
}) {
  const contextePlan=useAppStore(),enEdition=!!initial?.id;
  const [budget,setBudget]=useState<Charge['budget']>(initial?.budget),[budgetOuvert,setBudgetOuvert]=useState(false);
  const [erreurBudget,setErreurBudget]=useState('');
  const mobileConsultation=useWindowDimensions().width<=480;
  const [suiviEcheance,setSuiviEcheance]=useState<Charge['suiviEcheance']>(initial?.suiviEcheance),[suiviOuvert,setSuiviOuvert]=useState(false);
  const [reglesVisibles,setReglesVisibles]=useState(false),[compteDefaut,setCompteDefaut]=useState(initial?.compteDefaut);
  const [recapOuvert,setRecapOuvert]=useState(false),[pageRecap,setPageRecap]=useState(0);
  const [optionsInfos,setOptionsInfos]=useState(false),[pageCategories,setPageCategories]=useState(0);
  const [libelle, setLibelle] = useState(initial?.libelle || '');
  const [categorie, setCategorie] = useState(initial?.categorie || '');
  const [montant, setMontant] = useState(initial?.montant?.toString() || '');
  const [type, setType] = useState<'Fixe' | 'Variable'>(initial?.type || 'Fixe');
  const [periode, setPeriode] = useState<string>(initial?.periode || 'Mensuel');
  const [jourDuMois, setJourDuMois] = useState(initial?.jourDuMois?.toString() || '');
  const [regleMensuelle,setRegleMensuelle]=useState<Charge['regleMensuelle']>(initial?.regleMensuelle);
  const [dateSpecifique, setDateSpecifique] = useState(initial?.dateSpecifique || '');
  const [dateDebut, setDateDebut] = useState(initial?.dateDebut || '');
  const [dateEffet, setDateEffet] = useState(enEdition?jourISO():initial?.dateEffet || '');
  const [showCats, setShowCats] = useState(false);

  // Flexibilité avancée
  const [echelonne, setEchelonne] = useState(!!initial?.echelonne);
  const [echeances, setEcheances] = useState<Echeance[]>(initial?.echeances || []);
  const [tranchesHebdo, setTranchesHebdo] = useState<TrancheHebdo[]>(initial?.tranchesHebdo || []);
  const [periodesException, setPeriodesException] = useState<PeriodeException[]>(initial?.periodesException || []);
  const [periodesExclusion, setPeriodesExclusion] = useState<PeriodeExclusion[]>(initial?.periodesExclusion || []);

  const periodique = periode !== 'Ponctuel';

  // Étape "Avancé" n'est pertinente que pour les charges périodiques ; on la saute sinon
  const steps = CHARGE_STEPS.filter(s => s !== 'Avancé');
  const [stepIndex, setStepIndex] = useState(0);
  const isLast = stepIndex === steps.length - 1;
  const isFirst = stepIndex === 0;

  const validateStep1 = () => {
    if (!libelle.trim() || !montant.trim() || !Number.isFinite(montantNum) || montantNum<=0) {
      Alert.alert('Champs requis', 'Libellé et montant sont obligatoires.');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (periode === 'Ponctuel' && !dateSpecifique) {
      Alert.alert('Champ requis', 'La date de la dépense est obligatoire.');
      return false;
    }
    if (periode === 'Ponctuel' && echelonne) {
      const somme = echeances.reduce((a, e) => a + e.montant, 0);
      if (Math.round(somme) !== Math.round(Number(montant.replace(/\s/g,'').replace(',','.')) || 0)) {
        Alert.alert(
          'Vérification',
          `La somme des paiements (${formatMontant(somme)}) ne correspond pas au total (${formatMontant(Number(montant.replace(/\s/g,'').replace(',','.')) || 0)}). Vous pourrez ajuster avant de valider.`,
        );
      }
    }
    return true;
  };

  const goNext = () => {
    const label = steps[stepIndex];
    if (label === 'Infos' && !validateStep1()) return;
    if (label === 'Fréquence' && !validateStep2()) return;
    if (isLast) {
      doSave();
      return;
    }
    setStepIndex(stepIndex + 1);
  };

  const goBack = () => {
    if (isFirst) return;
    setStepIndex(stepIndex - 1);
  };

  const doSave = () => {
    if(enEdition&&dateEffet&&dateEffet.slice(0,10)<jourISO()){Alert.alert('Date d’effet', 'La modification du planning s’applique aujourd’hui ou à une date future. Corrigez une saisie passée depuis l’historique.');return;}
    const prochaine:Omit<Charge,'id'>={
      libelle: libelle.trim(),
      categorie: categorie || undefined,
      compteDefaut,budget,suiviEcheance:budget||contextePlan.contexteMini?undefined:suiviEcheance?{...suiviEcheance,debutISO:(enEdition?dateEffet||jourISO():suiviEcheance.debutISO).slice(0,10),persistante:!!suiviEcheance.persistante&&(['Mensuel','Ponctuel'].includes(periode)||echelonne)}:!enEdition?{debutISO:jourISO(),mode:contextePlan.politiqueImpayes==='auto_echeance'?'automatique':'validation'}:undefined,
      montant: Number(montant.replace(/\s/g,'').replace(',','.')),
      type,
      periode,
      regleMensuelle:periode==='Mensuel'?regleMensuelle:undefined,
      jourDuMois: periode === 'Mensuel' ? (parseInt(jourDuMois) || undefined) : undefined,
      dateSpecifique: periode === 'Ponctuel' ? dateSpecifique : undefined,
      dateDebut: dateDebut || undefined,
      dateEffet: dateEffet || jourISO(),
      echelonne: periode === 'Ponctuel' ? echelonne : false,
      echeances: periode === 'Ponctuel' && echelonne ? echeances : undefined,
      tranchesHebdo: ['Lun-Ven','Sam-Dim','Tous les jours'].includes(periode) && type === 'Variable' ? tranchesHebdo : undefined,
      periodesException: periodique ? periodesException : undefined,
      periodesExclusion: periodique ? periodesExclusion : undefined,
    };
    try{verifierParametrageBudget(contextePlan,{...prochaine,id:initial?.id||'budget-en-preparation'} as Charge);onSave(prochaine);useAppStore.getState().memoriserSuggestion((contextePlan.contexteMini?.id||'personnel')+'|consultation.charges.libelle',libelle);onClose();}catch(e){setErreurBudget((e as Error).message);}
  };

  const currentLabel = steps[stepIndex];
  const montantNum = Number(montant.replace(/\s/g,'').replace(',','.')) || 0;

  return (
    <><FeuilleGuidee visible={!budgetOuvert} onClose={onClose} onRetour={!isFirst?goBack:undefined} titre={currentLabel==='Infos'?'Quoi et combien ?':currentLabel==='Fréquence'?'Quand prévoir cette dépense ?':'Vérifier cette dépense'} icone="depense" valeur="" unite="" explication="" cleContenu={'charge-guide|'+currentLabel} contenuAvant={<Text style={u.meta}>{enEdition?'Modifier':'Préparer'} une dépense · {stepIndex+1} / 3</Text>} pied={<ActionCorrection label={isLast?(contextePlan.contexteRevision?'Garder dans ma préparation':contextePlan.onboardingDone?'Examiner l’impact':enEdition?'Modifier':'Confirmer et ajouter'):'Continuer'} icone={isLast?'simulation':'fleche'} onPress={goNext}/>} contenuApres={<View style={{gap:12}}>
          {erreurBudget?<Message erreur texte={erreurBudget}/>:null}
          {/* ÉTAPE 1 — Infos de base */}
          {currentLabel === 'Infos' && (
            <>



              <Text style={sf.fieldLabel}>Nom de la dépense *</Text>
              <TextInputIntelligent zoneId="consultation.charges.libelle" zeroAutorise={false} value={libelle}
                onChangeText={setLibelle}
                placeholder="Ex: Loyer, Carburant, Internet…"
                accessibilityLabel="Nom de la dépense"
                placeholderTextColor={Colors.gray400}
                style={[sf.input,{backgroundColor:Colors.darkSoft,borderWidth:1,borderColor:Colors.hairline,borderRadius:16}]}
                autoFocus
              />

              <Text style={sf.fieldLabel}>Montant {budget?'de la période ':''}{periode === 'Ponctuel' ? 'total ' : ''}(FCFA) *</Text>
              <TextInputIntelligent zoneId="consultation.charges.montant" modeMontant value={montant}
                onChangeText={setMontant}
                placeholder="0"
                accessibilityLabel={budget?'Montant de la période (FCFA)':'Montant de la dépense (FCFA)'}
                placeholderTextColor={Colors.gray400}
                keyboardType="numeric"
                style={[sf.input,sf.bigMontant,{backgroundColor:Colors.darkSoft,borderWidth:1,borderColor:Colors.hairline,borderRadius:16}]}
              />

              {!budget?<><Text style={sf.fieldLabel}>Type de dépense</Text>
              <Toggle
                options={['Fixe', 'Variable']}
                value={type}
                onChange={(v) => setType(v as 'Fixe' | 'Variable')}
              />
              </>:null}
              {!contextePlan.contexteMini?<LienFiche label={budget?'Budget · options de suivi':'Mode budget, facultatif'} onPress={()=>setBudgetOuvert(true)}/>:null}
              <LienFiche label="Catégorie et date de début" onPress={()=>setOptionsInfos(true)}/>
              <FeuilleGuidee visible={optionsInfos} onClose={()=>setOptionsInfos(false)} titre="Préciser cette charge" valeur="" unite="" explication="" contenuApres={<View style={{gap:12}}>
              <Text style={sf.fieldLabel}>Catégorie</Text>
              <TouchableOpacity style={sf.catBtn} onPress={() => setShowCats(!showCats)}>
                <Text style={[sf.catBtnText, categorie ? { color: Colors.black } : { color: Colors.gray400 }]}>
                  {categorie || 'Sélectionner une catégorie…'}
                </Text>
                <Text style={{ color: Colors.gray400 }}>▾</Text>
              </TouchableOpacity>
              {showCats && (
                <View style={sf.catList}>
                  {CATEGORIES_CHARGE.slice(pageCategories*3,pageCategories*3+3).map(c => (
                    <TouchableOpacity key={c} onPress={() => { setCategorie(c); setShowCats(false); }} style={sf.catItem}>
                      <Text style={sf.catItemText}>{c}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}


                {showCats&&CATEGORIES_CHARGE.length>(pageCategories+1)*3?<LienFiche label="Autres catégories" onPress={()=>setPageCategories(p=>p+1)}/>:null}{showCats&&pageCategories>0?<LienFiche label="Catégories précédentes" onPress={()=>setPageCategories(p=>p-1)}/>:null}
              <DatePickerField
                label="Date de début (optionnel)"
                value={dateDebut}
                onChange={setDateDebut}
                placeholder="Choisir la date de début"
              />
                <CompteSelecteur usage="defaut" value={compteDefaut} onChange={setCompteDefaut}/>{!budget&&!contextePlan.contexteMini?<><RegleSuiviEcheance visible={suiviOuvert} onClose={()=>setSuiviOuvert(false)} value={suiviEcheance} onChange={setSuiviEcheance} type={type} periode={periode}/><LienFiche label="Après une échéance non réglée" detail={suiviEcheance?.persistante?'Date persistante':suiviEcheance?.mode==='validation'?'Me demander':enEdition&&!suiviEcheance?'Règle à choisir':'Suivi automatique'} onPress={()=>setSuiviOuvert(true)}/></>:null}<Action label="Garder ces précisions" onPress={()=>setOptionsInfos(false)}/>
              </View>}/>
            </>
          )}

          {/* ÉTAPE 2 — Fréquence / Dates */}
          {currentLabel === 'Fréquence' && (
            <>


              <Text style={sf.fieldLabel}>{budget?'Dates d’utilisation *':'Fréquence *'}</Text>
              <SelectPill options={PERIODES} value={periode} onChange={setPeriode} />

              {/* ergo mobile: l'aperçu hebdomadaire n'aide que les fréquences de semaine. */}
              {periodique&&(!mobileConsultation||['Lun-Ven','Sam-Dim','Tous les jours'].includes(periode)) && (
                <View style={{ marginTop: Spacing.sm, marginBottom: Spacing.sm }}>
                  <Text style={[sf.fieldLabel, { marginBottom: 8 }]}>Jours d'application (semaine en cours)</Text>
                  <WeekPreview periode={periode} />
                </View>
              )}

              {periode === 'Mensuel' && !regleMensuelle && (
                <Input
                  label="Jour du mois (1-31)"
                  value={jourDuMois}
                  onChangeText={setJourDuMois}
                  keyboardType="numeric"
                  placeholder="Ex: 25"
                />
              )}
              {periode==='Mensuel'?<RegleMensuelle value={regleMensuelle} onChange={setRegleMensuelle}/>:null}
              {periode === 'Ponctuel' && (
                <>
                  <DatePickerField
                    label="Date de la dépense *"
                    value={dateSpecifique}
                    onChange={setDateSpecifique}
                    placeholder="Choisir la date"
                  />
                  <DateFinIntelligente debutISO={jourISO()} finISO={resoudreHorizon(contextePlan.horizonResultats)} onChoisir={setDateSpecifique}/>
                  <View style={{ marginTop: Spacing.sm }}>
                    <Text style={sf.fieldLabel}>Paiement échelonné</Text>
                    <Toggle
                      options={['Paiement unique', 'Plusieurs paiements']}
                      value={echelonne ? 'Plusieurs paiements' : 'Paiement unique'}
                      onChange={(v) => setEchelonne(v === 'Plusieurs paiements')}
                    />
                  </View>
                  {echelonne && (
                    <EcheancesEditor
                      total={montantNum}
                      echeances={echeances}
                      onAdd={(e) => setEcheances([...echeances, { ...e, id: uidLocal() }])}
                      onRemove={(id) => setEcheances(echeances.filter(e => e.id !== id))}
                    />
                  )}
                </>
              )}

              <DatePickerField
                label="Appliquer à partir du"
                value={dateEffet}
                onChange={setDateEffet}
                placeholder="Par défaut : aujourd'hui"
              />
            </>
          )}

          {periodique&&currentLabel==='Fréquence'?<><LienFiche label="Exceptions et règles particulières" onPress={()=>setReglesVisibles(true)}/><FeuilleGuidee visible={reglesVisibles} onClose={()=>setReglesVisibles(false)} titre="Une situation particulière ?" valeur="" unite="" explication="" pied={<ActionCorrection label="Revenir à ma dépense" icone="valider" onPress={()=>setReglesVisibles(false)}/>} contenuApres={<ReglesChargeGuidees libelle={libelle} montant={montantNum} periode={periode} variable={type==='Variable'} tranches={tranchesHebdo} exceptions={periodesException} exclusions={periodesExclusion} onTranches={setTranchesHebdo} onExceptions={setPeriodesException} onExclusions={setPeriodesExclusion}/>}/></>:null}
          {/* ÉTAPE FINALE — Récapitulatif */}
          {currentLabel === 'Résumé' && (
            <>
              <View style={mc.carte}><Text style={mc.optionTitre}>{libelle || 'Dépense'}</Text><Text style={mc.montant}>{formatMontant(montantNum)}</Text>{budget?<Text style={u.meta}>Budget {budget.periode==='semaine'?'hebdomadaire':budget.periode==='mois'?'mensuel':'de la période'} · {budget.suivi==='solde'?'suivi du solde':'solde et utilisations'}</Text>:null}</View>

              <Text style={u.texte}>{periode}{periode==='Mensuel'?' · '+libelleRegleMensuelle({regleMensuelle,jourDuMois:Number(jourDuMois)||undefined}):''}{periode==='Ponctuel'&&dateSpecifique?' · '+formatDateDisplay(dateSpecifique):''}</Text>
              <LienFiche label="Vérifier les détails de cette charge" onPress={()=>{setPageRecap(0);setRecapOuvert(true);}}/>
              <FeuilleGuidee visible={recapOuvert} onClose={()=>setRecapOuvert(false)} cleContenu={'charge-recap|'+pageRecap} titre="Détails de la charge" valeur="" unite="" explication="" details={[
               {label:'Catégorie',valeur:categorie||'Non précisée'},{label:'Montant',valeur:formatMontant(montantNum)},{label:'Type',valeur:type},{label:'Fréquence',valeur:periode},{label:'Début',valeur:formatDateDisplay(dateDebut)||'Non précisé'},{label:'Prise d’effet',valeur:formatDateDisplay(dateEffet)||'Aujourd’hui'},...echeances.map(e=>({label:formatDateDisplay(e.date)||e.date,valeur:formatMontant(e.montant)})),{label:'Montants par jour',valeur:tranchesHebdo.length+' groupe(s)'},{label:'Exceptions',valeur:periodesException.length+' période(s)'},{label:'Exclusions',valeur:periodesExclusion.length+' période(s)'}
              ].slice(pageRecap*3,pageRecap*3+3)} contenuApres={<>{pageRecap>0?<LienFiche label="Détails précédents" onPress={()=>setPageRecap(p=>p-1)}/>:null}{(pageRecap+1)*3<9+echeances.length?<LienFiche label="Détails suivants" onPress={()=>setPageRecap(p=>p+1)}/>:null}</>}/>
            </>
          )}

        </View>}/>{budgetOuvert&&!contextePlan.contexteMini?<BudgetParametres initial={budget} montantInitial={montantNum} onClose={()=>setBudgetOuvert(false)} onSave={(b,n,effet)=>{setErreurBudget('');setBudget(b);setMontant(String(n));if(b)setType('Variable');if(effet)setDateEffet(effet);if(b&&!dateDebut)setDateDebut(b.debutISO);}}/>:null}</>

  );
}

// ===================================================================
//  ENGAGEMENT FORM — Wizard 2 étapes (Infos → Résumé)
// ===================================================================
const ENGAGEMENT_STEPS = ['Infos', 'Échéances', 'Résumé'];

export function EngagementForm({ initial, onSave, onClose }: {
  initial?: Partial<Engagement>;
  onSave: (e: Omit<Engagement, 'id'>) => void;
  onClose: () => void;
}) {
  const contextePlan=useAppStore();
  const [compteDefaut,setCompteDefaut]=useState(initial?.compteDefaut);
  const [libelle, setLibelle] = useState(initial?.libelle || '');
  const [montant, setMontant] = useState(initial?.montant?.toString() || '');
  const [date, setDate] = useState(initial?.datePrevueRemb || '');
  const [echelonne, setEchelonne] = useState(!!initial?.echelonne);
  const [echeances, setEcheances] = useState<Echeance[]>(initial?.echeances || []);

  const [stepIndex, setStepIndex] = useState(0);
  const [detailEcheances,setDetailEcheances]=useState(false),[pageEcheances,setPageEcheances]=useState(0);
  const isLast = stepIndex === ENGAGEMENT_STEPS.length - 1;
  const isFirst = stepIndex === 0;
  const montantNum = parseFloat(montant) || 0;

  const validateStep1 = () => {
    if (!libelle.trim() || !montant.trim()) {
      Alert.alert('Champs requis', 'Libellé et montant sont obligatoires.');
      return false;
    }
    return true;
  };

  const goNext = () => {
    if (stepIndex === 0 && !validateStep1()) return;
    if (isLast) { doSave(); return; }
    setStepIndex(stepIndex + 1);
  };
  const goBack = () => { if (!isFirst) setStepIndex(stepIndex - 1); };

  const doSave = () => {
    onSave({
      libelle: libelle.trim(),
      montant: montantNum,
      datePrevueRemb: date || undefined,
      compteDefaut,
      echelonne,
      echeances: echelonne ? echeances : undefined,
    });
    useAppStore.getState().memoriserSuggestion((contextePlan.contexteMini?.id||'personnel')+'|consultation.engagements.libelle',libelle);onClose();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StepHeader steps={ENGAGEMENT_STEPS} current={stepIndex} />
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ padding: Spacing.sm }}>

          {stepIndex === 0 && (
            <>
              <FormHeader icone="plan" title="Engagement / Dette" subtitle="Montant que vous devez rembourser" />

              <Text style={sf.fieldLabel}>Libellé *</Text>
              <TextInputIntelligent zoneId="consultation.engagements.libelle" zeroAutorise={false} value={libelle}
                onChangeText={setLibelle}
                placeholder="Ex: Remboursement Jean, Crédit banque…"
                placeholderTextColor={Colors.gray400}
                style={sf.input}
                autoFocus
              />

              <Text style={sf.fieldLabel}>Montant (FCFA) *</Text>
              <TextInputIntelligent zoneId="consultation.engagements.montant" modeMontant value={montant}
                onChangeText={setMontant}
                placeholder="0"
                placeholderTextColor={Colors.gray400}
                keyboardType="numeric"
                style={[sf.input, sf.bigMontant]}
              />

              <DatePickerField
                label="Date prévue de remboursement"
                value={date}
                onChange={setDate}
                placeholder="Choisir la date"
              />


            </>
          )}

          {stepIndex === 1 && <View style={{gap:12}}><Text style={u.section}>Comment rembourser ?</Text>              <Text style={sf.fieldLabel}>Remboursement échelonné</Text>
              <Toggle
                options={['Paiement unique', 'Plusieurs paiements']}
                value={echelonne ? 'Plusieurs paiements' : 'Paiement unique'}
                onChange={(v) => setEchelonne(v === 'Plusieurs paiements')}
              />
              {echelonne && (
                <EcheancesEditor
                  total={montantNum}
                  echeances={echeances}
                  onAdd={(e) => setEcheances([...echeances, { ...e, id: uidLocal() }])}
                  onRemove={(id) => setEcheances(echeances.filter(e => e.id !== id))}
                />
              )}</View>}
          {stepIndex === 2 && (
            <>
              <RecapHeader icone="plan" montant={montantNum} sousTitre={libelle || 'Engagement'} />
              <CompteSelecteur usage="defaut" value={compteDefaut} onChange={setCompteDefaut}/>
              <RecapSection title="Détails de l'engagement">
                <RecapRow label="Montant" value={formatMontant(montantNum)} highlight />
                {date && <RecapRow label="Remboursement prévu" value={formatDateDisplay(date) || ''} />}
                <RecapRow label="Paiement" value={echelonne ? `Échelonné (${echeances.length} paiement(s))` : 'Unique'} />
              </RecapSection>
              {echelonne && echeances.length > 0 && <LienFiche label="Voir les échéances" onPress={()=>setDetailEcheances(true)}/>}{detailEcheances && (
                <RecapSection title="Détail des paiements">
                  {echeances.slice(pageEcheances*3,pageEcheances*3+3).map(e => (
                    <RecapRow key={e.id} label={formatDateDisplay(e.date) || ''} value={formatMontant(e.montant)} />
                  ))}
                  {echeances.length>3?<LienFiche label="Autres échéances" onPress={()=>setPageEcheances((pageEcheances+1)%Math.ceil(echeances.length/3))}/>:null}
                  <LienFiche label="Masquer les échéances" onPress={()=>setDetailEcheances(false)}/>
                </RecapSection>
              )}
            </>
          )}

          <WizardNav
            isFirst={isFirst}
            onBack={goBack}
            onNext={goNext}
            nextLabel={isLast ? (contextePlan.contexteRevision?'Garder dans ma préparation':contextePlan.onboardingDone?'Examiner l’impact':initial?.id?'Modifier':"Confirmer l'engagement") : 'Suivant'}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---- Besoin Form (court — reste en une seule étape) ----
export function BesoinForm({ initial, onSave, onClose }: {
  initial?: Partial<Besoin>;
  onSave: (b: Omit<Besoin, 'id'>) => void;
  onClose: () => void;
}) {
  const contextePlan=useAppStore();
  const [compteDefaut,setCompteDefaut]=useState(initial?.compteDefaut);
  const [libelle, setLibelle] = useState(initial?.libelle || '');
  const [montant, setMontant] = useState(initial?.montant?.toString() || '');
  const [date, setDate] = useState(initial?.datePrevue || '');

  const save = () => {
    if (!libelle.trim() || !montant.trim()) return Alert.alert('Champs requis', 'Libellé et montant sont obligatoires.');
    onSave({ libelle: libelle.trim(), montant: parseFloat(montant), datePrevue: date || undefined,compteDefaut,suiviEcheanceDepuis:initial?.suiviEcheanceDepuis||jourISO() });
    useAppStore.getState().memoriserSuggestion((contextePlan.contexteMini?.id||'personnel')+'|consultation.besoins.libelle',libelle);onClose();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ padding: Spacing.sm }}>
          <FormHeader icone="economie" title="Besoin / Achat planifié" subtitle="Ce que vous souhaitez acquérir" />

          <Text style={sf.fieldLabel}>Libellé *</Text>
          <TextInputIntelligent zoneId="consultation.besoins.libelle" zeroAutorise={false} value={libelle}
            onChangeText={setLibelle}
            placeholder="Ex: Nouveau frigo, Téléphone…"
            placeholderTextColor={Colors.gray400}
            style={sf.input}
            autoFocus
          />

          <Text style={sf.fieldLabel}>Montant estimé (FCFA) *</Text>
          <TextInputIntelligent zoneId="consultation.besoins.montant" modeMontant value={montant}
            onChangeText={setMontant}
            placeholder="0"
            placeholderTextColor={Colors.gray400}
            keyboardType="numeric"
            style={[sf.input, sf.bigMontant]}
          />

          <DatePickerField
            label="Date souhaitée d'acquisition (optionnel)"
            value={date}
            onChange={setDate}
            placeholder="Choisir la date souhaitée"
          />

          <Button label={initial ? 'Modifier' : 'Ajouter le besoin'} onPress={save} variant="blue" size="lg" style={{ marginTop: Spacing.md }} />
          <CompteSelecteur usage="defaut" value={compteDefaut} onChange={setCompteDefaut}/>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---- Entrée Form (court — reste en une seule étape) ----
export function EntreeForm({initial,onSave,onClose}:{initial?:Partial<EntreeFinanciere>;onSave:(e:Omit<EntreeFinanciere,'id'>)=>void;onClose:()=>void}){
 const [compteDefaut,setCompteDefaut]=useState(initial?.compteDefaut);
 const contextePlan=useAppStore(),[etape,setEtape]=useState(0),[libelle,setLibelle]=useState(initial?.libelle||''),[montant,setMontant]=useState(String(initial?.montant||'')),[periode,setPeriode]=useState(initial?.periode||'Mensuel'),[jour,setJour]=useState(String(initial?.jourDuMois||'')),[date,setDate]=useState(initial?.dateSpecifique||''),[certain,setCertain]=useState<boolean|undefined>(initial?.id?initial.certain!==false:initial?.certain),[erreur,setErreur]=useState('');
 const suivant=()=>{const n=Number(montant.replace(',','.'));if(etape===0&&(!libelle.trim()||!Number.isFinite(n)||n<=0)){setErreur('Précisez un libellé et un montant positif.');return;}if(etape===1&&(periode==='Mensuel'&&(!Number.isInteger(Number(jour))||Number(jour)<1||Number(jour)>31)||periode==='Ponctuel'&&!/^\d{4}-\d{2}-\d{2}$/.test(date)||certain===undefined)){setErreur('Précisez la date ou le jour, et la certitude de cette entrée.');return;}setErreur('');if(etape<2)setEtape(e=>e+1);else{onSave({compteDefaut,libelle:libelle.trim(),montant:n,amount:n,periode,jourDuMois:periode==='Mensuel'?Number(jour):undefined,dateSpecifique:periode==='Ponctuel'?date:undefined,certain});useAppStore.getState().memoriserSuggestion((contextePlan.contexteMini?.id||'personnel')+'|consultation.entrees.libelle',libelle);onClose();}};
 return <ScrollView contentContainerStyle={u.contenu} keyboardShouldPersistTaps="handled"><StepHeader steps={['Entrée','Planning','Vérifier']} current={etape}/>{erreur?<Message erreur texte={erreur}/>:null}{etape===0?<><Text style={u.section}>Quelle entrée prévoir ?</Text><Champ zoneId="consultation.entrees.libelle" label="Libellé de l’entrée" value={libelle} onChange={setLibelle}/><Champ zoneId="consultation.entrees.montant" label="Montant de l’entrée (FCFA)" value={montant} onChange={setMontant} clavier="decimal-pad"/></>:etape===1?<><Text style={u.section}>Quand et avec quelle certitude ?</Text><SelectPill options={PERIODES_ENTREE} value={periode} onChange={setPeriode}/>{periode==='Mensuel'?<Champ label="Jour mensuel de l’entrée" value={jour} onChange={setJour} clavier="number-pad"/>:periode==='Ponctuel'?<DateProgramme label="Date prévue de l’entrée" value={date} onChange={setDate}/>:null}<View style={u.wrap}><Choix label="Entrée certaine" actif={certain===true} onPress={()=>setCertain(true)}/><Choix label="Entrée incertaine" actif={certain===false} onPress={()=>setCertain(false)}/></View></>:<><Text style={u.section}>{libelle}</Text><Text style={u.texte}>{formatMontant(Number(montant.replace(',','.')))}</Text><Text style={u.meta}>{periode}{periode==='Mensuel'?' · jour '+jour:periode==='Ponctuel'?' · '+formatDateDisplay(date):''} · {certain?'Certaine':'Incertaine'}</Text><CompteSelecteur usage="defaut" value={compteDefaut} onChange={setCompteDefaut}/></>}<WizardNav isFirst={etape===0} onBack={()=>setEtape(e=>Math.max(0,e-1))} onNext={suivant} nextLabel={etape<2?'Suivant':contextePlan.contexteRevision?'Garder dans ma préparation':contextePlan.onboardingDone?'Examiner l’impact':initial?.id?'Modifier':"Ajouter l’entrée"}/></ScrollView>;
}

// ---- Épargne : formulaire de transfert (court — reste en une seule étape) ----
export function EpargneTransfertForm({sens,soldeDisponible,soldeEpargne,onSave,onClose}:{sens:'vers_epargne'|'vers_solde';soldeDisponible:number;soldeEpargne:number;onSave:(montant:number,type:'epargne_pure'|'investissement',commentaire?:string,options?:OptionsTransfertEpargne)=>void;onClose:()=>void}){
 const [gestionId,setGestionId]=useState<string>(),[epargneId,setEpargneId]=useState<string>();
 const store=useAppStore(),api=useRacineF4(),[montant,setMontant]=useState(''),[type,setType]=useState<'epargne_pure'|'investissement'>('epargne_pure'),[note,setNote]=useState(''),[phase,setPhase]=useState<'montant'|'impact'|'options'|'affectation'|'note'>('montant'),[erreur,setErreur]=useState(''),[page,setPage]=useState(0),[choix,setChoix]=useState<{nature?:'reguliere'|'investissement';regleId:string;dateISO:string}>();
 const id=useRef('transfert-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)),verrou=useRef(false);
 const [apercu,setApercu]=useState<{empreinte:string;finISO:string;dateISO:string;solde:number;reserve:number;premierRisque:string|null;minimum:number;manque:number;incomplet:boolean}>();
 const now=jourISO(),fin=resoudreHorizon(store.horizonResultats),n=Number(montant.replace(/\s/g,'').replace(',','.'));
 const candidats=sens==='vers_epargne'?versementsEpargnePrevus(store,now,fin):[],candidat=candidats.find(c=>c.regleId===choix?.regleId&&c.dateISO===choix?.dateISO&&c.nature===choix?.nature),libre=sens==='vers_epargne'?disponiblePourEpargne(store):epargneDisponible(store);
 const options:OptionsTransfertEpargne={id:id.current,dateISO:now,gestionId,epargneId,...(candidat?{affectation:{nature:candidat.nature,regleId:candidat.regleId,dateISO:candidat.dateISO,montant:Math.min(n,candidat.reste)}}:{})};
 const continuer=()=>{try{const etat=api.getState();if(choix&&!candidat)throw Error('Cette mise de côté a changé : choisissez à nouveau son affectation.');const patch=appliquerTransfertEpargne(etat,{...options,id:id.current,sens,montant:n,type,commentaire:note}),apres=calculerResultats({...etat,...patch},fin);setApercu({empreinte:empreinteAjustement(etat,'personnel'),finISO:fin,dateISO:now,solde:apres.diagnostic.soldeInitial,reserve:patch.epargne?.solde??etat.epargne.solde,premierRisque:apres.analyse.dateRisqueISO,minimum:apres.diagnostic.soldeMin,manque:apres.analyse.manque,incomplet:apres.sante.etat==='incomplet'});setErreur('');setPhase('impact');Keyboard.dismiss();}catch(e){setErreur((e as Error).message);}};
 const confirmer=()=>{if(verrou.current)return;try{if(!apercu||apercu.dateISO!==jourISO()||apercu.finISO!==resoudreHorizon(api.getState().horizonResultats)||apercu.empreinte!==empreinteAjustement(api.getState(),'personnel')){setPhase('montant');throw Error('Vos finances ont changé. Examinez à nouveau l’impact du transfert.');}verrou.current=true;onSave(n,type,note.trim()||undefined,options);onClose();}catch(e){verrou.current=false;setErreur((e as Error).message);}};
 return <View testID="f4-transfert-epargne" style={{padding:8,gap:14}}><FormHeader icone="epargne" title={sens==='vers_epargne'?'Solde → Épargne':'Épargne → Solde'} subtitle={phase==='impact'?'Vérifiez l’impact avant de confirmer':'Un transfert entre vos deux soldes'}/>{erreur?<Message erreur texte={erreur}/>:null}
 {phase==='montant'?<><Champ label="Montant à transférer (FCFA)" value={montant} onChange={v=>{setMontant(v);setErreur('');}} clavier="decimal-pad"/><View style={u.carte}><Text style={u.meta}>Montant libre : {formatMontant(libre)}</Text><Text style={u.meta}>Solde : {formatMontant(store.soldeActuel)} · Épargne : {formatMontant(store.epargne.solde)}</Text><CompteSelecteur value={gestionId} onChange={setGestionId}/><CompteSelecteur nature="epargne" value={epargneId} onChange={setEpargneId}/></View><LienFiche label={candidat?candidat.libelle+' · '+formaterDate(candidat.dateISO):sens==='vers_epargne'?'Versement supplémentaire':'Options du retrait'} detail={candidat?'Dont prévu : '+formatMontant(Math.min(Number.isFinite(n)?n:0,candidat.reste)):'Affectation et note en option'} onPress={()=>setPhase('options')}/><Action label="Voir l’impact du transfert" onPress={continuer}/></>:phase==='impact'&&apercu?<><View style={u.carte}><Text style={u.meta}>Solde disponible après transfert</Text><MontantAnime valeur={apercu.solde} style={{fontSize:34,lineHeight:43,color:Colors.ink,fontWeight:'600'}}/><Text style={u.texte}>Épargne : {formatMontant(apercu.reserve)}</Text></View><View style={u.carte}><Text style={[u.texte,{color:apercu.premierRisque?Colors.negative:Colors.ink}]}>{apercu.premierRisque?'Difficulté le '+formaterDate(apercu.premierRisque)+' · manque maximal '+formatMontant(apercu.manque):apercu.incomplet?'Diagnostic à compléter : certaines dates manquent.':'Aucun jour difficile identifié sur la période'}</Text><Text style={u.meta}>{candidat?'Le versement prévu sera couvert à hauteur de '+formatMontant(options.affectation!.montant)+'.':sens==='vers_epargne'?'Versement supplémentaire : la programmation reste inchangée.':'Retrait réel : aucun revenu supplémentaire n’est créé.'}</Text></View><Action label="Confirmer le transfert" onPress={confirmer}/><LienFiche label="Modifier le montant ou l’affectation" onPress={()=>setPhase('montant')}/></>:phase==='options'?<>{sens==='vers_epargne'?<LienFiche label="Affecter à une épargne programmée" detail={candidat?candidat.libelle:'Facultatif'} onPress={()=>{setPage(0);setPhase('affectation');}}/>:null}{sens==='vers_epargne'?<View style={u.wrap}><Choix label="Épargne" actif={type==='epargne_pure'} onPress={()=>setType('epargne_pure')}/><Choix label="Investissement" actif={type==='investissement'} onPress={()=>setType('investissement')}/></View>:null}<LienFiche label={note?'Modifier ma note':'Ajouter une note'} onPress={()=>setPhase('note')}/><Action label="Revenir au transfert" onPress={()=>setPhase('montant')}/></>:phase==='affectation'?<><LienFiche label="Versement supplémentaire" detail="Ne règle aucune contribution programmée" onPress={()=>{setChoix(undefined);setPhase('montant');}}/>{candidats.slice(page*2,page*2+2).map(c=><LienFiche key={(c.nature||'reguliere')+c.regleId+c.dateISO} label={c.libelle} detail={formaterDate(c.dateISO)+' · reste '+formatMontant(c.reste)} onPress={()=>{setChoix({nature:c.nature,regleId:c.regleId,dateISO:c.dateISO});setPhase('montant');}}/>)}{!candidats.length?<Text style={u.meta}>Aucune contribution encore attendue dans cette période.</Text>:null}{page>0?<LienFiche label="Versements précédents" onPress={()=>setPage(p=>p-1)}/>:null}{candidats.length>(page+1)*2?<LienFiche label="Autres versements prévus" onPress={()=>setPage(p=>p+1)}/>:null}<LienFiche label="Revenir sans changer l’affectation" onPress={()=>setPhase('montant')}/></>:phase==='note'?<><Champ label="Note facultative" value={note} onChange={setNote}/><Action label="Garder ma note" onPress={()=>setPhase('montant')}/></>:null}</View>;
}

// ===================================================================
//  INVESTISSEMENT FORM — Wizard 3 étapes (Infos → Planning → Résumé)
// ===================================================================
const INVEST_STEPS = ['Infos', 'Planning', 'Résumé'];

export function InvestissementForm({initial,onSave,onClose}:{initial?:Partial<Investissement>;onSave:(v:Omit<Investissement,'id'>)=>void;onClose:()=>void}){
 const contexte=useAppStore(),[etape,setEtape]=useState(0),[nom,setNom]=useState(initial?.libelle||''),[type,setType]=useState<TypeInvestissement>(initial?.type||'cotisation'),[montant,setMontant]=useState(String(initial?.montantPeriodique||'')),[frequence,setFrequence]=useState(initial?.frequence||'Mensuel'),[debut,setDebut]=useState(initial?.dateDebut||''),[fin,setFin]=useState(initial?.dateFin||''),[retour,setRetour]=useState(String(initial?.retourMontant||'')),[dateRetour,setDateRetour]=useState(initial?.retourDate||''),[sur,setSur]=useState(initial?.retourSur!==false),[commentaire,setCommentaire]=useState(initial?.commentaire||''),[annexe,setAnnexe]=useState<'frequence'|'note'|'resume'>(),[page,setPage]=useState(0),[erreur,setErreur]=useState('');
 const steps=type==='cotisation'?['Infos','Planning','Retour','Vérifier']:['Infos','Planning','Vérifier'],courant=steps[etape],n=Number(montant.replace(/\s/g,'').replace(',','.')),r=Number(retour.replace(/\s/g,'').replace(',','.'));
 const suivant=()=>{if(courant==='Infos'&&(!nom.trim()||!Number.isFinite(n)||n<=0)){setErreur('Précisez le nom et un montant positif.');return;}if(courant==='Planning'&&(!/^\d{4}-\d{2}-\d{2}$/.test(debut)||fin&&fin<debut)){setErreur('Choisissez des dates de planning valides.');return;}if(courant==='Retour'&&retour&&(!Number.isFinite(r)||r<0||!dateRetour)){setErreur('Précisez un retour positif et sa date, ou laissez le retour vide.');return;}setErreur('');if(etape<steps.length-1){setEtape(e=>e+1);return;}onSave({libelle:nom.trim(),type,montantPeriodique:n,frequence,dateDebut:debut,dateFin:fin||undefined,retourMontant:type==='cotisation'&&retour?r:undefined,retourDate:type==='cotisation'?dateRetour||undefined:undefined,retourSur:sur,statut:initial?.statut||'actif',commentaire:commentaire||undefined});useAppStore.getState().memoriserSuggestion((contexte.contexteMini?.id||'personnel')+'|consultation.investissements.libelle',nom);onClose();};
 const details=[{label:'Type',valeur:type==='cotisation'?'Cotisation':'Épargne programmée'},{label:'Fréquence',valeur:frequence},{label:'Début',valeur:formatDateDisplay(debut)||'À préciser'},{label:'Fin',valeur:formatDateDisplay(fin)||'Non précisée'},{label:'Retour attendu',valeur:retour?formatMontant(r):'Non défini'},{label:'Date du retour',valeur:formatDateDisplay(dateRetour)||'Non définie'},{label:'Retour garanti',valeur:sur?'Oui':'Non'},{label:'Note',valeur:commentaire||'Aucune'}];
 return <ScrollView contentContainerStyle={u.contenu} keyboardShouldPersistTaps="handled"><StepHeader steps={steps} current={etape}/>{erreur?<Message erreur texte={erreur}/>:null}{courant==='Infos'?<><Text style={u.section}>Quel investissement suivre ?</Text><Champ zoneId="consultation.investissements.libelle" label="Nom de l’investissement" value={nom} onChange={setNom}/><View style={u.wrap}><Choix label="Cotisation avec retour" actif={type==='cotisation'} onPress={()=>setType('cotisation')}/><Choix label="Épargne programmée" actif={type==='epargne_programmee'} onPress={()=>setType('epargne_programmee')}/></View><Champ zoneId="consultation.investissements.montant" label="Montant périodique (FCFA)" value={montant} onChange={setMontant} clavier="decimal-pad"/></>:courant==='Planning'?<><LienFiche label={'Fréquence : '+frequence} onPress={()=>{setAnnexe('frequence');setPage(0);}}/><DateProgramme label="Début de l’investissement" value={debut} onChange={setDebut}/><DateProgramme label="Fin de l’investissement (facultatif)" value={fin} onChange={setFin}/></>:courant==='Retour'?<><Champ label="Retour attendu (FCFA, facultatif)" value={retour} onChange={setRetour} clavier="decimal-pad"/><DateProgramme label="Date du retour attendu" value={dateRetour} onChange={setDateRetour}/><Choix label="Ce retour est garanti" actif={sur} onPress={()=>setSur(!sur)}/></>:<><Text style={u.section}>{nom}</Text><Text style={u.texte}>{formatMontant(n)} · {frequence}</Text><Text style={u.meta}>À partir du {formatDateDisplay(debut)}</Text><LienFiche label="Vérifier les autres détails" onPress={()=>{setPage(0);setAnnexe('resume');}}/><LienFiche label={commentaire?'Modifier ma note':'Ajouter une note'} onPress={()=>setAnnexe('note')}/></>}
 <WizardNav isFirst={etape===0} onBack={()=>setEtape(e=>Math.max(0,e-1))} onNext={suivant} nextLabel={etape<steps.length-1?'Suivant':contexte.contexteRevision?'Garder dans ma préparation':contexte.onboardingDone?'Examiner l’impact':'Confirmer l’investissement'}/>
 <FicheInfo visible={!!annexe} onClose={()=>setAnnexe(undefined)} cleContenu={'invest|'+annexe+'|'+page} titre={annexe==='frequence'?'Quel rythme ?':annexe==='note'?'Votre note':'Détails de l’investissement'} valeur="" unite="" explication="" details={annexe==='resume'?details.slice(page*3,page*3+3):undefined} contenuApres={<View style={{gap:12}}>{annexe==='frequence'?<>{FREQ_INVEST.slice(page*3,page*3+3).map(f=><Choix key={f} label={f} actif={f===frequence} onPress={()=>{setFrequence(f);setAnnexe(undefined);}}/>)}{page>0?<LienFiche label="Rythmes précédents" onPress={()=>setPage(p=>p-1)}/>:null}{FREQ_INVEST.length>(page+1)*3?<LienFiche label="Autres rythmes" onPress={()=>setPage(p=>p+1)}/>:null}</>:annexe==='note'?<><Champ label="Note de l’investissement" value={commentaire} onChange={setCommentaire}/><Action label="Garder ma note" onPress={()=>setAnnexe(undefined)}/></>:annexe==='resume'?<>{page>0?<LienFiche label="Détails précédents" onPress={()=>setPage(p=>p-1)}/>:null}{details.length>(page+1)*3?<LienFiche label="Voir les autres détails" onPress={()=>setPage(p=>p+1)}/>:null}</>:null}</View>}/></ScrollView>;
}

// ---- Item Row ----
function ItemRow({ title, subtitle, date, amount, tag, onEdit, onDelete, onProgramme,programmeLie,cible }: {
  title: string;
  subtitle?: string;
  date?: string;
  amount: number;
  tag?: string;
  onEdit: () => void;
  onDelete: () => void;
  onProgramme?: () => void;
  programmeLie?:boolean;
  cible?:CibleAjustement;
}) {
  const [ouvert,setOuvert]=useState(false),[plus,setPlus]=useState(false),[poste,setPoste]=useState(false),[ajuster,setAjuster]=useState(false);
  const carteDepense=useWindowDimensions().width<=480&&!!cible&&['charge','besoin','engagement'].includes(cible.type);
  return <View style={{paddingVertical:carteDepense?4:8,borderBottomWidth:carteDepense?0:1,borderColor:Colors.hairline}}>
   <TouchableDepense cible={cible&&['charge','besoin','engagement'].includes(cible.type)?cible:undefined} accessibilityRole="button" testID={carteDepense?'f4-expense-card':undefined} accessibilityLabel={'Consulter '+title} onPress={()=>{setPlus(false);setOuvert(true);}} style={[{minHeight:64,flexDirection:'row',alignItems:'center',gap:12,paddingVertical:8},carteDepense&&expenseList.card]}>{carteDepense?<ExpenseSurface/>:null}<View style={{flex:1,minWidth:0}}><Text style={s.itemTitle}>{title}</Text>{subtitle?<Text style={s.itemSub}>{subtitle}</Text>:null}{date?<Text style={s.itemSub}>{date}</Text>:null}</View><Text style={[s.itemAmount,{marginRight:0,flexShrink:1},carteDepense&&expenseList.amount]}>{formatMontant(amount)} ›</Text></TouchableDepense>
   {cible&&['besoin','engagement'].includes(cible.type)?<AccesListe cible={{posteId:cible.id}} style={{alignSelf:'flex-end'}}/>:null}
   {programmeLie&&onProgramme?<LienFiche label="Détails de la Mini-F4" onPress={onProgramme}/>:null}
   {ajuster&&cible?<EspaceExplication mode="ajuster" cible={cible} onClose={()=>setAjuster(false)}/>:null}
   {poste&&cible?<EspaceExplication mode="poste" cible={cible} onClose={()=>setPoste(false)} onPlanification={()=>{setPoste(false);onEdit();}} onOptionsPoste={()=>{setPoste(false);setPlus(true);setOuvert(true);}}/>:null}
   <FicheInfo visible={ouvert} titre={title} valeur={formatMontant(amount)} unite="" explication="Montant de référence déclaré." onClose={()=>setOuvert(false)} contenuAvant={subtitle||date?<Text style={{color:Colors.inkSoft,fontSize:14,lineHeight:21}}>{[subtitle,date,tag].filter(Boolean).join(' · ')}</Text>:undefined} contenuApres={<View style={{gap:12}}>{cible&&['charge','besoin','engagement'].includes(cible.type)?<ListePoste type={cible.type as TypePoste} id={cible.id}/>:null}<Button label="Modifier ce poste" onPress={()=>{setOuvert(false);onEdit();}}/>{cible&&['charge','besoin','engagement'].includes(cible.type)?<LienFiche label="Ajuster cette dépense" onPress={()=>{setOuvert(false);setAjuster(true);}}/>:null}<LienFiche label="Plus d’actions sur ce poste" onPress={()=>setPlus(!plus)}/>{plus?<>{cible?<LienFiche label="Comprendre et ajuster ce poste" onPress={()=>{setOuvert(false);setPoste(true);}}/>:null}{onProgramme?<LienFiche label={programmeLie?'Ouvrir la Mini-F4 liée':'Suivre comme Mini-F4'} accessibilityLabel={'Suivre '+title+' comme programme'} onPress={()=>{setOuvert(false);onProgramme();}}/>:null}<LienFiche label="Supprimer ce poste" onPress={()=>{setOuvert(false);onDelete();}}/></>:null}</View>}/>
  </View>;
}

// ---- Helpers for date display ----
function formatDateDisplay(dateStr?: string): string | undefined {
  if (!dateStr) return undefined;
  try {
    return format(new Date(dateStr), 'd MMMM yyyy', { locale: fr });
  } catch {
    return dateStr;
  }
}

function getChargeSubtitle(c: Charge): string {
  if(c.budget)return 'Budget '+(c.budget.periode==='semaine'?'hebdomadaire':c.budget.periode==='mois'?'mensuel':'de la période');
  if(c.periode==='Mensuel'&&c.regleMensuelle)return libelleRegleMensuelle(c)+' · '+c.type;
  let sub = `${c.periode}`;
  if (c.jourDuMois) sub += ` · le ${c.jourDuMois} du mois`;
  sub += ` · ${c.type}`;
  if (c.echelonne) sub += ' · échelonné';
  if (c.tranchesHebdo && c.tranchesHebdo.length > 0) sub += ` · ${c.tranchesHebdo.length} tranche(s)`;
  if (c.periodesException && c.periodesException.length > 0) sub += ` · ${c.periodesException.length} exception(s)`;
  if (c.periodesExclusion && c.periodesExclusion.length > 0) sub += ` · ${c.periodesExclusion.length} exclusion(s)`;
  return sub;
}

function getChargeDate(c: Charge): string | undefined {
  if (c.periode === 'Ponctuel' && c.dateSpecifique) return formatDateDisplay(c.dateSpecifique);
  if (c.dateDebut) return `Début : ${formatDateDisplay(c.dateDebut)}`;
  return undefined;
}

// ---- Main Component ----
function EpargneConsultation({depart}:{depart?:'reserve'}){
 const s=useAppStore(),[vue,setVue]=useState<'choix'|'regles'|'reserve'>(depart||(s.contexteRevision?'regles':'choix')),[page,setPage]=useState(0),[regle,setRegle]=useState<string>(),[form,setForm]=useState(false),[sens,setSens]=useState<'vers_epargne'|'vers_solde'>(),[retrait,setRetrait]=useState(false);
 const selection=s.epargnesRegulieres.find(r=>r.id===regle),fermer=()=>{setForm(false);setSens(undefined);setRegle(undefined);setRetrait(false);};
 return <View style={{padding:16,gap:12}}>{vue==='choix'?<><LienFiche label="Mon épargne programmée" detail={s.epargnesRegulieres.length+' règle(s) de contribution'} onPress={()=>setVue('regles')}/><LienFiche label="Ma réserve et ses mouvements" detail={formatMontant(s.epargne.solde)+' disponibles dans la réserve'} onPress={()=>setVue('reserve')}/></>:vue==='regles'?<><Text style={u.section}>Mon épargne programmée</Text><Text style={u.meta}>Prévisions de mise de côté · réserve réelle : {formatMontant(s.epargne.solde)}</Text>{s.epargnesRegulieres.slice(page*3,page*3+3).map(r=><LienFiche key={r.id} label={r.libelle} detail={formatMontant(r.montant)+' · '+r.frequence} onPress={()=>setRegle(r.id)}/>)}{page>0?<LienFiche label="Règles précédentes" onPress={()=>setPage(p=>p-1)}/>:null}{s.epargnesRegulieres.length>(page+1)*3?<LienFiche label="Autres règles d’épargne" onPress={()=>setPage(p=>p+1)}/>:null}<Action label="Programmer une mise de côté" onPress={()=>{setRegle(undefined);setForm(true);}}/>{!s.contexteRevision?<LienFiche label="Consulter ma réserve réelle" onPress={()=>{setPage(0);setVue('reserve');}}/>:null}</>:<><Text style={u.section}>{formatMontant(s.epargne.solde)} dans la réserve</Text><View style={u.wrap}><Action label="Vers l’épargne" onPress={()=>setSens('vers_epargne')}/><Action secondaire label="Vers mon solde" onPress={()=>setSens('vers_solde')}/></View>{s.epargne.transferts.slice().reverse().slice(page*3,page*3+3).map(t=><View key={t.id}><Text style={u.texte}>{t.sens==='vers_solde'?'Vers le disponible':'Vers l’épargne'} · {formatMontant(t.montant)}</Text><Text style={u.meta}>{formatDateDisplay(t.date)}</Text></View>)}{s.epargne.transferts.length>(page+1)*3?<LienFiche label="Autres transferts" onPress={()=>setPage(p=>p+1)}/>:null}<LienFiche label="Revenir à l’épargne programmée" onPress={()=>{setPage(0);setVue('regles');}}/></>}
 <FicheInfo visible={!!selection&&!form} onClose={fermer} titre={selection?.libelle||'Épargne programmée'} valeur={selection?formatMontant(selection.montant):''} unite="" explication={selection?.frequence||''} contenuApres={<View style={{gap:12}}>{retrait?<><Text style={u.texte}>Ce retrait arrête la programmation. Les transferts passés restent conservés.</Text><Action label="Confirmer le retrait de la règle" onPress={()=>{if(selection)s.deleteEpargneReguliere(selection.id);fermer();}}/></>:<><Action label="Modifier cette programmation" onPress={()=>setForm(true)}/><LienFiche label="Retirer cette programmation" onPress={()=>setRetrait(true)}/></>}</View>}/>
 <BottomSheet visible={form} fullScreen contenuFixe title="Préparer mon épargne" onClose={fermer}><EpargneRegleForm initial={selection} onClose={fermer} onSave={r=>{if(selection)s.updateEpargneReguliere(selection.id,r);else s.addEpargneReguliere(r);fermer();}}/></BottomSheet>
 <BottomSheet visible={!!sens} fullScreen contenuFixe title="Transfert réel" onClose={fermer}>{sens?<EpargneTransfertForm sens={sens} soldeDisponible={s.soldeActuel} soldeEpargne={s.epargne.solde} onClose={fermer} onSave={(n,type,commentaire,options)=>{if(sens==='vers_epargne')s.transfererVersEpargne(n,type,commentaire,options);else s.transfererVersDisponible(n,commentaire,options);}}/>:null}</BottomSheet>
 </View>;
}

export default function ConsultationScreen({
  onTerminer,
  parcours = false,
  initialTab = 'SORTIES', initialRubrique='TOUTES', ciblee=false, initialObjet, guide,
}: {
  onTerminer: () => void;
  /** Accompagnement du parcours de départ : la partie affichée, et le résumé entre deux parties. */
  guide?:{partie:(p:'depenses'|'dettes'|'entrees')=>void;entre:(finie:'depenses'|'dettes',continuer:()=>void)=>void};
  /** Mode parcours guidé : bandeau compact + deux phases (sorties puis entrées). */
  parcours?: boolean;
  initialObjet?:{type:string;id:string};initialTab?: MainTab; initialRubrique?:ActiveTab; ciblee?:boolean;
}) {
  const store = useAppStore();
  const [retourARecevoir,setRetourARecevoir]=useState<string>();
  const navProgrammes=useProgrammesNavigation();
  const [receptionHistorique,setReceptionHistorique]=useState<string>();
  const resultatPartiels=useResultatsFinanciers(),partiels=restesDusConsultation(store,resultatPartiels),engagementsCourants=engagementsActifs(store,resultatPartiels),besoinsCourants=besoinsActifs(store,resultatPartiels);
  const chargesRecurrentes=store.charges.filter(c=>c.periode!=='Ponctuel'&&!c.echelonne);
  const ponctuelles=store.charges.filter(c=>c.periode==='Ponctuel'||c.echelonne).filter(c=>{const es=resultatPartiels.plan.echeances.filter(e=>e.source.type==='charge'&&e.source.id===c.id);return es.length?es.some(e=>e.reste>0&&e.dateISO>=jourISO()):!c.echeances?.every(e=>e.payee);});
  const sourceLiee=(type:string,id:string)=>!!programmePourSource(store.programmes,type,id);
  const ouvrirProgramme=(type:'charge'|'besoin'|'engagement',item:any)=>{
    let date=item.dateSpecifique?.slice(0,10)||item.datePrevue?.slice(0,10)||item.datePrevueRemb?.slice(0,10)||'';
    if(type==='charge'&&!date){for(let i=0;i<370;i++){const d=new Date();d.setDate(d.getDate()+i);if(chargeEstApplicableLeJour(item,d)){date=jourISO(d);break;}}}
    const lie=programmePourSource(store.programmes,type,item.id,date||undefined);
    if(lie)navProgrammes.ouvrir(lie.id);else navProgrammes.creer({titre:item.libelle,budget:item.montant,dateISO:date||undefined,source:{type,id:item.id,dateISO:date}});
  };
  const mini=!!store.contexteMini;
  const [mainTab, setMainTab] = useState<MainTab>(initialTab);
  const [etapeSorties,setEtapeSorties]=useState(0),[reserve,setReserve]=useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>(parcours?'CHARGES':initialRubrique);
  const [activeSheet, setActiveSheet] = useState<null | 'charge' | 'engagement' | 'besoin' | 'entree' | 'epargne_in' | 'epargne_out' | 'investissement'>(initialObjet?.type as 'charge'||null);
  const [editItem, setEditItem] = useState<any>(()=>initialObjet?[...store.charges,...store.besoins,...store.engagements].find(x=>x.id===initialObjet.id):null);

  const openAdd = (type: typeof activeSheet) => { setEditItem(null); setActiveSheet(type); };
  const openEdit = (type: typeof activeSheet, item: any) => { setEditItem(item); setActiveSheet(type); };
  const closeSheet = () => { setActiveSheet(null); setEditItem(null); };

  // ── Saisie rapide (façon Rappels) : crée directement l'élément avec
  // des valeurs par défaut sensées. Les détails fins (fréquence,
  // tranches, échéances, exceptions…) se complètent ensuite via ✏️.
  const quickAddCharge = (libelle: string, montant: number) => {
    store.addCharge({
      libelle,
      montant,
      type: 'Fixe',
      periode: mini?'Ponctuel':'Mensuel',
      dateSpecifique:mini?jourISO():undefined,
      dateEffet: new Date().toISOString(),
    });
  };
  const quickAddEngagement = (libelle: string, montant: number) => {
    store.addEngagement({
      libelle,
      montant,
      echelonne: false,
    });
  };
  const quickAddBesoin = (libelle: string, montant: number) => {
    store.addBesoin({
      libelle,
      montant,
    });
  };

  // Total Calculations — déléguées au moteur unique (mois en cours)
  const periodeCourante = new Date();
  const debutMoisCourant = new Date(periodeCourante.getFullYear(), periodeCourante.getMonth(), 1);
  const finMoisCourant = new Date(periodeCourante.getFullYear(), periodeCourante.getMonth() + 1, 0);

  const baseDiagnostic = {
    soldeInitial: store.soldeActuel,
  };

  const diagnosticCharges = construireDiagnostic(
    { ...baseDiagnostic, charges: store.charges, contexteBudget:store,referenceBudgetISO:jourISO(), entrees: [], engagements: [], besoins: [] , programmes: store.programmes },
    debutMoisCourant,
    finMoisCourant,
  );
  const diagnosticEngagements = construireDiagnostic(
    { ...baseDiagnostic, charges: [], entrees: [], engagements: store.engagements, besoins: [] },
    debutMoisCourant,
    finMoisCourant,
  );
  const diagnosticBesoins = construireDiagnostic(
    { ...baseDiagnostic, charges: [], entrees: [], engagements: [], besoins: store.besoins },
    debutMoisCourant,
    finMoisCourant,
  );
  const diagnosticEntrees = construireDiagnostic(
    { ...baseDiagnostic, charges: [], entrees: store.entrees, engagements: [], besoins: [] },
    debutMoisCourant,
    finMoisCourant,
  );
  const diagnosticInvestissements = construireDiagnostic(
    {
      ...baseDiagnostic,
      charges: [],
      entrees: [],
      engagements: [],
      besoins: [],
      investissements: store.investissements,
    },
    debutMoisCourant,
    finMoisCourant,
  );

  const totalEntrees = diagnosticEntrees.totalEntrees;
  const totalCharges = diagnosticCharges.totalSorties;
  const totalEngagements = diagnosticEngagements.totalSorties;
  const totalBesoins = diagnosticBesoins.totalSorties;
  const totalSorties = totalCharges + totalEngagements + totalBesoins;

  const totalInvestiPeriodique = diagnosticInvestissements.totalPlacements;

  const getSubTabTotal = () => {
    switch (activeTab) {
      case 'CHARGES': return { label: 'Total charges', amount: totalCharges };
      case 'ENGAGEMENT': return { label: 'Total engagements', amount: totalEngagements };
      case 'BESOINS': return { label: 'Total besoins', amount: totalBesoins };
      case 'EPARGNE': return { label: "Solde d'épargne", amount: store.epargne.solde };
      case 'INVESTISSEMENT': return { label: 'Sorties périodiques investies', amount: totalInvestiPeriodique };
      default: return { label: 'Total des sorties', amount: totalSorties };
    }
  };

  const currentDisplayAmount = mainTab === 'ENTREES' ? (totalEntrees + store.soldeActuel) : getSubTabTotal().amount;
  const currentDisplayLabel = mainTab === 'ENTREES' ? 'Total des entrées (avec solde)' : getSubTabTotal().label;

  // ✅ Totaux issus du moteur unique (tranches, exceptions, exclusions, échéances)
  const chargesMensuelles = diagnosticCharges.totalSorties;
  const ponctuelChargesCeMois = 0;

  const totalMoisGlobal = totalSorties;

  // Stats dynamiques selon l'onglet actif
  const getStatsMois = (): number => {
    switch (activeTab) {
      case 'CHARGES': return chargesMensuelles + ponctuelChargesCeMois;
      case 'ENGAGEMENT': return totalEngagements;
      case 'BESOINS': return totalBesoins;
      case 'EPARGNE': return store.epargne.solde;
      case 'INVESTISSEMENT': return totalInvestiPeriodique;
      default: return totalMoisGlobal;
    }
  };

  const getStatsLabel = (): string => {
    switch (activeTab) {
      case 'CHARGES': return 'Mois (Charges)';
      case 'ENGAGEMENT': return 'Mois (Engagements)';
      case 'BESOINS': return 'Mois (Besoins)';
      case 'EPARGNE': return 'Épargne actuelle';
      case 'INVESTISSEMENT': return 'Mois (Investissements)';
      default: return 'Mois (Total Sorties)';
    }
  };

  const statsMois = getStatsMois();

  // Le financement (épargne, placements) vit désormais dans les Réglages :
  // ce n'est pas une dépense de gestion quotidienne.
  const subTabs: ActiveTab[] = ['TOUTES', 'CHARGES', 'ENGAGEMENT', 'BESOINS'];
  const canContinue = store.entrees.length > 0 || store.soldeActuel > 0 || chargesRecurrentes.length > 0;
  const ordi = useBreakpoint() === 'ordi';

  const getSheetTitle = () => {
    if (activeSheet === 'charge') return editItem ? 'Modifier la charge' : 'Ajouter une charge';
    if (activeSheet === 'engagement') return editItem ? "Modifier l'engagement" : 'Nouvel engagement';
    if (activeSheet === 'besoin') return editItem ? 'Modifier le besoin' : 'Nouveau besoin';
    if (activeSheet === 'entree') return editItem ? "Modifier l'entrée" : 'Nouvelle entrée';
    if (activeSheet === 'epargne_in') return 'Solde → Épargne';
    if (activeSheet === 'epargne_out') return 'Épargne → Solde';
    if (activeSheet === 'investissement') return editItem ? "Modifier l'investissement" : 'Nouvel investissement';
    return '';
  };

  const getFabAction = () => {
    if (mainTab === 'ENTREES') return () => openAdd('entree');
    if (activeTab === 'CHARGES') return () => openAdd('charge');
    if (activeTab === 'ENGAGEMENT') return () => openAdd('engagement');
    if (activeTab === 'BESOINS') return () => openAdd('besoin');
    if (activeTab === 'EPARGNE') return () => openAdd('epargne_in');
    if (activeTab === 'INVESTISSEMENT') return () => openAdd('investissement');
    return () => openAdd('charge');
  };

  const partie=mainTab==='ENTREES'?'entrees' as const:etapeSorties===0?'depenses' as const:'dettes' as const;
  useEffect(()=>{guide?.partie(partie);},[partie]);
  // Les rubriques de la maquette : depuis « Mes informations » comme dans le parcours de départ.
  const rubrique=parcours?(mainTab==='SORTIES'?(['CHARGES','ENGAGEMENT','BESOINS'] as const)[etapeSorties]:undefined):ciblee&&mainTab==='SORTIES'&&(activeTab==='CHARGES'||activeTab==='ENGAGEMENT'||activeTab==='BESOINS')?activeTab:undefined;
  const rythmes=parcours?(mainTab==='ENTREES'?'entree' as const:undefined):ciblee?(mainTab==='ENTREES'?'entree' as const:activeTab==='EPARGNE'?'epargne' as const:activeTab==='INVESTISSEMENT'?'investissement' as const:undefined):undefined;
  if(rythmes){
    return <View style={{flex:1}}>
      {receptionHistorique?<EntreesReelles initialOuvert historiqueSeul initialEncaissementId={receptionHistorique} onClose={()=>setReceptionHistorique(undefined)}/>:null}
      <RubriqueRythmes key={rythmes} type={rythmes} etape={parcours?{rang:1,total:1,sur:'MES ENTRÉES',bouton:mini?'Lancer le diagnostic':'Terminer',suite:onTerminer}:undefined} onRetour={parcours?()=>setMainTab('SORTIES'):onTerminer}
        onRetourRecu={rythmes==='investissement'&&!store.contexteRevision?setRetourARecevoir:undefined}
        onAncienne={x=>openEdit(rythmes==='entree'?'entree':'investissement',x)}
        tete={rythmes==='entree'&&mini?<View style={{padding:12,gap:4}}><Text style={s.groupLabel}>SOLDE DISPONIBLE DU PROJET</Text><Text style={s.itemAmount}>{formatMontant(store.soldeActuel)}</Text></View>
          :rythmes==='epargne'?<View style={{borderWidth:1,borderColor:'#f1c77759',borderRadius:14,padding:12,marginBottom:8}}><Text style={s.groupLabel}>MA RÉSERVE</Text><Text style={{color:Colors.accent,fontSize:26,fontWeight:'700'}}>{formatMontant(store.epargne.solde)}</Text><LienFiche label="Transférer (solde réel)" onPress={()=>setReserve(true)}/></View>:undefined}
        pied={rythmes==='entree'&&!mini?<View style={{paddingTop:8}}><EntreesReelles/></View>:undefined}/>
      {activeSheet==='entree'||activeSheet==='investissement'?<BottomSheet visible onClose={closeSheet} title={getSheetTitle()} fullScreen>
        {activeSheet==='entree'?<EntreeForm initial={editItem} onSave={e=>store.updateEntree(editItem.id,e)} onClose={closeSheet}/>:<InvestissementForm initial={editItem} onSave={v=>store.updateInvestissement(editItem.id,v)} onClose={closeSheet}/>}
      </BottomSheet>:null}
      <BottomSheet visible={reserve} fullScreen title="Ma réserve" onClose={()=>setReserve(false)}>{reserve?<EpargneConsultation depart="reserve"/>:null}</BottomSheet>
      {retourARecevoir?<RecevoirRetourCotisation id={retourARecevoir} onClose={()=>setRetourARecevoir(undefined)}/>:null}
    </View>;
  }
  if(rubrique){
    const etape=parcours?{rang:etapeSorties+1,total:3,suite:()=>{const continuer=()=>etapeSorties<2?setEtapeSorties(etapeSorties+1):setMainTab('ENTREES');if(guide&&etapeSorties!==1)guide.entre(etapeSorties?'dettes':'depenses',continuer);else continuer();}}:undefined;
    const retour=parcours?(etapeSorties?()=>setEtapeSorties(etapeSorties-1):undefined):onTerminer;
    return <View style={{flex:1}}>
      {rubrique==='CHARGES'?<DepensesHabituelles etape={etape} postes={[...chargesRecurrentes,...ponctuelles.filter(c=>(c.dateSpecifique||'')>=jourISO())]} onRetour={retour} onAncienne={c=>openEdit('charge',c)} onProgramme={mini||parcours?undefined:c=>ouvrirProgramme('charge',c)}/>
      :<RubriqueSommes key={rubrique} type={rubrique==='BESOINS'?'besoin':'engagement'} etape={etape} onRetour={retour} ponctuelles={rubrique==='BESOINS'?ponctuelles:[]} onAncienneCharge={c=>openEdit('charge',c)} onAncienne={x=>openEdit(rubrique==='BESOINS'?'besoin':'engagement',x)} onProgramme={mini||parcours?undefined:x=>ouvrirProgramme(rubrique==='BESOINS'?'besoin':'engagement',x)}/>}
      {activeSheet==='charge'?<ChargeForm initial={editItem} onSave={editItem?c=>store.updateCharge(editItem.id,c):store.addCharge} onClose={closeSheet}/>:null}
      {activeSheet==='engagement'||activeSheet==='besoin'?<BottomSheet visible onClose={closeSheet} title={getSheetTitle()} fullScreen>
        {activeSheet==='engagement'?<EngagementForm initial={editItem} onSave={e=>store.updateEngagement(editItem.id,e)} onClose={closeSheet}/>:<BesoinForm initial={editItem} onSave={b=>store.updateBesoin(editItem.id,b)} onClose={closeSheet}/>}
      </BottomSheet>:null}
    </View>;
  }

  return (
    <View style={{ flex: 1 }}>
      {/* Bandeau discret en mode parcours : la place est laissée aux données */}
      {parcours||ciblee ? (
        <View style={s.bandeau}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.bandeauEtape}>{parcours?(mainTab==='SORTIES'?'MES SORTIES':'MES ENTRÉES'):'MES INFORMATIONS'}</Text>
            <Text style={[s.bandeauMontant,{fontSize:22,lineHeight:29}]}>{mainTab==='ENTREES'?'Mes entrées financières':ciblee?({TOUTES:'Mes sorties',CHARGES:'Mes dépenses habituelles',ENGAGEMENT:'Mes dettes et engagements',BESOINS:'Mes besoins et projets',EPARGNE:'Mon épargne',INVESTISSEMENT:'Mes investissements'}[activeTab]):'Mes dépenses à prévoir'}</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button" onPress={() => (parcours&&mainTab === 'SORTIES' ? setMainTab('ENTREES') : onTerminer())}
            style={s.bandeauAction}
          >
            <Text style={s.bandeauActionTexte}>
              {!parcours?'Retour':mainTab === 'SORTIES' ? 'Entrées ›' : mini?'Lancer le diagnostic':'Terminer'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
      <View style={s.header}>
        <View style={s.headerTop}>
          <Text style={s.headerTitle}>
            {mainTab === 'ENTREES' ? 'Entrées financières' : 'Sorties financières'}
          </Text>
          <TouchableOpacity
            onPress={onTerminer}
            disabled={!canContinue}
            style={[s.terminerBtn, !canContinue && { opacity: 0.4 }]}
          >
            <Text style={s.terminerText}>Terminer</Text>
          </TouchableOpacity>
        </View>
        <Text style={s.headerSub}>
          {mainTab === 'ENTREES'
            ? 'Suivez vos différents canaux de revenus et ressources financières'
            : 'Recensez vos charges, engagements, besoins, épargne et investissements'}
        </Text>

        <Text style={s.tabAmountLabel}>{currentDisplayLabel}</Text>
        <Text style={[s.totalAmount, mainTab === 'ENTREES' && { color: Colors.positive }]}>
          {currentDisplayAmount.toLocaleString('fr-FR')}
        </Text>
        <Text style={s.totalCurrency}>FCFA</Text>

        {/* Stats Section */}
        {mainTab === 'SORTIES' && (
          <View style={s.statsRow}>
            <View style={s.statItem}>
              <Text style={s.statVal}>{statsMois.toLocaleString('fr-FR')} FCFA</Text>
              <Text style={s.statLabel}>{getStatsLabel()}</Text>
            </View>
            <View style={s.statDivider} />
            <View style={s.statItem}>
              <Text style={s.statVal}>{(statsMois * 12).toLocaleString('fr-FR')} FCFA</Text>
              <Text style={s.statLabel}>Année</Text>
            </View>
          </View>
        )}

        {mainTab === 'ENTREES' && (
          <View style={s.statsRow}>
            <View style={s.statItem}>
              <Text style={s.statVal}>{store.soldeActuel.toLocaleString('fr-FR')} FCFA</Text>
              <Text style={s.statLabel}>Solde disponible</Text>
            </View>
          </View>
        )}
      </View>
      )}

      {/* Main Double Tabs System (Entrées / Sorties) — masqué en mode parcours */}
      {parcours||ciblee ? null : (
      <View style={s.mainTabBar}>
        <TouchableOpacity
          onPress={() => setMainTab('ENTREES')}
          style={[s.mainTabItem, mainTab === 'ENTREES' && s.mainTabItemActive]}
        >
          <Text style={[s.mainTabText, mainTab === 'ENTREES' && s.mainTabTextActive]}>📥 ENTRÉES</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setMainTab('SORTIES')}
          style={[s.mainTabItem, mainTab === 'SORTIES' && s.mainTabItemActive]}
        >
          <Text style={[s.mainTabText, mainTab === 'SORTIES' && s.mainTabTextActive]}>📤 SORTIES</Text>
        </TouchableOpacity>
      </View>
      )}

      {/* Sub-Tabs System (Only visible inside SORTIES tab) */}
      {mainTab === 'SORTIES' && !ciblee && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabBar} contentContainerStyle={{ alignItems: 'center' }}>
          {subTabs.map(tab => (
            <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)} style={s.tabItem}>
              <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>
                {{TOUTES:'Tout',CHARGES:'Dépenses',ENGAGEMENT:'Engagements',BESOINS:'Besoins',EPARGNE:'Épargne',INVESTISSEMENT:'Placements'}[tab]}
              </Text>
              {activeTab === tab && <View style={s.tabIndicator} />}
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {receptionHistorique?<EntreesReelles initialOuvert historiqueSeul initialEncaissementId={receptionHistorique} onClose={()=>setReceptionHistorique(undefined)}/>:null}
      {/* Lists Rendering */}
      <View style={ordi ? s.zoneDeuxPanneaux : { flex: 1 }}>
      <ScrollView style={{ flex: 1, backgroundColor: Colors.card }} contentContainerStyle={{ paddingBottom: ordi ? 24 : 120 }}>

        {mainTab==='ENTREES'&&!mini&&<View style={{padding:16}}><EntreesReelles/></View>}
        {mainTab==='ENTREES'&&mini&&<View style={{padding:16,gap:4}}><Text style={s.groupLabel}>SOLDE DISPONIBLE DU PROJET</Text><Text style={s.itemAmount}>{formatMontant(store.soldeActuel)}</Text><Text style={s.itemSub}>Sommes réellement reçues. Les entrées attendues ci-dessous restent des prévisions.</Text><TouchableOpacity accessibilityRole="button" onPress={store.gererFondsMini} style={{minHeight:44,justifyContent:'center'}}><Text style={{color:Colors.accent,fontSize:14}}>Disponibilité et autres fonds ›</Text></TouchableOpacity></View>}
        {/* RENDER ENTRIES TAB */}
        {mainTab === 'ENTREES' && (
          <View style={{ paddingHorizontal: Spacing.md, paddingTop: Spacing.sm }}>
            {store.entrees.length === 0 ? (
              <View style={s.emptyWrap}>
                <Text style={s.emptyIcon}>💰</Text>
                <Text style={s.emptyText}>Pas d'entrée d'argent enregistrée pour l'instant</Text>
              </View>
            ) : (
              store.entrees.map(e => (
                <ItemRow
                  key={e.id}
                  title={e.libelle}
                  subtitle={`${e.periode}${e.jourDuMois ? ` · le ${e.jourDuMois}` : ''}`}
                  date={e.dateSpecifique ? formatDateDisplay(e.dateSpecifique) : undefined}
                  amount={e.montant}
                  onEdit={() => e.origineProgramme?Alert.alert('Entrée reçue','Ce retour est tracé dans l’historique du projet. Son montant est déjà inclus dans le solde F4.'):e.dejaRecue?setReceptionHistorique(e.id):openEdit('entree', e)}
                  onDelete={() => e.origineProgramme?Alert.alert('Entrée reçue','Le retour reste conservé pour la traçabilité.'):sourceLiee('engagement',e.id) ? Alert.alert('Programme lié','Cette source est conservée pour la traçabilité. Ajustez ou clôturez son programme.') : Alert.alert('Supprimer ?', e.libelle, [
                    { text: 'Annuler' },
                    { text: 'Supprimer', onPress: () => store.deleteEntree(e.id), style: 'destructive' },
                  ])}
                />
              ))
            )}
          </View>
        )}

        {/* RENDER OUTPUTS / SORTIES TABS */}
        {mainTab === 'SORTIES' && (
          <>
            {/* CHARGES Sub-section */}
            {(activeTab === 'TOUTES' || activeTab === 'CHARGES') && (
              <View style={{ paddingHorizontal: Spacing.md }}>
                {activeTab === 'TOUTES' && chargesRecurrentes.length > 0 && <Text style={s.groupLabel}>CHARGES</Text>}

                {/* Saisie rapide façon "Rappels" : "Loyer 100000" + Entrée → ajouté instantanément */}
                {activeTab === 'CHARGES' && (
                  <QuickAddBar
                    placeholder="Ajoutez une charge (ex: Loyer 100000)"
                    onAdd={quickAddCharge}
                    rubrique="charge"
                    accentColor={Colors.blue}
                  />
                )}

                {chargesRecurrentes.length === 0 && activeTab !== 'TOUTES' ? (
                  <View style={s.emptyWrap}>
                    <Icone nom="finances" taille={30} couleur={Colors.gray300} />
                    <Text style={s.emptyText}>Pas de charge enregistrée pour l'instant</Text>
                  </View>
                ) : (
                  chargesRecurrentes.map(c => {
                    // Pour une charge Variable avec tranches, le montant "brut" n'a plus de sens :
                    // on affiche le montant réellement calculé pour aujourd'hui.
                    const aDesTranches = !c.budget && c.type === 'Variable' && (c.tranchesHebdo?.length ?? 0) > 0;
                    const montantAffiche = aDesTranches
                      ? getMontantChargePourDate(c, new Date())
                      : c.montant;

                    return (
                      <ItemRow
                        key={c.id}
                        title={c.libelle}
                        subtitle={getChargeSubtitle(c) + (aDesTranches ? ' · montant du jour' : '')}
                        date={getChargeDate(c)}
                        amount={montantAffiche}
                        tag={c.categorie}
                        cible={{type:'charge',id:c.id}} onEdit={() => openEdit('charge', c)}
                        programmeLie={sourceLiee('charge',c.id)} onProgramme={parcours||mini?undefined:()=>ouvrirProgramme('charge',c)}
                        onDelete={() => sourceLiee('charge',c.id) ? Alert.alert('Programme lié','Cette source est conservée pour la traçabilité. Ajustez ou clôturez son programme.') : Alert.alert('Supprimer ?', c.libelle, [
                          { text: 'Annuler' },
                          { text: 'Supprimer', onPress: () => store.deleteCharge(c.id), style: 'destructive' },
                        ])}
                      />
                    );
                  })
                )}
              </View>
            )}

            {/* ENGAGEMENTS Sub-section */}
            {(activeTab === 'TOUTES' || activeTab === 'ENGAGEMENT') && (
              <View style={{ paddingHorizontal: Spacing.md }}>
                {activeTab === 'TOUTES' && engagementsCourants.length > 0 && <Text style={s.groupLabel}>ENGAGEMENTS</Text>}

                {activeTab === 'ENGAGEMENT' && (
                  <QuickAddBar
                    placeholder="Ajoutez un engagement (ex: Remb. Jean 50000)"
                    onAdd={quickAddEngagement}
                    rubrique="engagement"
                    accentColor={Colors.blue}
                  />
                )}

                {engagementsCourants.length === 0 && !partiels.length && activeTab !== 'TOUTES' ? (
                  <View style={s.emptyWrap}>
                    <Icone nom="plan" taille={30} couleur={Colors.gray300} />
                    <Text style={s.emptyText}>Pas d'engagement enregistré pour l'instant</Text>
                  </View>
                ) : (
                  engagementsCourants.map(e => (
                    <ItemRow
                      key={e.id}
                      title={e.libelle}
                      subtitle={`Engagement · Remboursement${e.echelonne ? ' · échelonné' : ''}`}
                      date={e.datePrevueRemb ? `Remb. le ${formatDateDisplay(e.datePrevueRemb)}` : undefined}
                      amount={e.montant}
                      cible={{type:'engagement',id:e.id}} onEdit={() => openEdit('engagement', e)}
                      programmeLie={sourceLiee('engagement',e.id)} onProgramme={parcours||mini?undefined:()=>ouvrirProgramme('engagement',e)}
                      onDelete={() => Alert.alert('Supprimer ?', e.libelle, [
                        { text: 'Annuler' },
                        { text: 'Supprimer', onPress: () => store.deleteEngagement(e.id), style: 'destructive' },
                      ])}
                    />
                  ))
                )}
              </View>
            )}

            {(activeTab==='ENGAGEMENT'||activeTab==='TOUTES')?<RestesEngagements echeances={resultatPartiels.plan.echeances}/>:null}
            {/* BESOINS Sub-section */}
            {(activeTab === 'TOUTES' || activeTab === 'BESOINS') && (
              <View style={{ paddingHorizontal: Spacing.md }}>
                {activeTab === 'TOUTES' && besoinsCourants.length > 0 && <Text style={s.groupLabel}>BESOINS</Text>}

                {activeTab === 'BESOINS' && (
                  <QuickAddBar
                    placeholder="Ajoutez un besoin (ex: Frigo 150000)"
                    onAdd={quickAddBesoin}
                    rubrique="besoin"
                    accentColor={Colors.blue}
                  />
                )}

                {activeTab === 'BESOINS' && !mini && !parcours && <ValidationBesoins/>}
                {besoinsCourants.length === 0 && ponctuelles.length===0 && activeTab !== 'TOUTES' ? (
                  <View style={s.emptyWrap}>
                    <Icone nom="depense" taille={30} couleur={Colors.gray300} />
                    <Text style={s.emptyText}>Pas de besoin enregistré pour l'instant</Text>
                  </View>
                ) : (
                  besoinsCourants.map(b => (
                    <ItemRow
                      key={b.id}
                      title={b.libelle}
                      subtitle={attendGroupe(store,b.id)?'En attente de validation':'Besoin / Achat planifié'}
                      date={b.datePrevue ? `Prévu le ${formatDateDisplay(b.datePrevue)}` : undefined}
                      amount={b.montant}
                      cible={{type:'besoin',id:b.id}} onEdit={() => attendGroupe(store,b.id) ? Alert.alert('En attente de validation', 'Ce besoin se modifie après la réponse, ou après avoir annulé la demande.') : openEdit('besoin', b)}
                      programmeLie={sourceLiee('besoin',b.id)} onProgramme={parcours||mini?undefined:()=>ouvrirProgramme('besoin',b)}
                      onDelete={() => attendGroupe(store,b.id) ? Alert.alert('En attente de validation', 'Annulez d’abord la demande de validation.') : sourceLiee('besoin',b.id) ? Alert.alert('Programme lié','Cette source est conservée pour la traçabilité. Ajustez ou clôturez son programme.') : Alert.alert('Supprimer ?', b.libelle, [
                        { text: 'Annuler' },
                        { text: 'Supprimer', onPress: () => store.deleteBesoin(b.id), style: 'destructive' },
                      ])}
                    />
                  ))
                )}
                {ponctuelles.map(c=><ItemRow key={c.id} title={c.libelle} subtitle={c.planification?.etat==='a_integrer'?'Dépense ponctuelle · à intégrer au plan':'Dépense ponctuelle prévue'} amount={resultatPartiels.plan.echeances.filter(e=>e.source.type==='charge'&&e.source.id===c.id&&e.reste>0).reduce((n,e)=>n+e.reste,0)||c.montant} date={c.dateSpecifique?formatDateDisplay(c.dateSpecifique):undefined} cible={{type:'charge',id:c.id}} onEdit={()=>openEdit('charge',c)} onDelete={()=>store.deleteCharge(c.id)}/>)}
                {activeTab === 'BESOINS' && !mini && !parcours && <BesoinsPayes/>}
              </View>
            )}

            {/* ÉPARGNE Sub-section */}
            {activeTab==='EPARGNE'&&<EpargneConsultation/>}

            {/* INVESTISSEMENT Sub-section */}
            {activeTab === 'INVESTISSEMENT' && (
              <View style={{ paddingHorizontal: Spacing.md, paddingTop: Spacing.sm }}>
                {store.investissements.length === 0 ? (
                  <View style={s.emptyWrap}>
                    <Text style={s.emptyIcon}>📈</Text>
                    <Text style={s.emptyText}>Pas d'investissement enregistré pour l'instant</Text>
                  </View>
                ) : (
                  store.investissements.map(inv => {
                    // Une cotisation périodique ne représente pas le total des versements.
                    const totalSorties = inv.totalSorties;
                    const plusValue = inv.retourMontant && typeof totalSorties==='number' && Number.isFinite(totalSorties) && totalSorties>=0 ? inv.retourMontant - totalSorties : undefined;
                    const dateRetourAffichee=inv.retourRecu?store.journal.find(j=>j.id==='retour-'+inv.id)?.nouvelleValeur?.dateISO:inv.retourDate;
                    return (
                      <View key={inv.id} style={inva.card}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={s.itemTitle}>{inv.libelle}</Text>
                          <Badge label={inv.type === 'cotisation' ? 'Cotisation' : 'Épargne prog.'} />
                        </View>
                        <Text style={s.itemSub}>
                          {formatMontant(inv.montantPeriodique)} · {inv.frequence} · {inv.statut}
                        </Text>
                        {inv.type === 'cotisation' && inv.retourMontant && (
                          <Text style={[s.itemSub, { marginTop: 4 }]}>
                            {inv.retourRecu?'Retour reçu : ':'Retour attendu : '}{formatMontant(inv.retourMontant)}
                            {dateRetourAffichee ? ` le ${formatDateDisplay(dateRetourAffichee)}` : ''}
                            {plusValue !== undefined ? `  ·  Plus-value est. : ${formatMontant(plusValue)}` : ''}
                          </Text>
                        )}
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                          {!store.contexteRevision && !inv.retourRecu && inv.type === 'cotisation' && inv.statut === 'actif' && inv.retourMontant && (
                            <TouchableOpacity
                              accessibilityRole="button" accessibilityLabel={'Recevoir le retour de '+inv.libelle} style={{minHeight:48,justifyContent:'center'}} onPress={() => setRetourARecevoir(inv.id)}
                            >
                              <Text style={{ color: Colors.blue, fontWeight: '600', fontSize: 13 }}>✓ Encaisser le retour</Text>
                            </TouchableOpacity>
                          )}
                          <TouchableOpacity onPress={() => openEdit('investissement', inv)}>
                            <Text style={{ fontSize: 13, color: Colors.gray500 }}>✏️ Modifier</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => Alert.alert('Supprimer ?', inv.libelle, [
                            { text: 'Annuler' },
                            { text: 'Supprimer', onPress: () => store.deleteInvestissement(inv.id), style: 'destructive' },
                          ])}>
                            <Text style={{ fontSize: 13, color: Colors.negative }}>🗑️ Supprimer</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            )}

            {activeTab === 'TOUTES' && chargesRecurrentes.length === 0 && engagementsCourants.length === 0 && besoinsCourants.length === 0 && (
              <View style={s.emptyWrap}>
                <Icone nom="finances" taille={30} couleur={Colors.gray300} />
                <Text style={s.emptyText}>Pas de sortie financière enregistrée.</Text>
                <Text style={[s.emptyText, { fontSize: Typography.sm, marginTop: 4 }]}>Utilisez le + pour ajouter</Text>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Panneau de droite (ordinateur) : résumé + saisie rapide */}
      {ordi ? (
        <View style={s.panneauDroit}>
          <View style={s.resumeCarte}>
            <Text style={s.resumeTitre}>RÉSUMÉ</Text>
            <View style={s.resumeLigne}>
              <Text style={s.resumeLabel}>Sorties du mois</Text>
              <Text style={[s.resumeValeur, { color: Colors.negative }]}>
                {Math.round(totalSorties).toLocaleString('fr-FR')}
              </Text>
            </View>
            <View style={s.resumeLigne}>
              <Text style={s.resumeLabel}>Entrées du mois</Text>
              <Text style={[s.resumeValeur, { color: Colors.positive }]}>
                {Math.round(totalEntrees).toLocaleString('fr-FR')}
              </Text>
            </View>
            <View style={s.resumeLigne}>
              <Text style={s.resumeLabel}>Solde disponible</Text>
              <Text style={s.resumeValeur}>
                {Math.round(store.soldeActuel).toLocaleString('fr-FR')}
              </Text>
            </View>
          </View>

          <ComposerRapide mode={mainTab === 'ENTREES' ? 'entree' : 'sortie'} />
        </View>
      ) : null}
      </View>

      {/* Saisie rapide ancrée en bas (téléphone / tablette) */}
      {!ordi && (mainTab === 'ENTREES' || activeTab === 'TOUTES') ? (
        <ComposerRapide mode={mainTab === 'ENTREES' ? 'entree' : 'sortie'} />
      ) : null}

      {/* Bouton d'ajout — masqué quand la saisie rapide est visible (elle le remplace) */}
      {mainTab === 'ENTREES' || activeTab === 'TOUTES'||activeTab==='EPARGNE' ? null : (
        <View style={s.fabWrap}>
          <FAB onPress={getFabAction()} />
        </View>
      )}

      {/* Bottom Sheet Modal Management — plein écran pour un confort de saisie maximal */}
      {activeSheet==='charge'?<ChargeForm initial={editItem} onSave={editItem ? (c) => store.updateCharge(editItem.id,c) : store.addCharge} onClose={closeSheet}/>:null}
      <BottomSheet
        visible={activeSheet !== null&&activeSheet!=='charge'}
        onClose={closeSheet}
        title={getSheetTitle()}
        fullScreen
      >

        {activeSheet === 'engagement' && (
          <EngagementForm initial={editItem} onSave={editItem ? (e) => store.updateEngagement(editItem.id, e) : store.addEngagement} onClose={closeSheet} />
        )}
        {activeSheet === 'besoin' && (
          <BesoinForm initial={editItem} onSave={editItem ? (b) => store.updateBesoin(editItem.id, b) : store.addBesoin} onClose={closeSheet} />
        )}
        {activeSheet === 'entree' && (
          <EntreeForm initial={editItem} onSave={editItem ? (e) => store.updateEntree(editItem.id, e) : store.addEntree} onClose={closeSheet} />
        )}
        {activeSheet === 'epargne_in' && (
          <EpargneTransfertForm
            sens="vers_epargne"
            soldeDisponible={store.soldeActuel}
            soldeEpargne={store.epargne.solde}
            onSave={(montant,type,commentaire,options)=>store.transfererVersEpargne(montant,type,commentaire,options)}
            onClose={closeSheet}
          />
        )}
        {activeSheet === 'epargne_out' && (
          <EpargneTransfertForm
            sens="vers_solde"
            soldeDisponible={store.soldeActuel}
            soldeEpargne={store.epargne.solde}
            onSave={(montant,_type,commentaire,options)=>store.transfererVersDisponible(montant,commentaire,options)}
            onClose={closeSheet}
          />
        )}
        {activeSheet === 'investissement' && (
          <InvestissementForm
            initial={editItem}
            onSave={editItem ? (i) => store.updateInvestissement(editItem.id, i) : store.addInvestissement}
            onClose={closeSheet}
          />
        )}
      </BottomSheet>
      {retourARecevoir?<RecevoirRetourCotisation id={retourARecevoir} onClose={()=>setRetourARecevoir(undefined)}/>:null}
    </View>
  );
}

// ---- Styles Configurations ----
const s = StyleSheet.create({
  header: {
    backgroundColor: Colors.darkSoft,
    paddingHorizontal: Spacing.md,
    paddingTop: 40,
    paddingBottom: 20,
  },
  zoneDeuxPanneaux: { flex: 1, flexDirection: 'row' },
  panneauDroit: {
    width: 360,
    borderLeftWidth: 1,
    borderLeftColor: Colors.hairline,
    backgroundColor: Colors.canvas,
    justifyContent: 'flex-start',
    paddingTop: Spacing.md,
  },
  resumeCarte: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: Spacing.md,
    gap: 8,
  },
  resumeTitre: { fontSize: 12, letterSpacing: 1.2, fontWeight: '600', color: Colors.inkMuted },
  resumeLigne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resumeLabel: { fontSize: Typography.xs, color: Colors.inkSoft },
  resumeValeur: { fontSize: Typography.sm, fontWeight: '600', color: Colors.ink },

  bandeau: {    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
  },
  bandeauEtape: { fontSize: 12, letterSpacing: 1.2, fontWeight: '600', color: Colors.inkMuted },
  bandeauMontant: { fontSize: Typography.lg, fontWeight: '600', color: Colors.ink, marginTop: 1 },
  bandeauAction: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.accentSoft,
  },
  bandeauActionTexte: { fontSize: Typography.sm, fontWeight: '600', color: Colors.accent },
  headerTop: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4,
  },
  headerTitle: {
    fontSize: Typography['2xl'], fontWeight: '600', color: Colors.white, letterSpacing: -0.5,
  },
  headerSub: {
    fontSize: Typography.sm, color: 'rgba(255,255,255,0.6)', marginTop: 4, lineHeight: 18,
  },
  terminerBtn: {
    backgroundColor: Colors.darkSoft, paddingHorizontal: 14, paddingVertical: 6, borderRadius: Radius.full,
  },
  terminerText: { color: Colors.white, fontWeight: '600', fontSize: Typography.sm },
  tabAmountLabel: {
    fontSize: Typography.xs, color: 'rgba(255,255,255,0.5)', textAlign: 'center', letterSpacing: 1.5, fontWeight: '600', marginTop: 12,
  },
  totalAmount: {
    fontSize: 40, fontWeight: '600', color: Colors.white, textAlign: 'center', letterSpacing: -1, lineHeight: 46, marginTop: 2,
  },
  totalCurrency: {
    fontSize: Typography.base, color: 'rgba(255,255,255,0.6)', textAlign: 'center', marginBottom: 12, fontWeight: '600',
  },
  statsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: Spacing.xl },
  statItem: { alignItems: 'center' },
  statVal: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.55)', fontWeight: '600' },
  statLabel: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  statDivider: { width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.15)' },
  mainTabBar: {
    flexDirection: 'row', backgroundColor: Colors.gray100, borderBottomWidth: 1, borderBottomColor: Colors.gray300,
  },
  mainTabItem: {
    flex: 1, alignItems: 'center', paddingVertical: 14, backgroundColor: Colors.card,
  },
  mainTabItemActive: {
    backgroundColor: Colors.card, borderBottomWidth: 3, borderBottomColor: Colors.blue,
  },
  mainTabText: {
    fontSize: 13, fontWeight: '600', color: Colors.gray500, letterSpacing: 0.5,
  },
  mainTabTextActive: {
    color: Colors.blue,
  },
  tabBar: {
    flexDirection: 'row', backgroundColor: Colors.card, borderBottomWidth: 1, borderBottomColor: Colors.gray200,
    flexGrow: 0, height: 44,
  },
  tabItem: { alignItems: 'center', justifyContent: 'center', height: 44, paddingHorizontal: 14, position: 'relative' },
  tabText: { fontSize: 12, fontWeight: '600', color: Colors.gray400, letterSpacing: 0.3 },
  tabTextActive: { color: Colors.blue, fontWeight: '600' },
  tabIndicator: {
    position: 'absolute', bottom: 0, left: '20%', right: '20%', height: 2, backgroundColor: Colors.darkSoft,
  },
  groupLabel: {
    fontSize: 12, fontWeight: '600', color: Colors.gray400, marginTop: 16, marginBottom: 4, letterSpacing: 1,
  },
  itemRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: Colors.gray100,
  },
  itemTitle: { fontSize: Typography.base, fontWeight: '600', color: Colors.black },
  itemSub: { fontSize: Typography.xs, color: Colors.gray400, marginTop: 2 },
  itemAmount: { fontSize: Typography.base, fontWeight: '600', color: Colors.black, marginRight: 12 },
  itemActions: { flexDirection: 'row', gap: 8 },
  actionBtn: { padding: 4, backgroundColor: Colors.gray100, borderRadius: Radius.sm },
  emptyWrap: { alignItems: 'center', paddingVertical: 40 },
  emptyIcon: { fontSize: 32, marginBottom: 8 },
  emptyText: { fontSize: Typography.sm, color: Colors.gray400, textAlign: 'center' },
  dateBadge: {
    alignSelf: 'flex-start', backgroundColor: Colors.gray100, paddingHorizontal: 6, paddingVertical: 2, borderRadius: Radius.sm, marginTop: 4,
  },
  dateBadgeText: { fontSize: 12, color: Colors.gray500, fontWeight: '500' },
  fabWrap: { position: 'absolute', bottom: 24, right: 24, zIndex: 99 },
});

const dpf = StyleSheet.create({
  label: { fontSize: Typography.sm, color: Colors.gray500, marginBottom: 4, fontWeight: '500' },
  btn: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.gray100, padding: 12, borderRadius: Radius.md,
  },
  btnText: { fontSize: Typography.base, color: Colors.black },
  icon: { fontSize: 16 },
  iosConfirm: { alignItems: 'flex-end', paddingVertical: 8 },
});

const wpv = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  day: { alignItems: 'center', padding: 6, borderRadius: Radius.sm, backgroundColor: Colors.gray100, flex: 1, marginHorizontal: 2 },
  dayActive: { backgroundColor: Colors.card },
  dayLabel: { fontSize: 12, color: Colors.gray400 },
  dayLabelActive: { color: Colors.blue, fontWeight: '600' },
  dayNum: { fontSize: Typography.sm, color: Colors.gray500, marginTop: 2 },
  dayNumActive: { color: Colors.blue, fontWeight: '600' },
});

const fh = StyleSheet.create({
  container: { alignItems: 'center', marginBottom: Spacing.md },
  emoji: { fontSize: 36, marginBottom: 4 },
  title: { fontSize: Typography.lg, fontWeight: '600', color: Colors.black },
  subtitle: { fontSize: Typography.xs, color: Colors.gray400, textAlign: 'center', marginTop: 2 },
});

const sf = StyleSheet.create({
  fieldLabel: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black, marginBottom: 6, marginTop: Spacing.sm },
  input: { backgroundColor: Colors.gray100, padding: 12, borderRadius: Radius.md, fontSize: Typography.base, color: Colors.black },
  bigMontant: { fontSize: Typography.xl, fontWeight: '600' },
  catBtn: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: Colors.gray100, padding: 12, borderRadius: Radius.md },
  catBtnText: { fontSize: Typography.base },
  catList: { backgroundColor: Colors.gray50, borderRadius: Radius.md, marginTop: 4, padding: 4, borderWidth: 1, borderColor: Colors.gray200 },
  catItem: { padding: 10, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
  catItemText: { fontSize: Typography.sm, color: Colors.black },
});

const ech = StyleSheet.create({
  wrap: { marginTop: Spacing.sm, marginBottom: Spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.gray100, gap: 10 },
  rowDate: { flex: 1, fontSize: Typography.sm, color: Colors.black },
  rowMontant: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
  addRow: { marginTop: Spacing.sm },
  resume: { fontSize: Typography.xs, color: Colors.gray500, marginTop: 6, fontWeight: '600' },
});

const pex = StyleSheet.create({
  card: { backgroundColor: Colors.gray50, borderRadius: Radius.md, padding: 10, marginBottom: 8, borderWidth: 1, borderColor: Colors.gray200 },
  cardTitle: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
  cardLine: { fontSize: Typography.xs, color: Colors.gray500, marginTop: 2 },
});

const advance = StyleSheet.create({
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.card, padding: 12, borderRadius: Radius.md },
  toggleText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.blue },
  toggleIcon: { color: Colors.blue, fontWeight: '600' },
});

const imp = StyleSheet.create({
  box: { backgroundColor: Colors.card, borderRadius: Radius.md, padding: 10, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.cautionSoft },
  title: { fontSize: 12, fontWeight: '600', color: Colors.caution, marginBottom: 2 },
  line: { fontSize: Typography.xs, color: Colors.caution },
  diff: { fontSize: Typography.xs, fontWeight: '600', marginTop: 2 },
});

const epa = StyleSheet.create({
  dashboard: { flexDirection: 'row', backgroundColor: Colors.gray50, borderRadius: Radius.md, padding: 14, marginBottom: Spacing.sm, justifyContent: 'space-around' },
  dashItem: { alignItems: 'center' },
  dashVal: { fontSize: Typography.lg, fontWeight: '600', color: Colors.black },
  dashLabel: { fontSize: Typography.xs, color: Colors.gray400, marginTop: 2 },
});

const inva = StyleSheet.create({
  card: { backgroundColor: Colors.gray50, borderRadius: Radius.md, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: Colors.gray200 },
});

// ---- Styles QuickAddBar (façon "Rappels") ----
const qa = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colors.gray50, borderRadius: Radius.lg,
    borderWidth: 1, borderColor: Colors.gray200,
    paddingHorizontal: 12, paddingVertical: 4,
    marginTop: Spacing.sm, marginBottom: Spacing.sm,
  },
  bullet: {
    width: 18, height: 18, borderRadius: 9,
    borderWidth: 2, backgroundColor: 'transparent',
  },
  input: {
    flex: 1, fontSize: Typography.base, color: Colors.black,
    paddingVertical: 10,
  },
  addBtn: {
    width: 30, height: 30, borderRadius: 15,
    alignItems: 'center', justifyContent: 'center',
  },
  addBtnText: { color: Colors.white, fontSize: 16, fontWeight: '600', lineHeight: 18 },
});

// ---- Wizard styles ----
const wiz = StyleSheet.create({
  headerWrap: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
    backgroundColor: Colors.card,
  },
  dotsRow: { flexDirection: 'row', alignItems: 'flex-start' },
  dotCol: { alignItems: 'center', width: 56 },
  dot: {
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: Colors.gray100,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: Colors.gray200,
  },
  dotActive: {
    backgroundColor: Colors.darkSoft, borderColor: Colors.blue,
  },
  dotDone: {
    backgroundColor: Colors.accentSoft, borderColor: Colors.blue,
  },
  dotText: { fontSize: 12, fontWeight: '600', color: Colors.gray400 },
  dotTextActive: { color: Colors.blue },
  dotLabel: {
    fontSize: 12, color: Colors.gray400, marginTop: 4, textAlign: 'center', fontWeight: '600',
  },
  dotLabelActive: { color: Colors.blue },
  connector: {
    flex: 1, height: 1.5, backgroundColor: Colors.gray200, marginTop: 13, marginHorizontal: -4,
  },
  connectorDone: { backgroundColor: Colors.darkSoft },

  // ---- Navigation bas de formulaire (Retour / Suivant) ----
  navRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    alignItems: 'stretch',
  },

  backBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    fontSize: Typography.base,
    fontWeight: '600',
    color: Colors.gray500,
  },

  // ---- Bouton "Suivant" — version stylisée ----
  nextBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    borderRadius: 18,
    backgroundColor: Colors.accentSoft,
    borderWidth: 1,
    borderColor: Colors.hairline,
    overflow: 'hidden',
    shadowColor: Colors.accentSoft,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 9,
  },
  nextBtnInnerGlow: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: '55%',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  nextBtnDisabled: {
    backgroundColor: Colors.gray200,
    borderColor: Colors.gray200,
    shadowOpacity: 0,
    elevation: 0,
  },
  nextBtnText: {
    fontSize: Typography.base,
    fontWeight: '600',
    color: Colors.white,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  nextBtnTextDisabled: {
    color: Colors.gray400,
  },
  nextBtnIcon: {
    fontSize: Typography.lg,
    fontWeight: '600',
    color: Colors.white,
  },

  recapHeaderWrap: { alignItems: 'center', marginBottom: Spacing.md },
  recapHeaderEmoji: { fontSize: 36, marginBottom: 4 },
  recapHeaderMontant: { fontSize: 32, fontWeight: '600', color: Colors.black, letterSpacing: -0.5 },
  recapHeaderSub: { fontSize: Typography.sm, color: Colors.gray400, marginTop: 2, textAlign: 'center' },
  recapBanner: {
    backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.positiveSoft,
    borderRadius: Radius.full, paddingHorizontal: 12, paddingVertical: 6, marginTop: 10,
  },
  recapBannerText: { fontSize: 12, fontWeight: '600', color: Colors.positive },

  recapSection: { marginBottom: Spacing.sm },
  recapSectionTitle: {
    fontSize: 12, fontWeight: '600', color: Colors.gray400, letterSpacing: 1, marginBottom: 6, marginLeft: 2,
  },
  recapCard: {
    backgroundColor: Colors.gray50, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.gray200,
    paddingHorizontal: 12,
  },
  recapRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.gray100,
  },
  recapLabel: { fontSize: Typography.sm, color: Colors.gray500, flexShrink: 1, marginRight: 8 },
  recapValue: { fontSize: Typography.sm, color: Colors.black, fontWeight: '600', textAlign: 'right' },
  recapValueHighlight: { fontSize: Typography.base, fontWeight: '600', color: Colors.blue },
  recapSub: { fontSize: 12, color: Colors.gray400, marginTop: 1 },
});
