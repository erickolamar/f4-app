import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useAppStore} from '../store/useAppStore';
import {operationsRapides,type OperationRapide} from '../domain/operationsRapides';
import {chercherEpingles,detailOccurrence,epinglesActives,lignesEpingles,postesEpinglables,saisiesRecentes,type PosteEpinglable} from '../domain/saisieCarnet';
import {analyserSaisie as analyserOperation} from '../domain/saisieAvancee';
import {preferencesSaisieDefaut} from '../domain/saisieTypes';
import {trouverListe} from '../domain/listes';
import {postesRealises} from '../domain/postesRealises';
import {jourISO} from '../programmes/finance';
import {Colors} from '../constants/theme';
import {IconeCategorie} from './Icone';
import {ChampDiscret,ListeFlottante} from './RechercheDiscrete';
import {demanderSaisie,type DemandeSaisie} from './demandeSaisie';

const nombre=(n:number)=>Math.round(n).toLocaleString('fr-FR');

/** Toucher exécute ; un appui long montre le détail, comme dans Saisir. */
function Touche({className,label,onPress,onLong,children}:{className:string;label:string;onPress:()=>void;onLong:()=>void;children:React.ReactNode}){
 const t=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),long=useRef(false),depart=useRef({x:0,y:0});
 const annuler=()=>clearTimeout(t.current);
 return <button type="button" className={className} aria-label={label} onContextMenu={e=>e.preventDefault()}
  onPointerDown={e=>{long.current=false;depart.current={x:e.clientX,y:e.clientY};annuler();t.current=setTimeout(()=>{long.current=true;onLong();},500);}}
  onPointerMove={e=>{if(Math.abs(e.clientX-depart.current.x)+Math.abs(e.clientY-depart.current.y)>10)annuler();}}
  onPointerUp={annuler} onPointerCancel={annuler} onPointerLeave={annuler}
  onClick={()=>{if(long.current){long.current=false;return;}onPress();}}>{children}</button>;
}

