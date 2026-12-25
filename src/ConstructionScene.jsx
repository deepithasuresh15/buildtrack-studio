import React,{useId} from 'react';

function Tower({x,y,w,d,h,floors,cols=4,shade=0,palette,frame=false}){
 const p=(a,b)=>[a,b].join(',');
 const left=x-w,ly=y-w*.5,right=x+d,ry=y-d*.5,far=x-w+d,fy=y-(w+d)*.5;
 const roof=[p(x,y-h),p(left,ly-h),p(far,fy-h),p(right,ry-h)].join(' ');
 const faceL=[p(left,ly),p(x,y),p(x,y-h),p(left,ly-h)].join(' ');
 const faceR=[p(x,y),p(right,ry),p(right,ry-h),p(x,y-h)].join(' ');
 const windowShapes=(side)=>{
  const width=side==='left'?w:d, x0=side==='left'?left:x, base=side==='left'?ly:y, slope=side==='left'?.5:-.5;
  return Array.from({length:floors},(_,row)=>Array.from({length:cols},(_,col)=>{
   const dx=width*(col+.12)/cols, ww=width*.72/cols, yy=base+slope*dx-h*(row+.13)/floors, hh=h*.64/floors;
   const points=[p(x0+dx,yy),p(x0+dx+ww,yy+slope*ww),p(x0+dx+ww,yy+slope*ww-hh),p(x0+dx,yy-hh)].join(' ');
   const highlight=(row*3+col*5+shade)%9<2;
   return <polygon key={side+row+'-'+col} points={points} fill={highlight?'#b8ddf7':side==='left'?'#0b283f':'#244a65'} fillOpacity={highlight?.68:.8} stroke="#9bc5df" strokeOpacity={highlight?.55:.22} strokeWidth=".6"/>;
  }));
 };
 return <g><ellipse cx={x+12} cy={y+9} rx={w+d*.75} ry="21" fill="#02070c" opacity=".55"/>
 <polygon points={faceL} fill={palette.left} stroke="#7199b3" strokeWidth="1.2"/><polygon points={faceR} fill={palette.right} stroke="#9cc4df" strokeWidth="1.1"/>
 {windowShapes('left')}{windowShapes('right')}
 {Array.from({length:floors+1},(_,i)=><path key={i} d={`M${left},${ly-h*i/floors} L${x},${y-h*i/floors} L${right},${ry-h*i/floors}`} stroke="#a5cce3" strokeOpacity=".27" strokeWidth=".9" fill="none"/>)}
 <polygon points={roof} fill={palette.roof} stroke="#c4dfee" strokeWidth="1.5"/>
 <path d={`M${left+5},${ly-h-4} L${x},${y-h-4} L${right-5},${ry-h-4}`} stroke="#d9edfb" strokeWidth="1.8" strokeLinecap="round" fill="none"/>
 {frame&&<g stroke="#b7d8ef" strokeWidth="1.7" fill="none"><path d={`M${left+12},${ly-h} v-29 L${x},${y-h-29} L${right-12},${ry-h-29} v29 M${x},${y-h} v-29 M${far},${fy-h} v-29 L${left+12},${ly-h-29} M${far},${fy-h-29} L${right-12},${ry-h-29}`}/><path d={`M${left+12},${ly-h-13} L${x},${y-h-13} L${right-12},${ry-h-13}`} strokeOpacity=".55"/></g>}
 </g>
}

function Crane(){return <g stroke="#b1d5ed" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".9">
 <path d="M106 425V117h17v308M106 130l17 21-17 21 17 21-17 21 17 21-17 21 17 21-17 21 17 21-17 21 17 21-17 21 17 21-17 21" strokeOpacity=".7"/>
 <path d="M47 118h476V104H47Zm0-1 24-13 24 13 24-13 24 13 24-13 24 13 24-13 24 13 24-13 24 13 24-13 24 13 24-13 24 13 24-13 24 13 24-13 24 13 24-13 24 13"/>
 <path d="M114 102l42-54 223 55M114 102 67 83l89-35M470 119v104" strokeOpacity=".7"/>
 <rect x="458" y="219" rx="2" width="24" height="8" fill="#b5d8f0"/><path d="M470 226v12q0 9 7 7M460 237h20"/>
 <rect x="57" y="120" width="36" height="17" rx="2" fill="#173b55" stroke="#98c6e4"/><path d="M98 418h35l11 9H90Z" fill="#162739"/>
 </g>}

