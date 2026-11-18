import ProgrammesScreen from './src/programmes/ProgrammesScreen';
import {ProgrammesNavigation, type BrouillonProgramme} from './src/programmes/navigation';
import {programmePourSource} from './src/programmes/finance';
import JyoFrame from './src/jyo/JyoFrame';
import JyoHeader from './src/jyo/JyoHeader';
import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  StatusBar, Animated, Easing, Dimensions,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography, Radius } from './src/constants/theme';
import ConsultationScreen from './src/components/ConsultationScreen';
import AnalyseScreen from './src/components/AnalyseScreen';
import AjustementScreen from './src/components/AjustementScreen';
import PilotageScreen from './src/screens/PilotageScreen';
import SuiviScreen from './src/components/SuiviScreen';
import ParcoursScreen from './src/screens/ParcoursScreen';
import PlanScreen from './src/screens/PlanScreen';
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

type Phase = 'home' | 'consultation' | 'analyse' | 'ajustement' | 'suivi' | 'reglages' | 'accueil' | 'declaration';

// Configuration des onglets :
// - "+" au centre → Suivi (validation des dépenses)
// - "Reporting" (✅) → Consultation (entrées/sorties)
const PHASES: { key: Phase; label: string; icone: NomIcone }[] = [
  { key: 'home',         label: 'Focus',      icone: 'focus' },
  { key: 'consultation', label: 'Plan',       icone: 'finances' },
  { key: 'suivi',        label: '',           icone: 'ajouter' },
  { key: 'analyse',      label: 'Suivi',      icone: 'historique' },
  { key: 'ajustement',   label: 'Rapports',   icone: 'journal' },
];

// ─── TabBar ───────────────────────────────────────────────────────────────────