/** La bulle du « + » : les mêmes opérations rapides et épingles que Saisir, au même instant. */
export default function BulleSaisie({onClose,onSaisir}:{onClose:()=>void;onSaisir:()=>void}){
 const vue=useAppStore(),root=useAppStore.getState(),ctx=vue.contexteMini?.id||'personnel',jour=jourISO();
 const pref={...preferencesSaisieDefaut,...root.preferencesSaisie};
 const cartes=operationsRapides(root,ctx,jour,'sortie').filter(r=>!pref.masquees.includes(ctx+'|'+r.posteId));
 const postes=postesEpinglables(root,ctx,'sortie',jour),realise=postesRealises(root,ctx,jour);
 const fait=(p:PosteEpinglable)=>!!p.posteId&&!cartes.some(c=>c.posteId===p.posteId)&&realise(p.posteId);
 const epingles=epinglesActives(postes,pref,ctx,'sortie').filter(p=>!fait(p));
 // Ce qui est réglé en entier ne revient pas non plus par les saisies récentes.
 const connus:{id:string;libelle:string;statut?:string}[]=[...postes.filter(p=>p.posteId).map(p=>({id:p.posteId!,libelle:p.libelle})),...(ctx==='personnel'?[...(root.charges||[]),...(root.besoins||[]),...(root.engagements||[])]:[])];
 const soldes=new Set(connus.filter(x=>!cartes.some(c=>c.posteId===x.id||c.libelle===x.libelle)&&(x.statut==='realise'||realise(x.id))).map(x=>x.libelle.trim().toLowerCase()));
 const [recherche,setRecherche]=useState<string>(),[page,setPage]=useState(0),[place,setPlace]=useState({bas:84,pointe:0,voile:70,barre:true});
 const racine=useRef<View>(null),ancre=useRef<View>(null);
 // La bulle se pose au-dessus du « + », et au-dessus du clavier pendant une recherche.
 useEffect(()=>{const mesurer=()=>{const barre=document.getElementById('f4-bottom-nav'),plus=barre?.querySelector('[aria-label="Saisir une opération"]')||document.querySelector('[data-f4plus]'),r=plus?.getBoundingClientRect(),hautBarre=barre?.getBoundingClientRect().top??innerHeight-70,v=window.visualViewport,clavier=v?Math.max(0,innerHeight-v.height-v.offsetTop):0;
   // Sans barre du bas (grand écran), la bulle se place au centre.
   setPlace({bas:barre?Math.max(innerHeight-hautBarre+14,clavier+8):Math.max(clavier+8,(innerHeight-340)/2),pointe:r?r.left+r.width/2:innerWidth/2,voile:barre?innerHeight-hautBarre:0,barre:!!barre});};
  mesurer();window.addEventListener('resize',mesurer);window.visualViewport?.addEventListener('resize',mesurer);
  const touche=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();};document.addEventListener('keydown',touche);
  return()=>{window.removeEventListener('resize',mesurer);window.visualViewport?.removeEventListener('resize',mesurer);document.removeEventListener('keydown',touche);};},[]);
 const envoyer=(d:DemandeSaisie)=>{demanderSaisie(d);onClose();onSaisir();};
 const lecture=recherche===undefined?undefined:(()=>{const a=analyserOperation(recherche,jour,pref.associations);return chercherEpingles(recherche,{libelle:a.libelle,montant:a.montant,categorie:a.categorie},postes.filter(p=>!fait(p)),saisiesRecentes(root,ctx).filter(r=>!soldes.has(r.libelle.trim().toLowerCase())),[],ctx,'sortie');})();
 const trouves=lecture&&recherche!.trim()?lignesEpingles(lecture):[];
 const colonnes=Math.ceil((cartes.length+1)/2),pages=Math.ceil(colonnes/3);
 const carte=(r:OperationRapide)=>{const d=detailOccurrence(root,ctx,r,false),entame=!d.budget&&d.paye>0&&d.reste>0,liste=!!(r.source&&trouverListe(root,ctx,{source:r.source}));
  return <Touche key={r.id} className="f4-bq" label={'Raccourci '+r.libelle} onPress={()=>envoyer({type:'carte',carte:r})} onLong={()=>envoyer({type:'detail',carte:r})}>
   <span className="ico"><IconeCategorie categorie={r.categorie||r.libelle} taille={20}/></span>{liste?<span className="lst"><Ionicons name="list" size={13} color={Colors.accent}/></span>:null}
   <b>{r.libelle}</b><em>{r.budgetSoldeSeul?'Libre':(entame?'Reste ':'')+nombre(r.montant)}</em>
   {entame?<u><s style={{width:Math.round(Math.min(1,d.paye/Math.max(d.prevu,1))*100)+'%'}}/></u>:null}
  </Touche>;};
 return createPortal(<>
  <div className="f4-bulle-voile" data-testid="f4-bulle-voile" style={{bottom:place.voile}} onClick={onClose}/>
  <View ref={racine} pointerEvents="box-none" style={{position:'fixed',left:0,right:0,top:0,bottom:0,zIndex:901} as object}>
   <div className="f4-bulle" data-testid="f4-bulle" role="dialog" aria-label="Saisie rapide" style={{bottom:place.bas}}>
    <div className="f4-bulle-tete"><h2>Saisie rapide</h2><p>{cartes.length?'Prévues aujourd’hui':'Rien de prévu aujourd’hui'}</p></div>
    <div className="f4-bulle-grille" onScroll={e=>{const g=e.currentTarget;setPage(Math.round(g.scrollLeft/Math.max(1,g.clientWidth)));}}>
     {cartes.map(carte)}
     <div className="f4-bulle-case">{recherche===undefined?<button type="button" className="f4-bq loupe" aria-label="Chercher une opération" onClick={()=>setRecherche('')}><Ionicons name="search" size={22} color={Colors.accent}/><b>Chercher</b></button>
      :<div className="f4-bulle-champ"><ChampDiscret ref={ancre} testID="f4-bulle-recherche" label="Chercher une opération" indication="Chercher" icone="search" valeur={recherche} fermer="Fermer la recherche" onChange={setRecherche} onValider={()=>trouves[0]?envoyer({type:'epingle',epingle:trouves[0]}):setRecherche(undefined)} onFermer={()=>setRecherche(undefined)} style={{width:178}}/></div>}</div>
    </div>
    {pages>1?<div className="f4-bulle-points">{Array.from({length:pages},(_,i)=><i key={i} className={i===page?'on':''}/>)}</div>:null}
    {epingles.length?<><div className="f4-bulle-sous">Épinglés</div><div className="f4-bulle-pins">{epingles.map(p=>{const c=cartes.find(c=>c.posteId===p.posteId),montant=c?.budgetSoldeSeul?0:c?.montant??p.montant;
     return <Touche key={p.cle} className="f4-bpin" label={'Épingle '+p.libelle} onPress={()=>envoyer({type:'epingle',epingle:p})} onLong={()=>envoyer({type:'detail',carte:c,epingle:p})}><Ionicons name="pin-outline" size={12} color={Colors.accent}/><span>{p.libelle}</span><em>{montant?nombre(montant):'libre'}</em></Touche>;})}</div></>:null}
    {place.barre?<span className="f4-bulle-pointe" style={{left:place.pointe-12-10}}/>:null}
   </div>
   {recherche?.trim()?<ListeFlottante racine={racine} ancre={ancre} auDessus largeur={224} entree lignes={trouves.map(q=>({cle:q.cle,testID:'f4-bulle-resultat',label:'Saisir '+q.libelle,nom:q.libelle,montant:q.montant?nombre(q.montant):'libre',categorie:q.categorie||q.libelle,onPress:()=>envoyer({type:'epingle',epingle:q})}))}/>:null}
  </View>
 </>,document.body);
}
