import React,{useEffect,useState,useRef} from 'react';
import {ScrollView,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {Action,Carte,Champ,Choix,Message,u} from '../programmes/ui';
import DateProgramme from '../programmes/DateProgramme';
import {jourISO,dateLocale} from '../programmes/finance';
import {Colors as C} from '../constants/theme';
import {useAppStore} from '../store/useAppStore';
import {formatMontant as money} from '../utils/finance';
import {actions,roles,types,rights,situation,type Kind,type Entry,type Role,type Space,type Snapshot} from './model';
import type {Programme} from '../programmes/types';
import {trial,connectEnabled as invitedTrial} from './trial';
import InvitationLogin from './InvitationLogin';
import {currentLink,ShareCard,WelcomeLink} from './ProgramLink';
import {reevaluerPlan} from '../domain/revisionNavigation';
import {available,send,useConnect,shareProgram} from './service';
import {Glyph,LineButton,Money,Detail,NightHouse,v} from './Visuals';

const fmt=(d:string)=>dateLocale(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'});
const statuses={confirmed:'Confirmé',pending:'À confirmer',refused:'Refusé',cancelled:'Annulé'};
const tabs=[['home','grid-outline','Espaces'],['contacts','people-outline','Connexions'],['activity','time-outline','Activité']] as const;
const pageTitles={
 share:'Partager le programme',personal:'Mon F4 personnel',
 home:'Espaces',contacts:'Mes connexions',activity:'Activité',profile:'Mon F4',invite:'Inviter un proche',gift:'Faire un don',amount:'Montant',
 create:'Créer un espace',budget:'Première échéance',participant:'Choisir le participant',space:'Mon espace',report:'Bilan et opérations',rights:'Accès et partage',
 line:'Échéance',add:'Planifier',pay:'Règlement',defer:'Décaler l’échéance',close:'Terminer la mission',event:'Détail de l’opération',received:'Invitation',contact:'Connexion',decision:'Confirmation',
};
type Page=keyof typeof pageTitles;
type Route={page:Page;space?:string;line?:string;peer?:string;event?:string};
function Login({onClose}:{onClose:()=>void}){
 const bound=useAppStore(s=>s.programmes.connect?.uid);
 const {busy,error}=useConnect();
 const [register,setRegister]=useState(!bound),[login,setLogin]=useState(''),[name,setName]=useState(''),[password,setPassword]=useState('');
 return <View style={u.racine}><View style={v.header}><TouchableOpacity accessibilityLabel="Retour à F4" accessibilityRole="button" onPress={onClose} style={v.icon}><Glyph name="chevron-back"/></TouchableOpacity><Text style={u.titre}>F4 <Text style={{color:C.accent}}>Connect</Text></Text></View>
 <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[u.contenu,u.large,{maxWidth:500}]}>
  <Carte><View style={u.ligne}><Glyph name="people-outline" size={30}/><View style={{flex:1}}><Text style={u.section}>{register?'Créer mon compte':'Me connecter'}</Text><Text style={u.meta}>{trial?'Essai privé · 320 000 FCFA fictifs au départ. Créez un identifiant différent sur chaque téléphone.':'Partagez un projet en gardant vos comptes privés.'}</Text></View></View></Carte>
  {register&&<Champ label="Prénom visible" value={name} onChange={setName}/>}
  <TextInput accessibilityLabel="Identifiant Connect" style={u.champ} placeholder="Identifiant Connect" placeholderTextColor={C.inkMuted} autoCapitalize="none" autoCorrect={false} value={login} onChangeText={setLogin}/>
  <TextInput accessibilityLabel="Mot de passe" secureTextEntry autoComplete={register?'new-password':'current-password'} style={u.champ} placeholder="Mot de passe · 12 caractères minimum" placeholderTextColor={C.inkMuted} value={password} onChangeText={setPassword}/>
  {!bound&&!trial&&<Text style={u.meta}>Ce F4 sera associé à ce compte. Le solde actuel est conservé. Seules les nouvelles confirmations modifieront votre solde.</Text>}
  {!!error&&<Message erreur texte={error}/>}
  <Action label={register?'Créer mon compte':'Me connecter'} disabled={busy||!login||!password||register&&!name} onPress={()=>void send({type:register?'register':'login',name,login,password})}/>
  {!bound&&<Action secondaire label={register?'J’ai déjà un compte':'Créer mon compte'} onPress={()=>setRegister(!register)}/>}
 </ScrollView></View>;
}
export default function ConnectScreen({onClose,program}:{onClose:()=>void;program?:Programme}){
 const session=useConnect(),bound=useAppStore(s=>s.programmes.connect?.uid);
 const [token,setToken]=useState(currentLink),[initial,setInitial]=useState<string>();
 useEffect(()=>{
  if(!invitedTrial)return;
  const receive=()=>{setToken(currentLink());setInitial(undefined)};
  window.addEventListener('hashchange',receive);
  return ()=>window.removeEventListener('hashchange',receive);
 },[]);
 useEffect(()=>{if(bound&&!session.expired)void send({type:'sync'})},[bound]);
 if(token)return <WelcomeLink key={token} token={token} bound={!!bound} finish={id=>{
  window.history.replaceState(null,'',window.location.pathname);setInitial(id);setToken('');
 }}/>;
 if(!session.data||session.data.uid!==bound)return invitedTrial?<InvitationLogin bound={!!bound} onBack={onClose} program={program?.titre}/>:<Login onClose={onClose}/>;
 return <Dashboard program={program} key={bound} data={session.data} onClose={onClose} initial={initial}/>;
}
function Dashboard({data:d,onClose,initial,program}:{program?:Programme;data:Snapshot;onClose:()=>void;initial?:string}){
 const {busy,error}=useConnect(),balance=useAppStore(s=>s.soldeActuel);
 const linked=program?d.spaces.find(s=>s.owner===d.uid&&s.native?.key===program.id):undefined;
 const [history,setHistory]=useState<Route[]>(initial?[{page:'home'},{page:'space',space:initial}]:program?[{page:linked?.state==='active'?'rights':'share',space:linked?.id}]:[{page:'home'}]);
 const [message,setMessage]=useState(''),[createdLink,setCreatedLink]=useState(!!linked&&!!d.shares?.some(s=>s.space===linked.id&&s.token));
 const route=history[history.length-1],{page}=route,root=tabs.some(t=>t[0]===page);
 const [kind,setKind]=useState<Kind>('house'),[role,setRole]=useState<Role>('read'),[name,setName]=useState(''),[label,setLabel]=useState(''),[value,setValue]=useState(''),[date,setDate]=useState(jourISO()),[income,setIncome]=useState(false);
 const [expanded,setExpanded]=useState(false),[notice,setNotice]=useState('');
 const scroll=useRef<ScrollView>(null);
 useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false});setExpanded(false)},[route]);
 const go=(page:Page,extra:Partial<Route>={},reset=false)=>{
  setNotice('');setHistory(h=>[...(reset?[]:h),{page,...extra}]);
 };
 const back=()=>{setNotice('');if(history.length>1)setHistory(h=>h.slice(0,-1));else if(program)onClose();else if(!root)go('home',{},true);else onClose()};
 const handle=(id?:string|null)=>'@'+(d.users.find(u=>u.id===id)?.login||'');
 const user=(id?:string|null)=>d.users.find(u=>u.id===id)?.name||'Membre';
 const other=(p:Space)=>p.peer?user(p.owner===d.uid?p.peer:p.owner):'Destinataire à confirmer';
 const contacts=d.contacts.filter(c=>c.state==='accepted').map(c=>c.sender===d.uid?c.recipient:c.sender);
 const invites=d.contacts.filter(c=>c.state==='pending');
 const p=d.spaces.find(p=>p.id===route.space);
 const event=d.events.find(e=>e.id===route.event);
 const line=p?.lines.find(l=>l.id===route.line);
 const n=Number(value.replace(/\s/g,'')),valid=Number.isSafeInteger(n)&&n>0;
 const canSpend=available();
 const transactions=d.events.filter(e=>e.state==='pending'&&e.reviewer===d.uid);
 const invitations=d.spaces.filter(p=>p.state==='invited'&&p.peer===d.uid);
 const waiting=transactions.length+invitations.length+invites.filter(c=>c.recipient===d.uid).length;
 const request=async(payload:{type:string;[key:string]:unknown},next:Page,options:Partial<Route>={},note='')=>{
  if(await send(payload)){go(next,options,true);setNotice(note)}
 };
 const button=(title:string,fn:()=>void,secondary=false,disabled=false)=><Action label={title} onPress={fn} secondaire={secondary} disabled={!!busy||disabled}/>;
 const link=(title:string,fn:()=>void)=><TouchableOpacity accessibilityRole="button" onPress={fn} style={v.link}><Text style={v.gold}>{title}</Text></TouchableOpacity>;
 const moneyField=<Champ label="Montant en FCFA" value={value} onChange={setValue} clavier="number-pad"/>;
 const when=(title:string,min=jourISO())=><DateProgramme label={title} value={date} onChange={setDate} minISO={min} raccourcis="prevision"/>;
 const selectMoney=(p?:Space,peer?:string)=>{
  const diag=p?situation(p,d).diagnostic:undefined;
  setValue(diag?.manque?String(diag.manque):'');go('amount',{space:p?.id,peer});
 };
 const open=(p:Space)=>go(p.state==='active'?'space':'received',{space:p.id});
 const contact=(peer:string)=> <LineButton key={peer} icon="person-outline" title={user(peer)} sub={handle(peer)+' · '+(page==='gift'?'Don personnel':page==='participant'?'Choisir ce proche':'Espaces et dons')} onPress={()=>{
  if(page==='gift')selectMoney(undefined,peer);
  else if(page==='participant')go('decision',{peer});
  else go('contact',{peer});
 }}/>;
 const list=(rows:React.ReactNode[],limit=3)=><View style={v.stack}>{expanded?rows:rows.slice(0,limit)}{rows.length>limit&&link(expanded?'Voir moins':'Voir tout ('+rows.length+')',()=>setExpanded(!expanded))}</View>;
 const entry=(e:Entry)=><LineButton key={e.id} icon={e.kind==='gift'?'gift-outline':e.state==='pending'?'time-outline':'receipt-outline'} title={e.kind==='gift'?'Don '+(e.actor===d.uid?'à '+user(e.reviewer):'de '+user(e.actor)):actions[e.kind]+' · '+e.title} sub={statuses[e.state]+' · '+fmt(jourISO(new Date(e.confirmed||e.created)))} end={e.n?money(e.n):undefined} onPress={()=>go('event',{event:e.id})}/>;
 const project=(p:Space)=>{
  const f=situation(p,d),target=f.spent+f.rest;
  const summary=p.state==='invited'?'Invitation en attente':p.closed?'Clôturé':p.kind==='mandate'?(p.owner===d.uid?'Confié à ':'Géré pour ')+other(p):types[p.kind]+' · '+other(p);
  return <LineButton key={p.id} icon={p.kind==='house'?'home-outline':p.kind==='mandate'?'briefcase-outline':'flag-outline'} title={p.name} sub={summary} end={p.state==='active'&&!p.closed?'Financé · '+money(f.fund+f.received)+' / '+money(target):undefined} ratio={p.state==='active'&&!p.closed?(f.fund+f.received)/Math.max(1,target):undefined} onPress={()=>open(p)}/>;
 };
 const roleChoice=(current:Role,choose:(r:Role)=>void)=><View style={v.stack}>{(['read','pay','manage'] as const).map((r,i)=><LineButton key={r} active={current===r} icon={current===r?'checkmark-circle-outline':'shield-outline'} title={roles[r]} sub={['Voir le plan et le bilan','Consulter, payer et encaisser','Planifier, décaler et régler'][i]} onPress={()=>choose(r)}/>)}</View>;
 function screen():React.ReactNode{
  if(page==='personal')return <Carte><Glyph name="person-circle-outline" size={40}/>
   <Text style={u.section}>Votre situation personnelle</Text>
   <Text style={u.meta}>Déclarez vos dépenses et vos ressources pour établir votre diagnostic. Seul votre programme reste partagé.</Text>
   <Text style={u.meta}>Dans cet essai, utilisez des données fictives. Votre consultation reste sur cet appareil.</Text>
   {button('Commencer mon diagnostic',()=>{onClose();reevaluerPlan('personnel','complet')})}
   {button('Plus tard',back,true)}</Carte>;
  if(page==='share'){
   const target=route.space||linked?.id;
   const latest=d.shares?.slice().reverse().find(s=>!target||s.space===target);
   const project=d.spaces.find(x=>x.id===latest?.space);
   if(createdLink&&latest&&project)return <ShareCard key={latest.id} name={project.name} share={latest}
    revoke={()=>void send({type:'revokeLink',space:project.id,id:latest.id})}
    renew={()=>{setRole(latest.role);setMessage(latest.message);setCreatedLink(false);go('share',{space:project.id})}}/>;
   const purpose=p?.kind||kind;
   const generate=async()=>{
    const ok=program&&(!p||p.native?.key===program.id)?await shareProgram(program,role,message.trim(),linked?.version):await send(p?{type:'issueLink',space:p.id,role,message:message.trim()}:{type:'createLink',kind,name,bill:label,n,due:date,role,peer:route.peer,message:message.trim()});
    if(ok)setCreatedLink(true);
   };
   return <><Carte><Text style={u.section}>{p?.name||program?.titre||name}</Text>
    {program&&<Text style={u.meta}>Budget de {money(program.budget)} · Vous partagez les fonds, les échéances et l’historique de ce projet. Votre solde personnel reste privé.</Text>}
    {purpose==='mandate'?<Text style={u.meta}>Le gestionnaire règle les dépenses et restitue le reliquat.</Text>:roleChoice(role,setRole)}</Carte>
    <TextInput accessibilityLabel="Message facultatif" placeholder="Message facultatif" maxLength={160} placeholderTextColor={C.inkMuted} style={u.champ} value={message} onChangeText={setMessage}/>
    <Text style={u.meta}>{route.peer?'Pour '+user(route.peer):'Un destinataire'} · 7 jours. Le nom du programme et votre message sont visibles avant acceptation.</Text>
    {button('Créer le lien',()=>void generate())}</>;
  }
  if(page==='home'){
   const visible=d.spaces.filter(s=>s.state==='active'||s.state==='invited'&&s.owner===d.uid);
   const family=visible.find(s=>s.kind==='house'&&s.state==='active'&&s.role!=='none');
   const f=family&&situation(family,d),risk=f?.diagnostic.dateRisque;
   const programs=visible.filter(x=>x!==family&&x.owner===d.uid);
   const received=visible.filter(x=>x!==family&&x.owner!==d.uid);
   const pending=f?.log.find(e=>e.state==='pending');
   return <>
    {waiting>0&&<LineButton icon="notifications-outline" title={waiting===1?'Une demande à traiter':waiting+' demandes à traiter'} onPress={()=>go('activity',{},true)}/>}
    {family&&f?<Carte><NightHouse/><TouchableOpacity accessibilityRole="button" accessibilityLabel={family.name} onPress={()=>open(family)} style={{gap:14}}>
     <Text style={[u.section,{maxWidth:'70%'}]}>{family.name}  ›</Text><Money label="Solde commun" n={f.balance}/>
     <Text style={[v.bold,{fontSize:14,color:risk?C.negative:C.positive}]}>{risk?money(f.diagnostic.manque)+' à couvrir · '+(risk===jourISO()?'aujourd’hui':fmt(risk)):f.diagnostic.horizonTronque?'Projection partielle':f.rest?'Échéances couvertes':'Aucune dépense en attente'}</Text>
    </TouchableOpacity>{pending?button('Voir la confirmation',()=>go('event',{event:pending.id})):risk?button('Contribuer au foyer',()=>selectMoney(family)):button('Ouvrir le foyer',()=>open(family))}</Carte>:null}
    <View style={v.stack}><View style={u.ligne}><Text style={u.section}>{family?'Mes programmes':'Mes espaces'}</Text>{link('＋ Créer',()=>go('create'))}</View>
    {programs.length?list(programs.map(project)):!family&&!received.length?<Carte><Glyph name="people-outline" size={30}/><Text style={u.section}>Votre premier espace</Text><Text style={u.meta}>Une caisse commune, un projet à deux ou un budget à confier.</Text>{button(contacts.length?'Créer un espace':'Inviter un proche',()=>{setLabel('');go(contacts.length?'create':'invite')})}</Carte>:null}</View>
    {received.length>0&&<View style={v.stack}><Text style={u.section}>Programmes reçus</Text>{list(received.map(project))}</View>}
    {invitedTrial&&<LineButton icon="person-circle-outline" title="Découvrir mon F4 personnel" sub="Consultation et diagnostic privés" onPress={()=>go('personal')}/>}
    <LineButton icon="gift-outline" title="Faire un don personnel" sub="Directement dans le F4 du bénéficiaire" onPress={()=>go('gift')}/>
    <View style={{flexDirection:'row',gap:7,alignItems:'center'}}><Glyph name="lock-closed-outline" size={15} color={C.inkMuted}/><Text style={u.meta}>Vos soldes personnels restent privés.</Text></View>
   </>;
  }
  if(page==='profile')return <><Carte><Money label={'Mon solde · '+user(d.uid)} n={balance}/><Detail label="Identifiant à communiquer" value={'@'+d.login}/><Detail label="Disponible après réservations" value={money(canSpend)}/></Carte><Text style={u.meta}>Mes comptes et mon historique restent sur cet appareil. Les opérations de chaque espace sont visibles par ses membres.</Text>{button('Actualiser',()=>void send({type:'sync'}))}{button('Se déconnecter',()=>void send({type:'logout'}),true)}</>;
  if(page==='contacts'||page==='gift'||page==='participant')return <>
   <View style={u.ligne}><Text style={u.section}>{page==='gift'?'À qui donner ?':page==='participant'?'Avec qui ?':'Mes connexions'}</Text>{link('＋ Inviter',()=>{setLabel('');go('invite')})}</View>
   {page==='contacts'&&invites.map(c=><Carte key={c.id}><Text style={u.section}>{c.sender===d.uid?'Invitation envoyée à '+user(c.recipient):user(c.sender)+' ('+handle(c.sender)+') souhaite vous ajouter'}</Text>
   {c.recipient===d.uid&&button('Accepter la connexion',()=>void request({type:'link',id:c.id,accept:true},'contacts'))}
   {button(c.sender===d.uid?'Annuler la demande':'Refuser',()=>void request({type:'link',id:c.id,accept:false},'contacts'),true)}</Carte>)}
   {invitedTrial&&page==='participant'&&<LineButton title="Partager par lien" icon="link-outline" sub="Avec ou sans compte F4 Connect" onPress={()=>{setMessage('');setCreatedLink(false);go('share')}}/>}
   {contacts.length?list(contacts.map(contact)):page!=='participant'||!invitedTrial?<Text style={u.meta}>Vous pourrez choisir un proche dès qu’il aura accepté votre invitation.</Text>:null}
   <Text style={u.meta}>Une connexion seule ne donne aucun accès à vos finances.</Text>
  </>;
  if(page==='invite')return <Carte><Champ label="Identifiant Connect du proche" value={label} onChange={setLabel}/><Text style={u.meta}>Votre prénom sera visible. Seul ce proche pourra accepter.</Text>{button('Envoyer l’invitation',()=>void request({type:'invite',login:label.trim().replace(/^@/,'')},'contacts'),false,!label.trim())}</Carte>;
  if(page==='contact')return <><Text style={u.titre}>{user(route.peer)}</Text>{button('Faire un don personnel',()=>selectMoney(undefined,route.peer))}<Text style={u.section}>Espaces en commun</Text>{list(d.spaces.filter(p=>p.state==='active'&&p.role!=='none'&&[p.peer,p.owner].includes(route.peer!)).map(project))}</>;
  if(page==='activity'){
   const log=[...d.events].reverse().sort((a,b)=>Number(b.state==='pending')-Number(a.state==='pending'));
   return <><View style={u.ligne}><Text style={u.section}>Activité</Text>{link('Actualiser',()=>void send({type:'sync'}))}</View>
    {invites.length>0&&<LineButton title="Invitations de connexion" icon="people-outline" onPress={()=>go('contacts',{},true)}/>}
    {invitations.map(p=><LineButton key={p.id} title={p.name} sub={'Invitation de '+user(p.owner)+' · '+handle(p.owner)} icon="mail-outline" onPress={()=>open(p)}/>)}
    {(d.validations||[]).filter(x=>!x.mine).map(x=><Carte key={x.id}><Text style={u.section}>{x.title}</Text><Text style={u.meta}>Liste de {x.from} que vous avez validée · {(x.answer||[]).filter(l=>l.ok).length} ligne(s)</Text>{(x.answer||[]).map(l=><Detail key={l.id} label={l.label+(l.ok?' · Validé':' · Non validée')} value={money(l.n)}/>)}{x.journal.length?<Text style={u.meta}>Journal</Text>:null}{x.journal.map((j,i)=><Detail key={i} label={new Date(j.date).toLocaleDateString('fr-FR')+' · '+j.label} value={money(j.n)}/>)}</Carte>)}
    {log.length?list(log.map(entry),6):<Text style={u.meta}>Aucune opération enregistrée.</Text>}</>;
  }
  if(page==='create')return <><Text style={u.section}>Que voulez-vous gérer ?</Text>{(['house','shared','mandate'] as const).map((k,i)=><LineButton key={k} icon={k==='house'?'home-outline':k==='shared'?'people-outline':'briefcase-outline'} title={types[k]} sub={['Une caisse commune au quotidien','Financer et suivre un projet ensemble','Je finance, un proche réalise'][i]} onPress={()=>{setKind(k);setValue('');setLabel('');setName('');setRole('read');setDate(jourISO());go('budget')}}/>)}</>;
  if(page==='budget')return <><Champ label="Nom de l’espace" value={name} onChange={setName}/><Carte><Champ label="Première dépense" value={label} onChange={setLabel}/>{moneyField}{when('Échéance')}</Carte>{button('Choisir le participant',()=>go('participant'),false,!name.trim()||!label.trim()||!valid)}</>;
  if(page==='decision')return <><Carte><Money label={name+' · '+label} n={n}/><Detail label={kind==='mandate'?'Gestionnaire':'Participant'} value={user(route.peer)+' · '+handle(route.peer)}/></Carte>{kind==='mandate'?<Text style={u.meta}>Vous financez la mission. Le gestionnaire règle les dépenses et vous restitue le reliquat.</Text>:roleChoice(role,setRole)}{button('Envoyer l’invitation',()=>void request({type:'create',peer:route.peer,kind,name,bill:label,n,due:date,role},'home',{},'Invitation envoyée.'))}{invitedTrial&&button('Créer un lien pour '+user(route.peer),()=>{setCreatedLink(false);setMessage('');go('share',{peer:route.peer})},true)}</>;
  if(page==='amount'&&(!route.space||p)){
   const dest=p?.name||(user(route.peer)+' · '+handle(route.peer));
   return <><Carte><Text style={u.section}>{p?'Contribuer à ':'Don à '}{dest}</Text>{moneyField}<Detail label="Disponible personnel" value={money(canSpend)}/>{valid&&<Detail label="Après réservation" value={money(canSpend-n)} color={n>canSpend?C.negative:C.accent}/>}</Carte>
    <Text style={u.meta}>Les fonds seront réservés jusqu’à confirmation par {p?other(p):dest}. Enregistrez uniquement un envoi effectué. F4 ne réalise pas le virement bancaire.</Text>
    {button('Envoyer pour confirmation',()=>void request(p?{type:'fund',space:p.id,n}:{type:'gift',peer:route.peer,n},'activity',{},'En attente de confirmation.'),false,!valid||n>canSpend)}</>;
  }
  if(page==='event'&&event){
   const e=event,review=e.reviewer===d.uid;
   const decide=(accept:boolean)=>void request({type:'decide',id:e.id,accept},'activity',{},accept?'Réception confirmée.':'Réservation libérée.');
   return <><Carte><Glyph name={e.state==='pending'?'time-outline':'receipt-outline'} size={29}/>{e.n?<Money label={actions[e.kind]+' · '+e.title} n={e.n}/>:<Text style={u.section}>{e.title}</Text>}
    <Detail label="État" value={statuses[e.state]}/><Detail label="Enregistré par" value={user(e.actor)+' · '+handle(e.actor)}/>
    {!!e.reviewer&&<Detail label="Confirmation" value={user(e.reviewer)+' · '+handle(e.reviewer)}/>}
    {!!e.due&&<Detail label="Échéance" value={fmt(e.due)}/>}
    {!!e.left&&<Detail label="Reliquat" value={money(e.left)}/>}
    {!!e.planned&&<Detail label="Montant prévu" value={money(e.planned)}/>}
    {e.kind==='defer'&&e.before&&<Detail label="Date initiale" value={fmt(e.before)}/>}
    {e.kind==='access'&&<Detail label="Nouveaux droits" value={roles[e.after as Role]}/>}
    <Text style={u.petit}>{new Date(e.confirmed||e.created).toLocaleString('fr-FR')} · Réf. {e.id.slice(0,8)}</Text></Carte>
    {e.state==='pending'&&<>{review&&<><Text style={u.meta}>Confirmez seulement après réception effective des fonds.</Text>{button(e.kind==='return'?'Confirmer et clôturer':'Confirmer la réception',()=>decide(true))}</>}{button(review?'Refuser':'Annuler la demande',()=>decide(false),true)}</>}
    {d.spaces.some(x=>x.id===e.space)&&button('Voir l’espace',()=>go('space',{space:e.space!}),true)}</>;
  }
  if(!p)return <Message erreur texte="Cet espace n’est plus accessible."/>;
  const perm=rights(p,d.uid),f=situation(p,d),pending=f.log.find(e=>e.state==='pending'),locked=pending?.kind==='return';
  const goto=(page:Page)=>go(page,{space:p.id});
  const write=(type:string,params:Record<string,unknown>={},msg='')=>void request({type,space:p.id,...params},'space',{space:p.id},msg);
  const latest=d.shares?.slice().reverse().find(s=>s.space===p.id);
  const sharing=invitedTrial&&perm.owner&&!p.closed&&(p.kind!=='mandate'||p.state==='invited')&&
   <LineButton icon="share-outline" title={latest?.token?'Voir le lien':'Partager par lien'} sub={latest?.token?'En attente · partager ou révoquer':latest?.status==='expired'?'Lien expiré · renouveler':'Inviter un proche'} onPress={()=>{
    setRole(p.state==='invited'?p.role:'read');setMessage('');setCreatedLink(!!latest?.token);goto('share');
   }}/>;
  if(p.state==='invited')return <Carte><Text style={u.section}>{p.name}</Text><Detail label={types[p.kind]} value={p.peer?other(p)+' · '+handle(perm.owner?p.peer:p.owner):'En attente'}/><Detail label="Accès proposé" value={roles[p.role]}/><Text style={u.meta}>Seules les opérations de cet espace seront partagées.</Text>
   {sharing}
   {!perm.owner&&button('Accepter l’invitation',()=>write('join',{accept:true}))}
   {button(perm.owner?'Annuler l’invitation':'Refuser',()=>void request({type:'join',space:p.id,accept:false},'home'),true)}</Carte>;
  if(p.state!=='active')return <Message texte="Invitation refusée ou annulée."/>;
  if(page==='space')return <>
   <Carte><Money label={p.closed?'Programme clôturé':p.kind==='house'?'Solde commun':p.kind==='mandate'?'Fonds confiés disponibles':'Solde du programme'} n={f.balance}/>
    {p.native&&<Detail label="Budget" value={money(p.native.budget)}/>}
    <Detail label={p.closed?'Dépensé':'Reste à payer'} value={money(p.closed?f.spent:f.rest)}/>
    <Detail label={p.closed?'Restitué':'Solde projeté'} value={money(p.closed?f.returned:f.projected)} color={f.projected<0?C.negative:C.positive}/>
    {!p.closed&&!!f.diagnostic.dateRisque&&<Text style={{color:C.negative}}>Risque le {fmt(f.diagnostic.dateRisque)} · {money(f.diagnostic.manque)} à couvrir au total</Text>}
    {pending?button('Voir la confirmation',()=>go('event',{event:pending.id})):perm.fund?button(f.fund?'Ajouter des fonds':'Financer le programme',()=>selectMoney(p)):null}
   </Carte>
   {!p.closed&&<View style={v.stack}><View style={u.ligne}><Text style={u.section}>Échéances</Text>{perm.manage&&!locked&&link('＋ Ajouter',()=>{setLabel('');setValue('');setDate(jourISO());setIncome(false);goto('add')})}</View>
    {f.due.length?list(f.due.map(l=><LineButton key={l.id} title={l.label} icon={l.kind==='income'?'arrow-down-circle-outline':'wallet-outline'} sub={(l.kind==='income'?'À recevoir':'À payer')+' · '+fmt(l.due)} end={money(l.n-l.paid)} onPress={()=>go('line',{space:p.id,line:l.id})}/>)):<Text style={u.meta}>Tout est réglé.</Text>}</View>}
   <LineButton title="Bilan et opérations" icon="stats-chart-outline" sub={'Dépensé · '+money(f.spent)} onPress={()=>goto('report')}/>
   <LineButton title="Accès et partage" icon="shield-checkmark-outline" sub={other(p)+' · '+(perm.owner?roles[p.role]:'Responsable')} onPress={()=>goto('rights')}/>
   {invitedTrial&&<LineButton icon="person-circle-outline" title="Découvrir mon F4 personnel" onPress={()=>go('personal')}/>}
   {p.kind==='mandate'&&!perm.owner&&!p.closed&&!pending&&f.fund>0&&button('Terminer et restituer',()=>goto('close'),true)}
  </>;
  if(page==='report')return <>
   <Carte><Money label="Solde de l’espace" n={f.balance}/><Detail label="Fonds confirmés" value={money(f.fund)}/><Detail label="Autres entrées reçues" value={money(f.received)}/><Detail label="Dépenses réelles" value={money(f.spent)}/><Detail label="Restitué" value={money(f.returned)}/></Carte>
   {!p.closed&&<Carte><Detail label="Entrées attendues" value={money(f.expected)}/><Detail label="Reste à payer" value={money(f.rest)}/><Detail label="Solde projeté" value={money(f.projected)}/><Detail label="ISF" value={f.diagnostic.horizonTronque?'Horizon partiel':f.diagnostic.isf==null?'À financer':f.diagnostic.isf.toLocaleString('fr-FR',{maximumFractionDigits:1})+' %'}/><Detail label="Jours difficiles" value={String(p.native?.fresh?p.native.days:f.diagnostic.serie.filter(j=>j.solde<0).length)}/></Carte>}
   <Text style={u.section}>Opérations</Text>{list([...f.log].reverse().map(entry),5)}
   {!!p.native?.history.length&&<><Text style={u.section}>Historique F4</Text>{list(p.native.history.map((h,i)=><Carte key={i}><Detail label={h.label} value={money(h.n)}/><Text style={u.meta}>{h.kind} · {fmt(h.date)}</Text></Carte>))}</>}
  </>;
  if(page==='rights')return <>
   {sharing}
   {perm.owner&&Object.entries(p.guests||{}).map(([id,r])=><Carte key={id}><Detail label={user(id)} value={roles[r]}/>{!pending&&button('Retirer l’accès de '+user(id),()=>write('role',{guest:id,role:'none'}),true)}</Carte>)}
   <Carte><Detail label="Responsable" value={user(p.owner)}/><Detail label={user(p.peer)} value={p.kind==='mandate'?'Gestionnaire':roles[p.role]}/><Text style={u.meta}>Les soldes privés ne sont jamais partagés.</Text></Carte>
   {perm.owner&&p.kind!=='mandate'&&!p.closed&&(pending?<Message texte="Traitez les confirmations avant de modifier les accès."/>:<>{roleChoice(p.role,role=>write('role',{role}))}{p.role!=='none'&&button('Retirer l’accès',()=>write('role',{role:'none'}),true)}</>)}
  </>;
  if(page==='close')return <><Carte><Money label={'À restituer à '+user(p.owner)} n={f.balance}/><Detail label="Reçu" value={money(f.fund+f.received)}/><Detail label="Dépensé" value={money(f.spent)}/></Carte>
   <Text style={u.meta}>La clôture retire les échéances non réalisées du plan. Le bilan reste accessible. Tout reliquat doit être confirmé par le financeur.</Text>{button(f.balance?'Proposer la restitution':'Clôturer la mission',()=>write('close'))}</>;
  if(page==='add'&&perm.manage)return <><View style={u.wrap}><Choix label="Dépense" actif={!income} onPress={()=>setIncome(false)}/><Choix label="Entrée" actif={income} onPress={()=>setIncome(true)}/></View><Carte><Champ label="Libellé" value={label} onChange={setLabel}/>{moneyField}{when('Date prévue')}</Carte>{button('Ajouter au plan',()=>write('line',{kind:income?'income':'expense',label,n,due:date}),false,!label.trim()||!valid)}</>;
  if(!line||p.closed||locked||line.paid>=line.n)return <Message texte="Cette échéance n’est plus disponible."/>;
  const left=line.n-line.paid,receive=line.kind==='income',min=line.due>jourISO()?line.due:jourISO();
  if(page==='line')return <><Carte><Money label={line.label+' · '+(receive?'À recevoir':'À payer')} n={left}/><Detail label="Échéance" value={fmt(line.due)}/><Detail label="Prévu" value={money(line.n)}/><Detail label={receive?'Reçu':'Payé'} value={money(line.paid)}/></Carte>
   {line.personal&&<Text style={u.meta}>Règlement réservé au F4 personnel du responsable.</Text>}
   {!line.personal&&perm.pay&&(receive||f.balance>0)&&button(receive?'Enregistrer la réception':'Payer',()=>{setDate(min);setValue(String(receive?left:Math.min(left,f.balance)));go('pay',routeForLine())})}
   {perm.fund&&!receive&&left>f.balance&&button('Ajouter des fonds',()=>selectMoney(p),true)}
   {!line.personal&&perm.manage&&button('Décaler l’échéance',()=>{setDate(min);go('defer',routeForLine())},true)}
   {!perm.pay&&<Text style={u.meta}>Le gestionnaire enregistre les règlements.</Text>}</>;
  function routeForLine(){return {space:route.space,line:route.line}}
  if(page==='defer')return <><Carte><Money label={line.label} n={left}/>{when('Nouvelle échéance',min)}</Carte>{button('Confirmer la date',()=>write('defer',{line:line.id,due:date}),false,date<=line.due)}</>;
  return <><Carte><Text style={u.section}>{line.label}</Text>{moneyField}<Detail label="Solde après opération" value={money(f.balance+(receive?n:-n))}/>{valid&&n<left&&<><Detail label="Reste" value={money(left-n)}/>{perm.manage?when('Date du reliquat',min):<Detail label="Échéance conservée" value={fmt(line.due)}/>}</>}</Carte>
   {button(receive?'Valider la réception':'Valider le paiement',()=>write('pay',{line:line.id,n,due:perm.manage?date:line.due},'Opération enregistrée.'),false,!valid||n>left||!receive&&n>f.balance)}</>;
 }
 return <View style={u.racine} testID="f4-connect">
  <View style={v.header}>
   <TouchableOpacity style={v.icon} accessibilityRole="button" accessibilityLabel="Retour" onPress={back}><Glyph name="chevron-back" color={C.ink}/></TouchableOpacity>
   <View style={{flex:1}}>{root?<Text style={u.titre}>F4 <Text style={{color:C.accent}}>Connect</Text></Text>:<Text style={u.section}>{page==='space'&&p?p.name:pageTitles[page]}</Text>}</View>
   {root?<TouchableOpacity style={v.link} accessibilityRole="button" accessibilityLabel="Mon profil Connect" onPress={()=>go('profile')}><Text numberOfLines={1} style={[v.gold,{maxWidth:100}]}>{user(d.uid)} ⌄</Text></TouchableOpacity>:<TouchableOpacity style={v.icon} accessibilityRole="button" accessibilityLabel="Mes espaces Connect" onPress={()=>program?onClose():go('home',{},true)}><Glyph name="close" color={C.ink}/></TouchableOpacity>}
  </View>
  <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[u.contenu,u.large,{maxWidth:600}]}>
   {!!notice&&<Message texte={notice}/>}{!!error&&<Message erreur texte={error}/>}
   {screen()}
  </ScrollView>
  {trial&&<Text style={[u.petit,{textAlign:'center',paddingVertical:3}]}>Essai · Données fictives</Text>}
  {root&&<View style={v.nav}>{tabs.map(([key,icon,text])=><TouchableOpacity key={key} accessibilityRole="tab" accessibilityState={{selected:page===key}} accessibilityLabel={text} style={v.tab} onPress={()=>go(key,{},true)}><Glyph name={icon} color={page===key?C.accent:C.inkMuted}/><Text style={[u.meta,{color:page===key?C.accent:C.inkMuted}]}>{text}{key==='activity'&&waiting?' · '+waiting:''}</Text></TouchableOpacity>)}</View>}
 </View>;
}
