import {installerEffets} from './src/ui/effets';
import './src/components/selectionAuToucher';
import BoutonRappels from './src/components/Rappels';
import useReperes from './src/hooks/useReperes';
import useSuiviEcheances from './src/hooks/useSuiviEcheances';
import useCloturesBudgets from './src/hooks/useCloturesBudgets';
import DonneesF4 from './src/components/DonneesF4';
import {LienFiche} from './src/components/NavigationFiche';
import {ActionsDepenseProvider} from './src/components/ActionsDepense';
import EcranOuverture from './src/components/EcranOuverture';
import OuvertureConseil from './src/components/OuvertureConseil';
import {diagnosticDuPlan} from './src/domain/revisionPlan';
import SuiviMonPlan from './src/screens/SuiviMonPlan';
import RevisionPlanProvider from './src/components/RevisionPlanProvider';
import {reevaluerPlan} from './src/domain/revisionNavigation';
import TabBar,{PHASES,type Phase} from './src/components/NavigationF4';
import BulleSaisie from './src/components/BulleSaisie';
import ApercuMiniF4 from './src/programmes/ApercuMiniF4';
import ProgrammesScreen from './src/programmes/ProgrammesScreen';
import {trial,connectEnabled,startConnect} from './src/connect/trial';
import {useConnectSync} from './src/connect/service';
import ValidationRecue,{ReponseRecue} from './src/components/ValidationRecue';
import {jetonReponse,jetonValidation} from './src/components/ValidationListe';
import CoffreRecu from './src/components/coffre/CoffreRecu';
import {hashCoffre} from './src/domain/partageCoffre';
import {ProgrammesNavigation, type BrouillonProgramme} from './src/programmes/navigation';
import {programmePourSource} from './src/programmes/finance';
import JyoFrame from './src/jyo/JyoFrame';
import JyoHeader from './src/jyo/JyoHeader';
import React, { useState, useEffect, useRef } from 'react';
import {ecouterCotisation} from './src/components/demandeCotisation';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  StatusBar, Animated, Easing, Dimensions,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography, Radius } from './src/constants/theme';
import ConsultationScreen from './src/components/ConsultationScreen';
import DossierFinancier,{type RubriqueFinanciere} from './src/components/DossierFinancier';
import DiagnosticSynthese from './src/components/DiagnosticSynthese';
import StudioAjustement from './src/components/StudioAjustement';
import RapportsScreen from './src/screens/RapportsScreen';
import {BottomSheet} from './src/shared/UI';
import AnalyseScreen from './src/components/AnalyseScreen';
import AjustementScreen from './src/components/AjustementScreen';
import PilotageScreen from './src/screens/PilotageScreen';
import SuiviScreen from './src/components/SuiviScreen';
import EntreesReelles from './src/components/EntreesReelles';
import ParcoursScreen from './src/screens/ParcoursScreen';
import GuidePrise,{demanderGuide,guideAVoir} from './src/components/GuidePrise';
import EntreeF4 from './src/entree/EntreeF4';
import {connexionRequise,useCompte} from './src/compte/session';
import {entreeDejaVue,retenirEntree} from './src/entree/entreeVue';
import PlanScreen from './src/screens/PlanScreen';
import APlanifier from './src/components/APlanifier';
import IconesPlan from './src/components/IconesPlan';
import PrevoirScreen from './src/screens/PrevoirScreen';
import ReglagesScreen from './src/screens/ReglagesScreen';
import AccueilGeneralScreen from './src/screens/AccueilGeneralScreen';
import { Icone, type NomIcone } from './src/components/Icone';
import ObjectifPermanent from './src/components/ObjectifPermanent';
import { estGrandEcran, useBreakpoint } from './src/hooks/useBreakpoint';
import HomeScreen from './src/components/HomeScreen';
import { useAppStore } from './src/store/useAppStore';

const { width: SCREEN_W } = Dimensions.get('window');

// ─── Splash ──────────────────────────────────────────────────────────────────

