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
import { formatMontant } from '../utils/finance';
import TextInputIntelligent from './TextInputIntelligent';
import { FenetreCategories } from './ChercheCategorie';
import usePaiementIntelligent from './usePaiementIntelligent';
import useValidationFinanciere from './useValidationFinanciere';

const ZONE = 'planification.operation';
const jour = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const identifiant = (debut: string) => debut + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

export default function ComposerPlan({ onAjoute }: { onAjoute?: () => void }) {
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
  const [imprevu, setImprevu] = useState(false);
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
    setTexte(''); setCategorie(''); setRangement(undefined); setCertain(undefined); setImprevu(false);
    setMessage('✓ ' + suite + ' Écrivez la suivante.');
    onAjoute?.();
  };

  const ajouter = () => {
    if (!pret || paiement.enAttente || validation.enAttente) return;
    setMessage('');
    try {
      const date = lecture?.echeances[0]?.date || dates[0] || aujourdhui;
      if (sens === 'entree') {
        if (!prevu) {
          validation.proposer([{ id: identifiant('plan'), type: 'encaisser', libelle: nom, montant: montant!, dateISO: date }], () => fini('Entrée reçue.'));
          return;
        }
        if (date < aujourdhui) throw Error('Une prévision commence aujourd’hui ou plus tard.');
        validation.proposer([{ id: identifiant('prevision'), type: 'planifier', nature: 'entree', libelle: nom, montant: montant!, dateISO: date, certain: certain!, categorie: categorie || undefined }], () => fini('Entrée attendue ajoutée.'));
        return;
      }
      if (!lecture) {
        if (dates.length > 1) throw Error('Pour une dépense déjà faite, une date à la fois.');
        if (store.enregistrerOperationMini) { store.enregistrerOperationMini(nom, montant!, date); fini('Rangé dans Réglé.'); return; }
        paiement.payer({ id: identifiant('plan'), type: 'payer', libelle: nom, montant: montant!, dateISO: date }, () => fini('Rangé dans Réglé.'));
        return;
      }
      if (lecture.rangement === 'habitude') { store.addCharge({ ...lecture.charge!, imprevuOrigine: imprevu }); fini('Habitude ajoutée.'); return; }
      const fait = lecture.rangement === 'besoin' ? 'Besoin noté.' : 'Engagement noté.';
      if (store.contexteMini) { enregistrerClassement(lecture, store, { unParDate: true }); fini(fait); return; }
      validation.proposer([{ id: identifiant('prevision'), type: 'planifier', nature: 'sortie', libelle: lecture.nom, montant: lecture.echeances.reduce((n, e) => n + e.montant, 0), dateISO: date, rangement: lecture.rangement as ChoixRangement || rangementPonctuel(lecture.nom), categorie: lecture.categorie, imprevuOrigine: imprevu, echeances: lecture.echeances }], () => fini(fait));
    } catch (e) { setMessage((e as Error).message); }
  };

  const total = lecture?.echeances.reduce((n, e) => n + e.montant, 0) || (montant || 0) * Math.max(1, dates.length);
  const quand = lecture?.pastille || (dates.length ? dates.map(jour).join(', ') : 'aujourd’hui');
  const apercu = !saisi ? 'Nom, montant, puis le ou les jours.'
    : lecture?.erreur ? lecture.erreur
    : !montant ? 'Quel montant ?'
    : !nom ? 'Il me faut au moins un nom.'
    : (lecture?.rangement === 'habitude' ? 'Habitude · ' : '') + nom + ' · ' + (lecture && lecture.echeances.length > 1 ? '×' + lecture.echeances.length + ' = ' + formatMontant(total) : formatMontant(montant)) + ' · ' + quand;

  const puce = (label: string, actif: boolean, onPress: () => void, nomAccessible?: string) =>
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={nomAccessible || label} onPress={onPress} style={[s.puce, actif && s.puceActive]}><Text style={[s.puceTexte, actif && { color: Colors.accent }]}>{label}</Text></TouchableOpacity>;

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
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Fermer la saisie" onPress={() => { setOuvert(false); setMenu(undefined); }} style={s.fermer}><Text style={{ color: Colors.inkSoft, fontSize: 18 }}>✕</Text></TouchableOpacity>
    </View>
    {menu === 'nouvelle' ? <TextInput autoFocus accessibilityLabel="Nouvelle catégorie" placeholder="Nouvelle catégorie, puis Entrée" placeholderTextColor={Colors.inkMuted} style={s.nouvelle} onSubmitEditing={e => { setCategorie(e.nativeEvent.text.trim()); setMenu(undefined); }} /> : null}
    <View style={s.champ}>
      <TextInputIntelligent zoneId={ZONE} value={texte} onChangeText={v => { setTexte(v); setMessage(''); }} onSubmitEditing={ajouter} placeholder="Restau 2000 lundi et mardi" placeholderTextColor={Colors.inkMuted} style={s.saisie} returnKeyType="send" blurOnSubmit={false} autoFocus />
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ajouter" onPress={ajouter} disabled={!pret} style={[s.ok, !pret && { opacity: .4 }]}><Text style={s.okTexte}>↵</Text></TouchableOpacity>
    </View>
    <Text accessibilityLiveRegion="polite" style={s.apercu}>{message || apercu}</Text>
    {lecture?.rangement === 'a_choisir' ? <View style={s.puces}><Text style={s.apercu}>C’est :</Text>{puce('Un besoin', rangement === 'besoin', () => setRangement('besoin'))}{puce('Un engagement', rangement === 'engagement', () => setRangement('engagement'))}</View> : null}
    {saisi && sens === 'entree' && prevu ? <View style={s.puces}><Text style={s.apercu}>Entrée :</Text>{puce('Certaine', certain === true, () => setCertain(true))}{puce('Pas sûre', certain === false, () => setCertain(false))}</View> : null}
    {saisi && sens === 'sortie' && prevu ? <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected: imprevu }} onPress={() => setImprevu(!imprevu)} style={{ minHeight: 32, justifyContent: 'center' }}><Text style={[s.apercu, imprevu && { color: Colors.accent }]}>{imprevu ? '✓ Vient d’un imprévu' : 'Vient d’un imprévu ?'}</Text></TouchableOpacity> : null}
    {menu === 'liste' ? <FenetreCategories connues={categories} actuelle={categorie || lecture?.categorie} choisie={!!categorie} onChoisir={c => { setCategorie(c); setMenu(undefined); }} onAutomatique={() => { setCategorie(''); setMenu(undefined); }} onNouvelle={() => setMenu('nouvelle')} onClose={() => setMenu(undefined)} /> : null}
  </View>;
}

