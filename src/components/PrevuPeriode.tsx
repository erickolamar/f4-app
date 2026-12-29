import {montantLisible} from '../domain/montants';
import {mentionCoffre} from '../domain/coffrePlan';
import FicheBudget from './FicheBudget';
import {periodesBudgets,type ReferenceBudget} from '../domain/budgetsFinanciers';
import {configurationChargePourDate} from '../domain/versionsCharges';
import {jourISO} from '../programmes/finance';
import {useJourCourant} from '../hooks/useResultatsFinanciers';
import {IconeCategorie} from './Icone';
import {TouchableDepense} from './ActionsDepense';
import {expenseList,ExpenseSurface} from '../shared/ExpenseList';
import DateProgramme from '../programmes/DateProgramme';
import EspaceExplication from './EspaceExplication';
import type {CibleAjustement} from '../domain/exploration';
import FichePaiement from './FichePaiement';
import {donneesDiagnostic} from '../domain/resultats';
import RapportPeriode from './RapportPeriode';
import BilanEcheances from './BilanEcheances';
import {enumererEcheances,type EcheanceResultat} from '../domain/echeances';
import useValidationFinanciere from './useValidationFinanciere';
import {useProgrammesNavigation} from '../programmes/navigation';
import type {SourceProgramme} from '../programmes/types';
import Modal from '../jyo/FinancialModal';
import FeuilleSuivi from './FeuilleSuivi';
import {LienFiche} from './NavigationFiche';
import {Action} from '../programmes/ui';
import {AccesListe} from './ListeDepenses';
/**
 * Planning des dépenses prévues : filtre jour / semaine / mois / période libre,
 * lignes groupées par libellé, paramétrage en filigrane, et fenêtre d'action
 * (payer ou ajuster) au clic.
 */
import MontantAnime from './MontantAnime';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, useWindowDimensions } from 'react-native';

import { Colors, Radius, Shadow, Spacing, Typography, Weight } from '../constants/theme';
import { depensesPrevues, bornesPeriode, type PeriodeVue, type PrevuItem } from '../domain/periode';
import { descriptionParametrage } from '../domain/charges';
import { garderVuePlan, lireVuePlan } from '../hooks/vuePlan';
import { formaterDate } from '../domain/diagnostic';
import { formatMontant } from '../utils/finance';
import { useAppStore } from '../store/useAppStore';
import { estGrandEcran, useBreakpoint } from '../hooks/useBreakpoint';
import FicheInfo from './FicheInfo';
import StudioAjustement from './StudioAjustement';
import type { PeriodePlan } from './PlanHeader';

const VUES: { cle: PeriodeVue; label: string }[] = [
  { cle: 'jour', label: "Aujourd'hui" },
  { cle: 'semaine', label: 'Semaine' },
  { cle: 'mois', label: 'Mois' },
];

