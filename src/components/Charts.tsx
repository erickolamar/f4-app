/**
 * Petits graphiques SVG réutilisables (anneau, jauge semi-circulaire, échelle).
 * Utilisés par les écrans de résultat du parcours.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, Path, Line, G } from 'react-native-svg';
import { Colors, Typography, Weight } from '../constants/theme';

const point = (cx: number, cy: number, rayon: number, angle: number) => {
  const rad = (angle * Math.PI) / 180;
  return { x: cx + rayon * Math.sin(rad), y: cy - rayon * Math.cos(rad) };
};

/** Arc de cercle de `debut` à `fin` (degrés, 0 = haut, sens horaire). */
export function arcPath(
  cx: number,
  cy: number,
  rayon: number,
  debut: number,
  fin: number,
): string {
  const depart = point(cx, cy, rayon, debut);
  const arrivee = point(cx, cy, rayon, fin);
  const grandArc = Math.abs(fin - debut) > 180 ? 1 : 0;
  return `M ${depart.x} ${depart.y} A ${rayon} ${rayon} 0 ${grandArc} 1 ${arrivee.x} ${arrivee.y}`;
}

// ────────────────────────────────────────────────────────────
// Anneau (donut)
// ────────────────────────────────────────────────────────────

export function Donut({
  pourcentage,
  taille = 200,
  epaisseur = 26,
  couleur = Colors.caution,
  couleurFond = Colors.gray200,
  libelle,
  sousLibelle,
}: {
  pourcentage: number;
  taille?: number;
  epaisseur?: number;
  couleur?: string;
  couleurFond?: string;
  libelle?: string;
  sousLibelle?: string;
}) {
  const rayon = (taille - epaisseur) / 2;
  const centre = taille / 2;
  const borne = Math.max(0, Math.min(100, pourcentage));
  const angle = (borne / 100) * 360;

  return (
    <View style={{ width: taille, height: taille, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={taille} height={taille}>
        <Circle cx={centre} cy={centre} r={rayon} stroke={couleurFond} strokeWidth={epaisseur} fill="none" />
        {angle > 0 ? (
          <Path
            d={arcPath(centre, centre, rayon, 0, Math.max(angle, 0.1))}
            stroke={couleur}
            strokeWidth={epaisseur}
            fill="none"
            strokeLinecap="round"
          />
        ) : null}
      </Svg>
      <View style={s.centre}>
        <Text style={[s.donutValeur, { fontSize: taille * 0.22 }]}>{Math.round(borne)}%</Text>
        {libelle ? <Text style={s.donutLibelle}>{libelle}</Text> : null}
        {sousLibelle ? <Text style={s.donutSous}>{sousLibelle}</Text> : null}
      </View>
    </View>
  );
}

// ────────────────────────────────────────────────────────────
// Jauge semi-circulaire
// ────────────────────────────────────────────────────────────

export interface SegmentJauge {
  jusqua: number;
  couleur: string;
}

export function Jauge({
  valeur,
  min = -20,
  max = 60,
  segments,
  largeur = 260,
  hauteur = 150,
  epaisseur = 14,
}: {
  valeur: number;
  min?: number;
  max?: number;
  segments: SegmentJauge[];
  largeur?: number;
  hauteur?: number;
  epaisseur?: number;
}) {
  const rayon = (largeur - epaisseur) / 2;
  const cx = largeur / 2;
  const cy = hauteur - 8;

  const anglePour = (v: number) => -90 + ((Math.max(min, Math.min(max, v)) - min) / (max - min)) * 180;

  let precedent = min;
  const arcs = segments.map((segment, index) => {
    const debut = anglePour(precedent);
    const fin = anglePour(segment.jusqua);
    precedent = segment.jusqua;
    return (
      <Path
        key={index}
        d={arcPath(cx, cy, rayon, debut, fin)}
        stroke={segment.couleur}
        strokeWidth={epaisseur}
        fill="none"
        strokeLinecap="butt"
      />
    );
  });

  const angleValeur = anglePour(valeur);
  const extremite = point(cx, cy, rayon - epaisseur - 6, angleValeur);
  const base = point(cx, cy, 8, angleValeur);

  return (
    <Svg width={largeur} height={hauteur}>
      <G>{arcs}</G>
      <Line
        x1={base.x}
        y1={base.y}
        x2={extremite.x}
        y2={extremite.y}
        stroke={Colors.ink}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Circle cx={base.x} cy={base.y} r={6} fill={Colors.ink} />
    </Svg>
  );
}

// ────────────────────────────────────────────────────────────
// Échelle horizontale avec repère
// ────────────────────────────────────────────────────────────

export interface PalierEchelle {
  label: string;
  sousLabel: string;
  couleur: string;
}

export function Echelle({
  valeur,
  min,
  max,
  paliers,
}: {
  valeur: number;
  min: number;
  max: number;
  paliers: PalierEchelle[];
}) {
  const position = Math.max(0, Math.min(1, (valeur - min) / (max - min)));
  const pourcentage = `${Math.round(position * 100)}%` as const;

  return (
    <View style={{ gap: 6 }}>
      <View style={s.repereZone}>
        <View style={[s.repere, { left: pourcentage }]}>
          <Text style={s.repereTexte}>{Math.round(valeur)}%</Text>
        </View>
      </View>
      <View style={s.barre}>
        {paliers.map((palier, index) => (
          <View
            key={index}
            style={{
              flex: 1,
              backgroundColor: palier.couleur,
              borderTopLeftRadius: index === 0 ? 5 : 0,
              borderBottomLeftRadius: index === 0 ? 5 : 0,
              borderTopRightRadius: index === paliers.length - 1 ? 5 : 0,
              borderBottomRightRadius: index === paliers.length - 1 ? 5 : 0,
            }}
          />
        ))}
      </View>
      <View style={s.paliers}>
        {paliers.map((palier, index) => (
          <View key={index} style={{ flex: 1, gap: 1 }}>
            <Text style={s.palierLabel} numberOfLines={1}>
              {palier.label}
            </Text>
            <Text style={s.palierSous} numberOfLines={1}>
              {palier.sousLabel}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  centre: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  donutValeur: { fontWeight: Weight.heavy, color: Colors.ink, letterSpacing: -1 },
  donutLibelle: { fontSize: 12, color: Colors.caution, fontWeight: Weight.strong, textAlign: 'center' },
  donutSous: { fontSize: 12, color: Colors.inkMuted, textAlign: 'center' },

  repereZone: { height: 22, justifyContent: 'flex-end' },
  repere: {
    position: 'absolute',
    marginLeft: -22,
    width: 44,
    alignItems: 'center',
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: Colors.darkSoft,
  },
  repereTexte: { color: Colors.white, fontSize: 12, fontWeight: Weight.heavy },

  barre: { flexDirection: 'row', height: 10, gap: 1 },
  paliers: { flexDirection: 'row', gap: 2, marginTop: 2 },
  palierLabel: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkSoft },
  palierSous: { fontSize: 12, color: Colors.inkMuted },
});
