const assert=require('node:assert/strict'),http=require('node:http'),{randomUUID,randomBytes}=require('node:crypto');
const {connect}=require('../server/connect.cjs');
const service=connect(':memory:'),server=http.createServer(service.api);
let n=0;
function client(){
 let cookie='';const a={};
 a.call=async(type,args={},fail)=>{
  const origin='http://127.0.0.1:'+server.address().port;
  const res=await fetch(origin+'/api/connect',{method:'POST',headers:{origin,cookie,'Content-Type':'application/json','X-F4':'connect'},body:JSON.stringify({type,bound:a.uid,key:randomUUID(),...args})});
  const data=await res.json();n++;
  if(fail){assert(res.status>=400&&res.status<500,type+' devait être refusé');return data}
  assert(res.ok,type+': '+data.error);
  if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0];
  if(data.uid)a.uid=data.uid;return data;
 };
 a.start=name=>a.call('activate',{login:name,name,password:randomUUID()});
 return a;
}
server.listen(0,'127.0.0.1',async()=>{try{
 const moi=client(),elle=client(),autre=client(),public_=client(),token=randomBytes(32).toString('hex');
 await moi.start('moi');await elle.start('elle');await autre.start('autre');
 const lines=[{id:'a',label:'Appareil',q:1,pu:120000,n:120000},{id:'b',label:'Coque',q:2,pu:5000,n:10000}];
 await moi.call('valshare',{token,title:'Besoins',list:'l1',lines});
 const lu=await public_.call('valread',{token});
 assert.equal(lu.lines.length,2);assert.equal(JSON.stringify(lu).includes('solde'),false);
 await public_.call('valanswer',{token,lines},true);
 await moi.call('valanswer',{token,lines:lines.map(l=>({...l,ok:true}))},true);
 await elle.call('valanswer',{token,lines:[{...lines[0],ok:true}]},true);
 await elle.call('valanswer',{token,lines:[{...lines[0],ok:true},{...lines[1],ok:false}],note:'Plus tard'});
 await autre.call('valanswer',{token,lines:lines.map(l=>({...l,ok:true}))},true);
 assert.equal((await public_.call('valread',{token})).lines,undefined);
 let v=(await moi.call('sync')).validations[0];
 assert.equal(v.answer[1].ok,false);assert.equal(v.note,'Plus tard');assert.equal(v.by,'elle');
 assert.equal((await autre.call('sync')).validations.length,0);
 await moi.call('valpaid',{id:v.id,paid:[{id:'b',n:10000}]},true);
 await elle.call('valpaid',{id:v.id,paid:[{id:'a',n:1}]},true);
 v=(await moi.call('valpaid',{id:v.id,paid:[{id:'a',n:120000}]})).validations[0];
 assert.equal(v.journal.length,1);
 assert.deepEqual((await elle.call('sync')).validations[0].journal,[]);
 await moi.call('invite',{login:'elle'});const d=await elle.call('sync');await elle.call('link',{id:d.contacts[0].id,accept:true});
 assert.equal((await elle.call('sync')).validations[0].journal.length,1);
 await moi.call('valcancel',{id:v.id},true);
 const t2=randomBytes(32).toString('hex');v=(await moi.call('valshare',{token:t2,title:'x',list:'l2',lines})).validations[1];
 await moi.call('valcancel',{id:v.id});await public_.call('valread',{token:t2},true);
 console.log('Recette validation de liste : OK ('+n+' appels)');
}catch(e){console.error(e);process.exitCode=1}finally{server.close();service.close()}});
