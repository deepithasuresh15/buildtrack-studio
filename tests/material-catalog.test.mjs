import test from 'node:test';
import assert from 'node:assert/strict';
import {start} from '../server/app.mjs';

test('Site material catalog: authorized creation, duplicate/unit validation, safe stock/reorder and cross-site isolation',async t=>{
 const app=await start({env:{DB_FILE:':memory:',JWT_SECRET:'material-catalog-test',DEMO_PASSWORD:'secret123'},port:0});t.after(()=>app.close());
 const api=async(path,{token,method='GET',body}={})=>{const r=await fetch('http://127.0.0.1:'+app.port+'/api'+path,{method,headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()}};
 const login=async role=>(await api('/login',{method:'POST',body:{email:role+'@buildtrack.local',password:'secret123'}})).body.token;
 const a=await login('admin'),e=await login('engineer'),m=await login('manager'),v=await login('viewer'),f=await login('finance');
 const create=(token,site,body)=>api('/projects/'+site+'/catalog-materials',{token,method:'POST',body});
 const input={name:'  PVC   pipe 25 mm ',unit:'m'};
 assert.equal((await create(undefined,'site-a',input)).status,401);
 assert.equal((await create(v,'site-b',input)).status,403);
 assert.equal((await create(e,'site-b',input)).status,403);
 assert.equal((await create(e,'site-a',{...input,stock:500})).status,400);
 assert.equal((await create(e,'site-a',{name:'',unit:'m'})).status,400);
 assert.equal((await create(e,'site-a',{name:'Cable',unit:''})).status,400);
 assert.equal((await create(e,'site-a',{name:'Cable',unit:'x'.repeat(25)})).status,400);
 assert.equal((await api('/projects/site-a/materials',{token:e,method:'POST',body:{name:'Sand',unit:'m3',stock:500,reorder:1}})).status,403);
 const created=await create(e,'site-a',input);assert.equal(created.status,201);const item=created.body;
 assert.equal(item.name,'PVC pipe 25 mm');assert.equal(item.unit,'m');assert.equal(item.stock,0);assert.equal(item.reorderConfigured,false);
 assert.equal((await create(e,'site-a',{name:'pvc pipe 25 MM',unit:'m'})).status,409);
 assert.equal((await create(e,'site-a',{name:'  Cement ',unit:'bags'})).status,409);
 assert.equal((await api('/projects/site-a/materials',{token:m,method:'POST',body:{name:'PVC PIPE 25 mm',unit:'m',stock:4,reorder:1}})).status,409);
 const other=await create(a,'site-b',input);assert.equal(other.status,201);assert.notEqual(other.body.id,item.id);
 const catalog=(await api('/projects/site-a/materials',{token:e})).body;assert.equal(catalog.find(r=>r.id===item.id).name,item.name);assert.equal(catalog.find(r=>r.id==='mat-cement').stock,120);
 let summary=(await api('/summary/site-a',{token:e})).body;assert.ok(!summary.lowStock.some(r=>r.id===item.id));
 const req=await api('/projects/site-a/requests',{token:e,method:'POST',body:{materialId:item.id,quantity:10,reason:'Piping installation'}});assert.equal(req.status,201);assert.equal(req.body.materialId,item.id);
 const bad=await api('/projects/site-a/requests',{token:e,method:'POST',body:{materialId:other.body.id,quantity:10,reason:'wrong site'}});assert.equal(bad.status,404);
 const purchase=await api('/projects/site-a/purchases',{token:f,method:'POST',body:{materialId:item.id,quantity:12,unitPrice:125,vendor:'Synthetic supplier',reference:'CATALOG-TEST-1',date:'2027-01-01'}});assert.equal(purchase.status,201);assert.equal(purchase.body.total,1500);
 assert.equal((await api('/projects/site-a/materials',{token:e})).body.find(r=>r.id===item.id).stock,12);
 assert.equal((await api('/projects/site-a/materials/'+item.id,{token:e,method:'PATCH',body:{reorder:20}})).status,403);
 assert.equal((await api('/projects/site-a/materials/'+item.id,{token:m,method:'PATCH',body:{reorder:20}})).status,200);
 summary=(await api('/summary/site-a',{token:e})).body;assert.ok(summary.lowStock.some(r=>r.id===item.id));assert.equal(summary.materialSpend,1500);
 // An authorized finance user may add a catalog-only material for direct purchases.
 assert.equal((await create(f,'site-a',{name:'Copper wire 2.5 mm',unit:'rolls'})).status,201);
});

