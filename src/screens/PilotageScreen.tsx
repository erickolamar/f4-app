import useResultatsFinanciers from '../hooks/useResultatsFinanciers';
import {calculerEcartsPeriode} from '../domain/ecarts';
import EspaceExplication from '../components/EspaceExplication';
import FichePaiement from '../components/FichePaiement';
import {HistoriqueAjustements} from '../components/EspaceExplication';
import {Champ,Action,Message} from '../programmes/ui';
import {construireBilan} from '../domain/bilan';
import {jourISO} from '../programmes/finance';
import SyntheseResultats from '../components/SyntheseResultats';
/**
 * Pilotage — Journal, Imprévus, Économies.
 *
 * Regroupe les modules de la spécification qui n'avaient pas d'interface :
 *  - §7  Journal des modifications (consultable, exportable)
 *  - §5  Imprévus (suivi dédié, conversion en dépense récurrente)
 *  - §6  Économies réalisées (réel vs prévu) et audit épargne / investissement
 */
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { format, parseISO, subMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';
import { fr } from 'date-fns/locale';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { Icone, type NomIcone } from '../components/Icone';
import {useConsommationStore as useAppStore} from '../store/useConsommationStore';
import { construireDiagnostic } from '../domain/diagnostic';
import AjustementScreen from '../components/AjustementScreen';

const ONGLETS = ['Ajustement', 'Journal', 'Imprévus', 'Économies', 'Historique'] as const;
type Onglet = (typeof ONGLETS)[number];

const ICONES: Record<string, NomIcone> = {
  charge: 'depense',
  entree: 'revenu',
  engagement: 'plan',
  besoin: 'calendrier',
  solde: 'valider',
  epargne: 'epargne',
  investissement: 'investissement',
  imprevu: 'imprevu',
};

function formatMontant(n: number): string {
  return `${Math.round(n).toLocaleString('fr-FR')} FCFA`;
}

function dateCourte(iso: string): string {
  try {
    return format(parseISO(iso), 'd MMM yyyy · HH:mm', { locale: fr });
  } catch {
    return iso;
  }
}

// ────────────────────────────────────────────────────────────
// Journal
// ────────────────────────────────────────────────────────────

export function JournalPanneau() {
  const store = useAppStore();
  const entrees = [...store.journal].sort((a, b) => (a.dateHeure < b.dateHeure ? 1 : -1));

  const exporter = () => {
    const lignes = [
      ['Date', 'Type', 'Libellé', 'Ancienne valeur', 'Nouvelle valeur', 'Commentaire'],
      ...entrees.map((e) => [
        e.dateHeure,
        e.typeObjet,
        e.libelle,
        typeof e.ancienneValeur === 'number' ? String(e.ancienneValeur) : e.ancienneValeur?JSON.stringify(e.ancienneValeur):'',
        typeof e.nouvelleValeur === 'number' ? String(e.nouvelleValeur) : e.nouvelleValeur?JSON.stringify(e.nouvelleValeur):'',
        e.commentaire || '',
      ]),
    ];
    const csv = lignes
      .map((ligne) => ligne.map((valeur) => `"${String(valeur).replace(/"/g, '""')}"`).join(';'))
      .join('\n');

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const lien = document.createElement('a');
      lien.href = url;
      lien.download = 'journal-f4.csv';
      lien.click();
      URL.revokeObjectURL(url);
    } else {
      Alert.alert('Export', 'L’export CSV est disponible dans la version navigateur.');
    }
  };

  return (
    <ScrollView contentContainerStyle={s.contenu} showsVerticalScrollIndicator={false}>
      <View style={s.entete}>
        <Text style={s.surtitre}>TRAÇABILITÉ</Text>
        <Text style={s.titre}>Journal des modifications</Text>
        <Text style={s.sousTitre}>
          Chaque changement de paramètre est conservé : ce qui a été modifié, quand, et par quelle
          valeur.
        </Text>
      </View>

      <TouchableOpacity onPress={exporter} style={s.boutonSecondaire}>
        <Text style={s.boutonSecondaireTexte}>Exporter en CSV</Text>
      </TouchableOpacity>

      {entrees.length === 0 ? (
        <View style={s.vide}>
          <Text style={s.videTitre}>Journal vide</Text>
          <Text style={s.videTexte}>
            Les modifications de charges, les transferts d'épargne et les ajustements de solde
            apparaîtront ici.
          </Text>
        </View>
      ) : (
        entrees.map((entree) => (
          <View key={entree.id} style={s.carte}>
            <View style={s.ligneEntete}>
              <Icone nom={ICONES[entree.typeObjet] || 'journal'} taille={15} couleur={Colors.inkMuted} />
              <Text style={s.carteTitre}>{entree.libelle}</Text>
              <Text style={s.carteDate}>{dateCourte(entree.dateHeure)}</Text>
            </View>
            {typeof entree.ancienneValeur === 'number' || typeof entree.nouvelleValeur === 'number' ? (
              <Text style={s.detail}>
                {typeof entree.ancienneValeur === 'number' ? formatMontant(entree.ancienneValeur) : '—'}
                {'  →  '}
                <Text style={{ fontWeight: Weight.strong }}>
                  {typeof entree.nouvelleValeur === 'number' ? formatMontant(entree.nouvelleValeur) : '—'}
                </Text>
              </Text>
            ) : null}
            {entree.nouvelleValeur?.type&&<Text style={s.detail}>{String(entree.nouvelleValeur.type).replace(/_/g,' ')}{entree.nouvelleValeur.montant?' · '+formatMontant(entree.nouvelleValeur.montant):''}{entree.nouvelleValeur.motif?' · '+entree.nouvelleValeur.motif:''}</Text>}
            {entree.commentaire ? <Text style={s.commentaire}>{entree.commentaire}</Text> : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

// ────────────────────────────────────────────────────────────
// Imprévus
// ────────────────────────────────────────────────────────────

export function ImprevusPanneau() {
  const store = useAppStore();
  const [libelle, setLibelle] = useState('');
  const [montant, setMontant] = useState('');
  const [ouvert, setOuvert] = useState(false);
  const [qualifier,setQualifier]=useState(false),[debutObservation,setDebutObservation]=useState(''),[finObservation,setFinObservation]=useState(''),[erreurObservation,setErreurObservation]=useState('');

  const resultats=useResultatsFinanciers(),[explorer,setExplorer]=useState(false),[paiement,setPaiement]=useState<string>();
  const ecartsMois=calculerEcartsPeriode(store,jourISO().slice(0,8)+'01',jourISO());
  const totalMois=ecartsMois.imprevusGlobaux,totalGlobal=resultats.imprevus.montant;

  const ajouter = () => {
    const valeur = parseFloat(montant.replace(/\s/g, '').replace(',', '.'));
    if (!valeur || valeur <= 0 || !libelle.trim()) return;
    store.addImprevu({
      date: format(new Date(), 'yyyy-MM-dd'),
      libelle: libelle.trim(),
      montant: valeur,
    });
    setLibelle('');
    setMontant('');
    setOuvert(false);
  };

  return (
    <ScrollView contentContainerStyle={s.contenu} showsVerticalScrollIndicator={false}>
      {explorer?<EspaceExplication initial="imprevus" onClose={()=>setExplorer(false)}/>:null}{paiement?<FichePaiement id={paiement} onClose={()=>setPaiement(undefined)}/>:null}
      <Action label="Explorer les imprévus constatés" onPress={()=>setExplorer(true)}/>
      <TouchableOpacity accessibilityRole="button" onPress={()=>setQualifier(!qualifier)} style={{minHeight:48,justifyContent:'center'}}><Text style={s.boutonSecondaireTexte}>Préciser la période d’historique complète ›</Text></TouchableOpacity>
      {qualifier&&<View style={s.carte}><Text style={s.detail}>Confirmez uniquement une période passée dont toutes les dépenses sont renseignées. Les hypothèses demandent au moins 28 jours et 4 imprévus ; elles restent indicatives.</Text><Champ label="Début observé (AAAA-MM-JJ)" value={debutObservation} onChange={setDebutObservation} date/><Champ label="Fin observée (AAAA-MM-JJ)" value={finObservation} onChange={setFinObservation} date/>{erreurObservation?<Message erreur texte={erreurObservation}/>:null}<Action label="Confirmer cette période complète" onPress={()=>{try{store.executerFinancier({id:'observation-'+Date.now(),type:'observer',debutISO:debutObservation,finISO:finObservation});setErreurObservation('');setQualifier(false);}catch(e){setErreurObservation((e as Error).message);}}}/></View>}
      <View style={s.entete}>
        <Text style={s.surtitre}>SUIVI DÉDIÉ</Text>
        <Text style={s.titre}>Imprévus</Text>
        <Text style={s.sousTitre}>
          Les dépenses hors plan et les dépassements constatés sont consolidés sans double compte. Les déclarations historiques ci-dessous ne débitent pas le solde : utilisez Saisir pour enregistrer un nouveau paiement.
        </Text>
      </View>

      <View style={s.duo}>
        <View style={s.duoItem}>
          <Text style={s.duoLabel}>CE MOIS</Text>
          <Text style={[s.duoValeur, { color: Colors.negative }]}>{formatMontant(totalMois)}</Text>
        </View>
        <View style={s.duoSep} />
        <View style={s.duoItem}>
          <Text style={s.duoLabel}>HISTORIQUE OBSERVÉ</Text>
          <Text style={s.duoValeur}>{formatMontant(totalGlobal)}</Text>
        </View>
      </View>

      {ouvert ? (
        <View style={s.carte}>
          <Text style={s.champLabel}>Description</Text>
          <TextInput
            value={libelle}
            onChangeText={setLibelle}
            placeholder="Ex : réparation moto"
            placeholderTextColor={Colors.gray400}
            style={s.champ}
          />
          <Text style={s.champLabel}>Montant (FCFA)</Text>
          <TextInput
            value={montant}
            onChangeText={setMontant}
            keyboardType="numeric"
            placeholder="15000"
            placeholderTextColor={Colors.gray400}
            style={s.champ}
          />
          <View style={s.actions}>
            <TouchableOpacity onPress={() => setOuvert(false)} style={s.lienBtn}>
              <Text style={s.lienTexte}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={ajouter} style={s.boutonPetit}>
              <Text style={s.boutonPetitTexte}>Enregistrer</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity onPress={() => setOuvert(true)} style={s.bouton}>
          <Text style={s.boutonTexte}>+ Déclarer un imprévu</Text>
        </TouchableOpacity>
      )}

      {store.imprevus.length === 0 ? (
        <View style={s.vide}>
          <Text style={s.videTitre}>Aucune déclaration historique</Text>
          <Text style={s.videTexte}>Les paiements et dépassements sont accessibles dans l’exploration ci-dessus.</Text>
        </View>
      ) : (
        [...store.imprevus]
          .sort((a, b) => (a.date < b.date ? 1 : -1))
          .map((imprevu) => (
            <View key={imprevu.id} style={s.carte}>
              <View style={s.ligneEntete}>
                <Text style={s.icone}>⚡</Text>
                <Text style={s.carteTitre}>{imprevu.libelle}</Text>
                <Text style={s.carteDate}>{dateCourte(imprevu.date)}</Text>
              </View>
              <Text style={s.detail}>{formatMontant(imprevu.montant)}</Text>
              <View style={s.actions}>
                {imprevu.converti ? (
                  <Text style={s.badge}>Converti en charge</Text>
                ) : (
                  <TouchableOpacity onPress={() => setPaiement(imprevu.id)} style={s.lienBtn}>
                    <Text style={s.lienTexte}>Prévoir à l’avenir</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => store.deleteImprevu(imprevu.id)} style={s.lienBtn}>
                  <Text style={[s.lienTexte, { color: Colors.negative }]}>Supprimer</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
      )}
    </ScrollView>
  );
}

// ────────────────────────────────────────────────────────────
// Économies réalisées + audit épargne / investissement
// ────────────────────────────────────────────────────────────

export function EconomiesPanneau() {
  const store = useAppStore();
  const [explorer,setExplorer]=useState(false);
  const [mois, setMois] = useState(1);

  const analyse = useMemo(() => {
    const fin = new Date();
    const debut = subMonths(fin, mois - 1);
    debut.setDate(1);
    debut.setHours(0, 0, 0, 0);

    const prevu = construireDiagnostic(
      {
        charges: store.charges, contexteBudget:store,referenceBudgetISO:jourISO(),
        entrees: store.entrees,
        engagements: store.engagements,
        besoins: store.besoins,
        investissements: store.investissements,
        epargnesRegulieres: store.epargnesRegulieres,
        soldeInitial: store.soldeActuel,
       programmes: store.programmes },
      debut,
      fin,
    );

    const bilan=construireBilan(store,jourISO(debut),jourISO(fin)),reel=bilan.reel;
    const parCategorie=new Map<string,{prevu:number;reel:number}>();
    for(const o of bilan.ecarts.observations){const valeur=parCategorie.get(o.categorie)||{prevu:0,reel:0};valeur.reel+=o.montant;parCategorie.set(o.categorie,valeur);}

    const epargnePure = store.epargne.transferts
      .filter((t) => t.type === 'epargne_pure' && t.sens === 'vers_epargne')
      .reduce((a, t) => a + t.montant, 0);
    const investi = store.epargne.transferts
      .filter((t) => t.type === 'investissement' && t.sens === 'vers_epargne')
      .reduce((a, t) => a + t.montant, 0);

    return {
      prevu:bilan.prevu,
      reel,
      ecart:bilan.prevu-reel,
      economies:bilan.economies,
      impayes:bilan.impayes,
      categories: Array.from(parCategorie.entries()).filter(([, v]) => v.reel > 0),
      epargnePure,
      investi,
    };
  }, [store.charges, store.entrees, store.engagements, store.besoins, store.investissements, store.epargnesRegulieres, store.soldeActuel, store.validations, store.epargne, mois, store.programmes,store.suiviFinancier,store.imprevus]);

  return (
    <ScrollView contentContainerStyle={s.contenu} showsVerticalScrollIndicator={false}>
      <View style={s.entete}>
        <Text style={s.surtitre}>COMPARAISON</Text>
        <Text style={s.titre}>Économies confirmées</Text>
        <Text style={s.sousTitre}>
          Les économies confirmées sont séparées des montants encore dus ou reportés.
        </Text>
      </View>

      <View style={s.filtres}>
        {[1, 3, 6].map((valeur) => (
          <TouchableOpacity
            key={valeur}
            onPress={() => setMois(valeur)}
            style={[s.filtre, mois === valeur && s.filtreActif]}
          >
            <Text style={[s.filtreTexte, mois === valeur && s.filtreTexteActif]}>
              {valeur === 1 ? 'Ce mois' : `${valeur} mois`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={[s.carte, { gap: 10 }]}>
        <View style={s.ligneMontants}>
          <View>
            <Text style={s.duoLabel}>PRÉVU</Text>
            <Text style={s.montantMoyen}>{formatMontant(analyse.prevu)}</Text>
          </View>
          <View>
            <Text style={s.duoLabel}>RÉEL</Text>
            <Text style={s.montantMoyen}>{formatMontant(analyse.reel)}</Text>
          </View>
          <View>
            <Text style={s.duoLabel}>ÉCART</Text>
            <Text
              style={[
                s.montantMoyen,
                { color: analyse.ecart >= 0 ? Colors.positive : Colors.negative },
              ]}
            >
              {analyse.ecart >= 0 ? '+' : '−'} {formatMontant(Math.abs(analyse.ecart))}
            </Text>
          </View>
        </View>
        <Text style={s.detail}>Économies confirmées : {formatMontant(analyse.economies)}</Text><Text style={s.detail}>Impayés : {formatMontant(analyse.impayes)}</Text>
        <Text style={s.commentaire}>
          {analyse.reel === 0
            ? 'Aucune dépense validée sur la période : validez vos dépenses dans le suivi pour voir l’écart.'
            : analyse.ecart >= 0
              ? 'Le réalisé est inférieur au prévu. Seuls les restes confirmés non dus constituent des économies.'
              : 'Vous avez dépassé votre prévision.'}
        </Text>
      </View>

      {explorer?<EspaceExplication initial="economies-reelles" periodeEcarts={{debutISO:jourISO(new Date(new Date().getFullYear(),new Date().getMonth()-mois+1,1)),finISO:jourISO()}} onClose={()=>setExplorer(false)}/>:null}
      <Action secondaire label="Expliquer les économies confirmées" onPress={()=>setExplorer(true)}/>
      <Text style={s.sectionTitre}>Détail par catégorie (réalisé)</Text>
      {analyse.categories.length === 0 ? (
        <View style={s.vide}>
          <Text style={s.videTexte}>Pas encore de dépense validée sur la période.</Text>
        </View>
      ) : (
        analyse.categories.map(([categorie, valeurs]) => (
          <View key={categorie} style={s.carte}>
            <View style={s.ligneEntete}>
              <Text style={s.carteTitre}>{categorie}</Text>
              <Text style={s.detail}>{formatMontant(valeurs.reel)}</Text>
            </View>
          </View>
        ))
      )}

      <Text style={s.sectionTitre}>Audit épargne / investissement</Text>
      <View style={s.carte}>
        <View style={s.ligneEntete}>
          <Text style={s.carteTitre}>🏦 Épargne pure</Text>
          <Text style={s.detail}>{formatMontant(analyse.epargnePure)}</Text>
        </View>
        <View style={s.ligneEntete}>
          <Text style={s.carteTitre}>📈 Investissements</Text>
          <Text style={s.detail}>{formatMontant(analyse.investi)}</Text>
        </View>
        <Text style={s.commentaire}>
          L'épargne préserve le capital ; l'investissement attend un retour. Les deux sont suivis
          séparément.
        </Text>
      </View>
    </ScrollView>
  );
}

// ────────────────────────────────────────────────────────────
// Historique des dépenses réalisées + PV/R
// ────────────────────────────────────────────────────────────

export function HistoriquePanneau() {
  const store = useAppStore();
  const [granularite, setGranularite] = useState<'jour' | 'semaine' | 'mois'>('semaine');

  const groupes = useMemo(() => {
    if (store.validations.length === 0) return [];

    const map = new Map<string, { label: string; debut: Date; fin: Date; reel: number }>();
    for (const validation of store.validations) {
      const date = parseISO(validation.date.slice(0, 10));
      let debut: Date;
      let fin: Date;
      let label: string;
      let cle: string;

      if (granularite === 'jour') {
        debut = date;
        fin = date;
        label = format(date, 'd MMMM yyyy', { locale: fr });
        cle = format(date, 'yyyy-MM-dd');
      } else if (granularite === 'semaine') {
        debut = startOfWeek(date, { weekStartsOn: 1 });
        fin = endOfWeek(date, { weekStartsOn: 1 });
        label = `Semaine du ${format(debut, 'd MMM', { locale: fr })}`;
        cle = format(debut, 'yyyy-MM-dd');
      } else {
        debut = startOfMonth(date);
        fin = endOfMonth(date);
        label = format(date, 'MMMM yyyy', { locale: fr });
        cle = format(date, 'yyyy-MM');
      }

      const groupe = map.get(cle) || { label, debut, fin, reel: 0 };
      groupe.reel += validation.montantReel;
      map.set(cle, groupe);
    }

    return Array.from(map.values())
      .sort((a, b) => b.debut.getTime() - a.debut.getTime())
      .map((groupe) => {
        const diagnostic = construireDiagnostic(
          {
            charges: store.charges, contexteBudget:store,referenceBudgetISO:jourISO(),
            entrees: store.entrees,
            engagements: store.engagements,
            besoins: store.besoins,
            investissements: store.investissements,
            epargnesRegulieres: store.epargnesRegulieres,
            soldeInitial: store.soldeActuel,
           programmes: store.programmes },
          groupe.debut,
          groupe.fin,
        );
        return { ...groupe, prevu: diagnostic.totalSorties, ecart: diagnostic.totalSorties - groupe.reel };
      });
  }, [
    store.validations,
    store.charges,
    store.entrees,
    store.engagements,
    store.besoins,
    store.investissements,
    store.epargnesRegulieres,
    store.soldeActuel,
    granularite,
   store.programmes]);

  return (
    <ScrollView contentContainerStyle={s.contenu} showsVerticalScrollIndicator={false}>
      <View style={s.entete}>
        <Text style={s.surtitre}>HISTORIQUE</Text>
        <Text style={s.titre}>Dépenses réalisées</Text>
        <Text style={s.sousTitre}>
          Ce qui a réellement été dépensé, groupé par période, comparé à ce qui était prévu.
        </Text>
      </View>

      <View style={s.filtres}>
        {(['jour', 'semaine', 'mois'] as const).map((valeur) => (
          <TouchableOpacity
            key={valeur}
            onPress={() => setGranularite(valeur)}
            style={[s.filtre, granularite === valeur && s.filtreActif]}
          >
            <Text style={[s.filtreTexte, granularite === valeur && s.filtreTexteActif]}>
              {valeur === 'jour' ? 'Jour' : valeur === 'semaine' ? 'Semaine' : 'Mois'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {groupes.length === 0 ? (
        <View style={s.vide}>
          <Text style={s.videTitre}>Aucune dépense validée</Text>
          <Text style={s.videTexte}>
            Valide tes dépenses dans l'onglet + : elles apparaîtront ici, avec l'écart par rapport au prévu.
          </Text>
        </View>
      ) : (
        groupes.map((groupe) => (
          <View key={groupe.label} style={s.carte}>
            <View style={s.ligneEntete}>
              <Text style={s.carteTitre}>{groupe.label}</Text>
              <Text style={[s.detail, { fontWeight: Weight.heavy, color: Colors.ink }]}>
                {formatMontant(groupe.reel)}
              </Text>
            </View>
            <View style={s.ligneEntete}>
              <Text style={s.detail}>Prévu : {formatMontant(groupe.prevu)}</Text>
              <Text
                style={[
                  s.detail,
                  { fontWeight: Weight.heavy, color: groupe.ecart >= 0 ? Colors.positive : Colors.negative },
                ]}
              >
                Écart : {groupe.ecart >= 0 ? '+' : '−'} {formatMontant(Math.abs(groupe.ecart))}
              </Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

// ────────────────────────────────────────────────────────────
// Écran hôte
// ────────────────────────────────────────────────────────────

export default function PilotageScreen() {
  const [onglet, setOnglet] = useState<Onglet>('Ajustement');

  return (
    <View style={s.racine}>
      <View style={s.barre}>
        <Text style={s.barreTitre}>Rapports</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.onglets}>
          {ONGLETS.map((item) => (
            <TouchableOpacity
              key={item}
              onPress={() => setOnglet(item)}
              style={[s.onglet, onglet === item && s.ongletActif]}
            >
              <Text style={[s.ongletTexte, onglet === item && s.ongletTexteActif]}>{item}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={{paddingHorizontal:16,paddingVertical:8}}><HistoriqueAjustements/></View>
      {onglet === 'Ajustement' ? <AjustementScreen integre onRetour={() => setOnglet('Journal')} /> : null}
      {onglet === 'Journal' ? <JournalPanneau /> : null}
      {onglet === 'Imprévus' ? <ImprevusPanneau /> : null}
      {onglet === 'Économies' ? <EconomiesPanneau /> : null}
      {onglet === 'Historique' ? <HistoriquePanneau /> : null}
    </View>
  );
}

const s = StyleSheet.create({
  racine: { flex: 1, backgroundColor: Colors.canvas },
  barre: { backgroundColor: Colors.card, borderBottomWidth: 1, borderBottomColor: Colors.hairline, paddingTop: Spacing.sm },
  barreTitre: {
    fontSize: Typography.title,
    fontWeight: Weight.heavy,
    color: Colors.ink,
    paddingHorizontal: Spacing.lg,
    letterSpacing: -0.4,
  },
  onglets: { flexDirection: 'row', gap: 6, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  onglet: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.gray100,
  },
  ongletActif: { backgroundColor: Colors.darkSoft },
  ongletTexte: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.inkSoft },
  ongletTexteActif: { color: Colors.white },

  contenu: { padding: Spacing.lg, paddingBottom: 40, gap: Spacing.md },
  entete: { gap: 6 },
  surtitre: { fontSize: 12, letterSpacing: 1.6, fontWeight: Weight.heavy, color: Colors.accent },
  titre: { fontSize: 24, fontWeight: Weight.heavy, color: Colors.ink, letterSpacing: -0.6 },
  sousTitre: { fontSize: Typography.sm, color: Colors.inkSoft, lineHeight: 19 },

  carte: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    gap: 6,
    ...Shadow.card,
  },
  carteTitre: { flex: 1, fontSize: Typography.base, fontWeight: Weight.strong, color: Colors.ink },
  carteDate: { fontSize: 12, color: Colors.inkMuted },
  ligneEntete: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  icone: { fontSize: 15 },
  detail: { fontSize: Typography.sm, color: Colors.inkSoft },
  commentaire: { fontSize: Typography.xs, color: Colors.inkMuted, lineHeight: 18 },

  vide: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.gray300,
    borderRadius: Radius.lg,
    gap: 4,
  },
  videTitre: { fontSize: Typography.base, fontWeight: Weight.strong, color: Colors.inkSoft },
  videTexte: { fontSize: Typography.sm, color: Colors.inkMuted, textAlign: 'center' },

  duo: {
    flexDirection: 'row',
    backgroundColor: Colors.dark,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  duoItem: { flex: 1, alignItems: 'center', gap: 3 },
  duoLabel: { fontSize: 12, letterSpacing: 1, fontWeight: Weight.heavy, color: 'rgba(255,255,255,0.55)' },
  duoValeur: { fontSize: Typography.lg, fontWeight: Weight.heavy, color: Colors.white },
  duoSep: { width: 1, height: 26, backgroundColor: 'rgba(255,255,255,0.14)' },

  ligneMontants: { flexDirection: 'row', justifyContent: 'space-between' },
  montantMoyen: { fontSize: Typography.base, fontWeight: Weight.heavy, color: Colors.ink },

  bouton: {
    backgroundColor: Colors.darkSoft,
    borderRadius: Radius.lg,
    paddingVertical: 15,
    alignItems: 'center',
    ...Shadow.raised,
  },
  boutonTexte: { color: Colors.white, fontSize: Typography.base, fontWeight: Weight.strong },
  boutonSecondaire: {
    borderRadius: Radius.lg,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.hairline,
    backgroundColor: Colors.card,
  },
  boutonSecondaireTexte: { color: Colors.inkSoft, fontSize: Typography.sm, fontWeight: Weight.strong },
  boutonPetit: {
    backgroundColor: Colors.darkSoft,
    borderRadius: Radius.md,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  boutonPetitTexte: { color: Colors.white, fontSize: Typography.sm, fontWeight: Weight.strong },

  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  lienBtn: { paddingVertical: 6 },
  lienTexte: { fontSize: Typography.sm, color: Colors.accent, fontWeight: Weight.strong },
  badge: { fontSize: 12, color: Colors.positive, fontWeight: Weight.strong },

  champ: {
    borderWidth: 1.5,
    borderColor: Colors.hairline,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    fontSize: Typography.base,
    color: Colors.ink,
    backgroundColor: Colors.card,
    marginBottom: 6,
  },
  champLabel: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.inkSoft },

  filtres: { flexDirection: 'row', gap: 6 },
  filtre: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  filtreActif: { backgroundColor: Colors.darkSoft, borderColor: Colors.ink },
  filtreTexte: { fontSize: Typography.sm, fontWeight: Weight.strong, color: Colors.inkSoft },
  filtreTexteActif: { color: Colors.white },

  sectionTitre: { fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.inkSoft, letterSpacing: 0.3 },
});