function SplashScreen({ onDone }: { onDone: () => void }) {
  const rotation = useRef(new Animated.Value(0)).current;
  const barScale = useRef([
    new Animated.Value(0.4),
    new Animated.Value(0.4),
    new Animated.Value(0.4),
    new Animated.Value(0.4),
  ]).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(rotation, {
        toValue: 1, duration: 1800, easing: Easing.linear, useNativeDriver: true,
      })
    ).start();

    const makeBar = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: 1, duration: 400, delay, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0.4, duration: 400, useNativeDriver: true }),
        ])
      );
    barScale.forEach((a, i) => makeBar(a, i * 120).start());

    const timer = setTimeout(onDone, 2800);
    return () => clearTimeout(timer);
  }, []);

  const spin = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={sp.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.headerBlue} />
      <View style={sp.logoWrap}>
        <Animated.View style={[sp.ring, { transform: [{ rotate: spin }] }]}>
          <View style={sp.ringGap} />
        </Animated.View>
        <Text style={sp.logoNum}>4</Text>
      </View>
      <Text style={sp.tagline}>Dessinons le futur de vos finances.</Text>
      <View style={sp.bars}>
        {barScale.map((anim, i) => (
          <Animated.View key={i} style={[sp.bar, { transform: [{ scaleY: anim }] }]} />
        ))}
      </View>
    </View>
  );
}

// ─── Types & constantes ───────────────────────────────────────────────────────

// ─── TopBar ───────────────────────────────────────────────────────────────────

function TopBar({ onLogo, onSettings, outils }: { onLogo?: () => void; onSettings?: () => void; outils?: React.ReactNode }) {
 return <JyoHeader onLogo={onLogo} onSettings={onSettings} outils={outils} />;
}

// ─── AppContent ───────────────────────────────────────────────────────────────

type AppState = 'splash' | 'parcours' | 'main';