export default function PrevuPeriode({
  vue: vueControlee,
  onVueChange,
  compact = false,
  rapportRequest = 0,
  onPeriodeChange,
  envelopper,
  surligne,
}: {
  vue?: PeriodeVue;
  onVueChange?: (vue: PeriodeVue) => void;
  compact?: boolean;
  rapportRequest?: number;
  onPeriodeChange?: (periode: PeriodePlan | null) => void;
  /** Le Plan range « Réglé » avec le reste du détail, sous la dernière dépense. */
  envelopper?: (regle: React.ReactNode) => React.ReactNode;
  /** La ligne qui vient d'être ajoutée. */
  surligne?: string;
} = {}) {
  const store = useAppStore();
  const jourCourant=useJourCourant();
  const [budgetOuvert,setBudgetOuvert]=useState<ReferenceBudget>();
  const {proposer,confirmation}=useValidationFinanciere(true,undefined,undefined,{pulse:true});
  const navProgrammes=useProgrammesNavigation();
  const grand = estGrandEcran(useBreakpoint());
  const largeur=useWindowDimensions().width,cartes=compact&&largeur<=480;
  const [vueInterne, setVueInterne] = useState<PeriodeVue>('jour');
  const vue = vueControlee ?? vueInterne;
  const setVue = (valeur: PeriodeVue) => {
    setVueInterne(valeur);
    onVueChange?.(valeur);
  };
  const [ajusterCible,setAjusterCible]=useState<CibleAjustement>();
  const [fichePoste,setFichePoste]=useState<{cible:CibleAjustement;groupe:any}>();
  const [paiementAModifier,setPaiementAModifier]=useState<string>();
  const [tout, setTout] = useState(false),[plusActions,setPlusActions]=useState(false),[datesVisibles,setDatesVisibles]=useState(false);
  const [rapportOuvert, setRapportOuvert] = useState(false);
  const [compositionGroupe,setCompositionGroupe]=useState<EcheanceResultat[]|null>(null);
  useEffect(() => { if (rapportRequest > 0) setRapportOuvert(true); }, [rapportRequest]);
  const [groupeActif, setGroupeActif] = useState<{
    libelle: string;
    total: number;
    chargeId?: string;
    source?: SourceProgramme;
    items: { dateISO: string; montant: number }[];
  } | null>(null);
  const [studioCharge, setStudioCharge] = useState<string | undefined>(undefined);
  const [selectionDates, setSelectionDates] = useState<string[]>([]);
  const [echeanceActive, setEcheanceActive] = useState<{ dateISO: string; montant: number } | null>(null);
  const [regleOuvert, setRegleOuvert] = useState(false);
  const [decalageOuvert, setDecalageOuvert] = useState(false);

  // Échéances réglées sur la période affichée (section repliée par défaut).
  const coffreDe=(id:string)=>store.validations.find(v=>v.id===id)?.coffre?.nom;
  const regles = useMemo(() => {
    const bornes = bornesPeriode(vue, new Date());
    const debutISO = `${bornes.debut.getFullYear()}-${String(bornes.debut.getMonth() + 1).padStart(2, '0')}-${String(bornes.debut.getDate()).padStart(2, '0')}`;
    const finISO = `${bornes.fin.getFullYear()}-${String(bornes.fin.getMonth() + 1).padStart(2, '0')}-${String(bornes.fin.getDate()).padStart(2, '0')}`;
    return store.reglements.filter((reglement) => reglement.dateISO >= debutISO && reglement.dateISO <= finISO);
  }, [store.reglements, vue,jourCourant]);
  const [rapportAjustement, setRapportAjustement] = useState<{
    libelle: string;
    montantAvant: number;
    montantApres: number;
    soldeMinAvant: number;
    soldeMinApres: number;
    manqueAvant: number;
    manqueApres: number;
  } | null>(null);
  // Le Plan (vue réduite) rouvre aussi la période choisie.
  const [liberte, setLiberte] = useState(()=>!!compact&&lireVuePlan().libre);
  const [du, setDu] = useState(()=>compact?lireVuePlan().du:'');
  const [au, setAu] = useState(()=>compact?lireVuePlan().au:'');
  useEffect(()=>{if(compact)garderVuePlan({libre:liberte,du,au});},[compact,liberte,du,au]);

  const prevu = useMemo(() => {
    const bornes=bornesPeriode(vue,new Date());
    const iso=(d:Date)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    const projection=donneesDiagnostic(store,liberte&&du?du:iso(bornes.debut),liberte&&au?au:iso(bornes.fin));
    if (liberte && du && au) {
      const debut = new Date(du);
      const fin = new Date(au);
      if (!Number.isNaN(debut.getTime()) && !Number.isNaN(fin.getTime()) && fin >= debut) {
        const jours = Math.round((fin.getTime() - debut.getTime()) / 86400000) + 1;
        // On s'appuie sur la vue « jour » jour par jour pour une période libre.
        const items: PrevuItem[] = [];
        for (let index = 0; index < jours; index += 1) {
          const jour = new Date(debut);
          jour.setDate(debut.getDate() + index);
          const jourPrevu = store.previsionsMini?.('jour',jour)??depensesPrevues(projection.charges, projection.engagements, projection.besoins, 'jour', jour, store.programmes);
          items.push(...jourPrevu.items);
        }
        return { total: items.reduce((somme, item) => somme + item.montant, 0), items };
      }
    }
    return store.previsionsMini?.(vue,new Date())??depensesPrevues(projection.charges, projection.engagements, projection.besoins, vue, new Date(), store.programmes);
  }, [vue, liberte, du, au, store.charges, store.engagements, store.besoins, store.programmes,store.validations,store.reglements,store.suiviFinancier,jourCourant]);

  useEffect(() => {
    const debut = new Date(du), fin = new Date(au);
    const valide = liberte && du && au && !Number.isNaN(debut.getTime()) && !Number.isNaN(fin.getTime()) && fin >= debut;
    onPeriodeChange?.(valide ? { debut, fin, total: prevu.items.filter(i=>i.dateISO>=jourCourant).reduce((n,i)=>n+i.montant,0) } : null);
  }, [liberte, du, au, prevu, jourCourant, onPeriodeChange]);

  const groupes = useMemo(() => {
    const table = new Map<
      string,
      {
        budget?:ReferenceBudget;
        libelle: string;
        total: number;
        chargeId?: string;
    source?: SourceProgramme;
        occurrences: number;
        dateISO: string;
        items: { dateISO: string; montant: number }[];
      }
    >();
    const bornes=bornesPeriode(vue,new Date());
    const debut=liberte&&du?du:jourISO(bornes.debut),fin=liberte&&au?au:jourISO(bornes.fin);
    const es=store.echeancesMini||enumererEcheances(store,debut,fin,jourCourant);
    const items:PrevuItem[]=store.contexteMini?prevu.items:[...prevu.items.filter(i=>i.type==='programme'),...es.filter(e=>!e.budget&&!e.dateInactive&&e.reste>0&&['charge','engagement','besoin'].includes(e.source.type)).map(e=>({dateISO:e.dateISO,libelle:e.libelle,montant:e.reste,type:e.source.type as 'charge'|'engagement'|'besoin',...(e.source.type==='charge'?{chargeId:e.source.id}:{sourceId:e.source.id})}))];
    for (const item of items) {
      if(item.dateISO<jourCourant||item.dateISO<debut||item.dateISO>fin||item.montant<=0)continue;
      if(!store.contexteMini&&item.chargeId&&configurationChargePourDate(store,item.chargeId,item.dateISO)?.budget)continue;
      // Identité du groupe : la charge, jamais le libellé. Deux dépenses de même
      // nom restent deux lignes distinctes.
      const cle = item.chargeId ?? item.sourceId ?? `libre:${item.libelle.toLowerCase()}`;
      const groupe = table.get(cle) ?? {
        libelle: item.libelle,
        total: 0,
        chargeId: item.chargeId,
        source: item.type==='programme'?undefined:{type:item.type,id:item.chargeId||item.sourceId||'',dateISO:item.dateISO},
        occurrences: 0,
        dateISO: item.dateISO,
        items: [] as {dateISO:string;montant:number}[],
      };
      groupe.total += item.montant;
      groupe.occurrences += 1;
      groupe.items.push({ dateISO: item.dateISO, montant: item.montant });
      if (!groupe.chargeId) groupe.chargeId = item.chargeId;
      table.set(cle, groupe);
    }
    if(!store.contexteMini){const bornes=bornesPeriode(vue,new Date()),debut=liberte&&du&&au?du:jourISO(bornes.debut),fin=liberte&&du&&au?au:jourISO(bornes.fin);for(const {configuration:c,etat:e,cloture} of periodesBudgets(store,debut,fin,jourISO())){if(e.finISO<jourCourant||e.termine&&cloture&&!e.clotureARevoir)continue;const budget:ReferenceBudget={chargeId:c.id,debutISO:e.debutISO,finISO:e.finISO,reserve:false};table.set('budget|'+c.id+'|'+e.debutISO,{budget,libelle:c.libelle,total:e.termine?e.depense:e.solde,chargeId:c.id,source:{type:'charge',id:c.id,dateISO:e.debutISO},occurrences:1,dateISO:e.finISO,items:e.occurrences.map(o=>({dateISO:o.dateISO,montant:o.montant}))});}}
    return [...table.values()].sort((a, b) => b.total - a.total);
  }, [prevu,store,vue,liberte,du,au,jourCourant]);

  // Le Plan du téléphone montre tout : le détail se masque sous la dernière ligne.
  const affiches = tout || cartes ? groupes : groupes.slice(0, 5);

  const parametrage = (chargeId?: string) => {
    if (!chargeId) return null;
    const charge = store.charges.find((item) => item.id === chargeId);
    return charge ? descriptionParametrage(charge) : null;
  };

  const payerGroupe = () => {
    if (!groupeActif) return;
    if(store.ouvrirOperationMini){store.ouvrirOperationMini(groupeActif.chargeId||groupeActif.source?.id,groupeActif.items.find(i=>selectionDates.includes(i.dateISO))?.dateISO||groupeActif.items[0]?.dateISO);setGroupeActif(null);return;}
    const aujourdhui = new Date();
    const dateISO = `${aujourdhui.getFullYear()}-${String(aujourdhui.getMonth() + 1).padStart(2, '0')}-${String(aujourdhui.getDate()).padStart(2, '0')}`;

    const retenues = groupeActif.items.filter((item) => selectionDates.includes(item.dateISO));
    const aPayer = retenues.length > 0 ? retenues : groupeActif.items;
    const total = aPayer.reduce((somme, item) => somme + item.montant, 0);

    const nonce='groupe-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
    proposer(aPayer.map((item,index)=>({id:nonce+'-'+index,type:'payer' as const,dateISO,libelle:groupeActif.libelle,montant:item.montant,source:groupeActif.source?{...groupeActif.source,dateISO:item.dateISO}:undefined})),()=>{setSelectionDates([]);setGroupeActif(null);});

    setSelectionDates([]);
    setGroupeActif(null);
  };

  const totalRegle = regles.reduce((somme, item) => somme + item.montant, 0);
  const blocRegle = regles.length > 0 || envelopper ? (
        <View style={[{ gap: 4 }, !!envelopper && s.regleCadre]}>
          <TouchableOpacity accessibilityRole="button" style={[s.regleEntete, !!envelopper && { minHeight: 46, borderTopWidth: 0, marginTop: 0, paddingTop: 0 }]} onPress={() => setRegleOuvert(!regleOuvert)}>
            {envelopper ? <>
              <Text style={{ fontSize: 14, color: Colors.inkSoft }}>Réglé · {regles.length}</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.white }}>{montantLisible(totalRegle)}  {regleOuvert ? '▾' : '›'}</Text>
            </> : <>
            <Text style={s.regleTitre}>
              Réglé ({regles.length}) · {formatMontant(regles.reduce((somme, item) => somme + item.montant, 0))}
            </Text>
            <Text style={s.regleChevron}>{regleOuvert ? '▾' : '▸'}</Text>
            </>}
          </TouchableOpacity>

          {regleOuvert
            ? regles.map((reglement) => (
                <View key={reglement.id} style={s.ligneRegle}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={s.regleLibelle} numberOfLines={1}>
                      {reglement.libelle}
                    </Text>
                    <Text style={s.regleSous}>
                      échéance {formaterDate(reglement.dateISO)} · payé le{' '}
                      {formaterDate(reglement.regleLe.slice(0, 10))}{coffreDe(reglement.id)?' · coffre « '+coffreDe(reglement.id)+' »':''}
                    </Text>
                  </View>
                  <Text style={s.regleMontant}>{formatMontant(reglement.montant)}</Text>
                  {!coffreDe(reglement.id)&&store.validations.some(v=>!v.annulePar&&!v.annulationDe&&(v.id===reglement.id||reglement.id.startsWith(v.id+'-avance-')))?<TouchableOpacity accessibilityRole="button" accessibilityLabel={'Modifier le paiement '+reglement.libelle} style={{minHeight:48,paddingHorizontal:8,justifyContent:'center'}} onPress={()=>setPaiementAModifier(store.validations.find(v=>!v.annulePar&&!v.annulationDe&&(v.id===reglement.id||reglement.id.startsWith(v.id+'-avance-')))?.id)}><Text style={{fontSize:14,color:Colors.accent}}>Modifier</Text></TouchableOpacity>:null}
                  {coffreDe(reglement.id)?null:<TouchableOpacity onPress={()=>{if(store.ouvrirOperationMini){store.ouvrirOperationMini(reglement.chargeId,reglement.dateISO);return;}const p=store.programmes.items.find(p=>p.source&&(p.source.id===reglement.chargeId||p.source.type+':'+p.source.id===reglement.chargeId)&&p.source.dateISO===reglement.dateISO);if(p)navProgrammes.ouvrir(p.id);else store.annulerReglement(reglement.id);}}>
                    <Text style={s.regleAnnuler}>{store.contexteMini?'Détails':store.programmes.items.some(p=>p.source&&(p.source.id===reglement.chargeId||p.source.type+':'+p.source.id===reglement.chargeId))?'◈ Mini-F4':'Annuler'}</Text>
                  </TouchableOpacity>}
                </View>
              ))
            : null}
        </View>
      ) : null;

  return (
    <View nativeID={compact?"f4-plan-region":undefined} style={[s.zone, compact && s.zoneCompact,cartes&&{flexGrow:0}]}>
      {confirmation}
      <View style={compact ? s.filtresCompacts : s.bloc}>
      {!compact && <View style={s.entete}>
        <Text style={s.titre}>Prévu</Text>
        <Text style={[s.total, { color: prevu.total > 0 ? Colors.ink : Colors.inkMuted }]}>
          {formatMontant(prevu.total)}
        </Text>
      </View>}

      <View nativeID="f4-period-filters" style={[s.pastilles,cartes&&{gap:2,justifyContent:'space-between'}]}>
        {VUES.map((option) => (
          <TouchableOpacity
            key={option.cle}
            accessibilityRole="button"
            onPress={() => {
              setVue(option.cle);
              setLiberte(false);
              setTout(false);
            }}
            style={[s.pastille,cartes&&s.filtreFin,!liberte&&vue===option.cle&&(cartes?s.filtreFinActif:s.pastilleActive)]}
          >
            <Text style={[s.pastilleTexte,cartes&&s.filtreFinTexte,!liberte&&vue===option.cle&&(cartes?{color:Colors.accent}:s.pastilleTexteActif)]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity accessibilityRole="button"
          onPress={() => setLiberte(!liberte)}
          style={[s.pastille,cartes&&s.filtreFin,liberte&&(cartes?s.filtreFinActif:s.pastilleActive)]}
        >
          <Text style={[s.pastilleTexte,cartes&&s.filtreFinTexte,liberte&&(cartes?{color:Colors.accent}:s.pastilleTexteActif)]}>Période</Text>
        </TouchableOpacity>
      </View>

      {liberte ? (
        <View style={s.liberte}>
          <View style={{flex:1,minWidth:130}}><DateProgramme label="Début de la période du plan" value={du} onChange={setDu}/></View>
          <View style={{flex:1,minWidth:130}}><DateProgramme label="Fin de la période du plan" value={au} onChange={setAu} minISO={du}/></View>{du&&au&&au<du?<Text accessibilityRole="alert" style={{color:Colors.negative}}>La fin doit suivre le début.</Text>:null}
        </View>
      ) : null}
      </View>

      {budgetOuvert?<FicheBudget chargeId={budgetOuvert.chargeId} periode={budgetOuvert} onClose={()=>setBudgetOuvert(undefined)}/>:null}
      <View nativeID={compact ? 'f4-plan-list' : undefined} style={[s.liste,compact&&s.listeCompact,cartes&&{borderWidth:0,borderRadius:0,overflow:'visible',paddingBottom:0,flexGrow:0}]}>
      {affiches.length === 0 ? (
        <View style={[s.videBloc, compact && s.videCompact]}>
          {!compact && <View style={s.videCercle}>
            <Text style={s.videGlyphe}>—</Text>
          </View>}
          <Text style={s.videTitre}>Aucune autre dépense</Text>
          <Text style={s.videSous}>Ajoutez une dépense avec la saisie ci-dessous.</Text>
        </View>
      ) : (
        <View style={{ gap: cartes ? 6 : 4 }}>
          {affiches.map((groupe) => {
            const filigrane = parametrage(groupe.chargeId);
            const uniforme=groupe.items.every(i=>Math.abs(i.montant-groupe.items[0].montant)<.005);
            const cfg=store.charges.find(c=>c.id===groupe.chargeId);
            const rythmes:Record<string,string>={'Tous les jours':'par jour','Mensuel':'par mois','Annuel':'par an','Hebdomadaire':'par semaine'};
            const unite=cfg&&rythmes[cfg.periode],baseIdentique=cfg&&groupe.items.every(i=>Math.abs(i.montant-cfg.montant)<.005);
            const filigraneCarte=cfg?.periode==='Ponctuel'?null:cfg?.echelonne?'Paiement échelonné':cfg?(uniforme&&baseIdentique&&unite?formatMontant(cfg.montant)+' '+unite:!uniforme?'Selon le planning':cfg.periode):null;
            const coffre=!store.contexteMini&&(groupe.source?.type==='besoin'||groupe.source?.type==='engagement')?mentionCoffre(store.comptabilite,groupe.source.type,groupe.source.id,groupe.total):undefined;
            const sousTitreBase=groupe.budget?(groupe.budget.finISO<jourISO()?'Bilan à vérifier':'Solde de l’enveloppe'):cartes?filigraneCarte||(groupe.occurrences>1?'Selon le planning':'Ponctuel'):filigrane;
            const sousTitre=coffre&&sousTitreBase==='Ponctuel'?coffre:[sousTitreBase,coffre].filter(Boolean).join(' · ');
            return (
              <TouchableDepense cible={groupe.chargeId?.startsWith('@programme:')?undefined:groupe.source?{...groupe.source,dateISO:groupe.items.length===1?groupe.items[0].dateISO:undefined}:groupe.chargeId?{type:'charge',id:groupe.chargeId}:undefined}
                key={groupe.budget?'budget|'+groupe.chargeId+'|'+groupe.budget.debutISO:groupe.chargeId ?? groupe.libelle}
                testID={cartes?"f4-expense-card":undefined}
                style={[s.ligne,compact&&s.ligneCompact,cartes&&expenseList.card,cartes&&s.carteFine,!!surligne&&groupe.libelle.toLocaleLowerCase()===surligne.toLocaleLowerCase()&&s.neuf]}
                activeOpacity={0.8}                onPress={() => {
                  if(groupe.budget){setBudgetOuvert(groupe.budget);return;}if(groupe.chargeId?.startsWith('@programme:')){navProgrammes.ouvrir(groupe.chargeId.slice(11));return;}
                  setPlusActions(false);setDatesVisibles(false);
                  setGroupeActif({
                    libelle: groupe.libelle,
                    total: groupe.total,
                    chargeId: groupe.chargeId,
                    source: groupe.source,
                    items: groupe.items,
                  });}
                }
              >
                {cartes?<ExpenseSurface/>:null}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={[s.libelleRow,cartes&&{flexWrap:'wrap'}]}>
                    <Text testID="f4-plan-body" style={[s.libelle,cartes&&expenseList.title,cartes&&s.titreFin]} numberOfLines={cartes?2:1}>
                      {groupe.libelle}
                    </Text>
                    {groupe.budget||groupe.occurrences > 1 ? (
                      <View style={[s.badge,cartes&&expenseList.badge]}>
                        <Text style={[s.badgeTexte,cartes&&expenseList.badgeText]}>{groupe.budget?'Budget':uniforme?'×'+groupe.occurrences:groupe.occurrences+' dates'}</Text>
                      </View>
                    ) : null}
                  </View>
                  {sousTitre ? (
                    <Text testID={cartes?"f4-plan-secondary":"f4-plan-body"} style={[s.filigrane,cartes&&expenseList.meta,cartes&&{fontStyle:'normal',fontSize:12,lineHeight:16,marginTop:0}]} numberOfLines={cartes?1:2}>
                      {sousTitre}
                    </Text>
                  ) : null}
                </View>

                <View style={[s.montantColonne,cartes&&{maxWidth:'54%',flexShrink:1}]}>
                  <MontantAnime valeur={groupe.total} identite={(store.contexteMini?.id||'personnel')+groupe.libelle} testID={cartes?"f4-plan-amount":"f4-plan-body"} format={cartes?montantLisible:undefined} style={[s.montant,cartes&&expenseList.amount,cartes&&s.montantFin,groupe.budget&&groupe.total<0&&{color:Colors.negative}]}/>
                  <Text style={[s.dateApercu,cartes&&{fontSize:12,lineHeight:16}]}>{cartes?new Date(groupe.dateISO+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'}):formaterDate(groupe.dateISO)}</Text>
                </View>
                {cartes?null:<Text style={s.chevron}>›</Text>}
              </TouchableDepense>
            );
          })}
        </View>
      )}

      {groupes.length > 5 && !cartes ? (
        <TouchableOpacity onPress={() => setTout(!tout)}>
          <Text style={s.lien}>{tout ? 'Réduire' : `Voir les ${groupes.length} lignes`}</Text>
        </TouchableOpacity>
      ) : null}

      {store.ecartsNonJustifies.length > 0 ? (
        <View style={s.ecartsZone}>
          <Text style={s.regleTitre}>
            Écarts non justifiés ({store.ecartsNonJustifies.length}) ·{' '}
            {formatMontant(store.ecartsNonJustifies.reduce((somme, item) => somme + item.montant, 0))}
          </Text>
          {store.ecartsNonJustifies.slice(-4).reverse().map((ecart) => (
            <View key={ecart.id} style={s.ligneRegle}>
              <Text style={s.regleSous}>
                {formaterDate(ecart.dateHeure.slice(0, 10))} · {ecart.sens === 'entree' ? 'entrée' : 'sortie'}
              </Text>
              <Text style={[s.regleMontant, { color: Colors.caution }]}>
                {formatMontant(ecart.montant)}
              </Text>
            </View>
          ))}
          <Text style={s.regleSous}>À justifier lors d'un prochain rapprochement.</Text>
        </View>
      ) : null}

      {!compact && <TouchableOpacity style={s.rapportBtn} onPress={() => setRapportOuvert(true)}>
        <Text style={s.rapportBtnTexte}>Voir le rapport de la période</Text>
      </TouchableOpacity>}

      {envelopper?envelopper(blocRegle):blocRegle}

      </View>
      {paiementAModifier?<FichePaiement id={paiementAModifier} onClose={()=>setPaiementAModifier(undefined)}/>:null}
      <RapportPeriode key={vue+du+au} visible={rapportOuvert} onClose={()=>setRapportOuvert(false)} vueInitiale={vue} periodeInitiale={liberte&&du&&au?{du,au}:undefined}/>
      {ajusterCible?<EspaceExplication mode="ajuster" cible={ajusterCible} onClose={()=>setAjusterCible(undefined)}/>:null}
      <BilanEcheances initialCle={compositionGroupe?.length===1?compositionGroupe[0].cle:undefined} visible={!!compositionGroupe} onClose={()=>setCompositionGroupe(null)} echeances={compositionGroupe?enumererEcheances(store,compositionGroupe[0]?.dateInitialeISO||'',compositionGroupe[compositionGroupe.length-1]?.dateInitialeISO||'').filter(e=>compositionGroupe.some(x=>x.cle===e.cle)):[]}/>

      {groupeActif?<FeuilleSuivi titre={groupeActif.libelle} detail={groupeActif.items.length===1?formaterDate(groupeActif.items[0].dateISO):groupeActif.items.length+' échéances sur cette période'} testID="f4-fiche-depense" part={.92} onClose={() => setGroupeActif(null)}>
            <Text style={s.feuilleMontant}>{formatMontant(groupeActif.total)}</Text>
            {(()=>{const id=groupeActif.source?.id||groupeActif.chargeId,dates=groupeActif.items.map(i=>i.dateISO).sort(),e=id&&dates.length?enumererEcheances(store,dates[0],dates[dates.length-1]).filter(x=>x.source.id===id&&dates.includes(x.dateISO)):[],paye=e?e.reduce((n,x)=>n+x.paye,0):0,prevu=e?e.reduce((n,x)=>n+x.prevu,0):0;
              return paye>0&&prevu>0?<View style={{gap:6,marginBottom:2}}><Text style={s.filigrane}>Reste à payer · payé {formatMontant(paye)} sur {formatMontant(prevu)}</Text><View testID="f4-fiche-jauge" style={{height:6,borderRadius:3,overflow:'hidden',backgroundColor:Colors.hairline}}><View style={{height:6,width:(Math.min(1,paye/prevu)*100+'%') as any,backgroundColor:Colors.accent}}/></View></View>:<Text style={[s.filigrane,{fontStyle:'normal'}]}>Reste à payer</Text>;})()}

            {groupeActif && groupeActif.items.length > 1 && datesVisibles ? (
              <>
                <Text style={s.filigrane}>
                  Choisissez les échéances à solder ({selectionDates.length || 'toutes'} sélectionnée
                  {selectionDates.length > 1 ? 's' : ''})
                </Text>
                <ScrollView style={{ maxHeight: 180 }} showsVerticalScrollIndicator={false}>
                  {groupeActif.items.map((item, index) => {
                    const choisi = selectionDates.includes(item.dateISO);
                    return (
                      <TouchableOpacity
                        key={`${item.dateISO}-${index}`}
                        style={s.ligneDetail}
                        onPress={() =>
                          setSelectionDates((liste) =>
                            liste.includes(item.dateISO)
                              ? liste.filter((date) => date !== item.dateISO)
                              : [...liste, item.dateISO],
                          )
                        }
                      >
                        <View style={[s.case, choisi && s.caseActive]}>
                          {choisi ? <Text style={s.caseCoche}>✓</Text> : null}
                        </View>
                        <Text style={s.ligneDetailDate}>{formaterDate(item.dateISO)}</Text>
                        <Text style={s.ligneDetailMontant}>{formatMontant(item.montant)}</Text>
                        <TouchableOpacity
                          onPress={() => setEcheanceActive({ dateISO: item.dateISO, montant: item.montant })}
                          style={s.infoBouton}
                          accessibilityLabel="Expliquer cette échéance"
                        >
                          <Text style={s.infoTexte}>i</Text>
                        </TouchableOpacity>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            ) : null}

            <View style={{marginTop:10,marginBottom:4}}><Action label={groupeActif.items.length>1&&!datesVisibles?'Choisir les échéances':'Payer maintenant'} onPress={()=>{if(groupeActif.items.length>1&&!datesVisibles)setDatesVisibles(true);else payerGroupe();}}/></View>
            {(()=>{const src=groupeActif.source||(groupeActif.chargeId?{type:'charge' as const,id:groupeActif.chargeId}:undefined);return src&&groupeActif.items.length===1?<AccesListe lien cible={{source:{type:src.type,id:src.id,dateISO:groupeActif.items[0].dateISO} as any}}/>:src?<AccesListe lien cible={{posteId:src.id}}/>:null;})()}
            {!store.contexteMini&&groupeActif.source?<LienFiche label="Payer une partie ou reporter" detail="Autre montant ou autre date" onPress={()=>{const g=groupeActif;const dates=g.items.map(i=>i.dateISO).sort();setCompositionGroupe(enumererEcheances(store,dates[0],dates[dates.length-1]).filter(e=>e.source.id===g.source!.id&&e.source.type===g.source!.type));setGroupeActif(null);}}/>:null}
            {groupeActif.source||groupeActif.chargeId?<LienFiche label="Ajuster cette dépense" detail="Changer ce qui est prévu" onPress={()=>{const g=groupeActif!,source=g.source||{type:'charge' as const,id:g.chargeId!};setAjusterCible({type:source.type,id:source.id,dateISO:g.items.length===1?g.items[0].dateISO:undefined});setGroupeActif(null);}}/>:null}
            {groupeActif.source||groupeActif.chargeId?<LienFiche label="Comprendre cette dépense" detail="D’où elle vient, son effet" onPress={()=>{const g=groupeActif!,source=g.source||{type:'charge' as const,id:g.chargeId!};setFichePoste({cible:{type:source.type,id:source.id},groupe:g});setGroupeActif(null);}}/>:null}
            {!store.contexteMini&&groupeActif.source?.id?<LienFiche label="Suivre comme programme" accessibilityLabel="Suivre cette échéance comme programme" detail="La suivre jusqu’au bout" onPress={()=>{const g=groupeActif;setGroupeActif(null);navProgrammes.creer({titre:g.libelle,budget:g.items[0]?.montant||g.total,dateISO:g.source!.dateISO,source:g.source});}}/>:null}
            {groupeActif.chargeId&&store.charges.find(c=>c.id===groupeActif.chargeId)?.periode==='Ponctuel'?<LienFiche label="Autres actions" detail="Décaler, rendre récurrente, retirer" onPress={()=>setPlusActions(!plusActions)}/>:null}
            {plusActions?<>
            {groupeActif?.chargeId &&
            store.charges.find((charge) => charge.id === groupeActif.chargeId)?.periode === 'Ponctuel' ? (
              <>
                <LienFiche label="Décaler" onPress={() => setDecalageOuvert(!decalageOuvert)}/>

                {decalageOuvert ? (
                  <View style={s.decalageRow}>
                    {[
                      { label: "Aujourd'hui", jours: 0 },
                      { label: 'Demain', jours: 1 },
                      { label: 'Dans 7 jours', jours: 7 },
                    ].map((option) => (
                      <TouchableOpacity
                        key={option.jours}
                        style={s.decalageChip}
                        onPress={() => {
                          const date = new Date();
                          date.setDate(date.getDate() + option.jours);
                          const valeur = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                          const aujourdhui = new Date();
                          const effet = `${aujourdhui.getFullYear()}-${String(aujourdhui.getMonth() + 1).padStart(2, '0')}-${String(aujourdhui.getDate()).padStart(2, '0')}`;
                          if (groupeActif?.chargeId) {
                            store.updateCharge(groupeActif.chargeId, {
                              dateSpecifique: valeur,
                              dateEffet: effet,
                            });
                          }
                          setDecalageOuvert(false);
                          setGroupeActif(null);
                        }}
                      >
                        <Text style={s.decalageChipTexte}>{option.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}

                <LienFiche label="Rendre récurrente (chaque mois)" onPress={() => {
                    if (groupeActif?.chargeId) {
                      store.updateCharge(groupeActif.chargeId, {
                        periode: 'Mensuel',
                        jourDuMois: new Date().getDate(),
                      });
                    }
                    setGroupeActif(null);
                  }}/>
                <LienFiche label="Retirer du plan" onPress={() => {
                    const chargeId = groupeActif?.chargeId;
                    if (chargeId) store.deleteCharge(chargeId);
                    setGroupeActif(null);
                  }}/>
              </>
            ) : null}
            </>:null}
      </FeuilleSuivi>:null}

      <FicheInfo
        visible={echeanceActive !== null}
        onClose={() => setEcheanceActive(null)}
        titre={groupeActif?.libelle || 'Échéance'}
        valeur={formatMontant(echeanceActive?.montant || 0)}
        explication="Montant prévu pour cette date, calculé depuis la périodicité, les tranches, exceptions et exclusions de la dépense."
        details={[
          { label: 'Date', valeur: echeanceActive ? formaterDate(echeanceActive.dateISO) : '—' },
          { label: 'Paramétrage', valeur: parametrage(groupeActif?.chargeId) || '—' },
          {
            label: 'Déjà réglé sur cette date',
            valeur: formatMontant(
              store.charges
                .find((charge) => charge.id === groupeActif?.chargeId)
                ?.avances?.find((avance) => avance.date === echeanceActive?.dateISO)?.montant || 0,
            ),
          },
        ]}
      />

      {fichePoste?<EspaceExplication mode="poste" cible={fichePoste.cible} onClose={()=>setFichePoste(undefined)} onPlanification={()=>{setGroupeActif(fichePoste.groupe);setFichePoste(undefined);}}/>:null}
      <StudioAjustement
        visible={studioCharge !== undefined}
        onClose={() => setStudioCharge(undefined)}
        chargeId={studioCharge}
      />

      <Modal
        visible={rapportAjustement !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setRapportAjustement(null)}
      >
        <Pressable style={s.fond} onPress={() => setRapportAjustement(null)} />
        <View style={s.centreur} pointerEvents="box-none">
          <View testID="f4-reading-sheet" style={[s.feuille, s.feuilleCentre]}>
            <Text style={s.feuilleTitre}>Rapport d'ajustement</Text>
            {rapportAjustement ? (
              <>
                <Text style={s.filigrane}>{rapportAjustement.libelle}</Text>
                <View style={s.ligneDetail}>
                  <Text style={s.ligneDetailDate}>Montant</Text>
                  <Text style={s.ligneDetailMontant}>
                    {formatMontant(rapportAjustement.montantAvant)} →{' '}
                    {formatMontant(rapportAjustement.montantApres)}
                  </Text>
                </View>
                <View style={s.ligneDetail}>
                  <Text style={s.ligneDetailDate}>Solde minimum projeté</Text>
                  <Text style={s.ligneDetailMontant}>
                    {formatMontant(rapportAjustement.soldeMinAvant)} →{' '}
                    {formatMontant(rapportAjustement.soldeMinApres)}
                  </Text>
                </View>
                <View style={s.ligneDetail}>
                  <Text style={s.ligneDetailDate}>Manque prévu</Text>
                  <Text style={s.ligneDetailMontant}>
                    {formatMontant(rapportAjustement.manqueAvant)} →{' '}
                    {formatMontant(rapportAjustement.manqueApres)}
                  </Text>
                </View>
              </>
            ) : null}
            <TouchableOpacity style={s.principal} onPress={() => setRapportAjustement(null)}>
              <Text style={s.principalTexte}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  carteFine: { minHeight: 54, paddingVertical: 8, borderRadius: 16, overflow: 'hidden' },
  titreFin: { fontSize: 15, lineHeight: 20 },
  montantFin: { fontSize: 16, lineHeight: 21, fontWeight: '700' },
  neuf: { borderColor: Colors.accent, borderWidth: 2 },
  regleCadre: { borderWidth: 1, borderColor: '#ffffff26', borderRadius: 14, paddingHorizontal: 14 },
  zone: { marginHorizontal: Spacing.md, marginTop: Spacing.sm, gap: 8 },
  zoneCompact: { flexGrow: 1, marginTop: 4 },
  filtresCompacts: { gap: 8, paddingVertical: 4 },
  liste: { gap: 8 },
  listeCompact: { flexGrow: 1, minHeight: 180, borderWidth: 1, borderColor: Colors.hairline, borderRadius: Radius.lg, overflow: 'hidden', paddingBottom: 8 },
  ligneCompact: { borderWidth: 0, borderBottomWidth: 1, borderRadius: 0, backgroundColor: 'transparent', paddingHorizontal: Spacing.md },
  videCompact: { alignItems: 'flex-start', paddingHorizontal: Spacing.md, paddingVertical: 18 },
  bloc: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    gap: 10,
  },
  carte: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    gap: 10,
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.hairline,
  },
  titre: { fontSize: 12, letterSpacing: 1.6, fontWeight: Weight.heavy, color: Colors.inkMuted },
  total: { fontSize: 22, fontWeight: '600', letterSpacing: -0.8 },

  filtreFin:{borderWidth:0,borderRadius:0,paddingHorizontal:5,paddingVertical:10,minHeight:48,borderBottomWidth:2,borderBottomColor:'transparent',justifyContent:'center'},
  filtreFinActif:{borderBottomColor:Colors.accent},
  filtreFinTexte:{fontSize:14,fontWeight:'500'},
  pastilles: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  pastille: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  pastilleActive: { backgroundColor: Colors.darkSoft, borderColor: Colors.ink },
  pastilleTexte: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkSoft },
  pastilleTexteActif: { color: Colors.white },

  liberte: { flexDirection: 'row', gap: 6 },
  champDate: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.hairline,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
    color: Colors.ink,
    backgroundColor: Colors.canvas,
  },

  vide: { fontSize: Typography.xs, color: Colors.inkMuted },
  videBloc: { alignItems: 'center', paddingVertical: 22, gap: 4 },
  videCercle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Colors.gray200,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  videGlyphe: { fontSize: 16, color: Colors.gray300 },
  videTitre: { fontSize: 13.5, fontWeight: Weight.strong, color: Colors.inkSoft },
  videSous: { fontSize: 12, color: Colors.inkMuted },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  libelleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  badge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    backgroundColor: Colors.accentSoft,
  },
  badgeTexte: { fontSize: 12, fontWeight: Weight.heavy, color: Colors.accent },
  montantColonne: { alignItems: 'flex-end', gap: 1 },
  dateApercu: { fontSize: 12, color: Colors.inkMuted },
  libelle: { fontSize: Typography.sm, color: Colors.ink, fontWeight: Weight.strong },
  filigrane: { fontSize: 12, color: Colors.inkMuted, marginTop: 1, fontStyle: 'italic' },
  montant: { fontSize: Typography.sm, fontWeight: Weight.heavy, color: Colors.ink },
  chevron: { fontSize: 15, color: Colors.inkMuted },
  lien: { fontSize: 12, fontWeight: Weight.strong, color: Colors.accent },
  ligneDetail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 48, paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray100,
  },
  ligneDetailDate: { fontSize: 12, color: Colors.inkSoft, flex: 1 },
  ligneDetailMontant: { fontSize: 12, fontWeight: Weight.heavy, color: Colors.ink },
  case: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  caseActive: { backgroundColor: Colors.darkSoft, borderColor: Colors.accent },
  caseCoche: { color: Colors.white, fontSize: 12, fontWeight: '600' },
  infoBouton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  infoTexte: { fontSize: 12, fontWeight: '600', color: Colors.inkMuted },

  rapportBtn: {
    marginTop: 2,
    paddingVertical: 9,
    borderRadius: Radius.md,
    backgroundColor: Colors.accentSoft,
    alignItems: 'center',
  },
  rapportBtnTexte: { fontSize: 12.5, fontWeight: Weight.heavy, color: Colors.accent },
  regleEntete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
  },
  regleTitre: { fontSize: 12, fontWeight: Weight.heavy, color: Colors.inkMuted },
  regleChevron: { fontSize: 12, color: Colors.inkMuted },
  ligneRegle: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 },
  regleLibelle: { fontSize: 12.5, color: Colors.ink },
  regleSous: { fontSize: 12, color: Colors.inkMuted },
  regleMontant: { fontSize: 12.5, fontWeight: Weight.heavy, color: Colors.positive },
  regleAnnuler: { fontSize: 12, fontWeight: Weight.strong, color: Colors.negative },
  ecartsZone: {
    gap: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.hairline,
  },

  fond: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(11,18,32,0.45)' },
  ancrageBas: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  centreur: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  feuille: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.lg,
    paddingBottom: 26,
    gap: 8,
    ...Shadow.card,
  },
  feuilleCentre: { width: 520, maxWidth: '100%', borderRadius: Radius.xl },
  feuilleTitre: { fontSize: Typography.base, fontWeight: Weight.heavy, color: Colors.ink, flex: 1 },
  feuilleMontant: { fontSize: 26, fontWeight: '600', color: Colors.ink, letterSpacing: -0.8 },
  fermer: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: Colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fermerTexte: { fontSize: 14, fontWeight: Weight.heavy, color: Colors.inkSoft },
  principal: {
    marginTop: 4,
    backgroundColor: Colors.darkSoft,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    alignItems: 'center',
  },
  principalTexte: { color: Colors.white, fontSize: Typography.sm, fontWeight: Weight.heavy },
  note: { fontSize: 12, color: Colors.inkMuted, lineHeight: 18 },
  secondaire: { paddingVertical: 12, alignItems: 'center' },
  secondaireTexte: { color: Colors.inkSoft, fontSize: Typography.sm, fontWeight: Weight.strong },
  lienDiscret: { alignSelf: 'stretch', minHeight:48, justifyContent:'center', paddingVertical: 10, paddingHorizontal: 2 },
  lienDiscretTexte: { fontSize: 16, lineHeight:23, color: Colors.inkMuted },
  decalageRow: { flexDirection: 'row', gap: 5, marginBottom: 4 },
  decalageChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.hairline,
    backgroundColor: Colors.canvas,
  },
  decalageChipTexte: { fontSize: 12, fontWeight: Weight.strong, color: Colors.inkSoft },
});
