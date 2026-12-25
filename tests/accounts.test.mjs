import {test} from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import {io} from 'socket.io-client';
import {start} from '../server/app.mjs';
const password='Synthetic-test-password!123';
const project=(name)=>({name,location:'Fictional city',budget:10000,start:'2027-01-01',end:'2027-12-31',status:'active'});
test('self-registration and bidirectional workspace isolation',async t=>{
 const app=await start({env:{DB_FILE:':memory:',JWT_SECRET:'registration-test-only',DEMO_PASSWORD:'Synthetic-demo-password'},port:0});t.after(()=>app.close());
 const base='http://127.0.0.1:'+app.port;
 async function api(path,{token,method='GET',body}={}){const r=await fetch(base+'/api'+path,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()}}
 const register=(email,name='Synthetic Owner',extra={})=>api('/register',{method:'POST',body:{name,email,password,...extra}});
 const login=(email,pw=password)=>api('/login',{method:'POST',body:{email,password:pw}});
 assert.equal((await api('/health')).body.signup,true);
 const legacy=await login('admin@buildtrack.local','Synthetic-demo-password');assert.equal(legacy.status,200);
 assert.equal((await register('bad-email')).status,400);
 assert.equal((await register('strength@example.invalid','Test',{password:'short'})).status,400);
 assert.equal((await register('reserved@buildtrack.local')).status,400);
 assert.equal((await register('elevation@example.invalid','Test',{role:'admin',projects:['*']})).status,400);
 const a=await register('Alice@example.invalid','Alice Synthetic'),b=await register('bob@example.invalid','Bob Synthetic');
 assert.equal(a.status,201);assert.equal(b.status,201);
 assert.equal(a.body.user.email,'alice@example.invalid');
 assert.equal(a.body.user.role,'admin');assert.deepEqual(a.body.user.projects,[]);
 assert.ok(a.body.user.workspaceId);assert.notEqual(a.body.user.workspaceId,b.body.user.workspaceId);
 assert.ok(!JSON.stringify(a.body).includes(password));
 assert.ok(!('password' in a.body.user));
 const stored=await app.db.one('SELECT password FROM users WHERE id=?',[a.body.user.id]);
 assert.notEqual(stored.password,password);assert.ok(await bcrypt.compare(password,stored.password));
 assert.equal((await register('ALICE@example.invalid')).status,409);
 assert.equal((await login('alice@example.invalid','wrong')).status,401);
 const a2=await login('alice@example.invalid');assert.equal(a2.status,200);
 const A=a2.body.token,B=b.body.token,L=legacy.body.token;
 assert.deepEqual((await api('/projects',{token:A})).body,[]);
 assert.deepEqual((await api('/dashboard',{token:A})).body,[]);
 const pa=await api('/projects',{token:A,method:'POST',body:project('Alice private site')});const pb=await api('/projects',{token:B,method:'POST',body:project('Bob private site')});
 assert.equal(pa.status,201);assert.equal(pb.status,201);
 const p=pa.body.id,q=pb.body.id;
 assert.deepEqual((await api('/projects',{token:A})).body.map(x=>x.id),[p]);
 assert.deepEqual((await api('/dashboard',{token:B})).body.map(x=>x.id),[q]);
 assert.deepEqual((await api('/projects',{token:L})).body.map(x=>x.id).sort(),['site-a','site-b']);
 for(const [token,alien] of [[A,'site-a'],[A,q],[B,p],[L,p]]){
   for(const route of ['/summary/'+alien,'/projects/'+alien+'/materials','/projects/'+alien+'/events'])assert.equal((await api(route,{token})).status,403);
   assert.equal((await api('/projects/'+alien+'/tasks',{token,method:'POST',body:{name:'Unauthorized',owner:'X',due:'2027-01-01',status:'open'}})).status,403);
   assert.equal((await api('/projects/'+alien+'/projects/'+alien,{token,method:'PATCH',body:{name:'Unauthorized'}})).status,403);
   assert.equal((await api('/projects/'+alien+'/catalog-materials',{token,method:'POST',body:{name:'Cement',unit:'bags'}})).status,403);
   assert.equal((await api('/copilot/'+alien,{token,method:'POST',body:{question:'Budget?'}})).status,403);
 }
 assert.deepEqual((await api('/users',{token:A})).body.map(x=>x.email),['alice@example.invalid']);
 assert.ok(!(await api('/users',{token:L})).body.some(x=>x.email==='alice@example.invalid'));
 const staff={name:'Synthetic Staff',email:'staff@example.invalid',password,role:'engineer',projectIds:[q]};
 assert.equal((await api('/users',{token:A,method:'POST',body:staff})).status,403);
 const made=await api('/users',{token:A,method:'POST',body:{...staff,projectIds:[p]}});
 assert.equal(made.status,201);assert.equal(made.body.workspaceId,a.body.user.workspaceId);
 const staffLogin=await login(staff.email);assert.equal(staffLogin.status,200);const S=staffLogin.body.token;
 assert.deepEqual((await api('/projects',{token:S})).body.map(x=>x.id),[p]);
 assert.equal((await api('/users',{token:S})).status,403);
 assert.equal((await api('/projects',{token:S,method:'POST',body:project('Unauthorized site')})).status,403);
 const messages='/projects/'+p+'/messages',foreign=io(base,{auth:{token:B},transports:['websocket']});
 try{
  await new Promise((resolve,reject)=>{foreign.once('connect',resolve);foreign.once('connect_error',reject)});
  foreign.emit('join',p);let leaked=false;foreign.on('refresh',()=>leaked=true);await new Promise(r=>setTimeout(r,80));
  assert.equal((await api(messages,{token:S,method:'POST',body:{text:'Private synthetic message'}})).status,201);
  await new Promise(r=>setTimeout(r,150));assert.equal(leaked,false);
  assert.equal((await api(messages,{token:B})).status,403);
 }finally{foreign.disconnect()}
 assert.equal((await api(messages,{token:A})).body[0].text,'Private synthetic message');
 assert.equal((await register('limit@example.invalid')).status,201);
 assert.equal((await register('blocked@example.invalid')).status,429);
});
test('registration disabled by default outside demo mode',async t=>{
 const app=await start({env:{DB_FILE:':memory:',JWT_SECRET:'a'.repeat(32),DEMO_MODE:'false',OWNER_EMAIL:'owner@example.invalid',OWNER_PASSWORD:password},port:0});t.after(()=>app.close());
 const r=await fetch('http://127.0.0.1:'+app.port+'/api/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Test',email:'test@example.invalid',password})});assert.equal(r.status,403);
});

