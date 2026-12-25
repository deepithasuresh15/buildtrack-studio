import express from 'express';
import {createServer} from 'node:http';
import {Server} from 'socket.io';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import {randomBytes,randomUUID} from 'node:crypto';
import {openDB} from './db.mjs';
import {buildCorpus,answerQuestion} from './copilot.mjs';
import {kinds,error,requireText,safeNumber,add,get,update,found,list,event,seed,day,materialText,ensureUniqueMaterial,isLowStock} from './model.mjs';
import path from 'node:path';
import fs from 'node:fs';
import {normalizeEmail,accountName,validPassword,workspaceUser,workspaceAccounts,limiter} from './accounts.mjs';
const roles=['admin','manager','engineer','finance','viewer'];
const perms={admin:kinds,manager:kinds.filter(k=>!['invoices','expenses'].includes(k)),engineer:['attendance','tasks','dpr','requests','quality','messages','media','documents','purchases','expenses'],finance:['invoices','expenses','messages','purchases'],viewer:[]};
const fields={projects:['name','location','budget','start','end','status'],workforce:['name','trade','dailyRate'],attendance:['workerId','date','status'],tasks:['name','owner','due','status'],milestones:['name','due','status'],dpr:['date','summary','workers','progress'],materials:['name','unit','stock','reorder'],requests:['materialId','quantity','reason'],vendors:['name','email'],orders:['requestId','vendorId','unitPrice'],receipts:['orderId','quantity','reference'],invoices:['orderId','quantity','unitPrice','reference'],purchases:['materialId','quantity','unitPrice','vendor','reference','date'],expenses:['name','amount','date'],quality:['name','severity','status'],contracts:['name','vendor','value','status'],documents:['name','revision','url','description','textContent'],messages:['text'],media:['name','url','description']};
const dateFields=new Set(['date','due','start','end']);
const numberFields=new Set(['budget','dailyRate','workers','progress','stock','reorder','quantity','unitPrice','amount','value']);
const configValues={attendance:{status:['present','absent','half-day']},tasks:{status:['open','in-progress','done']},milestones:{status:['open','in-progress','done']},quality:{status:['open','resolved'],severity:['low','medium','high','critical']},contracts:{status:['active','complete','cancelled']},projects:{status:['active','complete','on-hold']}};
const isURL=v=>{try{return ['http:','https:'].includes(new URL(v).protocol)}catch{return false}};
function validate(kind,b,{patch=false}={}){let out={}; for(const f of fields[kind]){
 if(f==='textContent'){if(!(f in b))continue;if(typeof b[f]!=='string'||b[f].length>12000)throw error(400,'Document text must be at most 12000 characters');out[f]=b[f].trim();continue}
 if(!(f in b)){if(!patch)throw error(400,f+' required');continue}
 if(numberFields.has(f)){out[f]=safeNumber(b[f],f);if(f==='quantity'&&out[f]<=0)throw error(400,'quantity must be positive');if(f==='progress'&&out[f]>100)throw error(400,'progress must be at most 100');}
 else{out[f]=requireText(b[f],f);if(dateFields.has(f)&&(!/^\d{4}-\d\d-\d\d$/.test(out[f])||Number.isNaN(Date.parse(out[f]))))throw error(400,'Invalid date');if(f==='url'&&!isURL(out[f]))throw error(400,'Use http/https URL');const opts=configValues[kind]?.[f];if(opts&&!opts.includes(out[f]))throw error(400,'Invalid '+f)}
 }return out}
