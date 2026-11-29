import Icone from '../components/Icone';
import {iconeContexte} from '../components/iconeContexte';
import Modal from '../jyo/FinancialModal';
import React from 'react';
import {
  View, Text, TouchableOpacity, TextInput, StyleSheet,
  ActivityIndicator, ViewStyle, TextStyle, ScrollView, Pressable, useWindowDimensions,
} from 'react-native';
import { Colors, Radius, Spacing, Typography } from '../constants/theme';

// ---- Button ----
interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline' | 'blue';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}
export function Button({ label, onPress, variant = 'primary', size = 'md', disabled, loading, style }: ButtonProps) {
  const bg =
    variant === 'primary' ? Colors.accent :
    variant === 'blue' ? Colors.blue :
    variant === 'danger' ? Colors.negativeSoft :
    variant === 'secondary' ? Colors.gray100 : 'transparent';
  const color = (variant === 'primary' || variant === 'blue') ? Colors.dark : variant === 'danger' ? Colors.negative : Colors.ink;
  const borderColor = variant === 'ghost' || variant === 'outline' ? Colors.gray300 : 'transparent';
  const pad = size === 'sm'
    ? { paddingVertical: 8, paddingHorizontal: 16 }
    : size === 'lg'
    ? { paddingVertical: 16, paddingHorizontal: 28 }
    : { paddingVertical: 12, paddingHorizontal: 20 };
  const fontSize = size === 'sm' ? Typography.sm : size === 'lg' ? Typography.lg : Typography.base;

  return (
    <TouchableOpacity
      accessibilityRole="button" onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={[{
        backgroundColor: bg, borderRadius: Radius.md, alignItems: 'center', minHeight: 44, justifyContent: 'center',
        borderWidth: 1, borderColor, opacity: disabled ? 0.5 : 1,
      }, pad, style]}
    >
      {loading
        ? <ActivityIndicator color={color} size="small" />
        : <Text style={{ color, fontSize, fontWeight: '600', letterSpacing: 0.3 }}>{label}</Text>}
    </TouchableOpacity>
  );
}

