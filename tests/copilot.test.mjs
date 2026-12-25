import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {start} from '../server/app.mjs';
import {answerQuestion} from '../server/copilot.mjs';

test('Authenticated copilot snapshots site-specific evidence; rejects inaccessible sites and invalid questions',async t=>{
 const app=await start({env:{DB_FILE:':memory:',JWT_SECRET:'local-test',DEMO_PASSWORD:'secret123'},port:0});t.after(()=>app.close());
 const api=async(path,body,token)=>{const r=await fetch('http://127.0.0.1:'+app.port+'/api'+path,{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});return {status:r.status,body:await r.json()}};
 const token=(await api('/login',{email:'engineer@buildtrack.local',password:'secret123'})).body.token;
 const q={question:'Show budget cost and material spending'};
 assert.equal((await api('/copilot/site-a',q)).status,401);
 assert.equal((await api('/copilot/site-b',q,token)).status,403);
 assert.equal((await api('/copilot/site-a',{question:'  '},token)).status,400);
 let r=await api('/copilot/site-a',q,token);
 assert.equal(r.status,200);assert.equal(r.body.mode,'retrieval-only');assert.ok(r.body.answer.includes('45,00,000'));assert.ok(!r.body.answer.includes('65,00,000'));assert.ok(r.body.sources.some(s=>s.id==='budget'));
 await api('/projects/site-a/purchases',{materialId:'mat-cement',quantity:5,unitPrice:300,vendor:'Test shop',reference:'COPILOT-1',date:'2027-01-01'},token);
 r=await api('/copilot/site-a',q,token);assert.match(r.body.answer,/1,500/);
 const d=await api('/copilot/site-a',{question:'Foundation inspection checklist document revision'},token);assert.ok(d.body.sources.some(s=>s.kind==='document'));
 const doc=await api('/projects/site-a/documents',{name:'Demo document',revision:'B',url:'https://example.invalid/doc',description:'Example text',textContent:'General site note. '.repeat(55)+'Unique mnemonic quartzgate records a pending review.'},token);
 assert.equal(doc.status,201);const chunk=await api('/copilot/site-a',{question:'quartzgate'},token);assert.ok(chunk.body.sources.some(s=>s.kind==='document text'&&s.excerpt.includes('quartzgate')));
 const unknown=await api('/copilot/site-a',{question:'quantum astrophysics'},token);assert.equal(unknown.body.sources.length,0);
});

test('Local embedding and chat contracts, citation validation, unavailable fallback, remote URL rejection',async t=>{
 const corpus=[{id:'budget',kind:'financial',title:'Budget costs',text:'Recognized costs INR 1500',keywords:'budget cost'}];
 let mode='valid',seen=[];
 const server=createServer(async(req,res)=>{let body='';for await(const chunk of req)body+=chunk;const json=JSON.parse(body);seen.push({path:req.url,json});res.setHeader('Content-Type','application/json');
 if(req.url==='/api/embed')res.end(JSON.stringify({embeddings:[[1,0],[1,0]]}));
 else res.end(JSON.stringify({message:{content:mode==='valid'?'Recognized costs INR 1500. [S1]':'Unknown citation. [S99]'}}));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const env={BT_AI_MODE:'ollama',BT_OLLAMA_URL:'http://127.0.0.1:'+server.address().port,BT_EMBED_MODEL:'test-embed',BT_CHAT_MODEL:'test-chat'};
 let result=await answerQuestion('budget cost',corpus,env);
 assert.equal(result.mode,'local-llm-rag');assert.equal(result.retrieval,'hybrid / dense + lexical');assert.deepEqual(seen.map(x=>x.path),['/api/embed','/api/chat']);assert.match(seen[1].json.messages[0].content,/untrusted data/);assert.match(seen[1].json.messages[1].content,/INR 1500/);
 mode='bad';result=await answerQuestion('budget cost',corpus,env);assert.equal(result.mode,'retrieval-only');assert.match(result.warning,/citation check failed/);
 result=await answerQuestion('budget cost',corpus,{...env,BT_OLLAMA_URL:'https://example.invalid'});assert.equal(result.mode,'retrieval-only');
});


test('OpenAI-compatible provider requires explicit opt-in for remote evidence, uses indexed vectors and validates citations (mock transport only)',async()=>{
 const corpus=[{id:'budget',kind:'financial',title:'Budget costs',text:'Recognized costs INR 1500',keywords:'budget cost'}];
 const env={BT_AI_MODE:'openai-compatible',BT_OPENAI_BASE_URL:'https://api.example.invalid/v1',BT_EMBED_MODEL:'embedding-test',BT_CHAT_MODEL:'chat-test',BT_OPENAI_API_KEY:'fake-test-key'};
 const calls=[];
 const mock=async(url,init)=>{calls.push({url:String(url),headers:init.headers,body:JSON.parse(init.body)});
   return {ok:true,json:async()=>String(url).endsWith('/embeddings')?{data:[{index:1,embedding:[1,0]},{index:0,embedding:[1,0]}]}:{choices:[{message:{content:'Recognized costs INR 1500. [S1]'}}]}};
 };
 let result=await answerQuestion('budget cost',corpus,env,mock);
 assert.equal(result.mode,'retrieval-only');assert.equal(calls.length,0);
 result=await answerQuestion('budget cost',corpus,{...env,BT_ALLOW_REMOTE_AI:'true'},mock);
 assert.equal(result.mode,'api-llm-rag');assert.equal(result.retrieval,'hybrid / dense + lexical');
 assert.deepEqual(calls.map(x=>x.url),['https://api.example.invalid/v1/embeddings','https://api.example.invalid/v1/chat/completions']);assert.equal(calls[0].headers.authorization,'Bearer fake-test-key');assert.equal(calls[0].body.model,'embedding-test');assert.match(calls[1].body.messages[1].content,/INR 1500/);
 calls.length=0;
 result=await answerQuestion('budget cost',corpus,{...env,BT_ALLOW_REMOTE_AI:'true',BT_OPENAI_BASE_URL:'http://remote.example.invalid/v1'},mock);assert.equal(result.mode,'retrieval-only');assert.equal(calls.length,0);
});