function AppContent() {
  useCloturesBudgets();
  useSuiviEcheances();
  useReperes();
  const store = useAppStore();
  const [donneesInitiales,setDonneesInitiales]=useState(false);
  const [entreeVue,setEntreeVue]=useState(entreeDejaVue);
  const compte=useCompte(),sansCompte=connexionRequise&&!compte;
  const [apresEntree,setApresEntree]=useState(false);
  const [guide,setGuide]=useState(guideAVoir);
  const [appState, setAppState] = useState<AppState>('splash');
  useConnectSync(appState!=='splash'&&!!store.programmes.connect?.uid);
  useEffect(()=>{const reprendre=()=>setAppState(useAppStore.getState().onboardingDone?'main':'parcours');const fin=useAppStore.persist.onFinishHydration(reprendre);if(useAppStore.persist.hasHydrated())reprendre();return fin;},[]);
  const [phase, setPhase] = useState<Phase>('home');
  const [instanceSuivi,setInstanceSuivi]=useState(0);
  // Après une déconnexion, F4 se rouvre sur Focus.
  useEffect(()=>{if(sansCompte){setPhase('home');setShowSuiviFullScreen(false);}},[sansCompte]);
  const naviguer=(p:Phase)=>{setBulle(false);if(p==='analyse')setInstanceSuivi(n=>n+1);setPhase(p);};
  const [espaceProgrammes,setEspaceProgrammes]=useState<{id?:string;brouillon?:BrouillonProgramme;intention?:'operation'|'fonds'|'connect'}|null>(startConnect()||trial&&!connectEnabled?{intention:'connect'}:null);
  const [apercuProgramme,setApercuProgramme]=useState<string>();
  useEffect(()=>{
    if(!connectEnabled)return;
    const receive=()=>{if(window.location.hash.startsWith('#programme='))setEspaceProgrammes({intention:'connect'})};
    window.addEventListener('hashchange',receive);
    return ()=>window.removeEventListener('hashchange',receive);
  },[]);
  const navigationProgrammes={ouvrir:(id?:string,intention?:'operation'|'fonds')=>{if(id&&!intention)setApercuProgramme(id);else setEspaceProgrammes({id,intention});},creer:(brouillon?:BrouillonProgramme)=>{
    const lie=brouillon?.source?programmePourSource(store.programmes,brouillon.source.type,brouillon.source.id,brouillon.source.dateISO):undefined;
    setEspaceProgrammes(lie?{id:lie.id}:{brouillon:brouillon||{titre:'',budget:0}});
  }};
  const [declarationInitiale, setDeclarationInitiale] = useState<RubriqueFinanciere>();
  const [diagnosticOuvert,setDiagnosticOuvert]=useState(false),[studioOuvert,setStudioOuvert]=useState(false);
  const ouvrirDossier=(rubrique?:RubriqueFinanciere)=>{setDeclarationInitiale(rubrique);setPhase('declaration');};
  const [entreeRecue,setEntreeRecue]=useState(false);
  const ouvrirEntrees = () => setEntreeRecue(true);
  const [showSuiviFullScreen, setShowSuiviFullScreen] = useState(false);
  // Ouvert depuis le « + » du Plan, Saisir s’ouvre sur « À prévoir ».
  const [depuisPlan,setDepuisPlan]=useState(false);
  const insets = useSafeAreaInsets();
  const bp = useBreakpoint();
  const grand = estGrandEcran(bp);
  const large = bp === 'ordi';

  const handleSplashDone = () => {
    setAppState(store.onboardingDone ? 'main' : 'parcours');
  };

  const handleParcoursDone = (intention?:'operation') => {
    store.setOnboardingDone(true);
    const actuel=useAppStore.getState();if([actuel.charges,actuel.besoins,actuel.engagements,actuel.entrees].some(l=>l.length))useAppStore.setState({diagnosticsPlan:[...(actuel.diagnosticsPlan||[]),diagnosticDuPlan(actuel,'personnel','complet')]});
    setAppState('main');
    setPhase('home');
    if(intention!=='operation'){demanderGuide();setGuide(guideAVoir());}
    if(intention==='operation')setShowSuiviFullScreen(true);
  };

  // Quand on clique sur "+", on active le mode plein écran pour Suivi
  // Toucher le « + » ouvre Saisir ; un appui long ouvre la bulle de saisie rapide.
  const [bulle,setBulle]=useState(false);
  const handleSuiviPress = () => {
    if(bulle){setBulle(false);return;}
    setShowSuiviFullScreen(true);
  };

  // Quand on ferme Saisir, on revient à l'écran d'où l'on a touché le « + ».
  const handleSuiviClose = () => {
    setShowSuiviFullScreen(false);setDepuisPlan(false);
  };

  const renderScreen = () => {
    switch (phase) {
      case 'home':
        return (
          <HomeScreen
            onGoConsultation={() => setPhase('consultation')}
            onGoDeclaration={() => ouvrirDossier()}
            onGoAjustement={() => setStudioOuvert(true)}
            onGoAnalyse={() => setDiagnosticOuvert(true)}
            onGoSuivi={() => setPhase('suivi')}
            onGoReglages={() => setPhase('reglages')}
            onRefaireParcours={() => reevaluerPlan('personnel','complet')}
          />
        );
      case 'consultation':
        return <PlanScreen onGerer={() => ouvrirDossier()} saisieOuverte={showSuiviFullScreen} onSaisir={()=>{setDepuisPlan(true);setShowSuiviFullScreen(true);}} />;
      case 'declaration':
        // La déclaration des charges et revenus vit dans les réglages.
        return <DossierFinancier key={declarationInitiale||'dossier'} initial={declarationInitiale} onTerminer={() => setPhase('consultation')} />;
      case 'analyse':
        return <SuiviMonPlan key={instanceSuivi}/>;
      case 'ajustement':
        return <RapportsScreen />;
      case 'suivi':
        // Suivi = Validation des dépenses (mais on utilise le mode plein écran)
        return <SuiviScreen ecoute onRetour={handleSuiviClose} onEntree={ouvrirEntrees} />;
      case 'reglages':
        return (
          <ReglagesScreen
            onOuvrirFinancement={() => setPhase('declaration')}
            onOuvrirDeclaration={() => setPhase('declaration')}
          />
        );
      case 'accueil':
        return (
          <AccueilGeneralScreen
            onProgrammes={()=>setEspaceProgrammes({})}
            onConnect={()=>setEspaceProgrammes({intention:'connect'})}
            onParcours={() => reevaluerPlan('personnel','complet')}
            onFocus={()=>setPhase('home')}
            onBesoins={() => ouvrirDossier('BESOINS')}
            onEngagements={() => ouvrirDossier('ENGAGEMENT')}
            onFinancement={() => ouvrirDossier('EPARGNE')}
            onParametres={() => setPhase('reglages')}
          />
        );
    }
  };

  // ── Splash ──
  if (appState === 'splash') return <EcranOuverture/>;

  // ── Parcours guidé (remplace l'ancien onboarding) ──
  // Le destinataire peut gérer uniquement le programme, sans déclarer ses finances.
  if (appState === 'parcours' && espaceProgrammes?.intention==='connect') {
    return <View style={{flex:1,backgroundColor:Colors.canvas}}>
      <ProgrammesScreen intention="connect" onClose={()=>setEspaceProgrammes(null)}/>
    </View>;
  }
  if (appState === 'parcours' && !entreeVue) {
    return (
      <View style={{ flex: 1, backgroundColor: '#020a24' }}>
        <StatusBar barStyle="light-content" backgroundColor="#020a24" />
        <EntreeF4 onRestaurer={()=>setDonneesInitiales(true)} onTerminer={prenom=>{retenirEntree(prenom);setApresEntree(true);setEntreeVue(true);}} />
        {donneesInitiales?<DonneesF4 onClose={()=>setDonneesInitiales(false)}/>:null}
      </View>
    );
  }

  // Connexion obligatoire : sans compte, retour à la fenêtre de connexion.
  if (sansCompte) {
    return (
      <View style={{ flex: 1, backgroundColor: '#020a24' }}>
        <StatusBar barStyle="light-content" backgroundColor="#020a24" />
        <EntreeF4 retour onRestaurer={()=>setDonneesInitiales(true)} onTerminer={()=>{}} />
        {donneesInitiales?<DonneesF4 onClose={()=>setDonneesInitiales(false)}/>:null}
      </View>
    );
  }

  if (appState === 'parcours') {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.canvas, paddingTop: insets.top }}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.canvas} />
        {connectEnabled&&store.programmes.connect?.uid&&<LienFiche label="Mes programmes partagés" onPress={()=>setEspaceProgrammes({intention:'connect'})}/>}
        <ParcoursScreen depart={apresEntree?'consultation':undefined} onTermine={handleParcoursDone} piedBienvenue={<View style={{paddingHorizontal:16,paddingBottom:Math.max(8,insets.bottom)}}><LienFiche label="Restaurer une sauvegarde F4" onPress={()=>setDonneesInitiales(true)}/></View>} />
        {donneesInitiales?<DonneesF4 onClose={()=>setDonneesInitiales(false)}/>:null}
      </View>
    );
  }

  // ── Main ──
  return (
    <ProgrammesNavigation.Provider value={navigationProgrammes}><ActionsDepenseProvider cleNavigation={phase+'|'+!!espaceProgrammes+'|'+(espaceProgrammes?.id||'')+'|'+(apercuProgramme||'')}><RevisionPlanProvider>
    <View style={{flex:1,minHeight:0}}>
    <View nativeID="f4-main-frame" style={[espaceProgrammes&&{display:'none'},s.safe, { paddingTop: insets.top }, grand && { flexDirection: 'row' }]}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.canvas} />

      {grand ? (
        <Sidebar large={large} active={phase === 'reglages' ? 'home' : phase} onChange={naviguer} onSuiviPress={handleSuiviPress} onSuiviLong={()=>setBulle(true)} />
      ) : null}

      <View style={{ flex: 1, minWidth: 0, alignItems: grand ? 'center' : 'stretch' }}>
        <View style={{ width: '100%', maxWidth: grand ? 1180 : undefined, flex: 1 }}>
          <TopBar onLogo={() => setPhase('accueil')} onSettings={() => setPhase('reglages')} outils={<>{phase==='consultation'?<><APlanifier/><IconesPlan onRubrique={ouvrirDossier}/></>:null}<BoutonRappels/></>} />
          <View nativeID="f4-objective-desktop"><ObjectifPermanent /></View>
          <View style={{ flex: 1 }}>{renderScreen()}</View>

          {/* Bottom Bar - cachée quand Suivi est en plein écran ou sur grand écran */}
          {!showSuiviFullScreen && !grand && (
            <TabBar
              active={phase === 'reglages' ? 'home' : phase}
              onChange={naviguer}
              onSuiviPress={handleSuiviPress}
              onSuiviLong={()=>setBulle(true)}
              bulle={bulle}
            />
          )}
        </View>
      </View>

      {/* Suivi en plein écran (couvre tout, y compris la bottom bar) */}
      {showSuiviFullScreen && (
        <View style={styles.suiviFullScreen}>
          <SuiviScreen prevoir={depuisPlan} ecoute onRetour={handleSuiviClose} onEntree={ouvrirEntrees} />
        </View>
      )}
    </View>
    {guide&&!showSuiviFullScreen?<GuidePrise onAller={setPhase} bas={grand?24:Math.max(8,insets.bottom)+84} onFin={()=>setGuide(false)}/>:null}
    <OuvertureConseil/>
    <EcouteCotisation ouvrir={()=>setShowSuiviFullScreen(true)}/>
    {bulle?<BulleSaisie onClose={()=>setBulle(false)} onSaisir={()=>setShowSuiviFullScreen(true)}/>:null}
    {entreeRecue?<EntreesReelles initialOuvert onClose={()=>setEntreeRecue(false)}/>:null}
    <BottomSheet visible={diagnosticOuvert} fullScreen contenuFixe title="Mon diagnostic" onClose={()=>setDiagnosticOuvert(false)}><DiagnosticSynthese onCompleter={()=>{setDiagnosticOuvert(false);ouvrirDossier();}} onTerminer={()=>setDiagnosticOuvert(false)} onAjuster={()=>{setDiagnosticOuvert(false);setStudioOuvert(true);}}/></BottomSheet>
    <StudioAjustement avecChoix visible={studioOuvert} onClose={()=>setStudioOuvert(false)}/>
    <ApercuMiniF4 id={apercuProgramme} onClose={()=>setApercuProgramme(undefined)} onOuvrir={id=>{setApercuProgramme(undefined);setEspaceProgrammes({id});}}/>
    {espaceProgrammes&&<ProgrammesScreen key={espaceProgrammes.id||JSON.stringify(espaceProgrammes.brouillon)||'bibliotheque'} initialId={espaceProgrammes.id} intention={espaceProgrammes.intention} brouillon={espaceProgrammes.brouillon} onClose={()=>setEspaceProgrammes(null)}/>}
    </View>
    </RevisionPlanProvider></ActionsDepenseProvider></ProgrammesNavigation.Provider>
  );
}

