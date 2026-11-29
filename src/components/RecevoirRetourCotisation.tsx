import {Colors} from '../constants/theme';
import React,{useState,useRef} from 'react';
import {Text,View} from 'react-native';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {encaisserRetour} from '../domain/retourCotisation';
import {empreinteAjustement} from '../domain/ajustements';
import {calculerResultats} from '../domain/resultats';
import {resoudreHorizon} from '../domain/horizon';
import {jourISO} from '../programmes/finance';
import {formatMontant} from '../utils/finance';
import {formaterDate} from '../domain/diagnostic';
import FeuilleGuidee from './FeuilleGuidee';
import {ActionCorrection,OptionCorrection,mc} from './ModaleCorrection';
import {Message,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import CompteSelecteur from './CompteSelecteur';
import MontantAnime from './MontantAnime';
import {ExpenseSurface} from '../shared/ExpenseList';

// ergo mobile : retours à la ligne entre groupes, sans couper les chiffres au zoom texte.
const montantSouple=(n:number)=>formatMontant(n).replace(/[\u00a0\u202f]/g,' ');
/** Destination d’abord ; choix ponctuel du compte et impact avant toute réception. */
export default function RecevoirRetourCotisation({id,onClose}:{id:string;onClose:()=>void}){
 const s=useAppStore(),api=useRacineF4(),inv=s.investissements.find(i=>i.id===id);
 const [vue,setVue]=useState<'choix'|'impact'|'diagnostic'>('choix'),[epargne,setEpargne]=useState(false),[compte,setCompte]=useState<string>(),[erreur,setErreur]=useState('');
 const [apercu,setApercu]=useState<{empreinte:string;jour:string;solde:number;epargne:number;risque:string|null;isf:number;soldeFinal:number;fin:string}>(),verrou=useRef(false);
 const empreinte=(r=api.getState())=>JSON.stringify([r.horizonResultats,empreinteAjustement(r,'personnel')]);
 const preparer=(versEpargne:boolean,compteId?:string)=>{try{const apres={...s,...encaisserRetour(s,id,versEpargne,new Date().toISOString(),compteId)},r=calculerResultats(apres,resoudreHorizon(s.horizonResultats));setEpargne(versEpargne);setCompte(compteId);setApercu({empreinte:empreinte(),jour:jourISO(),solde:apres.soldeActuel,epargne:apres.epargne.solde,risque:r.analyse.dateRisqueISO,isf:r.diagnostic.isf,soldeFinal:r.diagnostic.soldeFinal,fin:r.finISO});setErreur('');setVue('impact');}catch(e){setErreur((e as Error).message);}};
 const confirmer=()=>{if(verrou.current||!apercu)return;try{if(apercu.empreinte!==empreinte()||apercu.jour!==jourISO())throw Error('Votre situation a changé. Vérifiez à nouveau la réception.');verrou.current=true;api.getState().encaisserRetourInvestissement(id,epargne,compte);onClose();}catch(e){verrou.current=false;setErreur((e as Error).message);}};
 const destination=s.comptabilite?.comptes.find(c=>c.id===(compte||(epargne?s.comptabilite?.epargneDefaut:s.comptabilite?.gestionDefaut)));
 return <FeuilleGuidee visible onClose={onClose} onRetour={vue!=='choix'?()=>{setErreur('');setVue(vue==='diagnostic'?'impact':'choix');}:undefined} titre={inv?.retourRecu?'Retour déjà reçu':vue==='choix'?'Recevoir mon retour':vue==='diagnostic'?'L’effet sur mon plan':'Vérifier la réception'} icone="monnaie" valeur="" explication="" cleContenu={'retour-cotisation|'+id+'|'+vue} pied={vue==='impact'&&!inv?.retourRecu?<ActionCorrection label="Confirmer le retour reçu" icone="valider" onPress={confirmer}/>:undefined} contenuApres={<View style={{gap:14}}>
  {erreur?<Message erreur texte={erreur}/>:null}
  {!inv||!Number.isFinite(inv.retourMontant)||!inv.retourMontant||inv.retourMontant<0?<Message erreur texte="Ce retour n’est plus disponible."/>:inv.retourRecu?<><View style={[mc.carte,{overflow:'hidden'}]}><ExpenseSurface/><Text style={mc.section}>{inv.libelle}</Text><Text style={u.texte}>Cette réception est déjà enregistrée. Retrouvez son montant et son compte dans l’historique et le journal.</Text></View></>:vue==='choix'?<>
   <View style={[mc.carte,{overflow:'hidden'}]}><ExpenseSurface/><Text style={u.meta}>{inv.libelle} · montant du retour</Text><MontantAnime format={montantSouple} valeur={inv.retourMontant||0} style={mc.montant}/><Text style={u.meta}>À confirmer uniquement si vous avez réellement reçu cette somme.</Text></View>
   <OptionCorrection label="Vers mon solde disponible" detail="Utilisable pour mes prochaines dépenses" icone="finances" onPress={()=>preparer(false)}/>
   <OptionCorrection label="Directement dans mon épargne" detail="Conservé hors du disponible de gestion" icone="epargne" onPress={()=>preparer(true)}/>
  </>:vue==='impact'&&apercu?<>
   <View style={[mc.carte,{overflow:'hidden'}]}><ExpenseSurface/><Text style={u.meta}>Solde disponible après réception</Text><MontantAnime format={montantSouple} valeur={apercu.solde} style={[mc.montant,apercu.solde<0&&{color:Colors.negative}]}/><Text style={u.texte}>Épargne : {formatMontant(apercu.epargne)}</Text></View>
   <View style={[mc.carte,{overflow:'hidden'}]}><ExpenseSurface/><Text style={mc.section}>{formatMontant(inv.retourMontant||0)} reçus</Text><Text style={u.meta}>{formaterDate(apercu.jour)} · {destination?.nom||(epargne?'Épargne':'Solde disponible')}</Text><CompteSelecteur value={compte} nature={epargne?'epargne':'gestion'} onChange={c=>preparer(epargne,c)}/><Text style={u.meta}>Les cotisations encore prévues continuent. Le retour ne sera enregistré qu’une fois.</Text></View>
   <View><LienFiche label="Voir l’effet sur mon plan" onPress={()=>setVue('diagnostic')}/><LienFiche label="Changer de destination" onPress={()=>{setErreur('');setVue('choix');}}/></View>
  </>:apercu?<><Text style={u.meta}>Jusqu’au {formaterDate(apercu.fin)}</Text><View style={[mc.carte,{overflow:'hidden'}]}><ExpenseSurface/><Text style={u.texte}>Sécurité (ISF) : {Number.isFinite(apercu.isf)?apercu.isf.toFixed(1)+' %':'À préciser'}</Text><Text style={u.texte}>Solde estimé en fin de période : {formatMontant(apercu.soldeFinal)}</Text><Text style={u.meta}>{apercu.risque?'Premier jour difficile : '+formaterDate(apercu.risque):'Aucun jour difficile identifié sur les données datées.'}</Text></View><ActionCorrection label="Revenir à la réception" icone="retour" onPress={()=>setVue('impact')}/></>:null}
 </View>}/>;
}
