import React,{useEffect,useId,useRef,useState} from 'react';
import {COMMON_MATERIALS,MATERIAL_UNITS,materialKey} from './materialCatalog.js';

const matches=(option,query)=>[option.label,option.details,option.search,option.group].filter(Boolean).join(' ').toLowerCase().includes(query.trim().toLowerCase());
export function SearchSelect({label,value,options,onSelect,onAdd,required=true,placeholder,helper}){
 const id=useId(),boxRef=useRef(null),listRef=useRef(null),inputRef=useRef(null);
 const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[active,setActive]=useState(0);
 const selected=options.find(o=>o.id===value);
 const filtered=options.filter(o=>matches(o,query));
 useEffect(()=>{if(active>=filtered.length)setActive(Math.max(0,filtered.length-1))},[filtered.length,active]);
 useEffect(()=>{if(open&&active>=0)listRef.current?.querySelector('[data-index="'+active+'"]')?.scrollIntoView({block:'nearest'})},[active,open]);
 const close=()=>{setOpen(false);setQuery('');setActive(0)};
 const begin=()=>{if(!open){setQuery('');setActive(0);setOpen(true)}};
 const choose=o=>{onSelect(o);close();inputRef.current?.blur()};
 const add=()=>{onAdd(query.trim());close();inputRef.current?.blur()};
 const keys=e=>{
  if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();if(!open){begin();return}setActive(i=>Math.max(0,Math.min(filtered.length-1,i+(e.key==='ArrowDown'?1:-1))));return}
  if(e.key==='Home'&&open){e.preventDefault();setActive(0)}
  else if(e.key==='End'&&open){e.preventDefault();setActive(Math.max(0,filtered.length-1))}
  else if(e.key==='Escape'&&open){e.preventDefault();close();inputRef.current?.blur()}
  else if(e.key==='Enter'&&open){e.preventDefault();if(filtered[active])choose(filtered[active]);else if(onAdd)add()}
 };
 return <div className="search-field" ref={boxRef} onBlur={e=>{if(!boxRef.current?.contains(e.relatedTarget))close()}}>
 <label htmlFor={id+'-input'}>{label}</label><div className="search-select">
 <input id={id+'-input'} ref={inputRef} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={id+'-list'} aria-activedescendant={open&&filtered[active]?id+'-option-'+active:undefined} aria-required={required}
 value={open?query:selected?.label||''} placeholder={open?'Search '+label.toLowerCase()+'...':selected?.label||placeholder||'Search and select...'} onFocus={begin} onClick={begin} onKeyDown={keys}
 onChange={e=>{if(value)onSelect(null);setQuery(e.target.value);setOpen(true);setActive(0)}} autoComplete="off" spellCheck={false}/>
 <button className="search-chevron" type="button" aria-label={open?'Close '+label+' options':'Open '+label+' options'} onMouseDown={e=>e.preventDefault()} onClick={()=>{if(open)close();else{begin();inputRef.current?.focus()}}}>{open?'▴':'▾'}</button>
 {open&&<div className="search-menu"><div id={id+'-list'} role="listbox" aria-label={label+' choices'} ref={listRef} className="search-results">
 {filtered.length?filtered.map((o,i)=><div key={o.id}>{(i===0||filtered[i-1].group!==o.group)&&o.group&&<div className="search-group">{o.group}</div>}<div id={id+'-option-'+i} data-index={i} role="option" aria-selected={value===o.id} className={'search-option '+(i===active?'highlight ':'')+(value===o.id?'chosen':'')} onMouseDown={e=>e.preventDefault()} onMouseEnter={()=>setActive(i)} onClick={()=>choose(o)}><b>{o.label}</b>{o.details&&<small>{o.details}</small>}{o.kind==='suggestion'&&<span className="suggestion-tag">Add to catalog</span>}</div></div>):<div className="search-empty" role="status">No matching {label.toLowerCase()} found. {onAdd?'Add a new material below.':'Try a different search.'}</div>}
 </div>{onAdd&&<button type="button" className="search-add" onMouseDown={e=>e.preventDefault()} onClick={add}>+ Add new material{query.trim()?' “'+query.trim().slice(0,60)+'”':''}</button>}</div>}
 </div>
 {selected?.details&&!open&&<small className="field-hint">{selected.details}</small>}{helper&&<small className="field-hint">{helper}</small>}
 </div>
}
export function UnitField({label='Unit',value,onChange}){
 const id=useId(),[custom,setCustom]=useState(Boolean(value&&!MATERIAL_UNITS.includes(value)));
 return <div className="search-field"><label htmlFor={id}>{label}</label><select id={id} value={custom?'__custom':value||''} onChange={e=>{if(e.target.value==='__custom'){setCustom(true);onChange('')}else{setCustom(false);onChange(e.target.value)}}} required><option value="">Choose unit...</option>{MATERIAL_UNITS.map(u=><option key={u} value={u}>{u}</option>)}<option value="__custom">Other / custom unit</option></select>{custom&&<input aria-label="Custom unit" value={value||''} maxLength={24} placeholder="e.g. drums" onChange={e=>onChange(e.target.value)} required/>}</div>
}
export function MaterialPicker({label='Material',value,materials=[],onChange,onCreate,required=true}){
 const [draft,setDraft]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const keys=new Set(materials.map(m=>materialKey(m.name)));
 const siteOptions=[...materials].sort((a,b)=>a.name.localeCompare(b.name)).map(m=>({id:m.id,label:m.name,details:m.unit+' · '+m.stock+' '+m.unit+' in stock',search:m.unit,group:'Your site catalog',kind:'existing'}));
 const suggestions=onCreate?COMMON_MATERIALS.filter(m=>!keys.has(materialKey(m.name))).map(m=>({id:'suggestion:'+m.name,label:m.name,details:m.unit+' · '+m.category,search:m.category,group:'Common materials · add before selecting',kind:'suggestion',unit:m.unit})):[];
 const begin=(name='',unit='')=>{onChange('');setDraft({name,unit});setError('')};
 const save=async()=>{if(!draft?.name.trim()||!draft?.unit.trim()){setError('Enter a material name and choose a unit.');return}setBusy(true);setError('');try{const row=await onCreate(draft);onChange(row.id);setDraft(null)}catch(e){setError(e.message)}finally{setBusy(false)}};
 return <div className="material-picker"><SearchSelect label={label} value={value} options={[...siteOptions,...suggestions]} onSelect={o=>{if(!o){onChange('');return}if(o.kind==='suggestion')begin(o.label,o.unit);else{setDraft(null);setError('');onChange(o.id)}}} onAdd={onCreate?name=>begin(name):undefined} required={required} placeholder="Type cement, sand, pipes, etc."/>
 {draft&&<div className="material-create" onKeyDown={e=>{if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault()}}}>
 <h3>New site material</h3><p>Create a reusable catalog entry. Stock starts at zero; purchase receipts add inventory.</p>
 <label>New material name<input aria-label="New material name" maxLength={100} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} placeholder="e.g. PVC pipe 25 mm"/></label>
 <UnitField label="New material unit" value={draft.unit} onChange={unit=>setDraft({...draft,unit})}/>
 {error&&<div role="alert" className="error">{error}</div>}
 <div className="material-create-actions"><button type="button" disabled={busy||!draft.name.trim()||!draft.unit.trim()} onClick={save}>{busy?'Adding...':'Add to site & select'}</button><button type="button" className="secondary" disabled={busy} onClick={()=>{setDraft(null);setError('')}}>Cancel</button></div>
 </div>}
 </div>
}

export function InventoryActions({record,onChange,busy}){
 const [mode,setMode]=useState(''),[amount,setAmount]=useState('');
 const submit=()=>{if(!amount.trim()||!Number.isFinite(Number(amount))||Number(amount)<0||(mode==='consume'&&Number(amount)<=0))return;onChange(mode==='consume'?{consume:Number(amount)}:{reorder:Number(amount)});setMode('');setAmount('')};
 return <div className="inventory-actions">{mode?<div className="inventory-inline"><label>{mode==='consume'?'Quantity to issue ('+record.unit+')':'Reorder level ('+record.unit+')'}<input type="number" min={mode==='consume'?0.000001:0} step="any" value={amount} onChange={e=>setAmount(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();submit()}}}/></label><button type="button" disabled={busy||!amount.trim()} onClick={submit}>Apply</button><button type="button" className="secondary" onClick={()=>setMode('')}>Cancel</button></div>:<><button type="button" className="secondary" disabled={busy||record.stock<=0} onClick={()=>{setAmount('');setMode('consume')}}>Issue stock</button><button type="button" className="secondary" disabled={busy} onClick={()=>{setAmount(String(record.reorder??0));setMode('reorder')}}>Set reorder</button></>}</div>
}
