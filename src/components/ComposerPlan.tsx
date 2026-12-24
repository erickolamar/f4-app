import TextInputIntelligent from './TextInputIntelligent';
import {rangementPonctuel,classerPhrase,enregistrerClassement,type ChoixRangement} from '../domain/rangement';
import ApercuRangement from './depenses/ApercuRangement';
import {dateValide} from '../programmes/finance';
import DateProgramme from '../programmes/DateProgramme';
import usePaiementIntelligent from './usePaiementIntelligent';
import useValidationFinanciere from './useValidationFinanciere';
import {enumererEcheances} from '../domain/echeances';
/**
 * Saisie rapide du plan : une seule zone, en bas, comme la déclaration simplifiée.
 * Deux modes : « À gérer » (la dépense entre dans le plan) et « Déjà géré »
 * (elle est enregistrée comme un paiement normal, donc synchronisée partout).
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { analyserSaisie } from './ComposerRapide';
import { useAppStore } from '../store/useAppStore';

type Mode = 'a_gerer' | 'deja_gere';

const isoAujourdhui = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export default function ComposerPlan() {
  const mobile=useWindowDimensions().width<=480;
  const store = useAppStore();
  const validation=useValidationFinanciere(true,undefined,undefined,{pulse:true});
  const paiementIntelligent=usePaiementIntelligent(undefined,undefined,{pulse:true}),{payer,confirmation:confirmationFinanciere}=paiementIntelligent;
  const [origineImprevue,setOrigineImprevue]=useState(false);
  const [mode, setMode] = useState<Mode>('a_gerer');
  const [texte, setTexte] = useState('');
  const [deplie, setDeplie] = useState(false);
  const [dateISO, setDateISO] = useState(isoAujourdhui());
  const [dateOuverte, setDateOuverte] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const [rangement,setRangement]=useState<ChoixRangement>();
  /** Toute dépense à gérer suit la règle commune, dans un mini-projet comme avec une origine imprévue. */
  const lecture=mode==='a_gerer'&&texte.trim()?classerPhrase(texte,isoAujourdhui(),{choix:rangement,dateDefaut:dateISO}):undefined;
  useEffect(()=>{paiementIntelligent.annuler();validation.annuler();},[texte,dateISO,mode,deplie]);
  const datePossible=dateValide(dateISO)&&(mode==='a_gerer'?dateISO>=isoAujourdhui():dateISO<=isoAujourdhui());
  const ajouter = () => {
    if(!datePossible){setDateOuverte(true);return;}
    if(lecture){
      if(lecture.erreur){setConfirmation(null);return;}
      const fini=(lieu:string)=>{useAppStore.getState().memoriserSuggestion((store.contexteMini?.id||'personnel')+'|planification.operation',texte);setTexte('');setDeplie(false);setRangement(undefined);setConfirmation(lecture.nom+' ajouté '+lieu+' · à intégrer au plan');};
      if(lecture.rangement==='a_choisir')return;
      const lieu0=lecture.rangement==='besoin'?'aux besoins':'aux engagements';
      if(lecture.rangement==='habitude'){try{store.addCharge({...lecture.charge!,imprevuOrigine:origineImprevue});fini('aux habitudes');}catch(e){setConfirmation((e as Error).message);}return;}
      if(store.contexteMini){try{enregistrerClassement(lecture,store,{unParDate:true});fini(lieu0);}catch(e){setConfirmation((e as Error).message);}return;}
      const total=lecture.echeances.reduce((n,e)=>n+e.montant,0),lieu=lecture.rangement==='besoin'?'aux besoins':'aux engagements';
      validation.proposer([{id:'prevision-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),type:'planifier',nature:'sortie',libelle:lecture.nom,montant:total,dateISO:lecture.echeances[0].date,rangement:lecture.rangement as 'engagement'|'besoin',categorie:lecture.categorie,imprevuOrigine:origineImprevue,echeances:lecture.echeances}],()=>fini(lieu));return;
    }
    const analyse = analyserSaisie(texte);
    if (!analyse) return;

    const date = dateISO;
    if(mode==='deja_gere'&&store.enregistrerOperationMini){store.enregistrerOperationMini(analyse.libelle,analyse.montant,dateISO);setTexte('');return;}
    if (mode === 'a_gerer') {
      if(store.contexteMini){{const commun={libelle:analyse.libelle,montant:analyse.montant,imprevuOrigine:origineImprevue,planification:{etat:'a_integrer' as const}};if(rangementPonctuel(analyse.libelle)==='engagement')store.addEngagement({...commun,echelonne:false,datePrevueRemb:dateISO});else store.addBesoin({...commun,datePrevue:dateISO});}useAppStore.getState().memoriserSuggestion(store.contexteMini.id+'|planification.operation',texte);}
      else validation.proposer([{id:'prevision-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),type:'planifier',nature:'sortie',libelle:analyse.libelle,montant:analyse.montant,dateISO,rangement:rangementPonctuel(analyse.libelle),imprevuOrigine:origineImprevue}],()=>{useAppStore.getState().memoriserSuggestion((store.contexteMini?.id||'personnel')+'|planification.operation',texte);setConfirmation(analyse.libelle+' ajoutée aux anticipations · à intégrer au plan');});
    } else {
      payer({id:'plan-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),type:'payer',libelle:analyse.libelle,montant:analyse.montant,dateISO},()=>{useAppStore.getState().memoriserSuggestion((store.contexteMini?.id||'personnel')+'|planification.operation',texte);setTexte('');setDeplie(false);setConfirmation(analyse.libelle+' enregistrée comme payée');});


    }

    if(mode==='a_gerer'){setTexte('');setDeplie(false);}
  };

  if (!deplie) {
    return (
      <><TouchableOpacity accessibilityRole="button" testID="f4-add-expense-toggle" style={[s.replie,mobile&&s.replieMobile]} onPress={() => setDeplie(true)} activeOpacity={0.85}>
        <Text style={[s.repliePlus,mobile&&{color:Colors.canvas,fontSize:26}]}>＋</Text>
        <Text style={[s.replieTexte,mobile&&{color:Colors.canvas,fontSize:16}]}>Ajouter une dépense</Text>
      </TouchableOpacity>{confirmationFinanciere}{validation.confirmation}</>
    );
  }

  return (
    <View nativeID="f4-plan-composer" style={s.barre}>
      {confirmationFinanciere}{validation.confirmation}
      <View style={s.modes}>
        <TouchableOpacity
          onPress={() => {setMode('a_gerer');if(dateISO<isoAujourdhui())setDateISO(isoAujourdhui());}}
          style={[s.mode, mode === 'a_gerer' && s.modeActif]}
        >
          <Text style={[s.modeTexte, mode === 'a_gerer' && s.modeTexteActif]}>À gérer</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => {setMode('deja_gere');if(dateISO>isoAujourdhui())setDateISO(isoAujourdhui());}}
          style={[s.mode, mode === 'deja_gere' && s.modeActif]}
        >
          <Text style={[s.modeTexte, mode === 'deja_gere' && s.modeTexteActif]}>Déjà géré</Text>
        </TouchableOpacity>
        {confirmation ? <Text style={s.confirmation}>{confirmation}</Text> : null}
        <TouchableOpacity accessibilityRole="button" onPress={() => setDeplie(false)} style={s.reduire}>
          <Text style={s.reduireTexte}>▾</Text>
        </TouchableOpacity>
      </View>

      <View style={s.dateRow}>
        <TouchableOpacity accessibilityRole="button" onPress={() => setDateOuverte(!dateOuverte)} style={s.dateChip}>
          <Text style={s.dateChipCle}>Date</Text>
          <Text style={s.dateChipVal}>
            {lecture&&!lecture.sansDate&&lecture.pastille ? lecture.pastille : dateISO === isoAujourdhui() ? "aujourd'hui" : dateISO}
          </Text>
        </TouchableOpacity>

        {mode==='a_gerer'&&<TouchableOpacity accessibilityRole="button" accessibilityState={{selected:origineImprevue}} onPress={()=>setOrigineImprevue(!origineImprevue)} style={s.mode}><Text style={s.modeTexte}>{origineImprevue?'✓ Origine imprévue':'Origine imprévue ?'}</Text></TouchableOpacity>}
        {dateOuverte?<View style={{width:'100%'}}><DateProgramme label="Date de la dépense du plan" value={dateISO} onChange={setDateISO} raccourcis={mode==='a_gerer'?'prevision':'reel'}/></View>:null}
      </View>

      {!dateValide(dateISO)?<Text accessibilityRole="alert" style={{fontSize:14,lineHeight:20,color:Colors.negative}}>Choisissez une date pour cette dépense.</Text>:null}
      {lecture?<ApercuRangement classement={lecture} sansDate choix={rangement} onChoix={setRangement}/>:null}
      <View style={s.ligne}>
        <TextInputIntelligent zoneId="planification.operation" value={texte}
          onChangeText={setTexte}
          onSubmitEditing={ajouter}
          placeholder={mode === 'a_gerer' ? 'Dépense prévue 20000' : 'Transport 4000'}
          placeholderTextColor={Colors.inkMuted}
          style={s.champ}
          returnKeyType="done"
          blurOnSubmit={false}
        />
        <TouchableOpacity accessibilityRole="button" onPress={ajouter} disabled={!datePossible||paiementIntelligent.enAttente||validation.enAttente} style={[s.bouton,!datePossible&&{opacity:.4}]} accessibilityLabel="Ajouter">
          <Text style={s.boutonTexte}>↵</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  barre: {
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
    paddingHorizontal: Spacing.md,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 6,
    ...Shadow.card,
  },
  modes: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  mode: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  modeActif: { backgroundColor: Colors.darkSoft, borderColor: Colors.ink },
  modeTexte: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkSoft },
  modeTexteActif: { color: Colors.white },
  confirmation: { flex: 1, fontSize: 12, color: Colors.positive, textAlign: 'right' },
  reduire: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  reduireTexte: { fontSize: 15, color: Colors.inkMuted },
  replie: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
  },
  repliePlus: { fontSize: 18, fontWeight: '600', color: Colors.accent },
  replieTexte: { fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.accent },
  replieMobile:{backgroundColor:Colors.accent,borderRadius:14,marginHorizontal:16,marginVertical:8,borderTopWidth:0,minHeight:52},
  dateRow: { flexWrap:'wrap',flexDirection: 'row', alignItems: 'center', gap: 6 },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: Colors.accentSoft,
  },
  dateChipCle: { fontSize: 12, fontWeight: Weight.heavy, color: Colors.inkMuted },
  dateChipVal: { fontSize: 12, fontWeight: Weight.heavy, color: Colors.accent },
  dateOptions: { flexDirection: 'row', gap: 5 },
  dateOption: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.hairline,
    backgroundColor: Colors.canvas,
  },
  dateOptionTexte: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkSoft },

  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.canvas,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    paddingLeft: Spacing.md,
    paddingRight: 5,
    paddingVertical: 5,
  },
  champ: { flex: 1, paddingVertical: 8, fontSize: Typography.base, color: Colors.ink },
  bouton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.darkSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boutonTexte: { color: Colors.white, fontSize: 16, fontWeight: Weight.heavy },
});
