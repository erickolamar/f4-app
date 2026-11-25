import React,{useEffect,useState} from 'react';
import {Text,View} from 'react-native';
import usePlanAjustement from '../hooks/usePlanAjustement';
import {cibleConfig,type ModificationPlan} from '../domain/ajustements';
import type {CibleAjustement} from '../domain/exploration';
import {formatMontant} from '../utils/finance';
import {Action,Champ,Choix,Message,u} from '../programmes/ui';
import {LienFiche} from './NavigationFiche';
import FicheInfo from './FicheInfo';

/** Les ressources déclarées et sorties de patrimoine ne sont pas des économies acquises. */
export default function AjustementRessources({visible,cible,onClose,onRevenir,onRapport}:{visible:boolean;cible:CibleAjustement;onClose:()=>void;onRevenir:()=>void;onRapport:(id:string)=>void}){
 const h=usePlanAjustement(),p=h.plan,cfg=cibleConfig(h.vueReelle,cible);
 const [val,setVal]=useState(String(cible.type==='investissement'?cfg?.montantPeriodique||0:cfg?.montant||0)),[effet,setEffet]=useState(p?.debutISO||''),[accord,setAccord]=useState(false),[impact,setImpact]=useState(false),[erreur,setErreur]=useState(''),[plus,setPlus]=useState(false),[motif,setMotif]=useState('');
 useEffect(()=>{h.commencer({mode:'complet'});},[]);
 const revenu=cible.type==='entree',durable=revenu&&cfg?.periode==='Mensuel',rep=h.simulation?.rapport;
 const tester=()=>{try{if(!p||!cfg)return;const montant=Number(val.replace(/\s/g,'').replace(',','.'));if(!val.trim()||!Number.isFinite(montant)||montant<0)throw Error('Précisez un montant valide.');if(revenu&&!accord)throw Error('Confirmez que cette prévision correspond à une ressource réelle attendue.');const m:ModificationPlan={id:'ressource-'+Date.now().toString(36),cible,libelle:cfg.libelle,montant,motif:motif||'Révision de la programmation',qualification:revenu?'ressource':cible.type==='epargne'?'epargne':'placement'};if(durable)m.durable={dateEffet:effet||p.debutISO};h.ajouter(m);setImpact(true);setErreur('');}catch(e){setErreur((e as Error).message);}};
 return <FicheInfo visible={visible} onClose={onClose} onRetour={impact?()=>setImpact(false):undefined} titre={impact?'Effet de ma programmation':revenu?'Revoir une entrée prévue':'Revoir une programmation'} natureValeur="texte" valeur={cfg?.libelle||'Poste indisponible'} unite="" explication={revenu?'Une prévision ne crédite aucun argent réel. Son statut de certitude reste conservé.':'Une baisse peut améliorer la trésorerie, mais diminue l’épargne ou les placements prévus.'} contenuApres={<View style={{gap:12}}>
 {erreur||h.erreur?<Message erreur texte={erreur||h.erreur}/>:null}
 {h.erreur?<LienFiche label="Revoir les mesures du programme" onPress={()=>{h.elargir();onRevenir();}}/>:null}
 {!impact?<><Champ label="Montant envisagé (FCFA)" value={val} onChange={setVal} clavier="decimal-pad"/>{durable?<Champ date label="Date d’effet de la ressource" value={effet} onChange={setEffet}/>:null}{revenu?<Choix label="Cette prévision correspond à une ressource réellement attendue" actif={accord} onPress={()=>setAccord(!accord)}/>:null}<LienFiche label="Ajouter une raison" onPress={()=>setPlus(!plus)}/>{plus?<Champ label="Raison de la programmation" value={motif} onChange={setMotif}/>:null}<Action label="Tester cette programmation" onPress={tester}/></>:<><Text style={u.section}>{revenu?'Entrées prévues : '+formatMontant(rep?.avant.entrees||0)+' → '+formatMontant(rep?.apres.entrees||0):cible.type==='epargne'?'Épargne prévue : '+formatMontant(rep?.avant.epargne||0)+' → '+formatMontant(rep?.apres.epargne||0):'Placements prévus : '+formatMontant(rep?.avant.placements||0)+' → '+formatMontant(rep?.apres.placements||0)}</Text><Text style={u.texte}>{rep?.conclusion}</Text><Action label="Revenir à mon défi" onPress={onRevenir}/><LienFiche label="Examiner le rapport du programme" onPress={()=>p&&onRapport(p.id)}/></>}
 </View>}/>;
}
