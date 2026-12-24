'use strict';
// Une transaction par commande. Les finances personnelles ne quittent jamais F4.
const {DatabaseSync}=require('node:sqlite');
const {randomUUID,randomBytes,scrypt,timingSafeEqual,createHash}=require('node:crypto');
const derive=require('node:util').promisify(scrypt);
const hash=x=>createHash('sha256').update(x).digest('hex');
function check(ok,message='Action non autorisée.',status=400){
 if(!ok)throw Object.assign(Error(message),{status});
}
const label=(x,max=60)=>{
 check(typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[\u0000-\u001f]/.test(x),'Vérifiez le libellé.');
 return x.trim();
};
function amount(n){
 check(Number.isSafeInteger(n)&&n>0&&n<=1e12,'Montant en FCFA invalide.');
 return n;
}
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Douala'}).format(new Date());
function date(x){
 check(typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&x>=today()&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x,'Choisissez une date valide à partir d’aujourd’hui.');
 return x;
}
function connect(file){
 const db=new DatabaseSync(file);
 db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
 db.exec([
  'CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, login TEXT UNIQUE, name TEXT, salt TEXT, secret BLOB)',
  'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid TEXT REFERENCES users, expires INTEGER)',
  'CREATE TABLE IF NOT EXISTS commands(uid TEXT, key TEXT, fingerprint TEXT, PRIMARY KEY(uid,key))',
  'CREATE TABLE IF NOT EXISTS links(id TEXT PRIMARY KEY, sender TEXT, recipient TEXT, state TEXT)',
  'CREATE TABLE IF NOT EXISTS spaces(id TEXT PRIMARY KEY, owner TEXT, peer TEXT, data TEXT)',
  'CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY, actor TEXT, reviewer TEXT, space TEXT, data TEXT)',
  'CREATE TABLE IF NOT EXISTS validations(token TEXT PRIMARY KEY, id TEXT UNIQUE, owner TEXT, recipient TEXT, expires INTEGER, data TEXT)'
 ].join(';'));
 const one=(q,...a)=>db.prepare(q).get(...a);
 const all=(q,...a)=>db.prepare(q).all(...a);
 const run=(q,...a)=>db.prepare(q).run(...a);
 function atomic(fn){
  db.exec('BEGIN IMMEDIATE');
  try{const value=fn();db.exec('COMMIT');return value}
  catch(e){db.exec('ROLLBACK');throw e}
 }
 const links=u=>all('SELECT * FROM links WHERE sender=? OR recipient=?',u,u);
 const connected=(u,v)=>links(u).some(l=>l.state==='accepted'&&[l.sender,l.recipient].includes(v)&&v!==u);
 const spaces=u=>all('SELECT data FROM spaces WHERE owner=? OR peer=?',u,u).map(r=>JSON.parse(r.data));
 const events=id=>all('SELECT data FROM events WHERE space=? ORDER BY rowid',id).map(r=>JSON.parse(r.data));
 function save(p){
  run('INSERT INTO spaces VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data',p.id,p.owner,p.peer,JSON.stringify(p));
 }
 function record(e){
  run('INSERT INTO events VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data',e.id,e.actor,e.reviewer,e.space,JSON.stringify(e));
 }
 const WEEK=7*86400000;
 function lines(x){
  check(Array.isArray(x)&&x.length>0&&x.length<=50,'Une liste compte de 1 à 50 lignes.');
  const seen=new Set();
  return x.map(l=>{
   const id=label(l?.id,80);check(!seen.has(id),'Ligne en double.');seen.add(id);
   check(Number.isFinite(l.q)&&l.q>0&&l.q<=1e6&&Number.isFinite(l.pu)&&l.pu>0&&l.pu<=1e12,'Vérifiez la quantité et le prix.');
   return {id,label:label(l.label,80),q:l.q,pu:l.pu,n:amount(l.n),...(l.g?{g:label(l.g,80)}:{})};
  });
 }
 const stored=r=>({...JSON.parse(r.data),id:r.id,expires:r.expires});
 const userName=id=>one('SELECT name FROM users WHERE id=?',id)?.name||'un proche';
 function validations(u){
  return all('SELECT * FROM validations WHERE owner=? OR recipient=? ORDER BY rowid',u,u).filter(r=>r.owner===u||connected(u,r.owner)||r.recipient===u).map(r=>{
   const v=stored(r),mine=r.owner===u;
   // Le journal des exécutions n'est partagé qu'avec un proche connecté.
   return {...v,mine,from:userName(r.owner),by:r.recipient?userName(r.recipient):undefined,journal:mine||connected(u,r.owner)?v.journal:[]};
  });
 }
 function publicRead(token){
  const r=one('SELECT * FROM validations WHERE token=?',hash(String(token)));
  check(r,'Ce lien de validation n’existe plus.',404);
  const v=stored(r);
  if(v.state!=='pending')return {state:'answered'};
  check(r.expires>Date.now(),'Ce lien a expiré.',410);
  return {state:'pending',title:v.title,from:userName(r.owner),lines:v.lines};
 }
 function view(u){
  const contacts=links(u).filter(l=>['accepted','pending'].includes(l.state));
  const visible=spaces(u).filter(p=>p.owner===u||p.state==='active'&&p.role!=='none'||p.state==='invited');
  // Un invité n'a pas encore accès aux écritures ni aux échéances.
  const shared=new Set(visible.filter(p=>p.state==='active').map(p=>p.id));
  const log=all('SELECT data FROM events WHERE actor=? OR reviewer=? OR space IN (SELECT id FROM spaces WHERE owner=? OR peer=?) ORDER BY rowid',u,u,u,u)
   .map(r=>JSON.parse(r.data)).filter(e=>shared.has(e.space)||e.actor===u||e.reviewer===u);
  const ids=new Set([u,...contacts.flatMap(l=>[l.sender,l.recipient]),...visible.flatMap(p=>[p.owner,p.peer]),...log.flatMap(e=>[e.actor,e.reviewer])]);
  const users=[...ids].filter(Boolean).map(id=>one('SELECT id,name,login FROM users WHERE id=?',id));
  return {uid:u,login:one('SELECT login FROM users WHERE id=?',u).login,users,validations:validations(u),contacts,events:log,spaces:visible.map(p=>p.state==='invited'&&p.peer===u?{...p,lines:[]}:p)};
 }
 function command(u,c){
  const id=randomUUID(),now=new Date().toISOString(),type=c.type;
  const add=(kind,space,reviewer,n,title,extra={})=>{
   const state=reviewer?'pending':'confirmed';
   record({id,kind,space,actor:u,reviewer,n,title,created:now,state,...(!reviewer?{confirmed:now}:{}),...extra});
  };
  if(type==='valshare'){
   check(typeof c.token==='string'&&/^[a-f0-9]{64}$/.test(c.token));
   const data={title:label(c.title,80),list:label(c.list,120),lines:lines(c.lines),state:'pending',created:now,journal:[]};
   run('INSERT INTO validations VALUES(?,?,?,?,?,?)',hash(c.token),id,u,null,Date.now()+WEEK,JSON.stringify(data));return;
  }
  if(type==='valanswer'){
   const r=one('SELECT * FROM validations WHERE token=?',hash(String(c.token)));
   check(r&&r.owner!==u,r?'Vous ne pouvez pas valider votre propre liste.':'Ce lien de validation n’existe plus.');
   const v=JSON.parse(r.data);
   check(v.state==='pending'&&r.expires>Date.now(),'Ce lien a déjà reçu sa réponse ou a expiré.');
   const answer=lines(c.lines).map((l,i)=>({...l,ok:c.lines[i].ok===true}));
   check(v.lines.every(o=>answer.some(l=>l.id===o.id)),'Gardez toutes les lignes reçues : décochez celles que vous refusez.');
   check(answer.some(l=>l.ok),'Cochez au moins une ligne.');
   Object.assign(v,{state:'answered',answer,note:c.note?label(c.note,200):undefined,answered:now});
   run('UPDATE validations SET recipient=?,data=? WHERE id=?',u,JSON.stringify(v),r.id);return;
  }
  if(type==='valcancel'||type==='valpaid'){
   const r=one('SELECT * FROM validations WHERE id=?',String(c.id));
   check(r&&r.owner===u,'Liste introuvable.');
   const v=JSON.parse(r.data);
   if(type==='valcancel'){check(v.state==='pending','La réponse est déjà arrivée.');run('DELETE FROM validations WHERE id=?',r.id);return}
   check(v.state==='answered'&&Array.isArray(c.paid)&&c.paid.length<=50);
   const paid={...v.paid};
   for(const x of c.paid){
    const l=v.answer.find(l=>l.id===x?.id&&l.ok);check(l&&Number.isFinite(x.n)&&x.n>=0&&x.n<=1e12,'Paiement invalide.');
    const delta=x.n-(paid[l.id]||0);if(delta){v.journal.push({date:now,label:l.label,n:delta});paid[l.id]=x.n}
   }
   v.paid=paid;v.journal=v.journal.slice(-200);
   run('UPDATE validations SET data=? WHERE id=?',JSON.stringify(v),r.id);return;
  }
  if(type==='invite'){
   const other=one('SELECT id FROM users WHERE login=?',label(c.login,40).toLowerCase());
   check(other&&other.id!==u,'Identifiant F4 introuvable ou identique au vôtre.');
   check(!links(u).some(l=>[l.sender,l.recipient].includes(other.id)&&['pending','accepted'].includes(l.state)),'Connexion déjà demandée ou active.');
   run('INSERT INTO links VALUES(?,?,?,?)',id,u,other.id,'pending');return;
  }
  if(type==='link'){
   const l=links(u).find(l=>l.id===c.id);
   check(l?.state==='pending'&&(u===l.recipient||c.accept===false),'Invitation indisponible.');
   run('UPDATE links SET state=? WHERE id=?',c.accept===true?'accepted':'refused',l.id);return;
  }
  if(type==='gift'||type==='create'){
   check(connected(u,c.peer),'Choisissez une connexion active.');
   if(type==='gift')return add('gift',null,c.peer,amount(c.n),'Don personnel');
   check(['house','shared','mandate'].includes(c.kind)&&['read','pay','manage'].includes(c.role));
   const line={id:randomUUID(),label:label(c.bill),n:amount(c.n),paid:0,due:date(c.due),kind:'expense'};
   save({id,name:label(c.name),owner:u,peer:c.peer,kind:c.kind,role:c.kind==='mandate'?'manage':c.role,state:'invited',created:now,lines:[line],closed:false});return;
  }
  if(type==='decide'){
   const e=JSON.parse(one('SELECT data FROM events WHERE id=?',label(c.id))?.data||'null');
   check(e?.state==='pending'&&(e.reviewer===u||e.actor===u&&c.accept===false),'Confirmation indisponible.');
   check(typeof c.accept==='boolean');
   e.state=c.accept?'confirmed':e.actor===u?'cancelled':'refused';
   e.decided=now;if(c.accept)e.confirmed=now;
   if(e.space){
    const p=spaces(u).find(v=>v.id===e.space);
    check(p?.state==='active'&&!p.closed&&p.role!=='none');
    if(c.accept&&e.kind==='return'){p.closed=true;save(p)}
   }
   record(e);return;
  }
  const p=spaces(u).find(p=>p.id===c.space);
  check(p&&!p.closed,'Espace indisponible.');
  const owner=u===p.owner,mandate=p.kind==='mandate';
  if(type==='join'){
   check(p.state==='invited'&&(!owner||c.accept===false)&&typeof c.accept==='boolean');
   p.state=c.accept?'active':'refused';save(p);return;
  }
  check(p.state==='active'&&(owner||p.role!=='none'));
  const log=events(p.id),pending=log.filter(e=>e.state==='pending');
  check(!pending.some(e=>e.kind==='return'),'Restitution en attente.');
  const balance=log.filter(e=>e.state==='confirmed').reduce((n,e)=>n+(['fund','receive'].includes(e.kind)?e.n:['pay','return'].includes(e.kind)?-e.n:0),0);
  if(type==='role'){
   check(owner&&!mandate&&!pending.length&&['manage','read','pay','none'].includes(c.role),'Traitez les confirmations avant de modifier les accès.');
   if(p.role!==c.role)add('access',p.id,null,0,'Accès modifié',{before:p.role,after:c.role});
   p.role=c.role;save(p);return;
  }
  if(type==='fund'){
   check((!mandate||owner)&&p.role!=='none'&&!pending.some(e=>e.actor===u),'Financement indisponible ou déjà en attente.');
   return add('fund',p.id,owner?p.peer:p.owner,amount(c.n),p.name);
  }
  const manage=mandate?!owner:owner||p.role==='manage';
  const pay=manage||!mandate&&p.role==='pay';
  if(type==='close'){
   check(mandate&&!owner&&!pending.length&&log.some(e=>e.kind==='fund'&&e.state==='confirmed'),'La mission doit être financée et ses confirmations terminées.');
   if(balance)return add('return',p.id,p.owner,balance,p.name);
   p.closed=true;save(p);return add('close',p.id,null,0,p.name);
  }
  if(type==='line'){
   check(manage&&['expense','income'].includes(c.kind));
   const line={id:randomUUID(),kind:c.kind,label:label(c.label),n:amount(c.n),due:date(c.due),paid:0};
   p.lines.push(line);save(p);return add('plan',p.id,null,0,line.label,{line:line.id,due:line.due,planned:line.n});
  }
  const l=p.lines.find(l=>l.id===c.line);
  check(l&&l.paid<l.n,'Échéance indisponible.');
  const before=l.due;
  if(type==='defer'){
   check(manage&&date(c.due)>l.due,'Choisissez une date ultérieure.');
   l.due=c.due;save(p);return add('defer',p.id,null,0,l.label,{line:l.id,before,due:l.due});
  }
  check(type==='pay'&&pay);
  const n=amount(c.n),income=l.kind==='income';
  check(n<=l.n-l.paid&&(income||n<=balance),'Montant supérieur au reste ou aux fonds disponibles.');
  l.paid+=n;
  if(l.paid<l.n){
   check((!manage&&c.due===l.due||manage&&date(c.due)>=l.due),'Vérifiez la date du reliquat et les droits de gestion.');
   l.due=c.due;
  }
  save(p);add(income?'receive':'pay',p.id,null,n,l.label,{line:l.id,before,due:l.due,left:l.n-l.paid});
 }
 const attempts=new Map();
 async function api(req,res){
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  try{
   check(req.method==='POST'&&req.headers['content-type']==='application/json'&&req.headers['x-f4']==='connect','Requête invalide.',403);
   const origin=process.env.F4_ORIGIN||'http://'+req.headers.host;
   check((process.env.F4_ORIGIN||/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host))&&req.headers.origin===origin,'Origine interdite.',403);
   let raw='';req.setEncoding('utf8');
   for await(const chunk of req){raw+=chunk;check(raw.length<=8192,'Requête trop longue.')}
   let c;try{c=JSON.parse(raw)}catch{check(false,'Requête invalide.')}
   check(c&&typeof c.type==='string');
   if(c.type==='valread'){
    const ip='r'+req.socket.remoteAddress,prev=attempts.get(ip),entry=prev&&prev.until>Date.now()?prev:{until:Date.now()+60000,count:0};
    attempts.set(ip,entry);check(++entry.count<=60,'Réessayez dans une minute.',429);
    return res.end(JSON.stringify(publicRead(c.token)));
   }
   if(c.type==='activate')c.type='register';
   const cookie=(req.headers.cookie||'').match(/(?:^|; )fc_session=([a-f0-9]{64})(?:;|$)/)?.[1]||'';
   const session=one('SELECT uid FROM sessions WHERE token=? AND expires>?',hash(cookie),Date.now());
   let uid=session?.uid;
   const setCookie=(token,age)=>res.setHeader('Set-Cookie','fc_session='+token+'; Path=/api/connect; HttpOnly; SameSite=Strict; Max-Age='+age+(origin.startsWith('https:')?'; Secure':''));
   if(c.type==='register'||c.type==='login'){
    const ip=req.socket.remoteAddress,prev=attempts.get(ip);
    const entry=prev&&prev.until>Date.now()?prev:{until:Date.now()+60000,count:0};
    attempts.set(ip,entry);check(++entry.count<=20,'Réessayez dans une minute.',429);
    const login=label(c.login,40).toLowerCase();
    check(/^[a-z0-9._-]{3,40}$/.test(login),'Identifiant de 3 à 40 caractères, sans espace ni accent.');
    check(typeof c.password==='string'&&c.password.length>=12&&c.password.length<=128,'Choisissez un mot de passe de 12 à 128 caractères.');
    const user=one('SELECT * FROM users WHERE login=?',login);
    const salt=user?.salt||randomBytes(16).toString('hex'),secret=await derive(c.password,salt,64,{N:32768,maxmem:64*1024*1024});
    if(c.type==='register'){
     check(!c.bound,'Ce F4 est déjà associé à un compte.');
     uid=randomUUID();
     check(run('INSERT OR IGNORE INTO users VALUES(?,?,?,?,?)',uid,login,label(c.name,32),salt,secret).changes,'Identifiant indisponible.');
    }else{
     check(user&&timingSafeEqual(user.secret,secret),'Identifiant ou mot de passe incorrect.',401);
     uid=user.id;check(!c.bound||uid===c.bound,'Un autre compte est associé à ce F4.');
    }
    const token=randomBytes(32).toString('hex');
    run('DELETE FROM sessions WHERE token=? OR expires<=?',hash(cookie),Date.now());
    run('INSERT INTO sessions VALUES(?,?,?)',hash(token),uid,Date.now()+86400000);setCookie(token,86400);
   }else{
    check(uid,'Connectez-vous à F4 Connect.',401);
    if(c.type==='logout'){run('DELETE FROM sessions WHERE token=?',hash(cookie));setCookie('',0);return res.end('{}')}
    check(uid===c.bound,'Compte différent du F4 local.',403);
    if(c.type!=='sync'){
     check(typeof c.key==='string'&&/^[a-zA-Z0-9-]{12,80}$/.test(c.key));
     atomic(()=>{
      const old=one('SELECT fingerprint FROM commands WHERE uid=? AND key=?',uid,c.key);
      if(old){check(old.fingerprint===hash(raw),'Référence déjà utilisée.');return}
      command(uid,c);run('INSERT INTO commands VALUES(?,?,?)',uid,c.key,hash(raw));
     });
    }
   }
   res.end(JSON.stringify(atomic(()=>view(uid))));
  }catch(e){res.statusCode=e.status||500;res.end(JSON.stringify({error:e.status?e.message:'Service momentanément indisponible.'}))}
 }
 return {api,close:()=>db.close()};
}
module.exports={connect};
