import React,{useEffect,useState} from 'react';

const demoRoles=[
 ['admin','Project owner','See all sites, budgets and staff access'],
 ['manager','Site manager','Approve requests and manage procurement'],
 ['engineer','Site engineer','Record attendance, progress and purchases'],
 ['finance','Finance team','Match supplier invoices and track expenses'],
 ['viewer','Site viewer','View assigned project information']
];

export function Brand({sub=false}){return <div className="brand"><span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M4 26V12L16 5l12 7v14M10 26V15l6-4 6 4v11M4 26h24M13 26v-7h6v7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span>BuildTrack<span className="brand-dot">.</span>{sub&&<small>CONSTRUCTION OS</small>}</span></div>}

function BuildingArt(){return <svg className="building-art" viewBox="0 0 720 470" role="img" aria-label="Architectural construction blueprint with tower buildings and crane">
 <defs><linearGradient id="tower" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#203951"/><stop offset="1" stopColor="#101e30"/></linearGradient><linearGradient id="street" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#1d3248"/><stop offset="1" stopColor="#0a1019"/></linearGradient><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0v24" fill="none" stroke="#9dc8ef" strokeOpacity=".095"/></pattern></defs>
 <rect width="720" height="470" rx="18" fill="url(#grid)"/><path d="M20 365 319 192 700 411 395 468Z" fill="url(#street)" opacity=".9" stroke="#587998" strokeOpacity=".5"/>
 <g stroke="#759cbe" strokeOpacity=".45" fill="none"><path d="M82 400 380 225M135 431 431 255M200 451 487 286M260 468 539 321M105 316 510 467M175 277 603 439M253 238 689 406"/></g>
 <g stroke="#7da8d1" strokeWidth="1.5" fill="url(#tower)"><path d="M168 339V166l109-61 74 42v178l-110 63Z"/><path d="M168 166l73 43 110-62M241 209v179"/><path d="M319 287V77l112-63 83 48v211l-113 64Z"/><path d="M319 77l82 48 113-63M401 125v212"/><path d="M479 361V209l99-56 67 39v152l-100 57Z"/><path d="M479 209l66 39 100-56M545 248v153"/></g>
 <g stroke="#c1e1ff" strokeOpacity=".53" fill="none">{[0,1,2,3,4,5,6].map(i=><g key={i}><path d={'M331 '+(91+i*27)+'l59 35M413 '+(135+i*27)+'l89 -50'}/><path d={'M181 '+(183+i*23)+'l49 28M252 '+(223+i*23)+'l87 -49'} opacity=".65"/></g>)}{[0,1,2,3,4].map(i=><g key={i}><path d={'M492 '+(228+i*24)+'l42 25M557 '+(263+i*24)+'l76 -43'}/></g>)}</g>
 <g stroke="#d1e7fb" strokeWidth="2" fill="none" opacity=".78"><path d="M115 349V72h13v270M115 82l13 18-13 18 13 18-13 18 13 18-13 18 13 18-13 18 13 18-13 18 13 18-13 18 13 18-13 18M61 83h267V70H61Zm0 0 20-13 20 13 20-13 20 13 20-13 20 13 20-13 20 13 20-13 20 13 20-13 20 13M121 72l35-29 100 27M305 84v67l-6 7h12l-6-7"/></g>
 <g stroke="#b7d8f7" strokeOpacity=".55" strokeDasharray="4 6" fill="none"><path d="M21 132H96M32 124v240M527 28h158M675 20v180M664 202h26M35 435h135"/><circle cx="680" cy="45" r="17"/></g>
 <g fill="#c2dcf3" fontFamily="Segoe UI,sans-serif" fontSize="11" letterSpacing="2"><text x="28" y="116">SITE PLAN / 01</text><text x="526" y="24">ELEVATION</text><text x="33" y="453">BUILD WITH CLARITY</text></g>
 </svg>}

export default function Login({onLogin,busy,error}){
 const [demo,setDemo]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[show,setShow]=useState(false),[access,setAccess]=useState(false),[tab,setTab]=useState('login'),[role,setRole]=useState('admin');
 useEffect(()=>{let mounted=true;fetch('/api/health').then(r=>r.ok?r.json():null).then(d=>{if(mounted)setDemo(d?.demo===true)}).catch(()=>{});return()=>{mounted=false}},[]);
 const useDemo=()=>{setEmail(role+'@buildtrack.local');setPassword('BuildTrackDemo!2027');setTab('login');setAccess(false)};
 return <main className="auth-screen">
 <section className="auth-visual"><Brand sub/><div className="auth-pitch"><span className="eyebrow"><i/> BUILT FOR REAL SITES</span><h1>Build smarter.<br/><span>Deliver with clarity.</span></h1><p>One connected construction workspace for project owners, site engineers, procurement and finance teams.</p></div>
 <BuildingArt/><div className="auth-features"><span>📋 <b>Site operations</b></span><span>📊 <b>Live cost visibility</b></span><span>✨ <b>AI site copilot</b></span></div><div className="visual-footer">BUILDTRACK 2.0 <span>PROJECT INTELLIGENCE / 2027</span></div></section>
 <section className="auth-access"><div className="auth-card"><div className="auth-topline"><span className="access-label"><i/> WORKSPACE ACCESS</span>{demo&&<span className="demo-badge">DEMO MODE</span>}</div><h2>Welcome back</h2><p className="auth-intro">Manage your construction projects from one secure workspace.</p>
 <div className="auth-tabs" aria-label="Access method"><button type="button" aria-pressed={tab==='login'} className={tab==='login'?'selected':''} onClick={()=>setTab('login')}>🔐 Login</button>{demo&&<button type="button" aria-pressed={tab==='demo'} className={tab==='demo'?'selected':''} onClick={()=>setTab('demo')}>🧪 Explore demo</button>}</div>
 {tab==='login'?<form onSubmit={onLogin} className="auth-form"><label>Email address<input name="email" type="email" autoComplete="username" placeholder="you@company.com" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
 <div className="auth-password-control"><label htmlFor="auth-password">Password</label><span className="password-field"><input id="auth-password" name="password" type={show?'text':'password'} autoComplete="current-password" placeholder="Enter your password" required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="password-toggle" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?'Hide':'Show'}</button></span></div>
 {error&&<div className="error" role="alert">{error}</div>}<button className="auth-submit" disabled={busy}>{busy?'Signing in...':'Sign in'}<span aria-hidden="true">→</span></button>
 {demo&&<small className="auth-note">For the synthetic demo, select <b>Explore demo</b> to fill credentials for any role.</small>}</form>:<div className="demo-select"><p>Choose a sample role. Demo records are not real construction data.</p><label>Demo workspace role<select aria-label="Demo workspace role" value={role} onChange={e=>setRole(e.target.value)}>{demoRoles.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><p className="role-description">{demoRoles.find(r=>r[0]===role)?.[2]}</p><button type="button" className="auth-submit" onClick={useDemo}>Use demo credentials <span aria-hidden="true">→</span></button></div>}
 <div className="access-help"><button type="button" className="text-button" aria-expanded={access} onClick={()=>setAccess(!access)}>Need an account or access?</button>{access&&<div className="access-explainer"><b>Contact your project owner.</b><p>Owners create authorized staff accounts and assign the appropriate project and role in Manage staff access. Public registration is disabled.</p></div>}</div>
 <div className="auth-security">🛡️ Role-based access <span>·</span> Project-scoped records</div></div><footer className="auth-footer">BuildTrack 2.0 <span>Local workspace · Construction management platform</span></footer></section>
 </main>
}