// ---- Input ----
interface InputProps {
  label?: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad' | 'phone-pad';
  style?: ViewStyle;
  multiline?: boolean;
  autoFocus?: boolean;
}
export function Input({ label, value, onChangeText, placeholder, keyboardType = 'default', style, multiline, autoFocus }: InputProps) {
  return (
    <View style={[{ marginBottom: Spacing.sm }, style]}>
      {label && <Text testID="f4-field-label" style={s.label}>{label}</Text>}
      <TextInput
        accessibilityLabel={label} value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.gray400}
        keyboardType={keyboardType}
        multiline={multiline}
        autoFocus={autoFocus}
        style={[s.input, multiline && { height: 80, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

// ---- Card ----
export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

// ---- SectionHeader ----
export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.sectionHeader}>
      <Text style={s.sectionTitle}>{title}</Text>
      {action && (
        <TouchableOpacity onPress={onAction}>
          <Text style={s.sectionAction}>{action}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ---- Badge ----
export function Badge({ label, color }: { label: string; color?: string }) {
  return (
    <View style={[s.badge, { backgroundColor: color || Colors.blueLight }]}>
      <Text style={[s.badgeText, { color: color ? Colors.white : Colors.blue }]}>{label}</Text>
    </View>
  );
}

// ---- BottomSheet Modal ----
export function BottomSheet({ visible, onClose, title, children, fullScreen,contenuFixe=false }: {
  visible: boolean; onClose: () => void; title: string; children: React.ReactNode; fullScreen?: boolean; contenuFixe?:boolean;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.overlay} onPress={onClose} />
      <View testID="f4-configuration-sheet" style={[s.sheet, fullScreen && s.sheetFull]}>
        <View style={s.sheetHandle} />
        <View style={s.sheetHeader}>
          <View style={{width:44,height:48,borderRadius:16,backgroundColor:Colors.darkSoft,alignItems:"center",justifyContent:"center",marginRight:10}}><Icone nom={iconeContexte(title)} taille={26} couleur={Colors.accent}/></View><Text style={[s.sheetTitle,{flex:1}]}>{title}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={'Fermer '+title} onPress={onClose} style={[s.closeBtn,{minWidth:48,minHeight:48}]}>
            <Text style={s.closeBtnText}>✕</Text>
          </TouchableOpacity>
        </View>
        {contenuFixe?<View style={{flex:1,minHeight:0}}>{children}</View>:<ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">{children}</ScrollView>}
      </View>
    </Modal>
  );
}

// ---- ISF Indicator ----
export function ISFIndicator({ isf, aCompleter = false }: { isf: number; aCompleter?: boolean }) {
  const color = aCompleter ? Colors.inkSoft : isf >= 20 ? Colors.success : isf >= 0 ? Colors.warning : Colors.danger;
  const label = aCompleter ? 'À compléter' : isf >= 20 ? 'Bon' : isf >= 0 ? 'Faible' : 'Insuffisant';
  return (
    <View style={[s.isfBox, { borderColor: color }]}>
      <Text style={[s.isfValue, { color }]}>{isf.toFixed(1)}%</Text>
      <Text style={[s.isfLabel, { color }]}>ISF · {label}</Text>
    </View>
  );
}

// ---- Divider ----
export function Divider({ style }: { style?: ViewStyle }) {
  return <View style={[{ height: 1, backgroundColor: Colors.gray200, marginVertical: Spacing.sm }, style]} />;
}

// ---- EmptyState ----
export function EmptyState({ icon, message, action, onAction }: {
  icon: string; message: string; action?: string; onAction?: () => void;
}) {
  return (
    <View style={s.emptyState}>
      <Text style={s.emptyIcon}>{icon}</Text>
      <Text style={s.emptyMessage}>{message}</Text>
      {action && <Button label={action} onPress={onAction!} size="sm" style={{ marginTop: Spacing.md }} />}
    </View>
  );
}

// ---- SelectPill ----
export function SelectPill({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  /* ergo mobile: fréquences lisibles et cibles de 48 px, sans modifier le desktop. */
  const mobile=useWindowDimensions().width<=480;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: Spacing.xs }}>
      {options.map((opt) => (
        <TouchableOpacity
          key={opt}
          accessibilityRole="button"
          accessibilityState={{selected:value===opt}}
          onPress={() => onChange(opt)}
          style={[s.pill, mobile&&{minHeight:48,minWidth:48,justifyContent:'center'},value === opt && s.pillActive]}
        >
          <Text style={[s.pillText,mobile&&{fontSize:16,lineHeight:23},value === opt && s.pillTextActive]}>{opt}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ---- Toggle ----
export function Toggle({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={s.toggleRow}>
      {options.map((opt) => (
        <TouchableOpacity
          key={opt}
          onPress={() => onChange(opt)}
          style={[s.toggleOption, value === opt && s.toggleOptionActive]}
        >
          <View style={[s.radioCircle, value === opt && s.radioCircleActive]}>
            {value === opt && <View style={s.radioDot} />}
          </View>
          <Text style={[s.toggleText, value === opt && s.toggleTextActive]}>{opt}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ---- FAB (Floating Action Button) ----
export function FAB({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ajouter un poste" onPress={onPress} style={s.fab} activeOpacity={0.8}>
      <Text style={s.fabIcon}>+</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  label: { fontSize: Typography.sm, fontWeight: '600', color: Colors.gray700, marginBottom: 6 },
  input: {
    backgroundColor: Colors.card, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: 12,
    fontSize: Typography.base, color: Colors.black,
    borderWidth: 1.5, borderColor: Colors.gray200,
  },
  card: {
    backgroundColor: Colors.card, borderRadius: Radius.lg,
    padding: Spacing.md, borderWidth: 1, borderColor: Colors.gray200,
    marginBottom: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: Spacing.sm, marginTop: Spacing.md,
  },
  sectionTitle: { fontSize: Typography.base, fontWeight: '600', color: Colors.black, letterSpacing: -0.3 },
  sectionAction: { fontSize: Typography.sm, color: Colors.blue, fontWeight: '600' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.full },
  badgeText: { fontSize: Typography.xs, fontWeight: '600', letterSpacing: 0.3 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    backgroundColor: Colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: Spacing.md, paddingBottom: 40, maxHeight: '90%',
  },
  sheetFull: {
    flex: 1, maxHeight: '100%', borderTopLeftRadius: 0, borderTopRightRadius: 0, paddingBottom: 0,
  },
  sheetHandle: {
    width: 40, height: 4, backgroundColor: Colors.gray300,
    borderRadius: 2, alignSelf: 'center', marginBottom: Spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: Spacing.md,
  },
  sheetTitle: { fontSize: Typography.lg, fontWeight: '600', color: Colors.black },
  closeBtn: {
    width: 44, height: 44, alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.gray100, borderRadius: 15,
  },
  closeBtnText: { fontSize: Typography.sm, color: Colors.gray600 },
  isfBox: {
    alignItems: 'center', borderWidth: 0, backgroundColor: Colors.darkSoft, borderRadius: Radius.lg,
    padding: Spacing.md, marginVertical: Spacing.sm,
  },
  isfValue: { fontSize: Typography['3xl'], fontWeight: '600', letterSpacing: -1 },
  isfLabel: { fontSize: Typography.sm, fontWeight: '600', marginTop: 4, letterSpacing: 1 },
  emptyState: { alignItems: 'center', paddingVertical: Spacing['2xl'] },
  emptyIcon: { fontSize: 40, marginBottom: Spacing.sm },
  emptyMessage: { fontSize: Typography.base, color: Colors.gray500, textAlign: 'center' },
  pill: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: Radius.full,
    backgroundColor: Colors.gray100, borderWidth: 1, borderColor: Colors.gray200,
  },
  pillActive: { backgroundColor: Colors.darkSoft, borderColor: Colors.black },
  pillText: { fontSize: Typography.sm, fontWeight: '500', color: Colors.gray600 },
  pillTextActive: { color: Colors.white },
  // Toggle (radio style)
  toggleRow: { flexDirection: 'row', gap: Spacing.lg, marginVertical: Spacing.sm },
  toggleOption: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  toggleOptionActive: {},
  radioCircle: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 2,
    borderColor: Colors.gray400, alignItems: 'center', justifyContent: 'center',
  },
  radioCircleActive: { borderColor: Colors.blue },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.darkSoft },
  toggleText: { fontSize: Typography.base, color: Colors.gray600, fontWeight: '500' },
  toggleTextActive: { color: Colors.black, fontWeight: '600' },
  // FAB
  fab: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: Colors.darkSoft, alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.blue, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 8,
  },
  fabIcon: { fontSize: 28, color: Colors.white, lineHeight: 32, fontWeight: '300' },
});