const s = StyleSheet.create({
  plus: { position: 'absolute', right: 16, bottom: 14, width: 54, height: 54, borderRadius: 27, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center', zIndex: 3, elevation: 8, shadowColor: '#000', shadowOpacity: .55, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } },
  plusTexte: { fontSize: 30, lineHeight: 34, color: Colors.canvas },
  zone: { marginHorizontal: 8, marginBottom: 6, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10, backgroundColor: Colors.darkSoft, borderWidth: 1, borderColor: '#ffffff26', borderRadius: 20, gap: 8 },
  puces: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  puce: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 11, borderWidth: 1, borderColor: '#ffffff26', borderRadius: 18 },
  puceActive: { borderColor: Colors.accent },
  puceTexte: { fontSize: 13, fontWeight: '600', color: Colors.white },
  fermer: { marginLeft: 'auto', width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  nouvelle: { minHeight: 42, borderWidth: 1, borderColor: '#ffffff33', borderRadius: 12, paddingHorizontal: 12, color: Colors.white, fontSize: 16 },
  champ: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: Colors.accent, borderRadius: 14, paddingLeft: 12, paddingRight: 5, paddingVertical: 4 },
  saisie: { flex: 1, minWidth: 0, minHeight: 38, fontSize: 16, color: Colors.white },
  ok: { width: 38, height: 38, borderRadius: 11, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center' },
  okTexte: { fontSize: 18, fontWeight: '700', color: Colors.canvas },
  apercu: { fontSize: 12.5, color: Colors.inkSoft },
});