function TabBar({ active, onChange, onSuiviPress }: {
  active: Phase;
  onChange: (p: Phase) => void;
  onSuiviPress: () => void;
}) {
  const insets = useSafeAreaInsets();

  const getIcon = (phase: Phase, isActive: boolean) => {
    const icone = PHASES.find((p) => p.key === phase)?.icone ?? 'focus';
    if (phase === 'suivi') {
      return (
        <View style={[tb.centerIconWrap, tb.centerIconDefault]}>
          <Icone nom="ajouter" taille={28} couleur={Colors.dark} />
        </View>
      );
    }
    return <Icone nom={icone} taille={22} couleur={isActive ? Colors.accent : Colors.inkMuted} />;
  };

  const getLabel = (phase: Phase, isActive: boolean) => {
    if (phase === 'suivi') return null;
    const label = PHASES.find((p) => p.key === phase)?.label ?? '';
    return <Text style={[tb.label, isActive && tb.labelActive]}>{label}</Text>;
  };

  return (
    <View style={[tb.bar, { paddingBottom: insets.bottom > 0 ? insets.bottom : 8 }]}>
      {PHASES.map((p) => {
        const isActive = active === p.key;
        const isCenter = p.key === 'suivi';

        return (
          <TouchableOpacity
            key={p.key}
            onPress={() => {
              if (p.key === 'suivi') {
                onSuiviPress();
              } else {
                onChange(p.key);
              }
            }}
            style={[
              tb.tab,
              isActive && tb.tabActive,
              isCenter && tb.centerTab,
            ]}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityLabel={isCenter ? 'Saisir une opération' : p.label}
            accessibilityState={{ selected: isActive }}
          >
            {isCenter ? (
              // Suivi avec icône "+" au centre (fond bleu)
              <>
              <View style={tb.centerIconContainer}>
                {getIcon(p.key, isActive)}
              </View>
              <Text style={tb.label}>Saisir</Text>
              </>
            ) : (
              // Autres onglets avec icône et label
              <>
                {getIcon(p.key, isActive)}
                {getLabel(p.key, isActive)}
              </>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── TopBar ───────────────────────────────────────────────────────────────────

function TopBar({ onLogo, onSettings }: { onLogo?: () => void; onSettings?: () => void }) {
 return <JyoHeader onLogo={onLogo} onSettings={onSettings} />;
}

// ─── AppContent ───────────────────────────────────────────────────────────────

type AppState = 'splash' | 'parcours' | 'main';

function AppContent() {
  const store = useAppStore();
  const [appState, setAppState] = useState<AppState>('splash');
  const [phase, setPhase] = useState<Phase>('home');
  const [espaceProgrammes,setEspaceProgrammes]=useState<{id?:string;brouillon?:BrouillonProgramme;intention?:'operation'}|null>(null);
  const navigationProgrammes={ouvrir:(id?:string,intention?:'operation')=>setEspaceProgrammes({id,intention}),creer:(brouillon?:BrouillonProgramme)=>{
    const lie=brouillon?.source?programmePourSource(store.programmes,brouillon.source.type,brouillon.source.id,brouillon.source.dateISO):undefined;
    setEspaceProgrammes(lie?{id:lie.id}:{brouillon:brouillon||{titre:'',budget:0}});
  }};
  const [declarationInitiale, setDeclarationInitiale] = useState<'SORTIES' | 'ENTREES'>('SORTIES');
  const ouvrirEntrees = () => { setShowSuiviFullScreen(false); setDeclarationInitiale('ENTREES'); setPhase('declaration'); };
  const [showSuiviFullScreen, setShowSuiviFullScreen] = useState(false);
  const insets = useSafeAreaInsets();
  const bp = useBreakpoint();
  const grand = estGrandEcran(bp);
  const large = bp === 'ordi';

  const handleSplashDone = () => {
    setAppState(store.onboardingDone ? 'main' : 'parcours');
  };

  const handleParcoursDone = () => {
    store.setOnboardingDone(true);
    setAppState('main');
    setPhase('home');
  };

  // Quand on clique sur "+", on active le mode plein écran pour Suivi
  const handleSuiviPress = () => {
    setShowSuiviFullScreen(true);
  };

  // Quand on ferme Suivi, on revient à l'écran précédent
  const handleSuiviClose = () => {
    setShowSuiviFullScreen(false);
    setPhase('home');
  };

  const renderScreen = () => {
    switch (phase) {
      case 'home':
        return (
          <HomeScreen
            onGoConsultation={() => setPhase('consultation')}
            onGoDeclaration={() => { setDeclarationInitiale('SORTIES'); setPhase('declaration'); }}
            onGoAjustement={() => setPhase('ajustement')}
            onGoAnalyse={() => setPhase('analyse')}
            onGoSuivi={() => setPhase('suivi')}
            onGoReglages={() => setPhase('reglages')}
            onRefaireParcours={() => setAppState('parcours')}
          />
        );
      case 'consultation':
        return <PlanScreen onGerer={() => setPhase('declaration')} />;
      case 'declaration':
        // La déclaration des charges et revenus vit dans les réglages.
        return <ConsultationScreen key={declarationInitiale} initialTab={declarationInitiale} onTerminer={() => setPhase('consultation')} />;
      case 'analyse':
        return <PrevoirScreen />;
      case 'ajustement':
        return <PilotageScreen />;
      case 'suivi':
        // Suivi = Validation des dépenses (mais on utilise le mode plein écran)
        return <SuiviScreen onRetour={handleSuiviClose} onEntree={ouvrirEntrees} />;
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
            onParcours={() => setAppState('parcours')}
            onBesoins={() => setPhase('consultation')}
            onEngagements={() => setPhase('consultation')}
            onFinancement={() => setPhase('reglages')}
            onParametres={() => setPhase('reglages')}
          />
        );
    }
  };

  // ── Splash ──
  if (appState === 'splash') return <SplashScreen onDone={handleSplashDone} />;

  // ── Parcours guidé (remplace l'ancien onboarding) ──
  if (appState === 'parcours') {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.canvas, paddingTop: insets.top }}>
        <StatusBar barStyle="light-content" backgroundColor={Colors.canvas} />
        <ParcoursScreen onTermine={handleParcoursDone} />
      </View>
    );
  }

  // ── Main ──
  return (
    <ProgrammesNavigation.Provider value={navigationProgrammes}>
    <View style={{flex:1,minHeight:0}}>
    <View style={[espaceProgrammes&&{display:'none'},s.safe, { paddingTop: insets.top }, grand && { flexDirection: 'row' }]}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.canvas} />

      {grand ? (
        <Sidebar large={large} active={phase === 'reglages' ? 'home' : phase} onChange={setPhase} onSuiviPress={handleSuiviPress} />
      ) : null}

      <View style={{ flex: 1, minWidth: 0, alignItems: grand ? 'center' : 'stretch' }}>
        <View style={{ width: '100%', maxWidth: grand ? 1180 : undefined, flex: 1 }}>
          <TopBar onLogo={() => setPhase('accueil')} onSettings={() => setPhase('reglages')} />
          <ObjectifPermanent />
          <View style={{ flex: 1 }}>{renderScreen()}</View>

          {/* Bottom Bar - cachée quand Suivi est en plein écran ou sur grand écran */}
          {!showSuiviFullScreen && !grand && (
            <TabBar
              active={phase === 'reglages' ? 'home' : phase}
              onChange={setPhase}
              onSuiviPress={handleSuiviPress}
            />
          )}
        </View>
      </View>

      {/* Suivi en plein écran (couvre tout, y compris la bottom bar) */}
      {showSuiviFullScreen && (
        <View style={styles.suiviFullScreen}>
          <SuiviScreen onRetour={handleSuiviClose} onEntree={ouvrirEntrees} />
        </View>
      )}
    </View>
    {espaceProgrammes&&<ProgrammesScreen key={espaceProgrammes.id||JSON.stringify(espaceProgrammes.brouillon)||'bibliotheque'} initialId={espaceProgrammes.id} intention={espaceProgrammes.intention} brouillon={espaceProgrammes.brouillon} onClose={()=>setEspaceProgrammes(null)}/>}
    </View>
    </ProgrammesNavigation.Provider>
  );
}

// ─── Sidebar (tablette / ordinateur) ──────────────────────────────────────────

function Sidebar({
  large,
  active,
  onChange,
  onSuiviPress,
}: {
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

export default function App() {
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

const tb = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: Colors.canvas,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 2,
  },
  tabActive: {},
  centerTab: {
    position: 'relative',
  },
  // Icônes normales
  icon: {
    fontSize: 22,
    color: Colors.gray400,
  },
  iconActive: {
    color: Colors.blue,
  },
  // Icône centrale "+" (Suivi) - fond bleu
  centerIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 0,
  },
  centerIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerIconDefault: {
    backgroundColor: Colors.blue,
    shadowColor: Colors.blue,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  centerIcon: {
    fontSize: 30,
    fontWeight: '300',
    color: Colors.white,
  },
  // Labels
  label: {
    fontSize: 12,
    color: Colors.gray400,
    fontWeight: '500',
    textAlign: 'center',
  },
  labelActive: {
    color: Colors.blue,
    fontWeight: '600',
  },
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