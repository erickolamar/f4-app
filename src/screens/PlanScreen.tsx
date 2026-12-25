import PrevisionsAIntegrer from '../components/PrevisionsAIntegrer';
import Modal from '../jyo/FinancialModal';
/**
 * Plan — le plan du jour (et de la semaine, du mois, d'une période).
 * La déclaration des charges et revenus n'est pas un écran quotidien :
 * elle se configure dans les réglages.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors, Spacing, Weight } from '../constants/theme';
import PrevuPeriode from '../components/PrevuPeriode';
import BasDuPlan from '../components/BasDuPlan';
import ComposerPlan from '../components/ComposerPlan';
import { ecouterOptionsPlan } from '../components/optionsPlan';
import RapprochementSolde from '../components/RapprochementSolde';
import PlanHeader, { type PeriodePlan } from '../components/PlanHeader';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';

export default function PlanScreen({ onGerer }: { onGerer: () => void }) {
  // L'en-tête se réduit quand on remonte la liste, et se rouvre tout en haut.
  const [reduit,setReduit]=useState(false),y=useRef(0),doigt=useRef<number|null>(null),zone=useRef<View>(null);
  const [neuf,setNeuf]=useState<string>();
  useEffect(()=>{if(!neuf)return;const t=setTimeout(()=>setNeuf(undefined),2500);return()=>clearTimeout(t);},[neuf]);
  useEffect(()=>ecouterOptionsPlan(o=>{if(o==='rapport')setRapportRequest(v=>v+1);else setRapprocher(true);}),[]);
  const geste=(dy:number)=>{if(dy>18)setReduit(true);else if(dy<-18&&y.current<=2)setReduit(false);};
  useEffect(()=>{if(Platform.OS!=='web')return;const n=zone.current as unknown as HTMLElement|null;if(!n?.addEventListener)return;const roue=(e:WheelEvent)=>geste(e.deltaY);n.addEventListener('wheel',roue,{passive:true});return()=>n.removeEventListener('wheel',roue);},[]);
  const grand = estGrandEcran(useBreakpoint());
  const [vue, setVue] = useState<'jour' | 'semaine' | 'mois'>('semaine');
  const [rapprocher,setRapprocher]=useState(false);
  const [rapportRequest, setRapportRequest] = useState(0);
  const [periodeLibre, setPeriodeLibre] = useState<PeriodePlan | null>(null);

  return (
    <View style={s.racine}>
    <PlanHeader vue={vue} periodeLibre={periodeLibre} reduit={reduit} onOuvrir={()=>setReduit(false)} />
    <View ref={zone} style={{flex:1,minHeight:0}} onTouchStart={e=>{doigt.current=e.nativeEvent.pageY;}} onTouchMove={e=>{if(doigt.current!==null)geste(doigt.current-e.nativeEvent.pageY);}}>
    <ScrollView
      nativeID="f4-plan-scroll"
      style={{ flex: 1 }}
      contentContainerStyle={[s.contenu, grand && s.contenuLarge, { paddingBottom: 80 }]}
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={e=>{y.current=e.nativeEvent.contentOffset.y;}}
    >
      <PrevuPeriode
        compact
        vue={vue}
        onVueChange={(valeur) => { setVue(valeur); setPeriodeLibre(null); }}
        onPeriodeChange={setPeriodeLibre}
        rapportRequest={rapportRequest}
        surligne={neuf}
        envelopper={regle=><BasDuPlan vue={vue} periodeLibre={periodeLibre}>{regle}</BasDuPlan>}
      />
      <View style={{paddingHorizontal:16}}><PrevisionsAIntegrer/></View>
    </ScrollView>
    </View>
    <RapprochementSolde visible={rapprocher} onClose={()=>setRapprocher(false)}/>
    <ComposerPlan vue={vue} onAjoute={nom=>{setReduit(true);setNeuf(nom);}} />
    </View>
  );
}

const s = StyleSheet.create({
  racine: { flex: 1, backgroundColor: Colors.canvas },
  contenu: { flexGrow: 1, paddingBottom: Spacing.sm },
  contenuLarge: { maxWidth: 900, width: '100%', alignSelf: 'center' },
  fond: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(11,18,32,0.45)' },
  feuille: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    paddingBottom: 28,
    gap: 4,
  },
  feuilleTitre: { fontSize: 15, fontWeight: Weight.heavy, color: Colors.ink, marginBottom: 6 },
  option: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: Colors.hairline },
  optionTitre: { fontSize: 14, fontWeight: Weight.strong, color: Colors.ink },
  optionSous: { fontSize: 12, color: Colors.inkMuted, marginTop: 1 },
  fermer: { alignItems: 'center', paddingTop: 12 },
  fermerTexte: { fontSize: 13, fontWeight: Weight.strong, color: Colors.inkSoft },
});
