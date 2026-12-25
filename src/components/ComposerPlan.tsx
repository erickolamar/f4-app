/**
 * Saisie rapide du Plan, comme sur la maquette validée : un « + » flottant ouvre une petite zone
 * (Catégorie, Sortie/Entrée, Prévu/Effectué) qui reste ouverte pour écrire la suivante.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Colors } from '../constants/theme';
import { useAppStore } from '../store/useAppStore';
import { classerJoursNommes, classerPhrase, enregistrerClassement, rangementPonctuel, type ChoixRangement } from '../domain/rangement';
import { lirePhrase } from '../domain/phraseDepense';
import { jourISO } from '../programmes/finance';
import { bornesPeriode, type PeriodeVue } from '../domain/periode';
import { montantLisible } from '../domain/montants';
import TextInputIntelligent from './TextInputIntelligent';
import { FenetreCategories } from './ChercheCategorie';
import usePaiementIntelligent from './usePaiementIntelligent';
import useValidationFinanciere from './useValidationFinanciere';

const ZONE = 'planification.operation';
const jour = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const identifiant = (debut: string) => debut + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

export default function ComposerPlan({ vue = 'semaine', onAjoute }: { vue?: PeriodeVue; onAjoute?: (nom: string) => void }) {
  const store = useAppStore();
  const validation = useValidationFinanciere(true, undefined, undefined, { pulse: true });
  const paiement = usePaiementIntelligent(undefined, undefined, { pulse: true });
  const [ouvert, setOuvert] = useState(false);
  const [texte, setTexte] = useState('');
  const [sens, setSens] = useState<'sortie' | 'entree'>('sortie');
  const [etat, setEtat] = useState<'prevu' | 'effectue'>('prevu');
  const [categorie, setCategorie] = useState('');
  const [menu, setMenu] = useState<'liste' | 'nouvelle'>();
  const [rangement, setRangement] = useState<ChoixRangement>();
  const [certain, setCertain] = useState<boolean>();
  const [message, setMessage] = useState('');
  useEffect(() => { paiement.annuler(); validation.annuler(); }, [texte, sens, etat, ouvert]);

  const aujourdhui = jourISO(), saisi = texte.trim();
  const phrase = saisi ? lirePhrase(saisi, aujourdhui) : undefined;
  const montant = phrase?.montant ?? phrase?.lignes[0]?.m;
  const dates = phrase?.dates || (phrase?.date ? [phrase.date] : []);
  // Une date à venir est forcément une prévision.
  const prevu = etat === 'prevu' || dates.some(d => d > aujourdhui);
  const lecture = saisi && sens === 'sortie' && prevu ? classerJoursNommes(saisi, aujourdhui, { choix: rangement, categorie: categorie || undefined }) || classerPhrase(saisi, aujourdhui, { choix: rangement, categorie: categorie || undefined }) : undefined;
  const nom = lecture?.nom || phrase?.nom || '';
  const pret = !!saisi && !!nom && !!montant && !(lecture && (lecture.erreur || lecture.rangement === 'a_choisir')) && !(sens === 'entree' && prevu && certain === undefined);
  const categories = [...new Set([...store.charges, ...store.besoins, ...store.engagements].map(x => x.categorie).filter(Boolean) as string[])];

  const fini = (suite: string) => {
    useAppStore.getState().memoriserSuggestion((store.contexteMini?.id || 'personnel') + '|' + ZONE, texte);
    setTexte(''); setCategorie(''); setRangement(undefined); setCertain(undefined);
    const premiere = lecture?.echeances[0]?.date || dates[0] || aujourdhui, visible = lecture?.rangement === 'habitude' || premiere <= jourISO(bornesPeriode(vue, new Date()).fin);
    setMessage('✓ Ajouté' + (visible ? '' : ' · visible dans Mois') + (suite ? ' · ' + suite : '') + '. Écrivez la suivante.');
    onAjoute?.(nom);
  };

  const ajouter = () => {
    if (!pret || paiement.enAttente || validation.enAttente) return;
    setMessage('');
    try {
      const date = lecture?.echeances[0]?.date || dates[0] || aujourdhui;
      if (sens === 'entree') {
        if (!prevu) {
          validation.proposer([{ id: identifiant('plan'), type: 'encaisser', libelle: nom, montant: montant!, dateISO: date }], () => fini('entrée reçue'));
          return;
        }
        if (date < aujourdhui) throw Error('Une prévision commence aujourd’hui ou plus tard.');
        validation.proposer([{ id: identifiant('prevision'), type: 'planifier', nature: 'entree', libelle: nom, montant: montant!, dateISO: date, certain: certain!, categorie: categorie || undefined }], () => fini('entrée attendue'));
        return;
      }
      if (!lecture) {
        if (dates.length > 1) throw Error('Pour une dépense déjà faite, une date à la fois.');
        if (store.enregistrerOperationMini) { store.enregistrerOperationMini(nom, montant!, date); fini('rangé dans Réglé'); return; }
        paiement.payer({ id: identifiant('plan'), type: 'payer', libelle: nom, montant: montant!, dateISO: date }, () => fini('rangé dans Réglé'));
        return;
      }
      if (lecture.rangement === 'habitude') { store.addCharge({ ...lecture.charge!, }); fini('habitude'); return; }
      const fait = lecture.rangement === 'besoin' ? 'besoin' : 'engagement';
      if (store.contexteMini) { enregistrerClassement(lecture, store, { unParDate: true }); fini(fait); return; }
      validation.proposer([{ id: identifiant('prevision'), type: 'planifier', nature: 'sortie', libelle: lecture.nom, montant: lecture.echeances.reduce((n, e) => n + e.montant, 0), dateISO: date, rangement: lecture.rangement as ChoixRangement || rangementPonctuel(lecture.nom), categorie: lecture.categorie, echeances: lecture.echeances }], () => fini(fait));
    } catch (e) { setMessage((e as Error).message); }
  };

  const jours = lecture?.echeances.length ? lecture.echeances.map(e => e.date) : dates.length ? dates : [aujourdhui];
  const total = lecture?.echeances.reduce((n, e) => n + e.montant, 0) || (montant || 0) * jours.length;
  const quand = lecture?.rangement === 'habitude' ? lecture.pastille : jours.length > 3 ? jour(jours[0]) + ' → ' + jour(jours[jours.length - 1]) : jours.map(jour).join(', ');
  const erreur = !saisi ? 'Nom, montant, puis le ou les jours.' : lecture?.erreur || (!montant ? 'Quel montant ?' : !nom ? 'Il me faut au moins un nom.' : '');
  const detail = erreur ? '' : (lecture?.rangement === 'habitude' ? ' · habitude' : '') + (jours.length > 1 ? ' ×' + jours.length + ' · ' + montantLisible(montant!) + ' par jour = ' + montantLisible(total) : ' · ' + montantLisible(montant!)) + ' · ' + quand + (lecture?.rangement !== 'habitude' && jours[0] > jourISO(bornesPeriode('semaine', new Date()).fin) ? ' (semaine prochaine)' : '');
  const puce = (label: string, actif: boolean, onPress: () => void, nomAccessible?: string) =>
    <TouchableOpacity testID="f4-puce" accessibilityRole="button" accessibilityLabel={nomAccessible || label} onPress={onPress} style={[s.puce, actif && s.puceActive]}><Text style={[s.puceTexte, actif && { color: Colors.accent }]}>{label}</Text></TouchableOpacity>;

  if (!ouvert) return <>
    <TouchableOpacity testID="f4-add-expense-toggle" accessibilityRole="button" accessibilityLabel="Ajouter une dépense" onPress={() => { setMessage(''); setOuvert(true); }} style={s.plus} activeOpacity={0.85}><Text style={s.plusTexte}>+</Text></TouchableOpacity>
    {paiement.confirmation}{validation.confirmation}
  </>;

  return <View nativeID="f4-plan-composer" style={s.zone}>
    {paiement.confirmation}{validation.confirmation}
    <View style={s.puces}>
      {puce((categorie || lecture?.categorie && lecture.categorie !== nom.split(' ')[0] && lecture.categorie || 'Catégorie') + ' ⌄', !!categorie, () => setMenu('liste'), 'Choisir la catégorie')}
      {store.contexteMini ? null : puce((sens === 'sortie' ? 'Sortie' : 'Entrée') + ' ⇄', true, () => setSens(sens === 'sortie' ? 'entree' : 'sortie'))}
      {puce((prevu ? 'Prévu' : 'Effectué') + ' ⇄', true, () => setEtat(prevu ? 'effectue' : 'prevu'))}
      <TouchableOpacity testID="f4-puce" accessibilityRole="button" accessibilityLabel="Fermer la saisie" onPress={() => { setOuvert(false); setMenu(undefined); }} style={s.fermer}><Text style={{ color: Colors.inkSoft, fontSize: 18 }}>✕</Text></TouchableOpacity>
    </View>
    {menu === 'nouvelle' ? <TextInput autoFocus accessibilityLabel="Nouvelle catégorie" placeholder="Nouvelle catégorie, puis Entrée" placeholderTextColor={Colors.inkMuted} style={s.nouvelle} onSubmitEditing={e => { setCategorie(e.nativeEvent.text.trim()); setMenu(undefined); }} /> : null}
    <View style={s.champ}>
      <TextInputIntelligent zoneId={ZONE} value={texte} onChangeText={v => { setTexte(v); setMessage(''); }} onSubmitEditing={ajouter} placeholder="Restau 2000 lundi et mardi" placeholderTextColor={Colors.inkMuted} style={s.saisie} returnKeyType="send" blurOnSubmit={false} autoFocus />
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ajouter" onPress={ajouter} disabled={!pret} style={[s.ok, !pret && { opacity: .4 }]}><Text style={s.okTexte}>↵</Text></TouchableOpacity>
    </View>
    <Text accessibilityLiveRegion="polite" style={s.apercu}>{message || erreur || <><Text style={{ color: Colors.accent, fontWeight: '700' }}>{nom}</Text>{detail}</>}</Text>
    {lecture?.rangement === 'a_choisir' ? <View style={s.puces}><Text style={s.apercu}>C’est :</Text>{puce('Un besoin', rangement === 'besoin', () => setRangement('besoin'))}{puce('Un engagement', rangement === 'engagement', () => setRangement('engagement'))}</View> : null}
    {saisi && sens === 'entree' && prevu ? <View style={s.puces}><Text style={s.apercu}>Entrée :</Text>{puce('Certaine', certain === true, () => setCertain(true))}{puce('Pas sûre', certain === false, () => setCertain(false))}</View> : null}
    {menu === 'liste' ? <FenetreCategories connues={categories} actuelle={categorie || lecture?.categorie} choisie={!!categorie} onChoisir={c => { setCategorie(c); setMenu(undefined); }} onAutomatique={() => { setCategorie(''); setMenu(undefined); }} onNouvelle={() => setMenu('nouvelle')} onClose={() => setMenu(undefined)} /> : null}
  </View>;
}

const s = StyleSheet.create({
  plus: { position: 'absolute', right: 16, bottom: 14, width: 54, height: 54, borderRadius: 27, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center', zIndex: 3, elevation: 8, shadowColor: '#000', shadowOpacity: .55, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } },
  plusTexte: { fontSize: 30, lineHeight: 34, color: Colors.canvas },
  zone: { marginHorizontal: 8, marginBottom: 6, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10, backgroundColor: '#102a40', borderWidth: 1, borderColor: '#24405a', borderRadius: 20, gap: 8 },
  puces: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  puce: { height: 30, justifyContent: 'center', paddingHorizontal: 11, borderWidth: 1, borderColor: '#24405a', borderRadius: 15 },
  puceActive: { borderColor: '#f1c77788' },
  puceTexte: { fontSize: 13, color: Colors.white },
  fermer: { marginLeft: 'auto', width: 32, height: 30, alignItems: 'center', justifyContent: 'center' },
  nouvelle: { minHeight: 42, borderWidth: 1, borderColor: '#24405a', borderRadius: 12, paddingHorizontal: 12, color: Colors.white, fontSize: 16 },
  champ: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#f1c77766', borderRadius: 14, backgroundColor: '#06192a', paddingLeft: 12, paddingRight: 4 },
  saisie: { flex: 1, minWidth: 0, height: 44, fontSize: 16, color: Colors.white },
  ok: { width: 40, height: 36, borderRadius: 10, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center' },
  okTexte: { fontSize: 16, fontWeight: '700', color: Colors.canvas },
  apercu: { fontSize: 12, color: Colors.inkSoft, paddingHorizontal: 4, minHeight: 17 },
});
