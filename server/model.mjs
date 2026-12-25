import {randomUUID} from 'node:crypto';
import bcrypt from 'bcryptjs';
export const kinds=['projects','workforce','attendance','tasks','milestones','dpr','materials','requests','vendors','orders','receipts','invoices','purchases','expenses','quality','contracts','documents','messages','media'];
export const safeNumber=(v,label='Amount')=>{if(v===''||v===null||v===undefined||!Number.isFinite(Number(v))||Number(v)<0)throw error(400,label+' must be a nonnegative number');return Number(v)};
export const error=(status,message)=>Object.assign(new Error(message),{status});
export function requireText(v,label){if(typeof v!=='string'||!v.trim()||v.length>1000)throw error(400,label+' required (max 1000 characters)');return v.trim()}
export function materialText(value,label,max){
 if(typeof value!=='string')throw error(400,label+' is required');
 const result=value.normalize('NFKC').trim().replace(/\s+/g,' ');
 if(!result||result.length>max||/[\p{C}]/u.test(result))throw error(400,label+' must contain 1–'+max+' printable characters');
 return result;
}
export const materialNameKey=v=>String(v||'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
export const isLowStock=m=>m.reorderConfigured!==false&&Number(m.stock)<=Number(m.reorder);
export async function ensureUniqueMaterial(db,p,name){
 if((await list(db,p,'materials')).some(m=>materialNameKey(m.name)===materialNameKey(name)))throw error(409,'Material already exists on this site. Select the existing catalog entry.');
}
export const day=()=>new Date().toISOString().slice(0,10);
const now=()=>new Date().toISOString();
export const unpack=r=>r?{...JSON.parse(r.body),id:r.id,projectId:r.project_id,kind:r.kind,createdAt:r.created_at}:null;
export const list=async(db,p,k)=>(await db.all('SELECT * FROM records WHERE project_id=? AND kind=? ORDER BY created_at DESC',[p,k])).map(unpack);
export const get=async(db,p,k,id)=>unpack(await db.one('SELECT * FROM records WHERE project_id=? AND kind=? AND id=?',[p,k,id]));
export async function add(db,p,k,body,id=randomUUID()){await db.run('INSERT INTO records (id,project_id,kind,body,created_at) VALUES (?,?,?,?,?)',[id,p,k,JSON.stringify(body),now()]);return get(db,p,k,id)}
export async function update(db,r,body){const {id,kind,projectId,createdAt,...old}=r;await db.run('UPDATE records SET body=? WHERE id=?',[JSON.stringify({...old,...body}),id]);return get(db,projectId,kind,id)}
export const found=async (db,p,k,id)=>{const r=await get(db,p,k,id);if(!r)throw error(404,k+' record not found');return r};
export async function event(db,p,kind,body){const id=randomUUID();await db.run('INSERT INTO events (id,project_id,kind,body,created_at,status) VALUES (?,?,?,?,?,?)',[id,p,kind,JSON.stringify(body),now(),'pending']);return id}
export async function seed(db,password){if(await db.one('SELECT id FROM users LIMIT 1'))return;let hash=await bcrypt.hash(password,12);
 await db.tx(async()=>{for(const u of [['admin','admin@buildtrack.local','Asha Admin','admin',['*']],['pm','manager@buildtrack.local','Ravi Manager','manager',['site-a']],['site','engineer@buildtrack.local','Meera Engineer','engineer',['site-a']],['finance','finance@buildtrack.local','Kiran Finance','finance',['site-a','site-b']],['viewer','viewer@buildtrack.local','Dev Viewer','viewer',['site-b']]]) await db.run('INSERT INTO users VALUES (?,?,?,?,?,?)',[u[0],u[1],u[2],hash,u[3],JSON.stringify(u[4])]);
 const a=await add(db,'site-a','projects',{name:'Whitefield Residential',location:'Whitefield, Bengaluru',budget:4500000,start:day(),end:'2027-08-30',status:'active'},'site-a');
 await add(db,'site-b','projects',{name:'Yelahanka Office Park',location:'Yelahanka, Bengaluru',budget:6500000,start:day(),end:'2027-12-30',status:'active'},'site-b');
 await add(db,a.id,'materials',{name:'Cement',unit:'bags',stock:120,reorder:50},'mat-cement');
 await add(db,a.id,'materials',{name:'Rebar',unit:'kg',stock:450,reorder:100},'mat-rebar');
 await add(db,a.id,'vendors',{name:'Demo Materials Supply',email:'supplier@example.invalid'},'vendor-demo');
 await add(db,a.id,'workforce',{name:'Arun Kumar',trade:'Mason',dailyRate:900},'worker-demo');
 await add(db,a.id,'tasks',{name:'Foundation inspection',owner:'Meera',due:'2027-01-12',status:'open'});
 await add(db,a.id,'milestones',{name:'Foundation complete',due:'2027-01-30',status:'open'});
 await add(db,a.id,'contracts',{name:'Civil work package',vendor:'Demo contractor',value:1200000,status:'active'});
 await add(db,a.id,'dpr',{date:day(),summary:'Synthetic example: foundation excavation and layout checks completed; reinforcement inspection is pending.',workers:12,progress:18});
 await add(db,a.id,'documents',{name:'Foundation inspection checklist',revision:'A',url:'https://example.invalid/foundation-checklist',description:'Synthetic example document note: record excavation dimensions, reinforcement spacing, inspection sign-off and concrete pour readiness. Verify sign-off before reporting completion.',textContent:'Synthetic checklist example. Record excavation layout and dimensional check. Confirm reinforcement inspection record and document any outstanding defects before marking work complete. This is example project information, not engineering approval.'});
 await add(db,a.id,'messages',{text:'Welcome to the demonstration site. Synthetic records only.',author:'Asha Admin'});
 })
}
