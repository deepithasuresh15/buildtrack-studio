import {error,requireText} from './model.mjs';
export const normalizeEmail=value=>{
 const text=requireText(value,'Email').toLowerCase();
 if(text.length>180||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text))throw error(400,'Enter a valid email address');
 return text;
};
export const accountName=value=>{
 const name=requireText(value,'Name');
 if(name.length>120)throw error(400,'Name must be at most 120 characters');
 return name;
};
export const validPassword=value=>{
 if(typeof value!=='string'||value.length<12||Buffer.byteLength(value,'utf8')>72)throw error(400,'Password must be at least 12 characters and no more than 72 UTF-8 bytes');
 return value;
};
export async function workspaceUser(db,u){
 const membership=await db.one('SELECT workspace_id FROM account_workspaces WHERE user_id=?',[u.id]);
 const workspaceId=membership?.workspace_id||null;
 const ids=JSON.parse(u.projects);
 const rows=workspaceId?await db.all("SELECT r.id FROM records r JOIN project_workspaces w ON r.id=w.project_id WHERE r.kind='projects' AND w.workspace_id=?",[workspaceId]):await db.all("SELECT r.id FROM records r LEFT JOIN project_workspaces w ON r.id=w.project_id WHERE r.kind='projects' AND w.project_id IS NULL");
 // A legacy wildcard is confined to unmapped projects; registered owners see only their workspace.
 const projects=rows.map(r=>r.id).filter(p=>ids.includes('*')||ids.includes(p));
 return {id:u.id,name:u.name,email:u.email,role:u.role,projects,workspaceId};
}
export async function workspaceAccounts(db,workspaceId){
 const rows=workspaceId?await db.all('SELECT u.* FROM users u JOIN account_workspaces w ON u.id=w.user_id WHERE w.workspace_id=?',[workspaceId]):await db.all('SELECT u.* FROM users u LEFT JOIN account_workspaces w ON u.id=w.user_id WHERE w.user_id IS NULL');
 return Promise.all(rows.map(u=>workspaceUser(db,u)));
}
// Bounded fixed-window limiter. No proxy trust; all requests remain loopback by default.
export function limiter({max,windowMs,maxKeys=10000}){
 const map=new Map();
 return {take(key){const now=Date.now();for(const [k,v] of map)if(now-v.start>=windowMs)map.delete(k);
  let v=map.get(key);if(!v){if(map.size>=maxKeys)throw error(429,'Too many attempts; try later');v={start:now,count:0};map.set(key,v)}
  if(v.count>=max)throw error(429,'Too many attempts; try later');v.count++;},clear(key){map.delete(key)}};
}
