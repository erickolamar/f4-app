import {TouchableDepense} from './ActionsDepense';
import type {CibleAjustement} from '../domain/exploration';
import Icone from './Icone';
import {TexteMontantAnime} from './MontantAnime';
import {iconeContexte} from './iconeContexte';
import Modal from '../jyo/FinancialModal';
/**
 * Fiche d'explication — « tout chiffre doit pouvoir être interrogé ».
 *
 * Un appui sur une valeur ouvre cette fiche : ce qu'elle mesure, son évolution,
 * et les actions possibles. Aucune valeur affichée ne doit rester muette.
 */
import React,{useEffect,useRef,useState} from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';

export type PointCourbe = { iso: string; valeur: number };
export type ActionFiche = { label: string; onPress: () => void; principale?: boolean };

export default function FicheInfo({
  visible,
  onClose,
  titre,
  valeur,
  unite = 'FCFA', natureValeur='montant', animerMontant=false,
  explication,
  courbe,
  courbeTitre,
  details,
  actions,contenuAvant,contenuApres,pied,onRetour,cleContenu,positionDefilement=0,onDefilement,fixerEntete=false,
}: {
  visible: boolean;
  onClose: () => void;
  titre: string;
  valeur: string;
  unite?: string; natureValeur?:'montant'|'texte'; animerMontant?:boolean;
  explication: string;
  courbe?: PointCourbe[];
  courbeTitre?: string;
  details?: { label: string; valeur: string; couleur?: string; cible?:CibleAjustement; onPress?:()=>void }[];
  actions?: ActionFiche[];
  fixerEntete?:boolean; pied?:React.ReactNode;
  contenuAvant?:React.ReactNode;contenuApres?:React.ReactNode;onRetour?:()=>void;cleContenu?:string;positionDefilement?:number;onDefilement?:(y:number)=>void;
}) {
  const {height}=useWindowDimensions();
  const grand = estGrandEcran(useBreakpoint());
  const defilement=useRef<ScrollView>(null);
  const mouvement=useRef(new Animated.Value(1)).current,[mouvementReduit,setMouvementReduit]=useState(false);
  useEffect(()=>{let actif=true;AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(actif)setMouvementReduit(v);});const abonnement=AccessibilityInfo.addEventListener('reduceMotionChanged',setMouvementReduit);return()=>{actif=false;abonnement.remove();};},[]);
  useEffect(()=>{mouvement.stopAnimation();if(!visible||mouvementReduit){mouvement.setValue(1);return;}mouvement.setValue(0);const transition=Animated.timing(mouvement,{toValue:1,duration:180,easing:Easing.out(Easing.cubic),useNativeDriver:true});transition.start();return()=>transition.stop();},[visible,cleContenu,mouvementReduit]);
  useEffect(()=>{if(visible&&cleContenu!==undefined){const id=requestAnimationFrame(()=>defilement.current?.scrollTo({y:positionDefilement,animated:false}));return()=>cancelAnimationFrame(id);}},[visible,cleContenu]);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.fond} onPress={onClose} />
      <View style={grand ? s.centreur : s.ancrageBas} pointerEvents="box-none">
      <View testID="f4-reading-sheet" style={[s.feuille, grand && s.feuilleCentre, !!pied&&!grand&&{height:Math.min(height*.85,860)}]}>
        <View style={s.poignee} />
        <View testID={fixerEntete||cleContenu!==undefined?'f4-progressif-header':undefined} style={s.entete}>{onRetour?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Revenir au niveau précédent" onPress={onRetour} style={{minWidth:48,minHeight:48,justifyContent:'center'}}><Text style={{fontSize:24,color:Colors.accent}}>‹</Text></TouchableOpacity>:null}
          <View testID="f4-sheet-embleme" style={s.embleme}><Icone nom={iconeContexte(titre)} taille={27} couleur={Colors.accent}/></View><Text style={s.titre}>{titre}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer la fiche" onPress={onClose} style={s.fermer}>
            <Icone nom="fermer" essentielle taille={24} couleur={Colors.inkSoft}/>
          </TouchableOpacity>
        </View>

        <Animated.ScrollView style={{...(pied?{flex:1,minHeight:0}:{}),opacity:mouvement,transform:[{translateY:mouvement.interpolate({inputRange:[0,1],outputRange:[8,0]})}]}} ref={defilement} scrollEventThrottle={100} onScroll={e=>onDefilement?.(e.nativeEvent.contentOffset.y)} showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.md }}>{contenuAvant}
          {valeur||unite?<View testID="f4-key-row" style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            {animerMontant?<TexteMontantAnime testID="f4-key-value" identite={titre} actif={visible} valeur={valeur} style={s.valeur}/>:<Text testID="f4-key-value" style={[s.valeur,natureValeur==='texte'&&{fontSize:26,lineHeight:34,letterSpacing:-.4}]}>{valeur}</Text>}
            <Text style={s.unite}>{unite}</Text>
          </View>:null}

          {explication?<Text testID="f4-body-copy" style={s.explication}>{explication}</Text>:null}

          {courbe && courbe.length > 1 ? (
            <View style={s.carte}>
              <Text style={s.carteTitre}>{courbeTitre || 'Évolution'}</Text>
              <MiniCourbe points={courbe} />
            </View>
          ) : null}

          {details && details.length > 0 ? (
            <View style={s.carte}>
              {details.map((detail,index)=>{
                const contenu=<><Text testID="f4-detail-copy" style={s.ligneLabel}>{detail.label}</Text><Text testID="f4-detail-copy" style={[s.ligneValeur,detail.couleur?{color:detail.couleur}:null]}>{detail.valeur}{detail.onPress?' ›':''}</Text></>;
                return detail.onPress?<TouchableDepense cible={detail.cible} key={index} accessibilityRole="button" accessibilityLabel={'Détailler '+detail.label} testID="f4-detail-row" style={[s.ligne,{minHeight:48}]} onPress={detail.onPress}>{contenu}</TouchableDepense>:<View key={index} testID="f4-detail-row" style={s.ligne}>{contenu}</View>;
              })}
            </View>
          ) : null}

          {contenuApres}
          {actions && actions.length > 0 ? (
            <View style={{ gap: 8 }}>
              {actions.map((action, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => {
                    onClose();
                    action.onPress();
                  }}
                  style={action.principale ? s.bouton : s.boutonSecondaire}
                >
                  <Text style={action.principale ? s.boutonTexte : s.boutonSecondaireTexte}>
                    {action.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </Animated.ScrollView>
        {pied?<View testID="f4-fiche-footer" style={{flexShrink:0,paddingTop:8}}>{pied}</View>:null}
      </View>
      </View>
    </Modal>
  );
}

function MiniCourbe({ points }: { points: PointCourbe[] }) {
  const largeur = 280;
  const hauteur = 80;
  const valeurs = points.map((point) => point.valeur);
  const min = Math.min(...valeurs, 0);
  const max = Math.max(...valeurs, 1);
  const etendue = max - min || 1;

  const coordonnees = points.map((point, index) => {
    const x = (index / (points.length - 1)) * largeur;
    const y = hauteur - ((point.valeur - min) / etendue) * hauteur;
    return { x, y };
  });

  const trace = coordonnees
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`)
    .join(' ');
  const zero = hauteur - ((0 - min) / etendue) * hauteur;

  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={largeur} height={hauteur + 4}>
        {zero >= 0 && zero <= hauteur ? (
          <Line x1={0} y1={zero} x2={largeur} y2={zero} stroke={Colors.hairline} strokeWidth={1} strokeDasharray="4 4" />
        ) : null}
        <Path d={trace} stroke={Colors.accent} strokeWidth={2.5} fill="none" strokeLinejoin="round" />
      </Svg>
      <View style={s.courbeLegende}>
        <Text style={s.courbeLegendeTexte}>{points[0].iso}</Text>
        <Text style={s.courbeLegendeTexte}>{points[points.length - 1].iso}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  fond: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(11,18,32,0.45)' },
  ancrageBas: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  centreur: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  feuilleCentre: {
    position: 'relative',
    left: undefined,
    right: undefined,
    bottom: undefined,
    width: 560,
    maxWidth: '100%',
    borderRadius: Radius.xl,
    paddingBottom: Spacing.lg,
  },
  feuille: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '85%',
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: 24,
    paddingBottom: 24,
    gap: 16,
    ...Shadow.card,
  },
  poignee: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.gray200,
    marginBottom: 8,
  },
  embleme:{width:44,height:48,borderRadius:16,backgroundColor:Colors.darkSoft,borderWidth:1,borderColor:Colors.hairline,alignItems:'center',justifyContent:'center'},
  entete: { gap:10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titre: { fontSize: 21,lineHeight:27, fontWeight: Weight.strong, color: Colors.ink, flex: 1 },
  fermer: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fermerTexte: { fontSize: 14, fontWeight: Weight.heavy, color: Colors.inkSoft },
  valeur: { fontSize: 42, lineHeight:50, fontWeight: '600', color: Colors.ink, letterSpacing: -1.5 },
  unite: { fontSize: Typography.sm, color: Colors.inkMuted, fontWeight: Weight.strong },
  explication: { fontSize: Typography.sm, color: Colors.inkSoft, lineHeight: 19 },

  carte: {
    backgroundColor: Colors.darkSoft,
    borderRadius: 18,
    borderWidth: 1,borderColor:Colors.hairline,
    padding: 12,
    gap: 0,
  },
  carteTitre: { fontSize: 12, letterSpacing: 1, fontWeight: Weight.heavy, color: Colors.inkMuted },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, gap:12, borderBottomWidth:1, borderBottomColor:Colors.hairline },
  ligneLabel: { fontSize: Typography.sm, color: Colors.inkSoft },
  ligneValeur: { fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.ink },

  courbeLegende: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginTop: 2 },
  courbeLegendeTexte: { fontSize: 12, color: Colors.inkMuted },

  bouton: {
    backgroundColor: Colors.darkSoft,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    alignItems: 'center',
  },
  boutonTexte: { color: Colors.white, fontSize: Typography.sm, fontWeight: Weight.strong },
  boutonSecondaire: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: Colors.card,
  },
  boutonSecondaireTexte: { color: Colors.inkSoft, fontSize: Typography.sm, fontWeight: Weight.strong },
});
