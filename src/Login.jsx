import React,{useEffect,useState} from 'react';
import ConstructionScene from './ConstructionScene.jsx';

const demoRoles=[
 ['admin','Project owner','See all sites, budgets and staff access'],
 ['manager','Site manager','Approve requests and manage procurement'],
 ['engineer','Site engineer','Record attendance, progress and purchases'],
 ['finance','Finance team','Match supplier invoices and track expenses'],
 ['viewer','Site viewer','View assigned project information']
];

export function Brand({sub=false}){return <div className="brand"><span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M4 25V11L16 4l12 7v14l-12 4-12-4m0-14 12 7 12-7M16 18v11M9 14v12m14-12v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span>BuildTrack<span className="brand-dot">.</span>{sub&&<small>CONSTRUCTION OS</small>}</span></div>}

export default function Login({onLogin,busy,error}){
 const [demo,setDemo]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[show,setShow]=useState(false),[access,setAccess]=useState(false),[tab,setTab]=useState('login'),[role,setRole]=useState('admin');
 useEffect(()=>{let mounted=true;fetch('/api/health').then(r=>r.ok?r.json():null).then(d=>{if(mounted)setDemo(d?.demo===true)}).catch(()=>{});return()=>{mounted=false}},[]);
 const useDemo=()=>{setEmail(role+'@buildtrack.local');setPassword('BuildTrackDemo!2027');setTab('login');setAccess(false)};
 return <main className="auth-screen">
 <section className="auth-visual"><Brand sub/><div className="auth-pitch"><span className="eyebrow"><i/> CONSTRUCTION INTELLIGENCE</span><h1>From blueprint<br/><span>to completion.</span></h1><p>Bring every site, team, cost and decision together with a workspace designed for the way construction moves.</p></div>
 <div className="auth-scene-wrap"><ConstructionScene/><div className="scene-caption"><span className="scene-number">01</span><div><b>THE CONNECTED SITE</b><small>Plan · Build · Monitor</small></div></div><div className="scene-corner">ARCHITECTURAL STUDY <span> / BT</span></div></div><div className="auth-features"><span>📋 <b>Site operations</b></span><span>📊 <b>Live cost visibility</b></span><span>✨ <b>AI site copilot</b></span></div><div className="visual-footer">BUILDTRACK 2.0 <span>CONSTRUCTION WORKSPACE · LOCAL DEMO</span></div></section>
 <section className="auth-access"><div className="auth-card"><div className="auth-topline"><span className="access-label"><i/> WORKSPACE ACCESS</span>{demo&&<span className="demo-badge">DEMO MODE</span>}</div><h2>Welcome back</h2><p className="auth-intro">Your projects, teams and site intelligence. Sign in to your workspace.</p>
 <div className="auth-tabs" aria-label="Access method"><button type="button" aria-pressed={tab==='login'} className={tab==='login'?'selected':''} onClick={()=>setTab('login')}>🔐 Login</button>{demo&&<button type="button" aria-pressed={tab==='demo'} className={tab==='demo'?'selected':''} onClick={()=>setTab('demo')}>🧪 Explore demo</button>}</div>
 {tab==='login'?<form onSubmit={onLogin} className="auth-form"><label>Email address<input name="email" type="email" autoComplete="username" placeholder="you@company.com" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
 <div className="auth-password-control"><label htmlFor="auth-password">Password</label><span className="password-field"><input id="auth-password" name="password" type={show?'text':'password'} autoComplete="current-password" placeholder="Enter your password" required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="password-toggle" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?'Hide':'Show'}</button></span></div>
 {error&&<div className="error" role="alert">{error}</div>}<button className="auth-submit" disabled={busy}>{busy?'Signing in...':'Sign in'}<span aria-hidden="true">→</span></button>
 {demo&&<small className="auth-note">For the synthetic demo, select <b>Explore demo</b> to fill credentials for any role.</small>}</form>:<div className="demo-select"><p>Choose a sample role. Demo records are not real construction data.</p><label>Demo workspace role<select aria-label="Demo workspace role" value={role} onChange={e=>setRole(e.target.value)}>{demoRoles.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><p className="role-description">{demoRoles.find(r=>r[0]===role)?.[2]}</p><button type="button" className="auth-submit" onClick={useDemo}>Use demo credentials <span aria-hidden="true">→</span></button></div>}
 <div className="access-help"><button type="button" className="text-button" aria-expanded={access} onClick={()=>setAccess(!access)}>Need an account or access?</button>{access&&<div className="access-explainer"><b>Contact your project owner.</b><p>Owners create authorized staff accounts and assign the appropriate project and role in Manage staff access. Public registration is disabled.</p></div>}</div>
 <div className="auth-security">🛡️ Role-based access <span>·</span> Project-scoped records</div></div><footer className="auth-footer">BuildTrack 2.0 <span>Local workspace · Construction management platform</span></footer></section>
 </main>
}
