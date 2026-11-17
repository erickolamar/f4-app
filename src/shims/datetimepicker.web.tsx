/**
 * Substitut web pour @react-native-community/datetimepicker.
 *
 * Le paquet ne fournit aucune implémentation web (le composant générique
 * se contente d'un console.warn et retourne null), ce qui rendrait les
 * sélecteurs de date inutilisables — et bloquerait l'enchaînement de
 * l'onboarding puisque le choix de la date déclenche l'étape suivante.
 *
 * On branche donc un <input type="date"> natif du navigateur derrière
 * l'API du composant natif (value / onChange).
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';

type Props = {
  value: Date;
  onChange: (event: { type: string }, date?: Date) => void;
  mode?: 'date' | 'time' | 'datetime';
  display?: string;
  locale?: string;
  minimumDate?: Date;
  maximumDate?: Date;
};

function toInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function fromInputValue(value: string, fallback: Date): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return fallback;
  const [, y, m, d] = match;
  // Construction en date locale pour éviter le décalage UTC.
  return new Date(Number(y), Number(m) - 1, Number(d));
}

export default function DateTimePicker({ value, onChange, minimumDate, maximumDate }: Props) {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange({ type: 'set' }, fromInputValue(event.target.value, value));
  };

  return (
    <View style={s.wrap}>
      {React.createElement('input', {
        type: 'date',
        value: toInputValue(value),
        min: minimumDate ? toInputValue(minimumDate) : undefined,
        max: maximumDate ? toInputValue(maximumDate) : undefined,
        onChange: handleChange as unknown as (e: unknown) => void,
        style: {
          fontSize: 16,
          padding: 12,
          borderRadius: 12,
          border: '1.5px solid #E5E5E5',
          backgroundColor: '#FFFFFF',
          color: '#000000',
          width: '100%',
          maxWidth: 260,
          fontFamily: 'inherit',
        },
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { alignItems: 'center', marginVertical: 12 },
});
