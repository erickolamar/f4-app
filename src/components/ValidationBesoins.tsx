import React,{useEffect,useRef,useState} from 'react';
import {Platform,ScrollView,StyleSheet,Text,TouchableOpacity,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {Colors} from '../constants/theme';
import {useAppStore,useRacineF4} from '../store/useAppStore';
import {connectEnabled} from '../connect/trial';
import {send} from '../connect/service';
import {Action,u} from '../programmes/ui';
import Modal from '../jyo/FinancialModal';
import {CadreListe,FeuilleValidation,ListeEnregistree,PiedPointage,RapportExecution} from './ListeDepenses';
import {PartagerLien,Rapport} from './ValidationListe';
import FeuilleSuivi from './FeuilleSuivi';
import {attendGroupe,empechement,groupes,lignesAEnvoyer,listeDuBesoin,prefixeGroupe} from '../domain/validationGroupe';
import {titreGroupe,totalValidation,type LigneValidation} from '../domain/validationListe';
import {decocherLigne,enregistrerPaiements,ligneValidee,montantEnCours,operationEnCours,payeLigne,validerListe,type ListeDepense} from '../domain/listes';
import {jourISO} from '../programmes/finance';

const nombre=(n:number)=>String(Math.round(n*1000)/1000).replace(/\B(?=(\d{3})+(?!\d))/g,' ').replace('.',',');
const PARTIEL='#f0a35e';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

/** Dans « Mes besoins » : réunir des besoins, les faire valider, puis les payer. */
export default function ValidationBesoins(){
 const root=useRacineF4().getState();useAppStore();
 const [ouvert,setOuvert]=useState<string>(),liste=groupes(root),libre=root.besoins.some(b=>!empechement(root,b));
 if(!connectEnabled)return null;
 return <View style={{gap:8,marginBottom:10}}>
  {liste.map(([cle,v])=>{const payes=Object.entries(v.cibles||{}).filter(([,c])=>{const x=listeDuBesoin(root,c.besoin)?.lignes.find(x=>x.id===c.ligne);return !!x&&payeLigne(x)>=x.montant;}).length,total=Object.keys(v.cibles||{}).length;
   return <TouchableOpacity key={cle} testID="f4-groupe" accessibilityRole="button" onPress={()=>setOuvert(cle)} style={s.carte}><View style={{flex:1}}><Text style={s.nom}>Liste de {v.envoyees.length} ligne{v.envoyees.length>1?'s':''} · {nombre(totalValidation(v.envoyees))}</Text><Text style={s.petit}>{v.etat==='attente'?'En attente de validation':v.etat==='recue'?'Réponse reçue : lire le rapport':'Validée · '+payes+' / '+total+' payée'+(payes>1?'s':'')}</Text></View><Ionicons name="chevron-forward" size={18} color={Colors.accent}/></TouchableOpacity>;})}
  {libre?<Action secondaire label="Faire valider" onPress={()=>setOuvert('')}/>:null}
  {ouvert!==undefined?<Modal visible animationType="slide" onRequestClose={()=>setOuvert(undefined)}><CadreListe>{ouvert?<Groupe cle={ouvert} onClose={()=>setOuvert(undefined)}/>:<Choisir onClose={()=>setOuvert(undefined)} onCree={setOuvert}/>}</CadreListe></Modal>:null}
 </View>;
}
function Barre({titre,onClose,onOptions}:{titre:string;onClose:()=>void;onOptions?:()=>void}){
 return <View style={s.barre}><TouchableOpacity accessibilityRole="button" accessibilityLabel="Retour" onPress={onClose} style={s.bouton}><Ionicons name="chevron-back" size={24} color={Colors.ink}/></TouchableOpacity><Text style={[u.section,{flex:1}]}>{titre}</Text>{onOptions?<TouchableOpacity accessibilityRole="button" accessibilityLabel="Options de la liste" onPress={onOptions} style={s.bouton}><Ionicons name="ellipsis-horizontal" size={22} color={Colors.inkSoft}/></TouchableOpacity>:null}</View>;
}
function Lignes({lignes,envoyees,rendu}:{lignes:LigneValidation[];envoyees:LigneValidation[];rendu:(l:LigneValidation,i:number)=>React.ReactNode}){
 return <>{lignes.map((l,i)=>{const g=titreGroupe(lignes,i,envoyees);return <React.Fragment key={l.id}>{g?<Text style={s.groupe}>{g}</Text>:null}{rendu(l,i)}</React.Fragment>;})}</>;
}
const numerotee=(l:LigneValidation,i:number)=><View style={s.rang}><Text style={s.petit}>{i+1}</Text><View style={{flex:1}}><Text style={s.nom}>{l.label}</Text>{l.q!==1?<Text style={s.petit}>{nombre(l.q)} × {nombre(l.pu)}</Text>:null}</View><Text style={s.nom}>{nombre(l.n)}</Text></View>;
function Choisir({onClose,onCree}:{onClose:()=>void;onCree:(cle:string)=>void}){
 const root=useRacineF4().getState();useAppStore();
 const [choix,setChoix]=useState<string[]>([]),[apercu,setApercu]=useState(false),[envoi,setEnvoi]=useState(false),[cle]=useState(()=>prefixeGroupe+uid());
 const lignes=lignesAEnvoyer(root,choix),cree=!!root.validationsListes?.[cle];
 // Le lien créé, la liste s’ouvre sur son suivi ; la fenêtre de partage reste à l’écran.
 if(cree&&!envoi)return <Groupe cle={cle} onClose={onClose}/>;
 return <View style={s.page}><Barre titre={apercu?'Liste à faire valider':'Choisir les besoins'} onClose={apercu?()=>setApercu(false):onClose}/>
  <ScrollView contentContainerStyle={s.contenu}>{apercu?<Lignes lignes={lignes} envoyees={lignes} rendu={numerotee}/>:<><Text style={s.petit}>Cochez ce que vous voulez faire valider.</Text>
   {root.besoins.map(b=>{const non=cree?undefined:empechement(root,b),on=choix.includes(b.id),detail=listeDuBesoin(root,b.id)?.lignes.length||0;return <TouchableOpacity key={b.id} testID="f4-choix-besoin" accessibilityRole="checkbox" accessibilityLabel={b.libelle} accessibilityState={{checked:on,disabled:!!non}} aria-checked={on} disabled={!!non} onPress={()=>setChoix(on?choix.filter(x=>x!==b.id):[...choix,b.id])} style={[s.rang,!!non&&{opacity:.45}]}>
    <View style={[s.cercle,on&&s.cercleOr]}>{on?<Ionicons name="checkmark" size={17} color={Colors.canvas}/>:null}</View><View style={{flex:1}}><Text style={s.nom}>{b.libelle}</Text><Text style={s.petit}>{non||(detail>1?'Détaillé · '+detail+' lignes':b.datePrevue?'Prévu le '+b.datePrevue.slice(0,10).split('-').reverse().join('/'):'À planifier')}</Text></View><Text style={s.nom}>{nombre(b.montant)}</Text></TouchableOpacity>;})}</>}</ScrollView>
  <View style={s.pied}><View style={s.total}><Text style={s.petit}>{apercu?lignes.length+' ligne(s)':choix.length+' besoin(s)'}</Text><Text style={s.gros}>{nombre(totalValidation(lignes))}</Text></View>
   {lignes.length>50?<Text style={[s.petit,{color:Colors.negative}]}>Une liste compte 50 lignes au plus. Décochez des besoins.</Text>:null}
   <Action label={apercu?'Envoyer le lien':'Préparer la liste'} disabled={!lignes.length||lignes.length>50} onPress={()=>apercu?setEnvoi(true):setApercu(true)}/></View>
  {envoi?<FeuilleValidation ctx="personnel" titre="Mes besoins" cle={cle} lignes={lignes} onClose={()=>{setEnvoi(false);if(cree)onCree(cle);}}/>:null}
 </View>;
}
function Groupe({cle,onClose}:{cle:string;onClose:()=>void}){
 const api=useRacineF4(),root=api.getState();useAppStore();
 const v=root.validationsListes?.[cle],[feuille,setFeuille]=useState<'lien'|'rapport'|'options'|'journal'>(),[avis,setAvis]=useState('');
 const [choisies,setChoisies]=useState<string[]>([]),[rapport,setRapport]=useState<{liste:ListeDepense;operations:string[]}[]>(),[ouverte,setOuverte]=useState<string>(),parGeste=useRef<string[]>([]),entree=useRef<()=>boolean>(()=>false),aLaFermeture=useRef<()=>void>(()=>{});
 useEffect(()=>{if(Platform.OS!=='web')return;const touche=(e:KeyboardEvent)=>{if(e.key==='Enter'&&!e.repeat&&entree.current()){e.preventDefault();e.stopPropagation();}};window.addEventListener('keydown',touche,true);return()=>window.removeEventListener('keydown',touche,true);},[]);
 useEffect(()=>()=>aLaFermeture.current(),[]);
 const listeDe=(id:string)=>{const c=v?.cibles?.[id],l=c&&listeDuBesoin(api.getState(),c.besoin),x=l?.lignes.find(x=>x.id===c!.ligne);return l&&x?{l,x}:undefined;};
 const paye=JSON.stringify(Object.keys(v?.cibles||{}).map(id=>{const t=listeDe(id);return{id,n:t?payeLigne(t.x):0};}));
 useEffect(()=>{if(v?.etat==='attente')void send({type:'sync'});if(v?.etat==='recue')setFeuille('rapport');},[v?.etat]);
 // Chaque paiement rejoint le journal partagé.
 useEffect(()=>{if(v?.etat!=='execution'||!v.id||paye===v.partage||(!v.partage&&!JSON.parse(paye).some((x:{n:number})=>x.n)))return;void send({type:'valpaid',id:v.id,paid:JSON.parse(paye)}).then(ok=>{const s=api.getState(),a=s.validationsListes?.[cle];if(ok&&a)s.suivreValidation(cle,{...a,partage:paye});});},[paye,v?.etat]);
 if(!v)return <View style={s.page}><Barre titre="Liste" onClose={onClose}/><Text style={[s.petit,{padding:18}]}>Cette demande a été annulée.</Text></View>;
 const execution=v.etat==='execution',lignes:LigneValidation[]=execution?v.reponse!:v.envoyees;
 const ok=(id:string)=>!!v.cibles?.[id];
 // Même pointage que dans les listes : cocher prépare, Enregistrer garde « en cours », Valider fige.
 const restant=(id:string)=>{const t=listeDe(id);return t?t.x.montant-payeLigne(t.x):0;};
 const aPayer=choisies.filter(id=>restant(id)>0),cetteFois=aPayer.reduce((n,id)=>n+restant(id),0);
 const parListe=(ids:string[])=>{const m=new Map<string,{l:ListeDepense;lignes:Set<string>}>();for(const id of ids){const t=listeDe(id);if(!t)continue;const k=t.l.contexte+'|'+t.l.id,g=m.get(k)||{l:t.l,lignes:new Set<string>()};g.lignes.add(t.x.id);m.set(k,g);}return[...m.values()];};
 const listesEnCours=()=>parListe(Object.keys(v.cibles||{})).filter(g=>montantEnCours(g.l)>0);
 const enregistre=listesEnCours().reduce((n,g)=>n+montantEnCours(g.l),0),aValider=cetteFois+enregistre;
 const ecrire=(l:ListeDepense)=>api.getState().ecrireListe(l,'liste-geste-'+uid());
 const enregistrer=()=>{try{const today=jourISO();for(const g of parListe(aPayer))ecrire(enregistrerPaiements(g.l,x=>g.lignes.has(x.id)?x.montant:payeLigne(x),operationEnCours(api.getState(),g.l,today,'saisie-'+uid()),today));setChoisies([]);setAvis('');return true;}catch(e){setAvis((e as Error).message);return false;}};
 const valider=()=>{if(!aValider||cetteFois&&!enregistrer())return;try{const parts=listesEnCours().map(g=>({liste:g.l,operations:g.l.enCours||[]}));for(const p of parts)ecrire(validerListe(p.liste));setRapport(parts);}catch(e){setAvis((e as Error).message);}};
 const toucher=(id:string)=>{const t=listeDe(id);if(!t)return;setAvis('');if(restant(id)>0)setChoisies(c=>c.includes(id)?c.filter(x=>x!==id):[...c,id]);else if(t.x.versements.some(w=>t.l.enCours?.includes(w.operationId))){try{ecrire(decocherLigne(t.l,t.x.id));}catch(e){setAvis((e as Error).message);}}else setOuverte(id);};
 const toutCocher=()=>{const restantes=Object.keys(v.cibles||{}).filter(id=>restant(id)>0),ajout=restantes.filter(id=>!choisies.includes(id));setAvis('');
  if(ajout.length){parGeste.current=ajout;setChoisies(c=>[...c,...ajout]);}else{const retire=parGeste.current.length?parGeste.current:restantes;parGeste.current=[];setChoisies(c=>c.filter(id=>!retire.includes(id)));}};
 entree.current=()=>{if(!execution||!cetteFois||feuille||rapport||ouverte)return false;enregistrer();return true;};
 aLaFermeture.current=()=>{if(execution&&cetteFois)enregistrer();};
 const fermer=()=>{aLaFermeture.current();aLaFermeture.current=()=>{};onClose();};
 const restants=Object.keys(v.cibles||{}).flatMap(id=>{const t=listeDe(id);return t&&payeLigne(t.x)<t.x.montant?[{id,n:t.x.montant-payeLigne(t.x)}]:[];}),reste=restants.reduce((n,x)=>n+x.n,0),total=Object.keys(v.cibles||{}).reduce((n,id)=>n+(listeDe(id)?.x.montant||0),0);
 const executer=()=>{try{api.getState().executerValidationGroupe(cle);setFeuille(undefined);setAvis('');}catch(e){setFeuille(undefined);setAvis((e as Error).message);}};
 const annuler=async()=>{if(v.id&&!await send({type:'valcancel',id:v.id})){setAvis('La demande n’a pas pu être annulée. Vérifiez la connexion.');return;}api.getState().suivreValidation(cle);onClose();};
 return <View testID="f4-groupe-ecran" style={s.page}><Barre titre={execution?'Liste validée':'Liste à faire valider'} onClose={fermer} onOptions={execution?()=>setFeuille('options'):undefined}/>
  <ScrollView contentContainerStyle={s.contenu}>
   {v.etat==='attente'?<Text style={s.petit}>En attente de validation</Text>:null}
   {execution?<View style={s.total}><View><Text style={s.petit}>Payé</Text><Text style={s.gros}>{nombre(total-reste)} <Text style={{fontSize:14}}>/ {nombre(total)}</Text></Text></View><Text style={s.nom}>{reste?'Reste '+nombre(reste):'Tout est payé'}</Text></View>:null}
   {v.ignores?.length?<Text style={[s.petit,{color:'#f0a35e'}]}>Changé depuis l’envoi, laissé tel quel : {v.ignores.join(', ')}.</Text>:null}
   <Lignes lignes={lignes} envoyees={v.envoyees} rendu={(l,i)=>{if(!execution)return numerotee(l,i);const t=listeDe(l.id),fini=!!t&&payeLigne(t.x)>=t.x.montant,part=t?payeLigne(t.x):0,n=t?.x.montant??l.n,prete=!fini&&choisies.includes(l.id),enCours=!!t&&t.x.versements.some(w=>t.l.enCours?.includes(w.operationId)),fige=!!t&&ligneValidee(t.l,t.x);
    return <TouchableOpacity accessibilityRole="checkbox" accessibilityLabel={(fini?fige&&!enCours?'Validé : ':'Décocher ':prete?'Ne pas payer cette fois ':'Payer ')+l.label} accessibilityState={{checked:fini||prete,disabled:!ok(l.id)}} aria-checked={fini||prete} disabled={!ok(l.id)} delayLongPress={450} onLongPress={toutCocher} {...(Platform.OS==='web'?{onContextMenu:(e:{preventDefault:()=>void})=>e.preventDefault()} as object:{})} onPress={()=>toucher(l.id)} style={s.rang}>
     <View style={[s.cercle,(fini||prete)&&s.cercleOui,!fini&&!prete&&part>0&&{borderColor:PARTIEL},!ok(l.id)&&{opacity:.35}]}>{fini||prete?<Ionicons name="checkmark" size={17} color={Colors.canvas}/>:part>0?<Text style={{color:PARTIEL,fontWeight:'700'}}>!</Text>:null}</View><View style={{flex:1}}><Text style={s.nom}>{l.label}</Text><Text style={[s.petit,!fini&&!prete&&part>0&&{color:PARTIEL}]}>{!ok(l.id)?'Non validée':prete?'Pas encore enregistré':!fini&&part>0?nombre(part)+' sur '+nombre(n)+' · reste '+nombre(n-part):<><Text style={{color:Colors.positive}}>Validé</Text> · {fini?enCours?'Enregistré':'Payé':'À payer'}</>}</Text></View><Text style={s.nom}>{nombre(n)}</Text></TouchableOpacity>;}}/>
  </ScrollView>
  <View style={s.pied}>{avis?<Text style={[s.petit,{color:Colors.negative}]}>{avis}</Text>:null}
   {v.etat==='attente'?<><Action label="Envoyer le lien" onPress={()=>setFeuille('lien')}/><Action secondaire label="Annuler la demande" onPress={annuler}/></>:v.etat==='recue'?<><Action label="Lire le rapport des écarts" onPress={()=>setFeuille('rapport')}/><Action secondaire label="Abandonner cette liste" onPress={()=>{api.getState().suivreValidation(cle);onClose();}}/></>:<PiedPointage reste={reste} cetteFois={cetteFois} aValider={aValider} onEnregistrer={enregistrer} onValider={valider}/>}</View>
  {rapport?<RapportExecution parts={rapport} onClose={()=>setRapport(undefined)}/>:null}
  {ouverte&&v.cibles?.[ouverte]&&listeDe(ouverte)?<Modal visible animationType="slide" onRequestClose={()=>setOuverte(undefined)}><CadreListe><ListeEnregistree contexte="personnel" cible={{posteId:v.cibles[ouverte].besoin}} onClose={()=>setOuverte(undefined)}/></CadreListe></Modal>:null}
  {feuille==='lien'?<FeuilleSuivi titre="Faire valider" testID="f4-groupe-lien" onClose={()=>setFeuille(undefined)}><PartagerLien token={v.token} titre="Mes besoins"/><View style={{height:8}}/></FeuilleSuivi>:null}
  {feuille==='rapport'&&v.reponse?<FeuilleSuivi titre="Rapport des écarts" testID="f4-groupe-rapport" onClose={()=>setFeuille(undefined)}><Text style={[s.petit,{marginBottom:10}]}>Réponse de {v.par||'votre proche'}</Text><Rapport envoyees={v.envoyees} reponse={v.reponse} mot={v.mot} besoins/>{v.etat==='recue'?<Action label="Exécuter" onPress={executer}/>:<Action label="Retour à la liste" onPress={()=>setFeuille(undefined)}/>}<View style={{height:8}}/></FeuilleSuivi>:null}
  {feuille==='options'?<FeuilleSuivi titre="Options de la liste" testID="f4-groupe-options" onClose={()=>setFeuille(undefined)}><View style={{gap:8,paddingBottom:8}}><Action secondaire label="Rapport des écarts" onPress={()=>setFeuille('rapport')}/><Action secondaire label="Journal" onPress={()=>setFeuille('journal')}/><Action secondaire label="Retirer cette liste du suivi" onPress={()=>{api.getState().suivreValidation(cle);onClose();}}/></View></FeuilleSuivi>:null}
  {feuille==='journal'?<FeuilleSuivi titre="Journal" testID="f4-groupe-journal" onClose={()=>setFeuille(undefined)}>{v.journal?.length?v.journal.map((j,i)=><View key={i} style={s.rang}><View style={{flex:1}}><Text style={s.nom}>{j.label}</Text><Text style={s.petit}>{new Date(j.date).toLocaleDateString('fr-FR')} · {j.n<0?'paiement retiré':'payé'}</Text></View><Text style={s.nom}>{nombre(j.n)}</Text></View>):<Text style={[s.petit,{marginBottom:12}]}>Rien pour le moment.</Text>}<Action label="Ouvrir la liste" onPress={()=>setFeuille(undefined)}/><View style={{height:8}}/></FeuilleSuivi>:null}
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:Colors.canvas},contenu:{paddingHorizontal:18,paddingBottom:18},pied:{padding:16,gap:8},
 barre:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:10,minHeight:54},bouton:{width:40,height:40,alignItems:'center',justifyContent:'center'},
 carte:{flexDirection:'row',alignItems:'center',gap:10,borderWidth:1,borderColor:Colors.accent,borderRadius:16,paddingHorizontal:14,minHeight:58},
 petit:{fontSize:12.5,color:Colors.inkSoft},nom:{fontSize:15,fontWeight:'600',color:Colors.ink},gros:{fontSize:28,fontWeight:'600',color:Colors.accent},
 groupe:{fontSize:12,fontWeight:'700',color:Colors.accent,textTransform:'uppercase',marginTop:14},
 total:{flexDirection:'row',justifyContent:'space-between',alignItems:'flex-end',marginVertical:6},
 rang:{flexDirection:'row',alignItems:'center',gap:12,minHeight:56,borderTopWidth:StyleSheet.hairlineWidth,borderColor:'#ffffff33'},
 cercle:{width:28,height:28,borderRadius:14,borderWidth:2,borderColor:'#47677f',alignItems:'center',justifyContent:'center'},cercleOr:{backgroundColor:Colors.accent,borderColor:Colors.accent},cercleOui:{backgroundColor:Colors.positive,borderColor:Colors.positive},
});
