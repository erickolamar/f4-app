import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Radius, Typography, Spacing } from '../constants/theme';

export type KeypadKey =
  | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '0' | '00'
  | '+' | '-' | 'suivant' | 'valider';

interface NumericKeypadProps {
  onKeyPress: (key: KeypadKey) => void;
  /** Greys out "Valider" while the entry is incomplete (no montant / no libellé) */
  validateDisabled?: boolean;
}

// 4 colonnes x 4 lignes, fidèle à la maquette
const ROWS: KeypadKey[][] = [
  ['1', '2', '3', '-'],
  ['4', '5', '6', '+'],
  ['7', '8', '9', '00'],
  ['suivant', '0', '00', 'valider'],
];

const LABELS: Record<KeypadKey, string> = {
  '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
  '0': '0', '00': '00', '+': '+', '-': '—',
  suivant: 'Suivant',
  valider: 'Valider',
};

export default function NumericKeypad({ onKeyPress, validateDisabled }: NumericKeypadProps) {
  return (
    <View style={kp.wrap}>
      {ROWS.map((row, ri) => (
        <View key={ri} style={kp.row}>
          {row.map((key, ci) => {
            const isOperator = key === '+' || key === '-';
            const isAction = key === 'suivant' || key === 'valider';
            const isValidate = key === 'valider';
            return (
              <TouchableOpacity
                key={`${ri}-${ci}`}
                activeOpacity={0.6}
                disabled={isValidate && validateDisabled}
                onPress={() => onKeyPress(key)}
                style={[
                  kp.key,
                  isOperator && kp.keyOperator,
                  isAction && kp.keyAction,
                  isValidate && kp.keyValidate,
                  isValidate && validateDisabled && kp.keyValidateDisabled,
                ]}
              >
                <Text
                  style={[
                    kp.keyText,
                    isOperator && kp.keyTextOperator,
                    isAction && kp.keyTextAction,
                    isValidate && kp.keyTextValidate,
                  ]}
                >
                  {LABELS[key]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const kp = StyleSheet.create({
  wrap: { paddingHorizontal: Spacing.sm, paddingBottom: Spacing.sm, gap: 8 },
  row: { flexDirection: 'row', gap: 8 },
  key: {
    flex: 1,
    height: 56,
    borderRadius: Radius.md,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyOperator: { backgroundColor: Colors.gray200 },
  keyAction: { backgroundColor: Colors.gray100 },
  keyValidate: { backgroundColor: Colors.darkSoft },
  keyValidateDisabled: { backgroundColor: Colors.gray200 },
  keyText: { fontSize: Typography.lg, fontWeight: '700', color: Colors.black },
  keyTextOperator: { color: Colors.gray600 },
  keyTextAction: { fontSize: Typography.sm, color: Colors.blue, fontWeight: '700' },
  keyTextValidate: { color: Colors.white },
});