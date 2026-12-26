import {Action,Champ,Choix,Message,u} from '../programmes/ui';
import FicheInfo from '../components/FicheInfo';
import {LienFiche} from '../components/NavigationFiche';
import DateProgramme from '../programmes/DateProgramme';
import FeuilleDeRoute from '../components/FeuilleDeRoute';
import DiagnosticSynthese from '../components/DiagnosticSynthese';
import EspaceExplication from '../components/EspaceExplication';
import {modeHorizon,resoudreHorizon,type HorizonAnalyse} from '../domain/horizon';
import {dateValide,dateLocale} from '../programmes/finance';
import BilanEcheances from '../components/BilanEcheances';
import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {projectionCommune} from '../domain/resultats';
import {jourISO} from '../programmes/finance';
import Modal from '../jyo/FinancialModal';
/**
 * Parcours guidé F4 : de la consultation au plan d'ajustement.
 *
 * Le parcours est linéaire et n'affiche pas la barre d'onglets :
 *   0. Bienvenue
 *   1.1 Habitudes de dépense
 *   1.2 Entrées financières (solde d'abord)
 *   2.   Synthèse (semaine / mois / année)
 *   2.1  Horizon du diagnostic (fixe ou mobile)
 *   2.2  Diagnostic en cours (animation)
 *   3.   Résultats (train de vie, ISF, jours difficiles)
 *   4.   Récapitulatif
 *   5.   Dessiner (ajustement par scénario, impact en direct)
 *   6.   Rapport d'amélioration
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { addMonths, format } from 'date-fns';
import { fr } from 'date-fns/locale';

import { Colors, Leading, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { useAppStore } from '../store/useAppStore';
import type { Charge, EntreeFinanciere, EpargneReguliere, Besoin } from '../store/useAppStore';
import {
  BesoinForm,
  ChargeForm,
  EngagementForm,
  EntreeForm,
  EpargneTransfertForm,
  InvestissementForm,
} from '../components/ConsultationScreen';
import { chargeEstApplicableLeJour, getMontantChargePourDate } from '../store/useAppStore';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';
import {
  EcranISF,
  EcranJours,
  EcranRecap,
  EcranTrainDeVie,
} from './resultats/EcransResultat';
import ConsultationScreen from '../components/ConsultationScreen';
import Soldes,{comptesDeclares} from '../parcours/Soldes';
import DiagnosticGuide,{pourcent} from '../parcours/Diagnostic';
import Ajuster,{essayer,resumeVolet,type MesureVolet} from '../parcours/Ajuster';
import {Entete as EnteteGuide,Introduction,Resume,Bouton as BoutonGuide,Lien,GUIDES,g,type CleGuide,type LigneResume} from '../parcours/Guides';
import usePlanAjustement from '../hooks/usePlanAjustement';
import {
  construireDiagnostic,
  formaterDate,
  formatMontant,
  grouperDepenses,
  montantEntreeNormalise,
  montantNormalise,
  totalDepensesNormalise,
  totalEntreesNormalise,
  type Diagnostic,
  type Unite,
} from '../domain/diagnostic';

type Etape =
  | 'bienvenue'
  | 'intro'
  | 'consultation'
  | 'synthese'
  | 'periode'
  | 'diagnostic'
  | 'train'
  | 'isf'
  | 'jours'
  | 'recap'
  | 'ajustement'
  | 'rapport'
  | 'route'
  | 'soldes' | 'tenir' | 'securiser' | 'equilibrer' | 'fin';

const DARK = Colors.dark;
const BLUE = Colors.accent;
const GREEN = Colors.positive;
const RED = Colors.negative;
const ORANGE = Colors.caution;

const SURTITRE: Record<Etape, string> = {
  bienvenue: '',
  intro: 'CONSULTATION',
  consultation: 'CONSULTATION',
  synthese: 'DIAGNOSTIC',
  periode: 'DIAGNOSTIC',
  diagnostic: 'DIAGNOSTIC',
  train: 'RÉSULTATS',
  isf: 'RÉSULTATS',
  jours: 'RÉSULTATS',
  recap: 'RÉSULTATS',
  ajustement: 'AJUSTEMENT · DESSINER LE FUTUR',
  rapport: 'AJUSTEMENT · RAPPORT',
  route: 'VOTRE FEUILLE DE ROUTE',
  soldes: '', tenir: '', securiser: '', equilibrer: '', fin: '',
};

// ────────────────────────────────────────────────────────────
// Composants partagés
// ────────────────────────────────────────────────────────────

function Bouton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
      style={[c.bouton, disabled && { opacity: 0.4 }]}
    >
      <Text style={c.boutonTexte}>{label}</Text>
    </TouchableOpacity>
  );
}

function Entete({ surtitre, titre, sousTitre }: { surtitre: string; titre: string; sousTitre?: string }) {
  return (
    <View style={c.entete}>
      <Text style={c.enteteSurtitre}>{surtitre}</Text>
      <Text style={c.enteteTitre}>{titre}</Text>
      {sousTitre ? <Text style={c.enteteSousTitre}>{sousTitre}</Text> : null}
    </View>
  );
}

function Ligne({
  titre,
  sousTitre,
  montant,
  onPress,
  onSupprimer,
}: {
  titre: string;
  sousTitre?: string;
  montant: string;
  onPress?: () => void;
  onSupprimer?: () => void;
}) {
  const contenu = (
    <>
      <View style={c.ligneGauche}>
        <Text style={c.ligneTitre}>{titre}</Text>
        {sousTitre ? <Text style={c.ligneSousTitre}>{sousTitre}</Text> : null}
      </View>
      <Text style={c.ligneMontant}>{montant}</Text>
      {onPress ? <Text style={c.chevron}>›</Text> : null}
      {onSupprimer ? (
        <TouchableOpacity onPress={onSupprimer} style={c.supprimer} accessibilityLabel={`Supprimer ${titre}`}>
          <Text style={c.supprimerTexte}>✕</Text>
        </TouchableOpacity>
      ) : null}
    </>
  );

  return onPress ? (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={c.ligne}>
      {contenu}
    </TouchableOpacity>
  ) : (
    <View style={c.ligne}>{contenu}</View>
  );
}

function Carte({ children }: { children: React.ReactNode }) {
  return <View style={c.carte}>{children}</View>;
}

/** Transition d'entrée : fondu + glissement, rejouée à chaque changement d'étape. */
function Scene({ keyId, children }: { keyId: string; children: React.ReactNode }) {
  const valeur = useRef(new Animated.Value(1)).current;
  const premierRendu = useRef(true);
  const [mouvementReduit,setMouvementReduit]=useState(false);
  useEffect(()=>{let actif=true;AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(actif)setMouvementReduit(v);});const abonnement=AccessibilityInfo.addEventListener('reduceMotionChanged',setMouvementReduit);return()=>{actif=false;abonnement.remove();};},[]);

  useEffect(() => {
    // Le premier écran s'affiche sans animation pour rester visible immédiatement.
    if (premierRendu.current) {
      premierRendu.current = false;
      return;
    }
    if(mouvementReduit){valeur.stopAnimation();valeur.setValue(1);return;}
    valeur.setValue(0);
    Animated.timing(valeur, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [keyId, valeur,mouvementReduit]);

  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: valeur,
        transform: [
          {
            translateX: valeur.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

function Apercu({ solde, entrees, sorties }: { solde: number; entrees: number; sorties: number }) {
  return (
    <View style={c.apercu}>
      <View style={c.apercuItem}>
        <Text style={c.apercuLabel}>SOLDE</Text>
        <Text style={c.apercuValeur}>{Math.round(solde).toLocaleString('fr-FR')}</Text>
      </View>
      <View style={c.apercuSep} />
      <View style={c.apercuItem}>
        <Text style={c.apercuLabel}>ENTRÉES / MOIS</Text>
        <Text style={[c.apercuValeur, { color: GREEN }]}>{Math.round(entrees).toLocaleString('fr-FR')}</Text>
      </View>
      <View style={c.apercuSep} />
      <View style={c.apercuItem}>
        <Text style={c.apercuLabel}>DÉPENSES / MOIS</Text>
        <Text style={[c.apercuValeur, { color: RED }]}>{Math.round(sorties).toLocaleString('fr-FR')}</Text>
      </View>
    </View>
  );
}

export function EpargneRegleForm({onSave,onClose,initial}:{onSave:(r:Omit<EpargneReguliere,'id'>)=>void;onClose:()=>void;initial?:EpargneReguliere}){
 const store=useAppStore(),[etape,setEtape]=useState(0),[libelle,setLibelle]=useState(initial?.libelle||'Épargne régulière'),[montant,setMontant]=useState(initial?String(initial.montant):''),[frequence,setFrequence]=useState<EpargneReguliere['frequence']>(initial?.frequence||'Mensuel'),[jour,setJour]=useState(String(initial?.jourDuMois||5)),[debut,setDebut]=useState(initial?.dateDebut||''),[fin,setFin]=useState(initial?.dateFin||''),[dates,setDates]=useState(false),[page,setPage]=useState(0),[erreur,setErreur]=useState('');
 const options=['Hebdomadaire','Mensuel','Trimestriel','Annuel'] as const;
 const valider=()=>{const n=Number(montant.replace(/\s/g,'').replace(',','.'));if(!libelle.trim()||!Number.isFinite(n)||n<=0){setErreur('Précisez un libellé et un montant positif.');return;}if(etape===0){setEtape(1);setErreur('');return;}if(frequence!=='Hebdomadaire'&&(!Number.isInteger(Number(jour))||Number(jour)<1||Number(jour)>31)||debut&&!dateValide(debut)||fin&&(!dateValide(fin)||debut&&fin<debut)){setErreur('Vérifiez le jour et les dates de programmation.');return;}onSave({libelle:libelle.trim(),montant:n,frequence,jourDuMois:Number(jour),dateDebut:debut||undefined,dateFin:fin||undefined});};
 return <ScrollView contentContainerStyle={u.contenu} keyboardShouldPersistTaps="handled"><Text style={u.meta}>PROGRAMMATION DE L’ÉPARGNE · {etape+1} / 2</Text><Text style={u.section}>{etape===0?'Quelle somme mettre de côté ?':'À quel rythme ?'}</Text>{erreur?<Message erreur texte={erreur}/>:null}{etape===0?<><Champ label="Libellé de la règle d’épargne" value={libelle} onChange={setLibelle}/><Champ label="Montant de la règle d’épargne" value={montant} onChange={setMontant} clavier="decimal-pad"/></>:<><View style={u.wrap}>{options.slice(page*3,page*3+3).map(f=><Choix key={f} label={f} actif={frequence===f} onPress={()=>setFrequence(f)}/>)}</View>{page>0?<LienFiche label="Rythmes précédents" onPress={()=>setPage(0)}/>:<LienFiche label="Autres rythmes d’épargne" onPress={()=>setPage(1)}/>} {frequence!=='Hebdomadaire'?<Champ label="Jour de la règle d’épargne" value={jour} onChange={setJour} clavier="number-pad"/>:null}<LienFiche label="Préciser les dates de programmation" onPress={()=>setDates(true)}/></>}
 <Action label={etape===0?'Continuer':store.contexteRevision?'Garder dans ma préparation':store.onboardingDone?'Examiner l’impact':'Enregistrer la règle'} onPress={valider}/>{etape>0?<LienFiche label="Revenir au montant de l’épargne" onPress={()=>setEtape(0)}/>:null}<LienFiche label="Annuler" onPress={onClose}/>
 <FicheInfo visible={dates} onClose={()=>setDates(false)} titre="Dates de programmation" valeur="" unite="" explication="Ces dates concernent les contributions prévues, pas un transfert déjà effectué." contenuApres={<View style={{gap:12}}><DateProgramme label="Début de l’épargne programmée" value={debut} onChange={setDebut}/><DateProgramme label="Fin de l’épargne programmée" value={fin} onChange={setFin}/><Action label="Garder ces dates" onPress={()=>setDates(false)}/></View>}/></ScrollView>;
}

function BesoinPlanifierForm({
  besoin,
  onSave,
  onClose,
}: {
  besoin: Besoin;
  onSave: (donnees: Partial<Besoin>) => void;
  onClose: () => void;
}) {
  const [dateTexte, setDateTexte] = useState(besoin.datePrevue ? besoin.datePrevue.slice(0, 10) : '');
  const [realise, setRealise] = useState(!!besoin.realise);

  const valider = () => {
    const valide = /^\d{4}-\d{2}-\d{2}$/.test(dateTexte);
    onSave({ datePrevue: valide ? dateTexte : undefined, realise });
  };

  return (
    <ScrollView contentContainerStyle={c.contenu}>
      <Entete surtitre="BESOIN" titre={besoin.libelle} sousTitre={`Montant : ${formatMontant(besoin.montant)}`} />
      <Carte>
        <DateProgramme label="Date planifiée du besoin" value={dateTexte} onChange={setDateTexte}/>
        <TouchableOpacity
          onPress={() => setRealise(!realise)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}
        >
          <View style={[c.case, realise && c.caseActive]}>{realise ? <Text style={c.caseCoche}>✓</Text> : null}</View>
          <Text style={c.champLabel}>Besoin déjà couvert</Text>
        </TouchableOpacity>
        <Text style={c.aide}>
          Sans date, le besoin reste « non planifié » : il n'entre pas dans la projection.
        </Text>
      </Carte>
      <Bouton label="Enregistrer" onPress={valider} />
      <TouchableOpacity onPress={onClose} style={{ alignItems: 'center', paddingVertical: 12 }}>
        <Text style={c.retourTexte}>Annuler</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function couleurISF(isf: number): string {  if (isf >= 20) return GREEN;
  if (isf >= 5) return ORANGE;
  return RED;
}

function couleurTrain(ratio: number | null): string {
  if (ratio === null) return Colors.gray500;
  if (ratio < 0.6) return GREEN;
  if (ratio < 0.8) return '#0F766E';
  if (ratio < 1) return ORANGE;
  return RED;
}

// ────────────────────────────────────────────────────────────
// Étape 0 — Bienvenue
// ────────────────────────────────────────────────────────────

function EtapeBienvenue({onCommencer,onPasser,onOperation}:{onCommencer:()=>void;onPasser:()=>void;onOperation:()=>void}){
 return <ScrollView contentContainerStyle={{flexGrow:1,padding:24,gap:24,justifyContent:'center',backgroundColor:Colors.canvas}}>
  <View style={{gap:8}}><Text style={{fontSize:28,fontWeight:'600',color:Colors.accent}}>F4</Text><Text style={{fontSize:14,lineHeight:21,color:Colors.inkSoft}}>Dessinons le futur de vos finances.</Text></View>
  <View style={{gap:16,paddingVertical:8}}><Text style={{fontSize:34,lineHeight:40,fontWeight:'600',letterSpacing:-1,color:Colors.ink}}>Comprendre aujourd’hui. Préparer demain.</Text><Text style={{fontSize:17,lineHeight:25,color:Colors.inkSoft}}>Quatre étapes. À chacune, je vous dis quoi faire, puis ce qui vient après.</Text>
   {[['Consultation','Ce que vous avez, ce qui sort, ce qui entre'],['Diagnostic','Trois repères expliqués'],['Ajustement','Tenir, Sécuriser, Équilibrer'],['Feuille de route','Vos actions datées']].map(([titre,texte],i)=><View key={titre} style={{flexDirection:'row',gap:12,alignItems:'center'}}><View style={g.numero}><Text style={g.numeroTexte}>{i+1}</Text></View><View style={{flex:1}}><Text style={{fontSize:17,fontWeight:'700',color:Colors.ink}}>{titre}</Text><Text style={{fontSize:14,color:Colors.inkSoft}}>{texte}</Text></View></View>)}</View>
  <View style={{gap:12}}><Bouton label="Faire le point sur mes finances" onPress={onCommencer}/><TouchableOpacity accessibilityRole="button" onPress={onOperation} style={{minHeight:52,padding:14,borderRadius:16,backgroundColor:Colors.card,justifyContent:'center'}}><Text style={{fontSize:16,color:Colors.ink,textAlign:'center'}}>Enregistrer une opération</Text></TouchableOpacity><TouchableOpacity accessibilityRole="button" onPress={onPasser} style={{minHeight:48,justifyContent:'center'}}><Text style={{fontSize:15,color:Colors.inkSoft,textAlign:'center'}}>Découvrir le Focus</Text></TouchableOpacity></View>
  <Text style={{fontSize:13,lineHeight:20,color:Colors.inkMuted}}>Vos données sont conservées sur cet appareil.</Text>
 </ScrollView>;
}

/** La fin du parcours : ce qui a changé entre le départ et le plan retenu. */
function FinParcours({avant,onOuvrir,onRelancer}:{avant:MesureVolet|null;onOuvrir:()=>void;onRelancer:()=>void}){
 const r=useResultatsFinanciers(),d=r.diagnostic;
 const jours=d.serie.filter(j=>j.solde<0).length,isf=d.isfCalculable===false?null:d.isf,train=d.trainDeVie===null?null:d.trainDeVie*100;
 const lignes:[string,string,string][]=[['Jours difficiles',String(avant?avant.jours:jours),String(jours)],['ISF',pourcent(avant?avant.isf:isf),pourcent(isf)],['Train de vie',pourcent(avant?avant.train:train),pourcent(train)]];
 return <View style={{flex:1}}><ScrollView contentContainerStyle={{padding:16,gap:10}}><Text style={g.sur}>PARCOURS TERMINÉ</Text><Text style={g.titre}>Votre plan est prêt.</Text>
  {lignes.map(([label,a,b])=><View key={label} style={g.resume}><Text style={g.resumeLabel}>{label}</Text><Text style={g.resumeValeur}>{a} → {b}</Text></View>)}
  <View style={g.suite}><Text style={g.suiteTitre}>Et maintenant ?</Text><Text style={g.texte}>Saisissez vos dépenses chaque jour. F4 vous prévient si le plan change.</Text></View></ScrollView>
  <View style={{padding:16}}><BoutonGuide label="Ouvrir F4" onPress={onOuvrir}/><Lien label="↻ Relancer le parcours" onPress={onRelancer}/></View></View>;
}

// ────────────────────────────────────────────────────────────
// Étape 1.1 — Habitudes de dépense
// ────────────────────────────────────────────────────────────

function EtapeIntro({ onSuite }: { onSuite: () => void }) {
  const store = useAppStore();
  const totalMois = totalDepensesNormalise(store.charges, 'mois');
  const dejaRempli =
    store.charges.length + store.entrees.length + store.engagements.length + store.besoins.length;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={c.contenu} showsVerticalScrollIndicator={false}>
        <Entete
          surtitre="ÉTAPE 1 SUR 3 · CONSULTATION"
          titre="Parlons de vos finances"
          sousTitre="Deux choses à recenser : ce que vous dépensez régulièrement, et ce que vous gagnez. On commence par les sorties, puis les entrées."
        />

        <View style={c.carte}>
          <Text style={c.sectionTitre}>Ce qui vous sera demandé</Text>
          <View style={c.introLigne}>
            <Text style={c.introNum}>1</Text>
            <View style={{ flex: 1 }}>
              <Text style={c.ligneTitre}>Vos sorties</Text>
              <Text style={c.ligneSousTitre}>
                Charges, engagements, besoins, épargne et investissements.
              </Text>
            </View>
          </View>
          <View style={c.introLigne}>
            <Text style={c.introNum}>2</Text>
            <View style={{ flex: 1 }}>
              <Text style={c.ligneTitre}>Vos entrées</Text>
              <Text style={c.ligneSousTitre}>
                Votre solde disponible aujourd'hui, puis vos revenus habituels.
              </Text>
            </View>
          </View>
          <Text style={c.aide}>
            Rien n'est obligatoire : vous pourrez compléter ou corriger à tout moment en touchant une
            ligne.
          </Text>
        </View>

        {dejaRempli > 0 ? (
          <Apercu
            solde={store.soldeActuel}
            entrees={totalEntreesNormalise(store.entrees, 'mois')}
            sorties={totalMois}
          />
        ) : null}
      </ScrollView>

      <View style={c.pied}>
        <Bouton label={dejaRempli > 0 ? 'Reprendre la saisie' : 'Commencer la saisie'} onPress={onSuite} />
      </View>
    </View>
  );
}

// ────────────────────────────────────────────────────────────
// Étape 2 — Synthèse
// ────────────────────────────────────────────────────────────

function EtapeSynthese({ onSuite, onRetour }: { onSuite: () => void; onRetour: () => void }) {
  const store = useAppStore();
  const [unite, setUnite] = useState<Unite>('mois');

  const depenses = totalDepensesNormalise(store.charges, unite);
  const entrees = totalEntreesNormalise(store.entrees, unite);
  const groupes = grouperDepenses(store.charges, unite);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={c.contenu} showsVerticalScrollIndicator={false}>
        <Entete
          surtitre={SURTITRE.synthese}
          titre="Votre situation"
          sousTitre="Voici ce que vos habitudes représentent."
        />

        <View style={c.triplet}>
          <View style={c.tripletItem}>
            <Text style={c.tripletLabel}>SOLDE</Text>
            <Text style={c.tripletValeur}>{Math.round(store.soldeActuel).toLocaleString('fr-FR')}</Text>
          </View>
          <View style={c.tripletItem}>
            <Text style={c.tripletLabel}>ENTRÉES</Text>
            <Text style={[c.tripletValeur, { color: GREEN }]}>{Math.round(entrees).toLocaleString('fr-FR')}</Text>
          </View>
          <View style={c.tripletItem}>
            <Text style={c.tripletLabel}>SORTIES</Text>
            <Text style={[c.tripletValeur, { color: RED }]}>{Math.round(depenses).toLocaleString('fr-FR')}</Text>
          </View>
        </View>

        <View style={c.filtres}>
          {(['semaine', 'mois', 'annee'] as Unite[]).map((valeur) => (
            <TouchableOpacity
              key={valeur}
              onPress={() => setUnite(valeur)}
              style={[c.filtre, unite === valeur && c.filtreActif]}
            >
              <Text style={[c.filtreTexte, unite === valeur && c.filtreTexteActif]}>
                {valeur === 'semaine' ? 'Semaine' : valeur === 'mois' ? 'Mois' : 'Année'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={c.sectionTitre}>Vos dépenses par catégorie</Text>

        {groupes.length === 0 ? (
          <View style={c.vide}>
            <Text style={c.videTexte}>Aucune dépense récurrente enregistrée.</Text>
          </View>
        ) : (
          groupes.map((groupe) => (
            <Carte key={groupe.categorie}>
              <View style={c.groupeEntete}>
                <Text style={c.groupeNom}>{groupe.categorie}</Text>
                <Text style={c.groupeMontant}>{formatMontant(groupe.montant)}</Text>
              </View>
              {groupe.lignes.map((ligne, index) => (
                <View key={`${ligne.libelle}-${index}`} style={c.sousLigne}>
                  <Text style={c.sousLigneTexte}>{ligne.libelle}</Text>
                  <Text style={c.sousLigneMontant}>{Math.round(ligne.montant).toLocaleString('fr-FR')}</Text>
                </View>
              ))}
            </Carte>
          ))
        )}
      </ScrollView>

      <View style={c.pied}>
        <Bouton label="Lancer le diagnostic" onPress={onSuite} />
      </View>
    </View>
  );
}

// ────────────────────────────────────────────────────────────
// Étape 2.1 — Horizon
// ────────────────────────────────────────────────────────────

export function EtapePeriode({
  onLancer,onRetour,compact=false,
}: {
  onLancer: (debut: Date, fin: Date,horizon:HorizonAnalyse) => void;
  onRetour: () => void;compact?:boolean;
}) {
  const store=useAppStore(),mini=store.contexteMini;
  const initial=store.horizonResultats||(mini?{mois:3 as const,finISO:mini.finISO}:undefined);
  const [mode, setMode] = useState<'mobile' | 'fixe'>(modeHorizon(initial));
  const [nbMois, setNbMois] = useState<1|3|6>(initial?.mois||3);
  const [erreur,setErreur]=useState('');
  const aujourdHui = new Date();
  const [debutTexte, setDebutTexte] = useState(jourISO());
  const [finTexte, setFinTexte] = useState(modeHorizon(initial)==='fixe'&&initial?.finISO?initial.finISO:resoudreHorizon(initial,jourISO(),mini?.finISO));

  const lancer = () => {
    const debut=jourISO();
    if(mode==='fixe'&&(!dateValide(finTexte)||finTexte<debut)){setErreur('Choisissez une date de fin à partir d’aujourd’hui.');return;}
    if(mode==='fixe'&&(!dateValide(debutTexte)||debutTexte>finTexte)){setErreur('Vérifiez les dates de début et de fin.');return;}
    if(mode==='fixe'&&mini&&finTexte>mini.finISO){setErreur('La projection du projet se termine au '+formaterDate(mini.finISO)+'.');return;}
    const limite=new Date();limite.setDate(limite.getDate()+730);
    if(mode==='fixe'&&finTexte>jourISO(limite)){setErreur('Choisissez une fin dans les deux prochaines années.');return;}
    const horizon:HorizonAnalyse=mode==='mobile'?{mode,mois:nbMois}:{mode,mois:nbMois,finISO:finTexte,debutISO:debutTexte};
    const fin=resoudreHorizon(horizon,debut,mini?.finISO);
    setErreur('');onLancer(dateLocale(debut),dateLocale(fin),horizon);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={c.contenu} showsVerticalScrollIndicator={false}>
        <Entete
          surtitre={compact?'':SURTITRE.periode}
          titre={compact?"Période d’analyse":"Jusqu'à quand voulez-vous voir clair ?"}
          sousTitre="Choisissez la fenêtre sur laquelle vous voulez projeter vos habitudes."
        />

        <View style={c.segmented}>
          <TouchableOpacity
            onPress={() => setMode('mobile')}
            accessibilityRole="button" accessibilityLabel="Période mobile" accessibilityState={{selected:mode==='mobile'}} style={[c.segment, mode === 'mobile' && c.segmentActif]}
          >
            <Text style={[c.segmentTexte, mode === 'mobile' && c.segmentTexteActif]}>Prochains mois</Text>
            <Text style={[c.segmentNote, mode === 'mobile' && { color: Colors.white }]}>
              Toujours à partir d'aujourd'hui
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setMode('fixe')}
            accessibilityRole="button" accessibilityLabel="Date fixe" accessibilityState={{selected:mode==='fixe'}} style={[c.segment, mode === 'fixe' && c.segmentActif]}
          >
            <Text style={[c.segmentTexte, mode === 'fixe' && c.segmentTexteActif]}>Jusqu’à une date</Text>
            <Text style={[c.segmentNote, mode === 'fixe' && { color: Colors.white }]}>Dates précises</Text>
          </TouchableOpacity>
        </View>

        {mode === 'mobile' ? (
          <Carte>
            <Text style={c.champLabel}>Période à dessiner</Text>
            <View style={c.puces}>
              {[1, 3, 6].map((valeur) => (
                <TouchableOpacity
                  key={valeur}
                  onPress={() => setNbMois(valeur as 1|3|6)}
                  style={[c.puce, nbMois === valeur && c.puceActive]}
                >
                  <Text style={[c.puceTexte, nbMois === valeur && c.puceTexteActif]}>{valeur} mois</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={c.aide}>
              Du {format(aujourdHui, 'd MMMM yyyy', { locale: fr })} au{' '}
              {format(dateLocale(resoudreHorizon({mode:'mobile',mois:nbMois},jourISO(),mini?.finISO)), 'd MMMM yyyy', { locale: fr })}
            </Text>
          </Carte>
        ) : (
          <Carte>
            {!compact?<><DateProgramme label="Début de la période" value={debutTexte} onChange={setDebutTexte}/>
            </>:null}<DateProgramme label="Fin de projection" value={finTexte} onChange={setFinTexte} minISO={compact?jourISO():debutTexte}/>
          </Carte>
        )}
      </ScrollView>

      <View style={c.pied}>
        <Text style={c.aide}>La projection part du solde disponible aujourd’hui. Les opérations déjà déclarées sont conservées.{mini?' La fin reste limitée à celle du projet.':''}</Text>
        {erreur?<Text accessibilityRole="alert" style={[c.aide,{color:Colors.negative}]}>{erreur}</Text>:null}
        <Bouton label={compact?"Actualiser le diagnostic":"Lancer le diagnostic"} onPress={lancer} />
        {compact?<TouchableOpacity accessibilityRole="button" onPress={onRetour} style={{minHeight:48,justifyContent:'center',alignItems:'center'}}><Text style={c.aide}>Annuler</Text></TouchableOpacity>:null}
      </View>
    </View>
  );
}

// ────────────────────────────────────────────────────────────
// Étape 2.2 — Animation
// ────────────────────────────────────────────────────────────

function EtapeDiagnostic({ onFini }: { onFini: () => void }) {
  const rotation = useRef(new Animated.Value(0)).current;
  const barres = useRef([
    new Animated.Value(0.35),
    new Animated.Value(0.35),
    new Animated.Value(0.35),
    new Animated.Value(0.35),
  ]).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(rotation, { toValue: 1, duration: 1600, easing: Easing.linear, useNativeDriver: false }),
    ).start();

    barres.forEach((barre, index) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(barre, { toValue: 1, duration: 420, delay: index * 110, useNativeDriver: false }),
          Animated.timing(barre, { toValue: 0.35, duration: 420, useNativeDriver: false }),
        ]),
      ).start();
    });

    const minuteur = setTimeout(onFini, 2600);
    return () => clearTimeout(minuteur);
  }, [onFini, rotation, barres]);

  const spin = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={c.diagnostic}>
      <Animated.View style={[c.diagnosticAnneau, { transform: [{ rotate: spin }] }]} />
      <Text style={c.diagnosticTitre}>Diagnostic en cours…</Text>
      <Text style={c.diagnosticTexte}>Nous comparons vos habitudes de dépense à vos revenus.</Text>
      <View style={c.diagnosticBarres}>
        {barres.map((barre, index) => (
          <Animated.View key={index} style={[c.diagnosticBarre, { transform: [{ scaleY: barre }] }]} />
        ))}
      </View>
    </View>
  );
}

// ────────────────────────────────────────────────────────────
// Étape 3 — Résultats
// ────────────────────────────────────────────────────────────

function EtapeResultats({
  diagnostic,
  onSuite,
  onRetour,
}: {
  diagnostic: Diagnostic;
  onSuite: () => void;
  onRetour: () => void;
}) {
  const [ouvert, setOuvert] = useState<null | 'train' | 'isf' | 'jours'>(null);
  const premier = diagnostic.serie[0]?.iso || '';
  const dernier = diagnostic.serie[diagnostic.serie.length - 1]?.iso || '';

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={c.contenu} showsVerticalScrollIndicator={false}>
        <Entete
          surtitre="ÉTAPE 3 SUR 3 · RÉSULTATS"
          titre="Votre diagnostic"
          sousTitre={`Du ${formaterDate(premier)} au ${formaterDate(dernier)} · ${diagnostic.nbJours} jours`}
        />

        <TouchableOpacity activeOpacity={0.9} onPress={() => setOuvert(ouvert === 'train' ? null : 'train')}>
          <Carte>
            <View style={c.resumeEntete}>
              <Text style={c.resumeLabel}>TRAIN DE VIE / REVENUS</Text>
              <Text style={[c.resumeBadge, { color: couleurTrain(diagnostic.trainDeVie) }]}>
                {diagnostic.trainDeVieAppreciation}
              </Text>
            </View>
            <Text style={[c.resumeValeur, { color: couleurTrain(diagnostic.trainDeVie) }]}>
              {diagnostic.trainDeVie === null ? '—' : `${Math.round(diagnostic.trainDeVie * 100)} %`}
            </Text>
            <Text style={c.resumeLegende}>
              Part de vos revenus réguliers déjà engagée dans vos dépenses habituelles.
            </Text>
            {ouvert === 'train' ? <Text style={c.resumeDetail}>{diagnostic.trainDeVieExplication}</Text> : null}
          </Carte>
        </TouchableOpacity>

        <TouchableOpacity activeOpacity={0.9} onPress={() => setOuvert(ouvert === 'isf' ? null : 'isf')}>
          <Carte>
            <View style={c.resumeEntete}>
              <Text style={c.resumeLabel}>INDICE DE SÉCURITÉ FINANCIÈRE</Text>
              <Text style={[c.resumeBadge, { color: couleurISF(diagnostic.isf) }]}>
                {diagnostic.isfAppreciation}
              </Text>
            </View>
            <Text style={[c.resumeValeur, { color: couleurISF(diagnostic.isf) }]}>
              {Math.round(diagnostic.isf)} %
            </Text>
            <Text style={c.resumeLegende}>
              Marge conservée entre ce que vous encaissez et ce que vous dépensez.
            </Text>
            {ouvert === 'isf' ? <Text style={c.resumeDetail}>{diagnostic.isfExplication}</Text> : null}
          </Carte>
        </TouchableOpacity>

        <TouchableOpacity activeOpacity={0.9} onPress={() => setOuvert(ouvert === 'jours' ? null : 'jours')}>
          <Carte>
            <View style={c.resumeEntete}>
              <Text style={c.resumeLabel}>PROCHAIN JOUR DIFFICILE</Text>
              <Text style={[c.resumeBadge, { color: diagnostic.prochainJourDifficile ? RED : GREEN }]}>
                {diagnostic.prochainJourDifficile ? 'À anticiper' : 'Aucun'}
              </Text>
            </View>
            <Text
              style={[
                c.resumeValeur,
                { fontSize: 22, color: diagnostic.prochainJourDifficile ? RED : GREEN },
              ]}
            >
              {diagnostic.prochainJourDifficile
                ? formaterDate(diagnostic.prochainJourDifficile.debutISO)
                : 'Aucun jour dans le rouge'}
            </Text>
            <Text style={c.resumeLegende}>
              {diagnostic.prochainJourDifficile
                ? `Il vous manquerait ${formatMontant(diagnostic.prochainJourDifficile.montantNecessaire)}.`
                : 'Votre solde projeté reste positif sur toute la période.'}
            </Text>
            {ouvert === 'jours' ? (
              <View style={{ marginTop: Spacing.sm }}>
                {diagnostic.joursDifficiles.length === 0 ? (
                  <Text style={c.resumeDetail}>Aucune période déficitaire détectée.</Text>
                ) : (
                  diagnostic.joursDifficiles.map((periode, index) => (
                    <View key={index} style={c.sousLigne}>
                      <Text style={c.sousLigneTexte}>
                        {formaterDate(periode.debutISO)} → {formaterDate(periode.finISO)} · {periode.jours} j
                      </Text>
                      <Text style={[c.sousLigneMontant, { color: RED }]}>
                        {Math.round(periode.montantNecessaire).toLocaleString('fr-FR')}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            ) : null}
          </Carte>
        </TouchableOpacity>

        {diagnostic.besoinsPlanifies.length > 0 ? (
          <Carte>
            <View style={c.resumeEntete}>
              <Text style={c.resumeLabel}>BESOINS — QUAND SE LES PERMETTRE</Text>
              <Text style={[c.resumeBadge, { color: BLUE }]}>Sans difficulté</Text>
            </View>
            {diagnostic.besoinsPlanifies.map((besoin) => (
              <View key={besoin.id} style={c.sousLigne}>
                <Text style={c.sousLigneTexte}>{besoin.libelle}</Text>
                <Text style={c.sousLigneMontant}>
                  {besoin.dateAuPlusTotISO ? formaterDate(besoin.dateAuPlusTotISO) : 'aucune date sûre'}
                </Text>
              </View>
            ))}
            <Text style={c.resumeLegende}>
              Date la plus proche où le besoin peut être couvert sans que votre solde passe sous zéro.
            </Text>
          </Carte>
        ) : null}
      </ScrollView>

      <View style={c.pied}>
        <Bouton label="Voir le récapitulatif" onPress={onSuite} />
      </View>
    </View>
  );
}

// ────────────────────────────────────────────────────────────
// Étape 4 — Récapitulatif
// ────────────────────────────────────────────────────────────

function EtapeRecap({
  diagnostic,
  onAjuster,
  onTerminer,
  onRetour,
}: {
  diagnostic: Diagnostic;
  onAjuster: () => void;
  onTerminer: () => void;
  onRetour: () => void;
}) {
  const store = useAppStore();
  const [ouvert, setOuvert] = useState<string | null>('isf');
  const groupes = grouperDepenses(store.charges, 'mois');

  const basculer = (cle: string) => setOuvert(ouvert === cle ? null : cle);

  const ligne = (
    cle: string,
    label: string,
    valeur: string,
    couleur: string | undefined,
    details?: React.ReactNode,
  ) => (
    <TouchableOpacity key={cle} activeOpacity={0.9} onPress={() => basculer(cle)}>
      <Carte>
        <View style={c.recapEntete}>
          <Text style={c.recapLabel}>{label}</Text>
          <Text style={c.chevron}>{ouvert === cle ? '⌃' : '›'}</Text>
        </View>
        <Text style={[c.recapValeur, couleur ? { color: couleur } : null]}>{valeur}</Text>
        {ouvert === cle ? <View style={{ marginTop: 6 }}>{details}</View> : null}
      </Carte>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={c.contenu} showsVerticalScrollIndicator={false}>
        <Entete
          surtitre={SURTITRE.recap}
          titre="Récapitulatif"
          sousTitre="Touchez une ligne pour revoir le détail et revenir."
        />

        {ligne(
          'solde',
          'Solde de départ',
          formatMontant(diagnostic.soldeInitial),
          undefined,
          <Text style={c.recapDetail}>
            C'est l'argent disponible au premier jour de la période analysée. Il sert de point de
            départ à toute la projection.
          </Text>,
        )}

        {ligne(
          'entrees',
          'Entrées sur la période',
          `+ ${formatMontant(diagnostic.totalEntrees)}`,
          GREEN,
          <View>
            {store.entrees.length === 0 ? (
              <Text style={c.recapDetail}>Aucun revenu renseigné.</Text>
            ) : (
              store.entrees.map((entree) => (
                <View key={entree.id} style={c.sousLigne}>
                  <Text style={c.sousLigneTexte}>
                    {entree.libelle}
                    {entree.certain === false ? ' (exclue)' : ''}
                  </Text>
                  <Text style={c.sousLigneMontant}>
                    {Math.round(montantEntreeNormalise(entree, 'mois')).toLocaleString('fr-FR')} /mois
                  </Text>
                </View>
              ))
            )}
          </View>,
        )}

        {ligne(
          'sorties',
          'Sorties sur la période',
          `− ${formatMontant(diagnostic.totalSorties)}`,
          RED,
          <View>
            {groupes.length === 0 ? (
              <Text style={c.recapDetail}>Aucune dépense récurrente enregistrée.</Text>
            ) : (
              groupes.map((groupe) => (
                <View key={groupe.categorie} style={c.sousLigne}>
                  <Text style={c.sousLigneTexte}>{groupe.categorie}</Text>
                  <Text style={c.sousLigneMontant}>{formatMontant(groupe.montant)}</Text>
                </View>
              ))
            )}
            {diagnostic.totalPlacements > 0 ? (
              <Text style={c.recapDetail}>
                Dont {formatMontant(diagnostic.totalPlacements)} d'investissements (sortie financière,
                hors train de vie).
              </Text>
            ) : null}
            {diagnostic.totalEpargne > 0 ? (
              <Text style={c.recapDetail}>
                Dont {formatMontant(diagnostic.totalEpargne)} mis de côté (épargne régulière).
              </Text>
            ) : null}
          </View>,
        )}

        {ligne(
          'final',
          'Solde projeté à la fin',
          formatMontant(diagnostic.soldeFinal),
          diagnostic.soldeFinal >= 0 ? GREEN : RED,
          <Text style={c.recapDetail}>
            Solde de départ + entrées − sorties − investissements − épargne.
            {diagnostic.soldeMin < 0
              ? ` Point le plus bas : ${formatMontant(diagnostic.soldeMin)}.`
              : ' Le solde reste positif sur toute la période.'}
          </Text>,
        )}

        {ligne(
          'isf',
          'Indice de sécurité financière',
          `${Math.round(diagnostic.isf)} %`,
          couleurISF(diagnostic.isf),
          <Text style={c.recapDetail}>
            {diagnostic.isfAppreciation}. {diagnostic.isfExplication}
          </Text>,
        )}

        {ligne(
          'train',
          'Train de vie',
          diagnostic.trainDeVie === null ? '—' : `${Math.round(diagnostic.trainDeVie * 100)} %`,
          couleurTrain(diagnostic.trainDeVie),
          <Text style={c.recapDetail}>
            {diagnostic.trainDeVieAppreciation}. {diagnostic.trainDeVieExplication}
          </Text>,
        )}

        {ligne(
          'jours',
          'Jours difficiles',
          diagnostic.joursDifficiles.length === 0
            ? 'Aucun'
            : `${diagnostic.joursDifficiles.length} période(s)`,
          diagnostic.joursDifficiles.length ? RED : GREEN,
          diagnostic.joursDifficiles.length === 0 ? (
            <Text style={c.recapDetail}>Votre solde reste positif sur toute la période.</Text>
          ) : (
            <View>
              {diagnostic.joursDifficiles.map((periode, index) => (
                <View key={index} style={c.sousLigne}>
                  <Text style={c.sousLigneTexte}>
                    {formaterDate(periode.debutISO)} → {formaterDate(periode.finISO)} · {periode.jours} j
                  </Text>
                  <Text style={[c.sousLigneMontant, { color: RED }]}>
                    manque {Math.round(periode.montantNecessaire).toLocaleString('fr-FR')}
                  </Text>
                </View>
              ))}
            </View>
          ),
        )}

        {ligne(
          'besoins',
          'Besoins planifiés',
          String(diagnostic.besoinsPlanifies.length),
          BLUE,
          <View>
            {diagnostic.besoinsPlanifies.length === 0 ? (
              <Text style={c.recapDetail}>Aucun besoin enregistré.</Text>
            ) : (
              diagnostic.besoinsPlanifies.map((besoin) => (
                <View key={besoin.id} style={c.sousLigne}>
                  <Text style={c.sousLigneTexte}>{besoin.libelle}</Text>
                  <Text style={c.sousLigneMontant}>
                    {besoin.dateAuPlusTotISO ? formaterDate(besoin.dateAuPlusTotISO) : 'non planifié'}
                  </Text>
                </View>
              ))
            )}
          </View>,
        )}

        <Text style={c.aide}>
          L'étape suivante vous permet de modifier vos dépenses et de voir l'impact immédiat sur ces
          indicateurs.
        </Text>
      </ScrollView>

      <View style={c.pied}>
        <Bouton label="Dessiner mes ajustements" onPress={onAjuster} />
        <TouchableOpacity onPress={onTerminer} style={{ alignItems: 'center', paddingTop: 12 }}>
          <Text style={c.retourTexte}>Terminer sans ajuster</Text>
        </TouchableOpacity>
      </View>
      <TouchableOpacity onPress={onRetour} style={{ paddingHorizontal: Spacing.md }}>
        <Text style={c.retourTexte}>‹ Retour aux résultats</Text>
      </TouchableOpacity>
    </View>
  );
}

// ────────────────────────────────────────────────────────────
// Étape 5 — Ajustement (scénario + impact en direct)
// ────────────────────────────────────────────────────────────

export interface Modification {
  id: string;
  libelle: string;
  avantMontant: number;
  apresMontant: number;
  charge: Omit<Charge, 'id'>;
}

function Delta({
  label,
  avant,
  apres,
  meilleur,
}: {
  label: string;
  avant: string;
  apres: string;
  meilleur: boolean;
}) {
  return (
    <View style={c.deltaItem}>
      <Text style={c.deltaLabel}>{label}</Text>
      <View style={c.deltaValeurs}>
        <Text style={c.deltaAvant}>{avant}</Text>
        <Text style={c.deltaFleche}>→</Text>
        <Text style={[c.deltaApres, { color: meilleur ? Colors.positive : Colors.negative }]}>{apres}</Text>
      </View>
    </View>
  );
}

function EtapeAjustement({
  diagnostic,
  periode,
  onSortie,
  onRetour,
}: {
  diagnostic: Diagnostic;
  periode: { debut: Date; fin: Date };
  onSortie: (scenario: Charge[], modifications: Modification[]) => void;
  onRetour: () => void;
}) {
  const store = useAppStore();
  const [scenario, setScenario] = useState<Charge[]>(() => store.charges.map((charge) => ({ ...charge })));
  const [modifications, setModifications] = useState<Modification[]>([]);
  const [edition, setEdition] = useState<Charge | null>(null);
  const [objectif, setObjectif] = useState<'train' | 'isf' | 'jours'>('isf');

  const courant = useMemo(
    () =>
      store.simulerMini?store.simulerMini(scenario):projectionCommune(store,
        {
          charges: scenario,
          entrees: store.entrees,
          engagements: store.engagements,
          besoins: store.besoins,
          investissements: store.investissements,
          soldeInitial: store.soldeActuel,
        },
        periode.debut,
        periode.fin,
      ),
    [scenario, store.entrees, store.engagements, store.besoins, store.soldeActuel, periode, store.programmes],
  );

  const appliquer = (charge: Charge, donnees: Omit<Charge, 'id'>) => {
    setScenario((liste) => liste.map((item) => (item.id === charge.id ? { ...item, ...donnees } : item)));
    setModifications((liste) => {
      const existante = liste.find((m) => m.id === charge.id);
      if (existante) {
        return liste.map((m) =>
          m.id === charge.id ? { ...m, apresMontant: donnees.montant, charge: donnees } : m,
        );
      }
      return [
        ...liste,
        {
          id: charge.id,
          libelle: donnees.libelle,
          avantMontant: charge.montant,
          apresMontant: donnees.montant,
          charge: donnees,
        },
      ];
    });
    setEdition(null);
  };

  const triees = [...scenario].sort(
    (a, b) => montantNormalise(b, 'mois') - montantNormalise(a, 'mois'),
  );

  const [groupesOuverts, setGroupesOuverts] = useState<Record<string, boolean>>({});

  const groupes = useMemo(() => {
    const map = new Map<string, { categorie: string; total: number; charges: Charge[] }>();
    for (const charge of triees) {
      const categorie = charge.categorie?.trim() || 'Sans catégorie';
      if (!map.has(categorie)) map.set(categorie, { categorie, total: 0, charges: [] });
      const groupe = map.get(categorie)!;
      groupe.total += store.contexteMini?charge.montant:montantNormalise(charge, 'mois');
      groupe.charges.push(charge);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [scenario]);

  const suggestions = useMemo(() => {
    const base = {
      entrees: store.entrees,
      engagements: store.engagements,
      besoins: store.besoins,
      investissements: store.investissements,
      epargnesRegulieres: store.epargnesRegulieres,
      soldeInitial: store.soldeActuel,
    };
    return triees
      .filter((charge) => charge.montant > 0)
      .slice(0, 3)
      .map((charge) => {
        const montantReduit = Math.max(0, Math.round(charge.montant * 0.9));
        const simulation = store.simulerMini?store.simulerMini(scenario.map(c=>c.id===charge.id?{...c,montant:montantReduit}:c)):projectionCommune(store,
          {
            ...base,
            charges: scenario.map((c) => (c.id === charge.id ? { ...c, montant: montantReduit } : c)),
          },
          periode.debut,
          periode.fin,
        );
        return {
          charge,
          montantReduit,
          gainMensuel: charge.montant - montantReduit,
          isf: simulation.isf,
        };
      })
      .filter((suggestion) => suggestion.gainMensuel > 0);
  }, [
    triees,
    scenario,
    store.entrees,
    store.engagements,
    store.besoins,
    store.investissements,
    store.epargnesRegulieres,
    store.soldeActuel,
    periode,
   store.programmes]);

  const explication =
    objectif === 'isf'
      ? diagnostic.isfExplication
      : objectif === 'train'
        ? diagnostic.trainDeVieExplication
        : diagnostic.joursDifficiles.length > 0
          ? `${diagnostic.joursDifficiles.length} période(s) dans le rouge sur ${diagnostic.nbJours} jours. La première commence le ${formaterDate(diagnostic.joursDifficiles[0].debutISO)}.`
          : 'Aucun jour difficile sur cette période : votre solde projeté reste positif.';

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={c.contenu} showsVerticalScrollIndicator={false}>
        <Entete
          surtitre={SURTITRE.ajustement}
          titre="Dessiner votre futur"
          sousTitre="Choisissez un objectif, modifiez une dépense, et regardez l'impact immédiat."
        />

        <View style={c.objectifs}>
          {!store.contexteMini&&<TouchableOpacity
            onPress={() => setObjectif('train')}
            style={[c.objectif, objectif === 'train' && c.objectifActif]}
          >
            <Text style={[c.objectifTexte, objectif === 'train' && c.objectifTexteActif]}>
              Revoir le train de vie
            </Text>
            <Text style={[c.objectifNote, objectif === 'train' && c.objectifNoteActif]}>
              {diagnostic.trainDeVie === null ? '—' : `${Math.round(diagnostic.trainDeVie * 100)} %`}
            </Text>
          </TouchableOpacity>}
          <TouchableOpacity
            onPress={() => setObjectif('isf')}
            style={[c.objectif, objectif === 'isf' && c.objectifActif]}
          >
            <Text style={[c.objectifTexte, objectif === 'isf' && c.objectifTexteActif]}>
              Améliorer l'indice
            </Text>
            <Text style={[c.objectifNote, objectif === 'isf' && c.objectifNoteActif]}>
              {Math.round(diagnostic.isf)} %
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setObjectif('jours')}
            style={[c.objectif, objectif === 'jours' && c.objectifActif]}
          >
            <Text style={[c.objectifTexte, objectif === 'jours' && c.objectifTexteActif]}>
              Éviter les jours difficiles
            </Text>
            <Text style={[c.objectifNote, objectif === 'jours' && c.objectifNoteActif]}>
              {diagnostic.joursDifficiles.length}
            </Text>
          </TouchableOpacity>
        </View>

        <Carte>
          <Text style={c.resumeLabel}>POURQUOI CE CHIFFRE</Text>
          <Text style={c.resumeDetail}>{explication}</Text>
        </Carte>

        <View style={c.impact}>
          <Text style={c.impactTitre}>
            {modifications.length === 0
              ? "Modifiez une dépense pour voir l'impact"
              : `${modifications.length} modification${modifications.length > 1 ? 's' : ''} en cours`}
          </Text>
          <View style={c.impactGrille}>
            <Delta
              label="INDICE"
              avant={`${Math.round(diagnostic.isf)} %`}
              apres={`${Math.round(courant.isf)} %`}
              meilleur={courant.isf >= diagnostic.isf}
            />
            <Delta
              label="SOLDE FINAL"
              avant={formatMontant(diagnostic.soldeFinal)}
              apres={formatMontant(courant.soldeFinal)}
              meilleur={courant.soldeFinal >= diagnostic.soldeFinal}
            />
            <Delta
              label="JOURS DIFFICILES"
              avant={String(diagnostic.joursDifficiles.length)}
              apres={String(courant.joursDifficiles.length)}
              meilleur={courant.joursDifficiles.length <= diagnostic.joursDifficiles.length}
            />
          </View>
        </View>

        <Text style={c.sectionTitre}>Actions suggérées</Text>

        {suggestions.length === 0 ? (
          <Carte>
            <Text style={c.recapDetail}>Ajoutez des dépenses pour voir apparaître des pistes d'amélioration.</Text>
          </Carte>
        ) : (
          suggestions.map((suggestion) => (
            <TouchableOpacity
              key={suggestion.charge.id}
              activeOpacity={0.85}
              onPress={() =>
                appliquer(suggestion.charge, {
                  ...suggestion.charge,
                  montant: suggestion.montantReduit,
                } as Omit<Charge, 'id'>)
              }
            >
              <Carte>
                <Text style={c.ligneTitre}>Réduire « {suggestion.charge.libelle} » de 10 %</Text>
                <Text style={c.ligneSousTitre}>
                  −{formatMontant(suggestion.gainMensuel)} {store.contexteMini?'sur cette dépense':'par mois'} · indice{' '}
                  {Math.round(diagnostic.isf)} % → {Math.round(suggestion.isf)} %
                </Text>
                <Text style={[c.lien, { marginTop: 4 }]}>Appliquer cette action</Text>
              </Carte>
            </TouchableOpacity>
          ))
        )}

        <Text style={c.sectionTitre}>Vos dépenses par catégorie</Text>

        {groupes.map((groupe) => {
          const ouvertGroupe = groupesOuverts[groupe.categorie] !== false;
          return (
            <Carte key={groupe.categorie}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  setGroupesOuverts((actuel) => ({
                    ...actuel,
                    [groupe.categorie]: actuel[groupe.categorie] === false,
                  }))
                }
                style={c.groupeEntete}
              >
                <Text style={c.groupeNom}>{groupe.categorie}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={c.groupeMontant}>{formatMontant(groupe.total)}</Text>
                  <Text style={c.chevron}>{ouvertGroupe ? '⌃' : '⌄'}</Text>
                </View>
              </TouchableOpacity>

              {ouvertGroupe
                ? groupe.charges.map((charge) => {
                    const modifiee = modifications.find((m) => m.id === charge.id);
                    return (
                      <TouchableOpacity
                        key={charge.id}
                        onPress={() => setEdition(charge)}
                        activeOpacity={0.7}
                        style={c.ligneAjustable}
                      >
                        <View style={c.ligneGauche}>
                          <Text style={c.ligneTitre}>{charge.libelle}</Text>
                          <Text style={c.ligneSousTitre}>
                            {charge.periode}
                            {modifiee ? ' · modifiée' : ''}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          {modifiee ? (
                            <Text style={c.ligneAncien}>
                              {Math.round(modifiee.avantMontant).toLocaleString('fr-FR')}
                            </Text>
                          ) : null}
                          <Text style={[c.ligneMontant, modifiee && { color: BLUE }]}>
                            {Math.round(charge.montant).toLocaleString('fr-FR')}
                          </Text>
                        </View>
                        <Text style={c.chevron}>›</Text>
                      </TouchableOpacity>
                    );
                  })
                : null}
            </Carte>
          );
        })}
      </ScrollView>

      <View style={c.pied}>
        <Bouton
            label="Terminer l'ajustement"
            onPress={() => onSortie(scenario, modifications)}
            disabled={modifications.length === 0}
          />
      </View>

      {edition?<ChargeForm initial={edition} onSave={donnees=>appliquer(edition,donnees)} onClose={()=>setEdition(null)}/>:null}

    </View>
  );
}

// ────────────────────────────────────────────────────────────
// Étape 6 — Rapport
// ────────────────────────────────────────────────────────────

function EtapeRapport({
  diagnostic,
  apres,
  modifications,
  onAppliquer,
  onRevenir,
}: {
  diagnostic: Diagnostic;
  apres: Diagnostic;
  modifications: Modification[];
  onAppliquer: () => void;
  onRevenir: () => void;
}) {
  const gainMensuel = modifications.reduce(
    (total, m) => total + (m.avantMontant - m.apresMontant),
    0,
  );

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={c.contenu} showsVerticalScrollIndicator={false}>
        <Entete
          surtitre={SURTITRE.rapport}
          titre="Votre amélioration"
          sousTitre={`${modifications.length} changement${modifications.length > 1 ? 's' : ''} sur vos habitudes de dépense.`}
        />

        <View style={c.impact}>
          <Text style={c.impactTitre}>Résultat global</Text>
          <View style={c.impactGrille}>
            <Delta
              label="INDICE"
              avant={`${Math.round(diagnostic.isf)} %`}
              apres={`${Math.round(apres.isf)} %`}
              meilleur={apres.isf >= diagnostic.isf}
            />
            <Delta
              label="SOLDE FINAL"
              avant={formatMontant(diagnostic.soldeFinal)}
              apres={formatMontant(apres.soldeFinal)}
              meilleur={apres.soldeFinal >= diagnostic.soldeFinal}
            />
            <Delta
              label="JOURS DIFFICILES"
              avant={String(diagnostic.joursDifficiles.length)}
              apres={String(apres.joursDifficiles.length)}
              meilleur={apres.joursDifficiles.length <= diagnostic.joursDifficiles.length}
            />
          </View>
          {gainMensuel > 0 ? (
            <Text style={c.impactNote}>{diagnostic.ressourcesMini===undefined?'Économie mensuelle':'Réduction des montants prévus'} : {formatMontant(gainMensuel)}</Text>
          ) : null}
        </View>

        <Text style={c.sectionTitre}>Détail des changements</Text>

        <Carte>
          {modifications.map((m) => (
            <View key={m.id} style={c.ligne}>
              <View style={c.ligneGauche}>
                <Text style={c.ligneTitre}>{m.libelle}</Text>
                <Text style={c.ligneSousTitre}>
                  {Math.round(m.avantMontant).toLocaleString('fr-FR')} →{' '}
                  {Math.round(m.apresMontant).toLocaleString('fr-FR')} FCFA
                </Text>
              </View>
              <Text
                style={[c.ligneMontant, { color: m.apresMontant <= m.avantMontant ? GREEN : RED }]}
              >
                {m.apresMontant <= m.avantMontant ? '−' : '+'}
                {Math.abs(Math.round(m.avantMontant - m.apresMontant)).toLocaleString('fr-FR')}
              </Text>
            </View>
          ))}
        </Carte>
      </ScrollView>

      <View style={c.pied}>
        <Bouton label="Appliquer ces changements" onPress={onAppliquer} />
        <TouchableOpacity onPress={onRevenir} style={{ alignItems: 'center', paddingTop: 12 }}>
          <Text style={c.retourTexte}>Continuer l'ajustement</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ────────────────────────────────────────────────────────────
// Étape 7 — Feuille de route
// ────────────────────────────────────────────────────────────

const LARGEUR_NOM = 128;
const LARGEUR_JOUR = 56;
const LARGEUR_ECART = 64;

export function EtapeRoute({ onTerminer }: { onTerminer: () => void }) {
  const store = useAppStore();
  const resultat=useResultatsFinanciers();
  const [suiviDecisions,setSuiviDecisions]=useState(false);
  const decisions=store.journal.filter(j=>j.typeObjet==='charge'&&j.ancienneValeur&&j.nouvelleValeur).slice(-5).reverse();
  const [ecarts, setEcarts] = useState<Record<string, string>>({});

  const imprimer = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'print' in window) {
      (window as any).print();
    } else {
      Alert.alert(
        'Impression',
        'L’impression est disponible dans la version navigateur. Sur mobile, utilisez « Partager » puis « Imprimer ».',
      );
    }
  };

  const jours = useMemo(() => {
    const debut = new Date();
    debut.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, index) => {
      const jour = new Date(debut);
      jour.setDate(jour.getDate() + index);
      return jour;
    });
  }, []);

  const lignes = useMemo(() => {
    return store.charges
      .map((charge) => {
        const montants = jours.map((jour) =>
          chargeEstApplicableLeJour(charge, jour) ? getMontantChargePourDate(charge, jour) : 0,
        );
        return { charge, montants, total: montants.reduce((a, b) => a + b, 0) };
      })
      .filter((ligne) => ligne.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [store.charges, jours, store.programmes]);

  const totalParJour = jours.map((_, index) =>
    lignes.reduce((total, ligne) => total + ligne.montants[index], 0),
  );
  const totalSemaine = totalParJour.reduce((a, b) => a + b, 0);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        nativeID="feuille-route"
        contentContainerStyle={c.contenu}
        showsVerticalScrollIndicator={false}
      >
        <Entete
          surtitre={SURTITRE.route}
          titre="Votre feuille de route"
          sousTitre="Les 7 prochains jours, dépense par dépense. La colonne « écart » vous sert à comparer le prévu et le réel en dehors de l'application."
        />

        <Carte><Text style={c.recapLabel}>Priorité actuelle</Text><Text style={c.ligneTitre}>{resultat.action}</Text>{decisions.map(j=><Text key={j.id} style={c.recapNote}>{j.libelle} : {formatMontant(j.ancienneValeur.montant||0)} → {formatMontant(j.nouvelleValeur.montant||0)} prévu par occurrence. Les économies restent à confirmer à l’exécution.</Text>)}<TouchableOpacity accessibilityRole="button" style={{minHeight:48,justifyContent:'center'}} onPress={()=>setSuiviDecisions(true)}><Text style={c.retourTexte}>Vérifier l’exécution des échéances ›</Text></TouchableOpacity></Carte>
        <BilanEcheances visible={suiviDecisions} onClose={()=>setSuiviDecisions(false)} echeances={resultat.plan.echeances}/>
        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View style={c.table}>
            <View style={[c.tableLigne, c.tableEntete]}>
              <Text style={[c.tableEnteteTexte, { width: LARGEUR_NOM }]}>DÉPENSE</Text>
              {jours.map((jour) => (
                <Text key={jour.toISOString()} style={[c.tableEnteteTexte, c.tableCellule]}>
                  {format(jour, 'd MMM', { locale: fr })}
                </Text>
              ))}
              <Text style={[c.tableEnteteTexte, c.tableCellule, { width: LARGEUR_ECART }]}>ÉCART</Text>
            </View>

            {lignes.length === 0 ? (
              <View style={c.tableLigne}>
                <Text style={c.tableVide}>Aucune dépense prévue ces 7 jours.</Text>
              </View>
            ) : (
              lignes.map((ligne) => (
                <View key={ligne.charge.id} style={c.tableLigne}>
                  <Text style={[c.tableNom, { width: LARGEUR_NOM }]} numberOfLines={2}>
                    {ligne.charge.libelle}
                  </Text>
                  {ligne.montants.map((montant, index) => (
                    <Text key={index} style={[c.tableCellule, c.tableMontant]}>
                      {montant > 0 ? Math.round(montant).toLocaleString('fr-FR') : '·'}
                    </Text>
                  ))}
                  <TextInput
                    value={ecarts[ligne.charge.id] || ''}
                    onChangeText={(valeur) =>
                      setEcarts((actuel) => ({ ...actuel, [ligne.charge.id]: valeur }))
                    }
                    placeholder="—"
                    placeholderTextColor={Colors.gray400}
                    keyboardType="numeric"
                    style={[c.tableCellule, c.tableEcart]}
                  />
                </View>
              ))
            )}

            <View style={[c.tableLigne, c.tableTotal]}>
              <Text style={[c.tableNom, { width: LARGEUR_NOM, fontWeight: '600' }]}>TOTAL</Text>
              {totalParJour.map((total, index) => (
                <Text key={index} style={[c.tableCellule, c.tableMontant, { fontWeight: '600' }]}>
                  {Math.round(total).toLocaleString('fr-FR')}
                </Text>
              ))}
              <Text style={[c.tableCellule, c.tableMontant, { width: LARGEUR_ECART }]} />
            </View>
          </View>
        </ScrollView>

        <Carte>
          <Text style={c.recapLabel}>Total prévu sur 7 jours</Text>
          <Text style={c.recapValeur}>{formatMontant(totalSemaine)}</Text>
          <Text style={c.recapNote}>
            Reportez le montant réel dans la colonne « écart » pour suivre vos ajustements sans
            l'application.
          </Text>
        </Carte>
      </ScrollView>

      <View style={c.pied}>
        <Bouton label="Imprimer / PDF" onPress={imprimer} />
        <TouchableOpacity onPress={onTerminer} style={{ alignItems: 'center', paddingTop: 12 }}>
          <Text style={c.retourTexte}>Terminer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ────────────────────────────────────────────────────────────
// Orchestrateur
// ────────────────────────────────────────────────────────────

const ORDRE: Etape[] = [
  'consultation',
  'periode',
  'diagnostic',
  'recap',
  'ajustement',
  'rapport',
  'route',
];

const RETOUR: Partial<Record<Etape, Etape>> = {
  consultation: 'bienvenue',
  synthese: 'consultation',
  periode: 'consultation',
  diagnostic: 'periode',
  train: 'periode',
  isf: 'consultation',
  jours: 'isf',
  recap: 'periode',
  ajustement: 'recap',
  rapport: 'ajustement',
  route: 'rapport',
};

export default function ParcoursScreen({ onTermine,piedBienvenue,depart,departMini='consultation' }: { depart?:'consultation'; piedBienvenue?:React.ReactNode; onTermine: (intention?:'operation') => void; departMini?:'consultation'|'isf'|'ajustement' }) {
  const store = useAppStore();
  const grand = estGrandEcran(useBreakpoint());
  const mini=store.contexteMini;
  const [etape, setEtape] = useState<Etape>(mini?departMini:depart?'soldes':'bienvenue');
  const resultats=useResultatsFinanciers();
  const diagnosticProjet=mini?resultats.diagnostic:undefined;
  const [diagnostic, setDiagnostic] = useState<Diagnostic | null>(diagnosticProjet||null);
  const [periode, setPeriode] = useState<{ debut: Date; fin: Date } | null>(mini?{debut:dateLocale(resultats.referenceISO),fin:dateLocale(resultats.finISO)}:null);
  const [scenario, setScenario] = useState<{ charges: Charge[]; modifications: Modification[] } | null>(
    null,
  );

  const lancerDiagnostic = (debut: Date, fin: Date,horizon:HorizonAnalyse) => {
    setPeriode({ debut, fin });
    store.setHorizonResultats(horizon);
    setEtape('diagnostic');
  };

  // Accompagnement : introduction de chaque étape, résumé et annonce de la suite.
  const [sousPartie,setSousPartie]=useState<'depenses'|'dettes'|'entrees'>('depenses');
  const [vus,setVus]=useState<Partial<Record<CleGuide,boolean>>>({}),[aide,setAide]=useState(false);
  const [resume,setResume]=useState<{titre:string;lignes:LigneResume[];suite:string;pourquoi:string;bouton?:string;onSuite:()=>void}|null>(null),[erreurResume,setErreurResume]=useState('');
  const [depart0,setDepart0]=useState<MesureVolet|null>(null);
  const plan=usePlanAjustement();
  const fermerResume=()=>{setResume(null);setErreurResume('');};
  const allerA=(e:Etape)=>{fermerResume();setAide(false);setEtape(e);};
  const total=(l:{montant:number}[])=>l.reduce((n,x)=>n+x.montant,0);
  const finSoldes=()=>{const s=useAppStore.getState(),reserves=s.epargne.solde;
    setResume({titre:'Votre disponible est posé',lignes:[{label:'Solde du Focus',valeur:formatMontant(s.soldeActuel)},{label:'Réserves',valeur:formatMontant(reserves)}],suite:'Vos dépenses habituelles',pourquoi:'Pour savoir ce qui sortira.',onSuite:()=>{setSousPartie('depenses');allerA('consultation');}});};
  const entreRubriques=(finie:'depenses'|'dettes',continuer:()=>void)=>{const s=useAppStore.getState();
    setResume(finie==='depenses'?{titre:'Vos habitudes sont notées',lignes:[{label:'Dépenses notées',valeur:String(s.charges.length)}],suite:'Dettes, engagements et besoins',pourquoi:'Ce que vous devez et ce que vous voulez.',onSuite:()=>{fermerResume();continuer();}}
      :{titre:'Rien n’est oublié',lignes:[{label:'Dettes et engagements',valeur:formatMontant(total(s.engagements))},{label:'Besoins',valeur:String(s.besoins.length)}],suite:'Vos entrées d’argent',pourquoi:'Pour voir ce qui couvre tout cela.',onSuite:()=>{fermerResume();continuer();}});};
  const finConsultation=()=>{const s=useAppStore.getState();
    setResume({titre:'Consultation terminée',lignes:[{label:'Entrées d’argent',valeur:String(s.entrees.length)},{label:'Disponible aujourd’hui',valeur:formatMontant(s.soldeActuel)}],suite:'Le diagnostic',pourquoi:'F4 va regarder devant vous.',onSuite:()=>allerA('periode')});};
  const finVolet=(volet:'tenir'|'securiser'|'equilibrer',avant:MesureVolet,apres:MesureVolet)=>{
    if(volet==='tenir')setDepart0(avant);else if(!depart0)setDepart0(avant);
    const x=resumeVolet(volet,avant,apres),courant=useAppStore.getState(),p=(courant.plansAjustement||[]).find(p=>p.contexte==='personnel'&&p.phase==='brouillon');
    const pris=p?.modifications.filter(m=>m.ressource?.nature==='epargne')||[];
    if(volet==='tenir'&&pris.length)x.lignes.push({label:'Prévu depuis la réserve',valeur:formatMontant(total(pris))});
    if(volet!=='equilibrer'){setResume({...x,suite:volet==='tenir'?'Sécuriser':'Équilibrer',pourquoi:volet==='tenir'?'Élargir votre marge (ISF).':'Revoir votre train de vie.',onSuite:()=>allerA(volet==='tenir'?'securiser':'equilibrer')});return;}
    const n=p?.modifications.length||0;
    setResume({...x,lignes:[...x.lignes,{label:'Décisions à appliquer',valeur:String(n)}],suite:'La feuille de route',pourquoi:n?'Vos décisions seront inscrites dans vos prévisions. Aucun paiement n’est fait.':'Votre plan reste tel quel.',bouton:n?'Appliquer et voir ma feuille de route':'Voir ma feuille de route',
      onSuite:()=>{try{if(p&&n)plan.terminer(p.id,true);else if(p)useAppStore.setState(s=>({plansAjustement:(s.plansAjustement||[]).filter(a=>a.id!==p.id)}));allerA('route');}catch(e){setErreurResume((e as Error).message);}}});};

  const calculer = () => {
    if (!periode) return;
    setDiagnostic(
      diagnosticProjet||projectionCommune(store,
        {
          charges: store.charges,
          entrees: store.entrees,
          engagements: store.engagements,
          besoins: store.besoins,
          investissements: store.investissements,
          soldeInitial: store.soldeActuel,
         programmes: store.programmes },
        periode.debut,
        periode.fin,
      ),
    );
    setEtape(mini?'recap':'train');
  };

  const terminer = (intention?:'operation') => {
    store.setOnboardingDone(true);
    onTermine(intention);
  };

  const sortieAjustement = (charges: Charge[], modifications: Modification[]) => {
    setScenario({ charges, modifications });
    setEtape('rapport');
  };

  const appliquerAjustements = () => {
    if (scenario) {
      for (const modification of scenario.modifications) {
        store.updateCharge(modification.id, modification.charge);
      }
    }
    setScenario(null);
    setEtape('route');
  };

  const diagnosticApres = useMemo(() => {
    if (!periode || !scenario) return null;
    return store.simulerMini?store.simulerMini(scenario.charges):projectionCommune(store,
      {
        charges: scenario.charges,
        entrees: store.entrees,
        engagements: store.engagements,
        besoins: store.besoins,
        soldeInitial: store.soldeActuel,
      },
      periode.debut,
      periode.fin,
    );
  }, [periode, scenario, store.entrees, store.engagements, store.besoins, store.soldeActuel, store.programmes]);

  // Diagnostic de secours : évite un écran vide si l'on revient sur une étape de
  // résultat sans état en mémoire (rechargement, reprise du parcours).
  const diagnosticSecours = useMemo(() => {
    const debut = new Date();
    debut.setHours(0, 0, 0, 0);
    const fin = new Date(debut);
    fin.setMonth(fin.getMonth() + 3);
    return projectionCommune(store,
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
  }, [
    store.charges,
    store.entrees,
    store.engagements,
    store.besoins,
    store.investissements,
    store.epargnesRegulieres,
    store.soldeActuel,
   store.programmes]);

  const courant = diagnostic ?? diagnosticSecours;

  const content = () => {
    switch (etape) {
      case 'bienvenue':
        return <><EtapeBienvenue onCommencer={() => setEtape(mini?'consultation':'soldes')} onPasser={()=>terminer()} onOperation={()=>terminer('operation')} />{piedBienvenue}</>;
      case 'intro':
        return <EtapeIntro onSuite={() => setEtape('consultation')} />;
      case 'soldes':
        return <Soldes onTermine={finSoldes}/>;
      case 'consultation':
        return <ConsultationScreen parcours guide={mini?undefined:{partie:setSousPartie,entre:entreRubriques}} onTerminer={() => {if(mini){store.setOnboardingDone(true);setEtape('diagnostic');}else finConsultation();}} />;
      case 'synthese':
        return <EtapeSynthese onSuite={() => setEtape('periode')} onRetour={() => setEtape('consultation')} />;
      case 'periode':
        return <EtapePeriode onLancer={lancerDiagnostic} onRetour={() => setEtape('consultation')} />;
      case 'diagnostic':
        return <EtapeDiagnostic onFini={calculer} />;
      case 'train':
        return <DiagnosticGuide repere="train" onSuite={() => setEtape('isf')} onVoir={setEtape}/>;
      case 'isf':
        return !mini?<DiagnosticGuide repere="isf" onSuite={() => setEtape('jours')} onVoir={setEtape}/>:<DiagnosticSynthese libelleRetour="Voir ma feuille de route" onCompleter={()=>setEtape('consultation')} onAjuster={()=>setEtape('ajustement')} onTerminer={()=>setEtape('route')}/>;
      case 'jours':
        return <DiagnosticGuide repere="jours" onSuite={() => setEtape('recap')} onVoir={setEtape}/>;
      case 'tenir':
      case 'securiser':
      case 'equilibrer':
        return <Ajuster key={etape} volet={etape} onValider={(a,b)=>finVolet(etape,a,b)}/>;
      case 'fin':
        return <FinParcours avant={depart0} onOuvrir={()=>terminer()} onRelancer={()=>{setVus({});setDepart0(null);setEtape('soldes');}}/>;
      case 'recap':
        if(!mini)return <DiagnosticGuide repere="bilan" onSuite={() => setEtape(resultats.analyse.dateRisqueISO?'tenir':'securiser')} onVoir={setEtape}/>;
        return <DiagnosticSynthese libelleRetour="Voir ma feuille de route" onCompleter={()=>setEtape('consultation')} onAjuster={()=>setEtape('ajustement')} onTerminer={()=>setEtape('route')}/>;
      case 'ajustement':
        // Le parcours guidé et les raccourcis partagent le même départ, les essais et le rapport.
        return <EspaceExplication mode="plan" onClose={()=>setEtape('recap')} onTermine={()=>setEtape('route')}/>;
      case 'rapport':
        return diagnostic && diagnosticApres && scenario ? (
          <EtapeRapport
            diagnostic={diagnostic}
            apres={diagnosticApres}
            modifications={scenario.modifications}
            onAppliquer={appliquerAjustements}
            onRevenir={() => setEtape('ajustement')}
          />
        ) : null;
      case 'route':
        return <FeuilleDeRoute onTerminer={mini?terminer:()=>setEtape('fin')} />;
      default:
        return null;
    }
  };

  const cleGuide:CleGuide=etape==='soldes'?'soldes':etape==='consultation'?sousPartie:etape==='tenir'||etape==='securiser'||etape==='equilibrer'?etape:etape==='route'||etape==='fin'?'route':'diagnostic';
  const PLACE:Partial<Record<Etape,[number,number,string]>>={soldes:[0,.25,'Consultation'],consultation:[0,sousPartie==='depenses'?.5:sousPartie==='dettes'?.75:1,'Consultation'],periode:[1,1/6,'Diagnostic'],diagnostic:[1,2/6,'Diagnostic'],train:[1,3/6,'Diagnostic'],isf:[1,4/6,'Diagnostic'],jours:[1,5/6,'Diagnostic'],recap:[1,1,'Diagnostic'],tenir:[2,1/3,'Ajustement'],securiser:[2,2/3,'Ajustement'],equilibrer:[2,1,'Ajustement'],route:[3,.5,'Feuille de route'],fin:[3,1,'Feuille de route']};
  const AVANT:Partial<Record<Etape,Etape>>={soldes:'bienvenue',consultation:'soldes',periode:'consultation',train:'periode',isf:'train',jours:'isf',recap:'jours',tenir:'recap',securiser:resultats.analyse.dateRisqueISO?'tenir':'recap',equilibrer:'securiser'};
  const place=mini?undefined:PLACE[etape];
  const introduire=!!place&&['soldes','consultation','periode','tenir','securiser','equilibrer','route'].includes(etape)&&!vus[cleGuide]&&!resume;
  const ordre:Etape[]=mini?['consultation','diagnostic','recap','ajustement','route']:ORDRE;
  const index=ordre.indexOf(etape);
  const progression=index<0?0:(index+1)/ordre.length;
  const precedent=mini&&etape==='isf'?'consultation':mini&&etape==='consultation'?undefined:(mini&&etape==='recap'?'consultation':RETOUR[etape]);

  return (
    <View style={c.racine}>
      <View style={grand ? c.colonneLecture : { flex: 1 }}>
      {place?<EnteteGuide partie={place[0]} part={place[1]} titre={place[2]} onRetour={AVANT[etape]&&!(etape==='consultation'&&sousPartie!=='depenses')?()=>allerA(AVANT[etape]!):undefined} onAide={()=>setAide(true)}/>:etape === 'bienvenue' ? null : (
        <View style={c.barre}>
          {precedent ? (
            <TouchableOpacity
              onPress={() => setEtape(precedent)}
              style={c.boutonRetour}
              accessibilityLabel="Revenir à l'étape précédente"
            >
              <Text style={c.boutonRetourTexte}>‹</Text>
            </TouchableOpacity>
          ) : (
            <View style={c.boutonRetour} />
          )}
          <View style={c.barrePiste}>
            <View style={[c.barreRemplissage, { flex: Math.max(progression, 0.0001) }]} />
            <View style={{ flex: Math.max(1 - progression, 0.0001) }} />
          </View>
          <Text style={c.barreCompteur}>
            {Math.max(index + 1, 1)}/{ordre.length}
          </Text>
        </View>
      )}
      <Scene keyId={etape}>{content()}</Scene>
      </View>
      {resume?<Resume {...resume} erreur={erreurResume} onCorriger={fermerResume}/>
        :place&&(introduire||aide)?<Introduction cle={cleGuide} aide={aide} onAide={ouverte=>{setVus(v=>({...v,[cleGuide]:true}));setAide(ouverte);}} onFermer={()=>setVus(v=>({...v,[cleGuide]:true}))}/>:null}
    </View>
  );
}
// ────────────────────────────────────────────────────────────

const c = StyleSheet.create({
  racine: { flex: 1, backgroundColor: Colors.canvas },
  colonneLecture: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },

  barre: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 4,
  },
  boutonRetour: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.gray200,
  },
  boutonRetourTexte: { fontSize: 20, color: Colors.gray700, lineHeight: 22, marginTop: -2 },
  barreCompteur: { fontSize: 12, fontWeight: '600', color: Colors.gray500, minWidth: 34, textAlign: 'right' },
  barrePiste: {
    flex: 1,
    flexDirection: 'row',
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gray200,
    overflow: 'hidden',
  },
  barreRemplissage: { backgroundColor: BLUE },

  contenu: { padding: Spacing.md, paddingBottom: 40, gap: Spacing.md },

  entete: { gap: 6, marginBottom: Spacing.xs },
  enteteSurtitre: { fontSize: 12, letterSpacing: 1.6, fontWeight: Weight.heavy, color: BLUE },
  enteteTitre: {
    fontSize: 25,
    fontWeight: Weight.heavy,
    color: Colors.ink,
    letterSpacing: -0.7,
    lineHeight: 31,
  },
  enteteSousTitre: { fontSize: Typography.sm, color: Colors.inkSoft, lineHeight: 19 },

  carte: {
    backgroundColor: Colors.card,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    gap: 6,
    ...Shadow.card,
  },

  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  ligneGauche: { flex: 1, minWidth: 0 },
  ligneTitre: { fontSize: Typography.base, fontWeight: '600', color: Colors.black },
  ligneSousTitre: { fontSize: Typography.xs, color: Colors.gray500, marginTop: 2 },
  ligneMontant: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
  supprimer: { paddingHorizontal: 6, paddingVertical: 2 },
  supprimerTexte: { color: Colors.gray400, fontSize: 15 },

  apercu: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.darkSoft,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    ...Shadow.card,
  },
  apercuItem: { flex: 1, alignItems: 'center', gap: 2 },
  apercuLabel: { fontSize: 12, letterSpacing: 1, fontWeight: '600', color: 'rgba(255,255,255,0.55)' },
  apercuValeur: { fontSize: 17, fontWeight: '600', color: Colors.white },
  apercuSep: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.12)' },

  vide: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.gray300,
    borderRadius: Radius.lg,
    gap: 4,
  },
  videTitre: { fontSize: Typography.base, fontWeight: '600', color: Colors.gray700 },
  videTexte: { fontSize: Typography.sm, color: Colors.gray500, textAlign: 'center' },

  champLabel: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray700, marginBottom: 6 },
  champ: {
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    fontSize: Typography.base,
    color: Colors.black,
    backgroundColor: Colors.card,
  },
  aide: { fontSize: Typography.xs, color: Colors.gray500, lineHeight: 18 },

  introLigne: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 6 },
  introNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.accentSoft,
    color: Colors.accent,
    textAlign: 'center',
    lineHeight: 24,
    fontSize: 13,
    fontWeight: Weight.heavy,
    overflow: 'hidden',
  },

  composer: {
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
    ...Shadow.card,
  },
  composerChips: { flexDirection: 'row', gap: 8, paddingHorizontal: 2 },
  miniChip: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  miniCle: { fontSize: 12, fontWeight: Weight.heavy, color: Colors.inkMuted, letterSpacing: 0.4 },
  miniVal: { fontSize: Typography.xs, fontWeight: Weight.strong, color: Colors.accent },
  composerLigne: {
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
  composerChamp: { flex: 1, paddingVertical: 8, fontSize: Typography.base, color: Colors.ink },
  composerBouton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.darkSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerBoutonTexte: { color: Colors.white, fontSize: 16, fontWeight: Weight.heavy },

  saisieRapide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.hairline,
    paddingLeft: Spacing.lg,
    paddingRight: 6,
    ...Shadow.card,
  },
  saisieChamp: {
    flex: 1,
    paddingVertical: 15,
    fontSize: Typography.lg,
    color: Colors.ink,
  },
  saisieBouton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.darkSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saisieBoutonTexte: { color: Colors.white, fontSize: 18, fontWeight: Weight.heavy },

  chipsRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  chipCle: { fontSize: 12, letterSpacing: 0.6, fontWeight: Weight.heavy, color: Colors.inkMuted },
  chipVal: { fontSize: Typography.xs, fontWeight: Weight.strong, color: Colors.ink },

  reglageFond: { flex: 1, backgroundColor: 'rgba(11,18,32,0.45)', justifyContent: 'flex-end' },
  reglageCarte: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.lg,
    paddingBottom: 32,
    gap: 4,
  },
  reglageTitre: {
    fontSize: Typography.base,
    fontWeight: Weight.heavy,
    color: Colors.ink,
    marginBottom: 8,
  },
  reglageOption: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
  },
  reglageOptionTexte: { fontSize: Typography.base, color: Colors.ink },

  bouton: {
    backgroundColor: BLUE,
    borderRadius: Radius.lg,
    paddingVertical: 16,
    alignItems: 'center',
    ...Shadow.raised,
  },
  boutonTexte: { color: Colors.dark, fontSize: Typography.base, fontWeight: Weight.strong, letterSpacing: 0.2 },

  actionsSecondaires: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xs,
  },
  lien: { fontSize: Typography.sm, color: BLUE, fontWeight: '600' },

  pied: { padding: Spacing.md, paddingBottom: 24 },
  piedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    paddingBottom: 24,
  },
  retour: { paddingVertical: 12, paddingRight: 8 },
  retourTexte: { fontSize: Typography.sm, color: Colors.gray500, fontWeight: '600' },

  triplet: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.gray200,
    padding: Spacing.md,
  },
  tripletItem: { flex: 1, alignItems: 'center', gap: 2 },
  tripletLabel: { fontSize: 12, letterSpacing: 1, fontWeight: '600', color: Colors.gray500 },
  tripletValeur: { fontSize: 16, fontWeight: '600', color: Colors.black },

  filtres: { flexDirection: 'row', gap: 6 },
  onglets: { flexDirection: 'row', gap: 6 },
  onglet: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.gray200,
  },
  ongletActif: { backgroundColor: Colors.darkSoft, borderColor: Colors.ink },
  ongletTexte: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray600 },
  ongletTexteActif: { color: Colors.white },
  filtre: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.gray200,
  },
  filtreActif: { backgroundColor: Colors.darkSoft, borderColor: Colors.ink },
  filtreTexte: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray600 },
  filtreTexteActif: { color: Colors.white },

  sectionTitre: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray700, letterSpacing: 0.3 },
  groupeEntete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  groupeNom: { fontSize: Typography.base, fontWeight: '600', color: Colors.black },
  groupeMontant: { fontSize: Typography.sm, fontWeight: '600', color: Colors.black },
  sousLigne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderTopWidth: 1,
    borderTopColor: Colors.gray100,
  },
  sousLigneTexte: { fontSize: Typography.sm, color: Colors.gray600, flex: 1 },
  sousLigneMontant: { fontSize: Typography.sm, color: Colors.gray700, fontWeight: '600' },

  segmented: { flexDirection: 'row', gap: Spacing.sm },
  segment: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    gap: 2,
  },
  segmentActif: { backgroundColor: Colors.darkSoft, borderColor: Colors.hairline },
  segmentTexte: { fontSize: Typography.base, fontWeight: '600', color: Colors.black },
  segmentTexteActif: { color: Colors.white },
  segmentNote: { fontSize: 12, color: Colors.gray500 },
  puces: { flexDirection: 'row', gap: 8, marginBottom: Spacing.sm },
  puce: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radius.full,
    backgroundColor: Colors.gray100,
  },
  puceActive: { backgroundColor: Colors.darkSoft },
  puceTexte: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray700 },
  puceTexteActif: { color: Colors.white },

  diagnostic: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.darkSoft,
    gap: 12,
    padding: Spacing.xl,
  },
  diagnosticAnneau: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.15)',
    borderTopColor: Colors.white,
    marginBottom: Spacing.md,
  },
  diagnosticTitre: { fontSize: 20, fontWeight: '600', color: Colors.white },
  diagnosticTexte: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.6)', textAlign: 'center' },
  diagnosticBarres: { flexDirection: 'row', gap: 8, height: 48, alignItems: 'flex-end', marginTop: Spacing.lg },
  diagnosticBarre: { width: 8, height: 44, borderRadius: 4, backgroundColor: Colors.card, opacity: 0.85 },

  resumeEntete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  resumeLabel: { fontSize: 12, letterSpacing: 1.1, fontWeight: '600', color: Colors.gray500, flex: 1 },
  resumeBadge: { fontSize: Typography.xs, fontWeight: '600' },
  resumeValeur: { fontSize: 34, fontWeight: '600', letterSpacing: -1, marginTop: 2 },
  resumeLegende: { fontSize: Typography.xs, color: Colors.gray500, lineHeight: 18 },
  resumeDetail: {
    fontSize: Typography.sm,
    color: Colors.gray700,
    lineHeight: 19,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.gray100,
  },

  recapLabel: { fontSize: Typography.sm, color: Colors.gray600, flex: 1 },
  recapEntete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recapDetail: { fontSize: Typography.sm, color: Colors.gray700, lineHeight: 19 },
  recapValeur: { fontSize: 20, fontWeight: '600', color: Colors.black },
  recapNote: { fontSize: Typography.xs, color: Colors.gray500 },

  objectifs: { flexDirection: 'row', gap: 6 },
  objectif: {
    flex: 1,
    padding: 10,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    backgroundColor: Colors.card,
    gap: 2,
  },
  objectifActif: { borderColor: BLUE, backgroundColor: Colors.card },
  objectifTexte: { fontSize: 12, fontWeight: '600', color: Colors.gray700 },
  objectifTexteActif: { color: BLUE },
  objectifNote: { fontSize: 15, fontWeight: '600', color: Colors.gray900 },
  objectifNoteActif: { color: BLUE },

  impact: {
    backgroundColor: Colors.darkSoft,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadow.card,
  },
  impactTitre: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.7)', letterSpacing: 0.6 },
  impactGrille: { gap: 8 },
  impactNote: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.65)' },

  deltaItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  deltaLabel: { fontSize: 12, letterSpacing: 1, fontWeight: '600', color: 'rgba(255,255,255,0.55)', flex: 1 },
  deltaValeurs: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  deltaAvant: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.6)' },
  deltaFleche: { fontSize: Typography.sm, color: 'rgba(255,255,255,0.4)' },
  deltaApres: { fontSize: Typography.base, fontWeight: '600', color: Colors.white },

  ligneAjustable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  ligneAncien: { fontSize: Typography.xs, color: Colors.gray400, textDecorationLine: 'line-through' },
  chevron: { fontSize: 20, color: Colors.gray300, marginLeft: 4 },

  table: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.gray200,
    overflow: 'hidden',
    minWidth: '100%',
  },
  tableLigne: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  tableEntete: { backgroundColor: Colors.gray50 },
  tableEnteteTexte: { fontSize: 12, fontWeight: '600', color: Colors.gray500, letterSpacing: 0.6 },
  tableNom: { fontSize: 13, fontWeight: '600', color: Colors.black, paddingRight: 6 },
  tableCellule: { width: LARGEUR_JOUR, textAlign: 'right', fontSize: 13 },
  tableMontant: { color: Colors.gray700 },
  tableEcart: {
    width: LARGEUR_ECART,
    borderWidth: 1,
    borderColor: Colors.gray200,
    borderRadius: Radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 4,
    textAlign: 'right',
    fontSize: 13,
    color: Colors.black,
  },
  tableTotal: { backgroundColor: Colors.gray50, borderBottomWidth: 0 },
  tableVide: { fontSize: 13, color: Colors.gray500, paddingVertical: 8 },

  pastille: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.gray100,
  },
  pastilleActive: { backgroundColor: Colors.positiveSoft },
  pastilleTexte: { fontSize: 12, fontWeight: '600', color: Colors.gray600 },
  pastilleTexteActif: { color: Colors.positive },

  case: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  caseActive: { backgroundColor: Colors.darkSoft, borderColor: BLUE },
  caseCoche: { color: Colors.white, fontSize: 14, fontWeight: '600' },

  bienvenue: {
    flex: 1,
    backgroundColor: Colors.darkSoft,
    padding: Spacing.xl,
    paddingBottom: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bienvenueLogo: {
    width: 88,
    height: 88,
    borderRadius: 22,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  bienvenueLogoNum: { color: Colors.dark, fontSize: 44, fontWeight: '600' },
  bienvenueTitre: { fontSize: 26, fontWeight: '600', color: Colors.white, marginBottom: 8, textAlign: 'center' },
  bienvenueTexte: {
    fontSize: Typography.base,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 340,
    marginBottom: Spacing.xl,
  },
  bienvenueNote: { fontSize: 12, color: 'rgba(255,255,255,0.45)', marginTop: Spacing.md, textAlign: 'center' },

  modal: {
    flex: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    backgroundColor: Colors.card,
  },
  modalBarre: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
    backgroundColor: Colors.card,
  },
  modalBarreTitre: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.inkSoft, letterSpacing: 0.4 },
  modalFermer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gray100,
  },
  modalFermerTexte: { fontSize: 15, color: Colors.inkSoft, fontWeight: Weight.strong },
});