test('existing SQLite data and new account persist across restart',async t=>{
 const {mkdtemp}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path');
 const folder=await mkdtemp(join(tmpdir(),'buildtrack-accounts-')),env={DB_FILE:join(folder,'synthetic-test.sqlite'),JWT_SECRET:'persist-test-only',DEMO_PASSWORD:'Synthetic-demo-password'};
 let app=await start({env,port:0});t.after(async()=>{if(app)await app.close()});
 async function api(path,body,token){const r=await fetch('http://127.0.0.1:'+app.port+'/api'+path,{method:body?'POST':'GET',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()}}
 const a=await api('/register',{name:'Persistent Synthetic',email:'persistent@example.invalid',password});
 assert.equal(a.status,201);
 const p=await api('/projects',project('Persistent Synthetic Site'),a.body.token);assert.equal(p.status,201);
 await app.close();app=null;app=await start({env,port:0});
 const b=await api('/login',{email:'persistent@example.invalid',password});assert.equal(b.status,200);assert.equal(b.body.user.workspaceId,a.body.user.workspaceId);
 assert.deepEqual((await api('/projects',null,b.body.token)).body.map(x=>x.id),[p.body.id]);
 const legacy=await api('/login',{email:'admin@buildtrack.local',password:'Synthetic-demo-password'});
 assert.equal(legacy.status,200);assert.deepEqual((await api('/projects',null,legacy.body.token)).body.map(x=>x.id).sort(),['site-a','site-b']);
});
