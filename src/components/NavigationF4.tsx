import React,{useState} from 'react';
import {View,Text,TouchableOpacity,StyleSheet,Platform,useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Colors} from '../constants/theme';
import {Icone,type NomIcone} from './Icone';
export type Phase = 'home' | 'consultation' | 'analyse' | 'ajustement' | 'suivi' | 'reglages' | 'accueil' | 'declaration';

// Configuration des onglets :
// - "+" au centre → Suivi (validation des dépenses)
// - "Reporting" (✅) → Consultation (entrées/sorties)
export const PHASES: { key: Phase; label: string; icone: NomIcone }[] = [
  { key: 'home',         label: 'Focus',      icone: 'focus' },
  { key: 'consultation', label: 'Plan',       icone: 'finances' },
  { key: 'suivi',        label: '',           icone: 'ajouter' },
  { key: 'analyse',      label: 'Suivi',      icone: 'historique' },
  { key: 'ajustement',   label: 'Rapports',   icone: 'journal' },
];

// ─── TabBar ───────────────────────────────────────────────────────────────────

export default function TabBar({ active, onChange, onSuiviPress, onSuiviLong, bulle }: {
  onSuiviLong?: () => void;
  bulle?: boolean;
  active: Phase;
  onChange: (p: Phase) => void;
  onSuiviPress: () => void;
}) {
  const insets = useSafeAreaInsets();
  const {width}=useWindowDimensions();
  const mobileWeb=Platform.OS==='web'&&width<=480;
  const [hauteur,setHauteur]=useState(80);

  const getIcon = (phase: Phase, isActive: boolean) => {
    const icone = PHASES.find((p) => p.key === phase)?.icone ?? 'focus';
    if (phase === 'suivi') {
      return (
        <View style={[tb.centerIconWrap, tb.centerIconDefault, bulle && { transform: [{ rotate: '45deg' }] }]}>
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
    <View nativeID="f4-nav-slot" style={mobileWeb?{height:hauteur,flexShrink:0}:undefined}>
    <View nativeID="f4-bottom-nav" onLayout={e=>{if(mobileWeb){const h=e.nativeEvent.layout.height;setHauteur(avant=>Math.abs(avant-h)>0.5?h:avant);}}} style={[tb.bar, { paddingBottom: insets.bottom > 0 ? insets.bottom : 8 }]}>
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
            onLongPress={isCenter ? onSuiviLong : undefined}
            delayLongPress={450}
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
    </View></View>
  );
}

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