export default function ConstructionScene({compact=false}){
 const uid=useId().replace(/:/g,'');const id=n=>uid+n,url=n=>'url(#'+id(n)+')';
 const palette={left:url('left'),right:url('right'),roof:url('roof')};
 return <svg className={compact?'command-scene':'building-scene'} viewBox="0 0 840 580" {...(compact?{'aria-hidden':true}:{role:'img','aria-label':'Architectural construction blueprint with tower buildings and crane'})}>
 <defs>
 <radialGradient id={id('sky')} cx=".57" cy=".58" r=".66"><stop stopColor="#456c87" stopOpacity=".34"/><stop offset=".62" stopColor="#172c40" stopOpacity=".45"/><stop offset="1" stopColor="#060b12" stopOpacity="0"/></radialGradient>
 <linearGradient id={id('left')} x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#345b76"/><stop offset=".52" stopColor="#19394f"/><stop offset="1" stopColor="#0c2031"/></linearGradient>
 <linearGradient id={id('right')} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#92b7d0"/><stop offset=".16" stopColor="#537f9c"/><stop offset=".7" stopColor="#244b65"/><stop offset="1" stopColor="#142d43"/></linearGradient>
 <linearGradient id={id('roof')} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#b6d8ea"/><stop offset="1" stopColor="#466b87"/></linearGradient>
 <linearGradient id={id('ground')} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#304e63" stopOpacity=".7"/><stop offset="1" stopColor="#0b1521" stopOpacity=".85"/></linearGradient>
 <pattern id={id('grid')} width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#97c9e8" strokeOpacity=".06" strokeWidth="1"/></pattern>
 <filter id={id('shadow')} x="-25%" y="-40%" width="150%" height="190%"><feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#02080f" floodOpacity=".75"/></filter>
 </defs>
 <rect width="840" height="580" fill={url('sky')}/><rect width="840" height="580" fill={url('grid')}/>
 <path d="M4 412 395 197 835 432 438 575Z" fill={url('ground')} stroke="#688ba6" strokeOpacity=".55" strokeWidth="1.2"/>
 <g stroke="#7daccb" strokeOpacity=".24" fill="none">{Array.from({length:10},(_,i)=><path key={'a'+i} d={`M${15+i*44} ${414+i*17} L${405+i*47} ${198+i*25}`}/>)}{Array.from({length:8},(_,i)=><path key={'b'+i} d={`M${44+i*50} ${393-i*27} L${460+i*49} ${567-i*23}`}/>)}</g>
 <path d="M34 460 410 575 809 445 781 429 410 544 64 443Z" fill="#122338" stroke="#7396b0" strokeOpacity=".38"/><path d="M63 453 410 558 780 437" stroke="#c3ddef" strokeOpacity=".28" strokeDasharray="14 11" fill="none"/>
 <g filter={url('shadow')}><Tower x={226} y={384} w={98} d={75} h={179} floors={8} cols={3} shade={1} palette={palette}/><Tower x={640} y={404} w={102} d={89} h={201} floors={9} cols={4} shade={4} palette={palette}/></g>
 <Crane/>
 <g filter={url('shadow')}><Tower x={431} y={449} w={141} d={112} h={287} floors={12} cols={5} shade={2} palette={palette} frame/><Tower x={605} y={505} w={96} d={82} h={123} floors={6} cols={4} shade={6} palette={palette}/></g>
 <g fill="#b7d5eb" opacity=".8"><rect x="159" y="427" width="42" height="10" rx="2" transform="skewY(-12)"/><circle cx="180" cy="421" r="3"/><circle cx="197" cy="423" r="3"/></g>
 {!compact&&<g fill="none" stroke="#c0dced" strokeWidth="1" strokeOpacity=".56"><path d="M32 203h85M32 194v132M714 146h84M798 137v99M483 149l66-73h200M222 493l-71 34H38" strokeDasharray="5 6"/><circle cx="798" cy="147" r="12"/><circle cx="483" cy="149" r="4" fill="#c2e5f6"/><g fill="#c5e0f0" stroke="none" fontSize="10" fontFamily="Segoe UI, sans-serif" letterSpacing="1.8"><text x="32" y="184">SITE GRID A—D</text><text x="552" y="67">STRUCTURAL FRAME</text><text x="38" y="545">CONSTRUCTION ELEVATION</text></g></g>}
 </svg>
}
