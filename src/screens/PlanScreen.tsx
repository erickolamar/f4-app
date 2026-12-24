import ModaleCorrection,{OptionCorrection,ActionCorrection} from '../components/ModaleCorrection';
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
import RapprochementSolde from '../components/RapprochementSolde';
import PlanHeader, { type PeriodePlan } from '../components/PlanHeader';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';

export default function PlanScreen({ onGerer }: { onGerer: () => void }) {
  // L'en-tête se réduit quand on remonte la liste, et se rouvre tout en haut.
  const [reduit,setReduit]=useState(false),y=useRef(0),doigt=useRef<number|null>(null),zone=useRef<View>(null);
  const geste=(dy:number)=>{if(dy>18)setReduit(true);else if(dy<-18&&y.current<=2)setReduit(false);};
  useEffect(()=>{if(Platform.OS!=='web')return;const n=zone.current as unknown as HTMLElement|null;if(!n?.addEventListener)return;const roue=(e:WheelEvent)=>geste(e.deltaY);n.addEventListener('wheel',roue,{passive:true});return()=>n.removeEventListener('wheel',roue);},[]);
  const grand = estGrandEcran(useBreakpoint());
  const [vue, setVue] = useState<'jour' | 'semaine' | 'mois'>('jour');
  const [menuOuvert, setMenuOuvert] = useState(false);
  const [rapprocher,setRapprocher]=useState(false);
  const [rapportRequest, setRapportRequest] = useState(0);
  const [periodeLibre, setPeriodeLibre] = useState<PeriodePlan | null>(null);

  return (
    <View style={s.racine}>
    <PlanHeader vue={vue} periodeLibre={periodeLibre} reduit={reduit} onOuvrir={()=>setReduit(false)} onOptions={() => setMenuOuvert(true)} />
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
        envelopper={regle=><BasDuPlan vue={vue} periodeLibre={periodeLibre}>{regle}</BasDuPlan>}
      />
      <View style={{paddingHorizontal:16}}><PrevisionsAIntegrer/></View>
    </ScrollView>
    </View>
      <ModaleCorrection compact visible={menuOuvert} titre="Options du plan" sousTitre="Le suivi et le paramétrage à la demande" icone="reglage" etape="options-plan" onClose={()=>setMenuOuvert(false)} pied={<ActionCorrection secondaire label="Fermer" icone="fermer" onPress={()=>setMenuOuvert(false)}/>}>
       <OptionCorrection label="Rapport de la période" detail="Comprendre les montants et les échéances" icone="fiche" onPress={()=>{setMenuOuvert(false);setRapportRequest(v=>v+1);}}/>
       <OptionCorrection label="Paramétrer dans la Consultation" detail="Charges et revenus · modifications futures" icone="reglage" onPress={()=>{setMenuOuvert(false);onGerer();}}/>
       <OptionCorrection label="Écarts non justifiés" detail="Vérifier et rapprocher le solde" icone="calcul" onPress={()=>{setMenuOuvert(false);setRapprocher(true);}}/>
      </ModaleCorrection>
    <RapprochementSolde visible={rapprocher} onClose={()=>setRapprocher(false)}/>
    <ComposerPlan onAjoute={()=>setReduit(true)} />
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
