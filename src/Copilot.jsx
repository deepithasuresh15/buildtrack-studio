import React,{useState} from 'react';
const examples=['Why is this site at risk?','What is the budget and material spend?','Which materials need restocking?','Summarize the latest daily progress report.','What documents and drawing revisions are on record?'];
export default function Copilot({project,api}){
 const [question,setQuestion]=useState(''),[result,setResult]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const ask=async q=>{setQuestion(q);setResult(null);setBusy(true);setError('');try{setResult(await api('/copilot/'+encodeURIComponent(project),'POST',{question:q}))}catch(e){setError(e.message)}finally{setBusy(false)}};
 return <div className="copilot">
 <section className="panel copilot-banner">
 <span className="copilot-tag">PROJECT-SCOPED RETRIEVAL</span>
 <h2>Ask your construction data.</h2>
 <p>Explore site costs, risk indicators, inventory, daily reports and document descriptions. Every response shows its evidence. No records are edited by the assistant.</p>
 <form onSubmit={e=>{e.preventDefault();ask(question)}}><label htmlFor="copilot-question">Your question</label><textarea id="copilot-question" value={question} onChange={e=>setQuestion(e.target.value)} maxLength={500} required placeholder="e.g. Which tasks are behind schedule?"/><button disabled={busy||!question.trim()}>{busy?'Retrieving evidence...':'Ask site assistant'}</button></form>
 <div className="copilot-examples">{examples.map(q=><button className="secondary" key={q} disabled={busy} onClick={()=>ask(q)}>{q}</button>)}</div>
 </section>
 {error&&<div className="error" role="alert">{error}</div>}
 {busy&&<div className="panel" role="status">Retrieving relevant project records. Local models may take time.</div>}
 {result&&<section className="panel" aria-live="polite">
 <div className="copilot-meta"><span className="copilot-tag">{result.mode==='local-llm-rag'?'LOCAL LLM + RAG':result.mode==='api-llm-rag'?'CONFIGURED API + RAG':'EVIDENCE ONLY'}</span><small>{result.retrieval}</small></div>
 <h2>Answer</h2><div className="copilot-answer">{result.answer}</div><p className="copilot-warning">{result.warning}</p>
 <h3>Sources ({result.sources.length})</h3><div className="copilot-sources">{result.sources.map(s=><article key={s.ref}><small>{s.ref} • {s.kind}</small><strong>{s.title}</strong><p>{s.excerpt}</p>{s.href&&/^https?:\/\//i.test(s.href)&&<a href={s.href} target="_blank" rel="noreferrer">Open referenced document</a>}</article>)}</div>
 </section>}
 </div>
}