export async function start({env=process.env,port=Number(env.PORT||5000)}={}){
 const db=await openDB(env), secret=env.JWT_SECRET||randomBytes(32).toString('hex'), demo=env.DEMO_MODE!=='false';
 if(demo)await seed(db,env.DEMO_PASSWORD||'BuildTrackDemo!2027');
 else {if(!env.JWT_SECRET||env.JWT_SECRET.length<32)throw Error('Non-demo mode requires JWT_SECRET of at least 32 characters');if(!(await db.one('SELECT id FROM users LIMIT 1'))){if(!env.OWNER_EMAIL||!env.OWNER_PASSWORD||env.OWNER_PASSWORD.length<12)throw Error('Set OWNER_EMAIL and OWNER_PASSWORD (12+ characters) to initialize an empty non-demo database');await db.run('INSERT INTO users VALUES (?,?,?,?,?,?)',[randomUUID(),env.OWNER_EMAIL.toLowerCase(),'Owner',await bcrypt.hash(env.OWNER_PASSWORD,12),'admin',JSON.stringify(['*'])])}}
 const app=express();app.disable('x-powered-by');app.use(express.json({limit:'100kb'}));const server=createServer(app);const io=new Server(server);
 const safeUser=u=>workspaceUser(db,u);
 async function userFrom(token){try{const claims=jwt.verify(token,secret,{algorithms:['HS256']});const u=await db.one('SELECT * FROM users WHERE id=?',[claims.sub]);if(!u)throw Error();return await safeUser(u)}catch{throw error(401,'Please sign in again')}}
 const allowed=(u,p)=>u.projects.includes(p);
 const auth=(req,res,next)=>db.serial(()=>userFrom((req.headers.authorization||'').replace(/^Bearer /,''))).then(u=>{req.user=u;next()},next);
 const wrap=fn=>(req,res,next)=>db.serial(()=>fn(req,res)).catch(next);
 const write=(u,k)=>{if(!perms[u.role]?.includes(k))throw error(403,'You do not have permission to modify this module')};
 async function requireProject(u,p){if(!allowed(u,p))throw error(403,'Project access denied');return found(db,p,'projects',p)}
 function audit(p,u,action,record){return event(db,p,'AUDIT',{actor:u.email,action,recordId:record?.id,kind:record?.kind})}
 function push(p){io.to(p).emit('refresh',{projectId:p})}
 const signupEnabled=demo||env.ALLOW_SIGNUP==='true';
 const loginIp=limiter({max:100,windowMs:600000}),loginAccount=limiter({max:8,windowMs:600000}), signupIp=limiter({max:8,windowMs:600000});
 const dummyHash=await bcrypt.hash(randomBytes(24).toString('hex'),12);
 const session=async u=>({user:await safeUser(u),token:jwt.sign({sub:u.id},secret,{expiresIn:'8h',algorithm:'HS256'})});
 app.get('/api/health',wrap(async(req,res)=>{await db.one('SELECT 1 AS ok');res.json({ok:true,db:db.isMySQL?'mysql':'sqlite',demo,signup:signupEnabled,authVersion:2})}));
 app.post('/api/register',wrap(async(req,res)=>{
  if(!signupEnabled)throw error(403,'Registration is disabled; contact the workspace owner');
  signupIp.take(req.ip);
  const body=req.body||{};
  if(Object.keys(body).some(k=>!['name','email','password'].includes(k)))throw error(400,'Registration accepts name, email and password only');
  const name=accountName(body.name),email=normalizeEmail(body.email),password=validPassword(body.password);
  if(email.endsWith('@buildtrack.local'))throw error(400,'Choose your own email address; this domain is reserved for demo users');
  if(await db.one('SELECT id FROM users WHERE email=?',[email]))throw error(409,'Unable to create account with this email. Sign in if you already have an account.');
  const id=randomUUID(),workspace=randomUUID(),hash=await bcrypt.hash(password,12);
  await db.tx(async()=>{await db.run('INSERT INTO users VALUES (?,?,?,?,?,?)',[id,email,name,hash,'admin',JSON.stringify(['*'])]);await db.run('INSERT INTO account_workspaces VALUES (?,?)',[id,workspace])});
  res.status(201).json(await session(await db.one('SELECT * FROM users WHERE id=?',[id])));
 }));
 app.post('/api/login',wrap(async(req,res)=>{
  loginIp.take(req.ip);const body=req.body||{},email=String(body.email||'').trim().toLowerCase();
  if(email.length>180||typeof body.password!=='string'||Buffer.byteLength(body.password,'utf8')>72)throw error(401,'Invalid email or password');
  const key=req.ip+':'+email;loginAccount.take(key);
  const u=await db.one('SELECT * FROM users WHERE email=?',[email]);
  const matches=await bcrypt.compare(body.password,u?.password||dummyHash);
  if(!u||!matches)throw error(401,'Invalid email or password');
  loginAccount.clear(key);res.json(await session(u))
 }));
 app.get('/api/me',auth,(req,res)=>res.json(req.user));
 app.get('/api/users',auth,wrap(async(req,res)=>{if(req.user.role!=='admin')throw error(403,'Owner only');res.json(await workspaceAccounts(db,req.user.workspaceId))}));
 app.post('/api/users',auth,wrap(async(req,res)=>{
  if(req.user.role!=='admin')throw error(403,'Workspace owner only');
  const {name,email,password,role,projectIds}=req.body||{};
  const normalized=normalizeEmail(email),displayName=accountName(name);validPassword(password);
  if(!roles.includes(role)||role==='admin')throw error(400,'Choose an assigned staff role');
  if(!Array.isArray(projectIds)||!projectIds.length||projectIds.length>30||projectIds.some(p=>typeof p!=='string'))throw error(400,'Assign at least one project');
  for(const p of projectIds)await requireProject(req.user,p);
  if(await db.one('SELECT id FROM users WHERE email=?',[normalized]))throw error(409,'Email already in use');
  const id=randomUUID(),hash=await bcrypt.hash(password,12);
  await db.tx(async()=>{await db.run('INSERT INTO users VALUES (?,?,?,?,?,?)',[id,normalized,displayName,hash,role,JSON.stringify([...new Set(projectIds)])]);if(req.user.workspaceId)await db.run('INSERT INTO account_workspaces VALUES (?,?)',[id,req.user.workspaceId])});
  res.status(201).json(await safeUser(await db.one('SELECT * FROM users WHERE id=?',[id])));
 }));
 app.get('/api/projects',auth,wrap(async(req,res)=>{const rows=await db.all("SELECT * FROM records WHERE kind='projects' ORDER BY created_at");res.json(rows.filter(r=>allowed(req.user,r.project_id)).map(r=>({...JSON.parse(r.body),id:r.id,projectId:r.project_id})))}));
 app.post('/api/projects',auth,wrap(async(req,res)=>{if(req.user.role!=='admin')throw error(403,'Only administrators create projects');const id=randomUUID();const row=await db.tx(async()=>{const p=await add(db,id,'projects',validate('projects',req.body),id);if(req.user.workspaceId)await db.run('INSERT INTO project_workspaces VALUES (?,?)',[id,req.user.workspaceId]);await audit(id,req.user,'create',p);return p});res.status(201).json(row)}));
 app.post('/api/copilot/:p',auth,async(req,res,next)=>{
  try{
   const question=req.body.question;
   if(typeof question!=='string'||!question.trim()||question.length>500)throw error(400,'Question must contain 1–500 characters');
   const p=req.params.p;
   const corpus=await db.serial(async()=>buildCorpus(db,p,await requireProject(req.user,p)));
   const modelEnv=req.user.workspaceId?{...env,BT_ALLOW_REMOTE_AI:'false'}:env;
   res.json(await answerQuestion(question,corpus,modelEnv));
  }catch(e){next(e)}
 });
 // A catalog-only entry permits authorized site record writers to select new materials
 // without granting them inventory balance or reorder-level privileges.
 app.post('/api/projects/:p/catalog-materials',auth,wrap(async(req,res)=>{
  const p=req.params.p;await requireProject(req.user,p);
  if(!perms[req.user.role]?.some(k=>k==='requests'||k==='purchases'))throw error(403,'You do not have permission to add materials to this site catalog');
  const input=req.body||{};
  if(Object.keys(input).some(k=>!['name','unit'].includes(k)))throw error(400,'Catalog creation accepts only material name and unit');
  const name=materialText(input.name,'Material name',100),unit=materialText(input.unit,'Unit',24);
  const row=await db.tx(async()=>{await ensureUniqueMaterial(db,p,name);const item=await add(db,p,'materials',{name,unit,stock:0,reorder:0,reorderConfigured:false});await audit(p,req.user,'catalog-create',item);return item});
  push(p);res.status(201).json(row);
 }));
 app.get('/api/projects/:p/:k',auth,wrap(async(req,res)=>{const {p,k}=req.params;await requireProject(req.user,p);if(k==='events'){if(!['admin','manager','finance'].includes(req.user.role))throw error(403,'Audit access denied');return res.json((await db.all('SELECT * FROM events WHERE project_id=? ORDER BY created_at DESC LIMIT 100',[p])).map(r=>({...r,body:JSON.parse(r.body)})))}if(!kinds.includes(k))throw error(404,'Unknown module');res.json(await list(db,p,k))}));
 app.post('/api/projects/:p/:k',auth,wrap(async(req,res)=>{const {p,k}=req.params;await requireProject(req.user,p);if(!kinds.includes(k)||k==='projects')throw error(404,'Unknown module');write(req.user,k);let body=validate(k,req.body);const record=await db.tx(async()=>{
 if(k==='materials'){body.name=materialText(body.name,'Material name',100);body.unit=materialText(body.unit,'Unit',24);await ensureUniqueMaterial(db,p,body.name);body.reorderConfigured=true}
 if(k==='attendance'){await found(db,p,'workforce',body.workerId);if((await list(db,p,k)).some(r=>r.workerId===body.workerId&&r.date===body.date))throw error(409,'Attendance already recorded for this worker/date')}
 if(k==='requests'){await found(db,p,'materials',body.materialId);body.status='pending'}
 if(k==='orders'){const request=await found(db,p,'requests',body.requestId);if(request.status!=='approved')throw error(409,'Only approved material requests can become orders');await found(db,p,'vendors',body.vendorId);if((await list(db,p,'orders')).some(r=>r.requestId===request.id))throw error(409,'Purchase order already exists for request');body={...body,materialId:request.materialId,quantity:request.quantity,received:0,status:'issued',total:request.quantity*body.unitPrice};await update(db,request,{status:'ordered'})}
 if(k==='receipts'){const order=await found(db,p,'orders',body.orderId);if(body.quantity>order.quantity-order.received+1e-8)throw error(409,'Quantity exceeds unreceived PO balance');if((await list(db,p,k)).some(r=>r.reference===body.reference))throw error(409,'Receipt reference already exists');const m=await found(db,p,'materials',order.materialId);const received=order.received+body.quantity;await update(db,order,{received,status:Math.abs(received-order.quantity)<1e-8?'received':'partial'});await update(db,m,{stock:m.stock+body.quantity});body.materialId=m.id;await event(db,p,'GRN_RECEIVED',body)}
 if(k==='invoices'){const order=await found(db,p,'orders',body.orderId);if((await list(db,p,k)).some(r=>r.reference===body.reference))throw error(409,'Invoice reference already exists');const invoices=(await list(db,p,k)).filter(r=>r.orderId===order.id&&r.status==='matched');const billed=invoices.reduce((s,r)=>s+r.quantity,0);if(body.quantity>order.received-billed+1e-8||Math.abs(body.unitPrice-order.unitPrice)>1e-8)throw error(409,'Three-way match failed: invoice quantity/price must match received PO balance');body={...body,status:'matched',total:body.quantity*body.unitPrice}}
 if(k==='purchases'){const m=await found(db,p,'materials',body.materialId);if((await list(db,p,k)).some(r=>r.reference===body.reference))throw error(409,'Purchase reference already exists');body.total=Math.round(body.quantity*body.unitPrice*100)/100;await update(db,m,{stock:m.stock+body.quantity});await add(db,p,'expenses',{name:'Direct purchase: '+m.name+' ('+body.reference+')',amount:body.total,date:body.date,purchaseRef:body.reference});await event(db,p,'DIRECT_PURCHASE',body)}
 if(k==='messages')body.author=req.user.name;
 if(k==='documents'){const revisions=(await list(db,p,k)).filter(r=>r.name===body.name&&r.revision===body.revision);if(revisions.length)throw error(409,'Document revision already exists')}
 const row=await add(db,p,k,body);await audit(p,req.user,'create',row);return row});push(p);res.status(201).json(record)}));
 app.patch('/api/projects/:p/:k/:id',auth,wrap(async(req,res)=>{const{p,k,id}=req.params;await requireProject(req.user,p);write(req.user,k);const row=await db.tx(async()=>{const rec=await found(db,p,k,id);let body;if(k==='requests'){if(!['admin','manager'].includes(req.user.role)||rec.status!=='pending'||!['approved','rejected'].includes(req.body.status))throw error(409,'Request cannot be decided');body={status:req.body.status,decidedBy:req.user.name};await event(db,p,'REQUEST_'+body.status.toUpperCase(),{requestId:id})}
 else if(k==='materials'&&req.body.consume!==undefined){if(!['admin','manager'].includes(req.user.role))throw error(403,'Only managers issue materials');const amount=safeNumber(req.body.consume,'consume');if(amount<=0||amount>rec.stock)throw error(409,'Invalid stock issue');body={stock:rec.stock-amount};if(isLowStock({...rec,stock:body.stock}))await event(db,p,'LOW_STOCK',{materialId:id,stock:body.stock,reorder:rec.reorder})}
 else if(k==='materials'&&req.body.reorder!==undefined){if(!['admin','manager'].includes(req.user.role)||Object.keys(req.body).some(f=>f!=='reorder'))throw error(403,'Only managers configure reorder levels');body={reorder:safeNumber(req.body.reorder,'Reorder level'),reorderConfigured:true}}
 else {if(!['tasks','milestones','quality','contracts','projects'].includes(k))throw error(409,'This record is append-only');body=validate(k,req.body,{patch:true});if(!Object.keys(body).length)throw error(400,'No editable fields')}
 const next=await update(db,rec,body);await audit(p,req.user,'update',next);return next});push(p);res.json(row)}));
 app.get('/api/summary/:p',auth,wrap(async(req,res)=>{const p=req.params.p, project=await requireProject(req.user,p);const [tasks,materials,orders,invoices,expenses,quality,attendance,dprs,milestones,purchases]=await Promise.all(['tasks','materials','orders','invoices','expenses','quality','attendance','dpr','milestones','purchases'].map(k=>list(db,p,k)));
 const committed=orders.reduce((s,r)=>s+r.total,0), recognized=invoices.reduce((s,r)=>s+r.total,0)+expenses.reduce((s,r)=>s+r.amount,0);
 const overdue=[...tasks,...milestones].filter(r=>r.status!=='done'&&r.due<day()).length,low=materials.filter(isLowStock),openIssues=quality.filter(r=>r.status==='open'), pending=orders.filter(o=>o.status!=='received').length;
 const clamp=n=>Math.min(100,Math.max(0,Math.round(n)));const risk={budget:clamp(project.budget?recognized/project.budget*100:recognized?100:0),schedule:clamp(overdue*20),safetyQuality:clamp(openIssues.reduce((s,r)=>s+({low:5,medium:10,high:25,critical:50}[r.severity]||10),0)),supplyChain:clamp(low.length*25+pending*10)};
 const evidence=[`Recognized costs ₹${recognized} of ₹${project.budget}; commitments ₹${committed}`,`${overdue} overdue tasks/milestones`,`${openIssues.length} open quality/safety issues`,`${low.length} low-stock materials, ${pending} open purchase orders`];
 res.json({project,committed,recognized,materialSpend:invoices.reduce((s,r)=>s+r.total,0)+purchases.reduce((s,r)=>s+r.total,0),attendanceTotal:attendance.length,absences:attendance.filter(r=>r.date===day()&&r.status==='absent').length,budget:project.budget,tasks:tasks.length,completed:tasks.filter(t=>t.status==='done').length,attendance:attendance.filter(r=>r.date===day()&&r.status==='present').length,latestDpr:dprs[0]||null,risk,totalRisk:clamp(Object.values(risk).reduce((s,v)=>s+v,0)/4),evidence,lowStock:low,openIssues:openIssues.length})}));
 app.get('/api/dashboard',auth,wrap(async(req,res)=>{const rows=await db.all("SELECT * FROM records WHERE kind='projects'");const projects=[];for(const r of rows.filter(r=>allowed(req.user,r.project_id))){const body=JSON.parse(r.body),costs=await list(db,r.id,'expenses'),invoices=await list(db,r.id,'invoices'),tasks=await list(db,r.id,'tasks'),purchases=await list(db,r.id,'purchases'),attendance=await list(db,r.id,'attendance');projects.push({...body,id:r.id,recognized:costs.reduce((s,x)=>s+x.amount,0)+invoices.reduce((s,x)=>s+x.total,0),materialSpend:invoices.reduce((s,x)=>s+x.total,0)+purchases.reduce((s,x)=>s+x.total,0),present:attendance.filter(x=>x.date===day()&&x.status==='present').length,absent:attendance.filter(x=>x.date===day()&&x.status==='absent').length,tasks:tasks.length,completed:tasks.filter(x=>x.status==='done').length})}res.json(projects)}));
 io.use((socket,next)=>db.serial(()=>userFrom(socket.handshake.auth?.token)).then(u=>{socket.user=u;next()},next));
 io.on('connection',socket=>socket.on('join',p=>{if(typeof p==='string'&&allowed(socket.user,p)){for(const room of socket.rooms)if(room!==socket.id)socket.leave(room);socket.join(p)}}));
 app.use('/api',(req,res)=>res.status(404).json({error:'Endpoint not found'}));
 const dist=path.resolve('dist');if(fs.existsSync(dist)){app.use(express.static(dist));app.get(/.*/,(req,res)=>res.sendFile(path.join(dist,'index.html')))}
 app.use((e,req,res,next)=>{if(!e.status)console.error(e.message);res.status(e.status||500).json({error:e.status?e.message:'Unexpected server error'})});
 let eventTimer;if(env.N8N_WEBHOOK_URL){const url=new URL(env.N8N_WEBHOOK_URL);if(!['http:','https:'].includes(url.protocol))throw Error('Invalid N8N_WEBHOOK_URL');eventTimer=setInterval(()=>db.serial(async()=>{const rows=await db.all("SELECT e.* FROM events e LEFT JOIN project_workspaces w ON e.project_id=w.project_id WHERE e.status='pending' AND e.kind<>'AUDIT' AND w.project_id IS NULL LIMIT 10");for(const r of rows){try{const result=await fetch(url,{method:'POST',headers:{'content-type':'application/json',...(env.N8N_WEBHOOK_SECRET?{'x-buildtrack-secret':env.N8N_WEBHOOK_SECRET}:{})},body:JSON.stringify({...r,body:JSON.parse(r.body)}),signal:AbortSignal.timeout(3000)});if(result.ok)await db.run("UPDATE events SET status='sent' WHERE id=?",[r.id])}catch{}}}).catch(console.error),10000);eventTimer.unref()}
 await new Promise(resolve=>server.listen(port,'127.0.0.1',resolve));return {server,db,port:server.address().port,close:async()=>{clearInterval(eventTimer);await new Promise(resolve=>io.close(resolve));await db.close()}};
}