// ─── Sidebar (tablette / ordinateur) ──────────────────────────────────────────

function Sidebar({
  large,
  active,
  onChange,
  onSuiviPress,
  onSuiviLong,
}: {
  onSuiviLong: () => void;
  large: boolean;
  active: Phase;
  onChange: (p: Phase) => void;
  onSuiviPress: () => void;
}) {
  return (
    <View style={[sb.bar, { width: large ? 212 : 80 }]}>
      <Text style={sb.marque}>F4</Text>
      <View style={sb.items}>
        {PHASES.map((item) => {
          const actif = active === item.key;
          const estAjout = item.key === 'suivi';
          return (
            <TouchableOpacity
              key={item.key}
              onPress={() => (estAjout ? onSuiviPress() : onChange(item.key))}
              onLongPress={estAjout ? onSuiviLong : undefined}
              {...(estAjout ? { dataSet: { f4plus: '1' } } as object : {})}
              style={[
                sb.item,
                actif && sb.itemActif,
                estAjout && sb.itemAjout,
                !large && { justifyContent: 'center' },
              ]}
            >
              <Icone
                nom={item.icone}
                taille={estAjout ? 22 : 19}
                couleur={estAjout ? Colors.white : actif ? Colors.accent : Colors.inkMuted}
              />
              {large ? (
                <Text
                  style={[
                    sb.label,
                    actif && sb.labelActif,
                    estAjout && { color: Colors.white, fontWeight: '600' },
                  ]}
                >
                  {estAjout ? 'Saisir' : item.label}
                </Text>
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const sb = StyleSheet.create({
  bar: {
    borderRightWidth: 1,
    borderRightColor: Colors.hairline,
    backgroundColor: Colors.canvas,
    paddingTop: 14,
    paddingHorizontal: 10,
    gap: 18,
  },
  marque: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.ink,
    letterSpacing: -0.5,
    paddingLeft: 6,
  },
  items: { gap: 4 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  itemActif: { backgroundColor: Colors.accentSoft },
  itemAjout: { backgroundColor: Colors.darkSoft, marginBottom: 6 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.inkSoft },
  labelActif: { color: Colors.accent, fontWeight: '600' },
});

// ─── App ─────────────────────────────────────────────────────────────────────

installerEffets();
export default function App() {
  const coffreRecu=hashCoffre();
  if(coffreRecu)return <SafeAreaProvider><CoffreRecu hash={coffreRecu}/></SafeAreaProvider>;
  const jeton=jetonValidation();
  if(jeton)return <SafeAreaProvider><ValidationRecue token={jeton}/></SafeAreaProvider>;
  const reponse=jetonReponse();
  if(reponse)return <SafeAreaProvider><ReponseRecue message={reponse}/></SafeAreaProvider>;
  return (
    <SafeAreaProvider>
      <JyoFrame><AppContent /></JyoFrame>
    </SafeAreaProvider>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const RING_SIZE = 160;
const RING_STROKE = 4;

const sp = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: Colors.headerBlue,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xl,
  },
  logoWrap: {
    width: RING_SIZE, height: RING_SIZE,
    alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xl,
  },
  ring: {
    position: 'absolute', width: RING_SIZE, height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: RING_STROKE,
    borderColor: 'rgba(255,255,255,0.35)',
    borderTopColor: Colors.white,
  },
  ringGap: {},
  logoNum: {
    fontSize: 80, fontWeight: '600', color: Colors.success,
    letterSpacing: -4, lineHeight: 90, fontStyle: 'italic',
  },
  tagline: {
    fontSize: Typography.lg, fontStyle: 'italic',
    color: 'rgba(255,255,255,0.85)', textAlign: 'center',
    lineHeight: 26, marginBottom: Spacing['2xl'],
  },
  bars: {
    flexDirection: 'row', gap: 8, alignItems: 'flex-end',
    height: 40, position: 'absolute', bottom: 60,
  },
  bar: { width: 8, height: 36, backgroundColor: Colors.canvas, borderRadius: 4, opacity: 0.85 },
});

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.canvas },
  topBar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.md, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: Colors.gray200,
    gap: 10, backgroundColor: Colors.canvas,
  },
  logo: {
    width: 32, height: 32, backgroundColor: Colors.darkSoft,
    borderRadius: 8, alignItems: 'center', justifyContent: 'center',
  },
  logoText: { color: Colors.white, fontSize: Typography.sm, fontWeight: '600' },
  appName: { fontSize: Typography.lg, fontWeight: '600', color: Colors.black, letterSpacing: -0.5 },
  tagline: { fontSize: Typography.xs, color: Colors.gray400, flex: 1, textAlign: 'right' },
});

// Styles pour le mode plein écran
const styles = StyleSheet.create({
  suiviFullScreen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.canvas,
    zIndex: 999,
  },
});

/** Laisse les fenêtres se fermer avant d’ouvrir Saisir. */
function EcouteCotisation({ouvrir}:{ouvrir:()=>void}){const f=useRef(ouvrir);f.current=ouvrir;useEffect(()=>ecouterCotisation(()=>setTimeout(()=>f.current(),250)),[]);return null;}
