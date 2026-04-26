import React, { useState } from 'react'

export default function ControlPanel({ onAction, state }){
  const [key, setKey] = useState('')
  const [value, setValue] = useState('')
  const [min, setMin] = useState('')
  const [max, setMax] = useState('')
  const [p, setP] = useState(state.p)
  const [maxLevel, setMaxLevel] = useState(state.maxLevel)

  const post = async (path, body)=>{
    await fetch(path, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) })
    onAction()
  }

  return (
    <div className="panel">
      <h3>Control Panel</h3>
      <div>
        <input placeholder="key" value={key} onChange={e=>setKey(e.target.value)} />
        <input placeholder='value JSON' value={value} onChange={e=>setValue(e.target.value)} />
        <button onClick={()=>post('/api/insert',{key, value: JSON.parse(value||'null')})}>Insert</button>
        <button onClick={async ()=>{ await fetch(`/api/delete/${encodeURIComponent(key)}`, { method:'DELETE' }); onAction() }}>Delete</button>
        <button onClick={async ()=>{ const r=await fetch(`/api/search/${encodeURIComponent(key)}`); alert(JSON.stringify(await r.json())); }}>Search</button>
      </div>
      <div>
        <input placeholder='min' value={min} onChange={e=>setMin(e.target.value)} />
        <input placeholder='max' value={max} onChange={e=>setMax(e.target.value)} />
        <button onClick={async ()=>{ const r=await fetch(`/api/range?min=${encodeURIComponent(min)}&max=${encodeURIComponent(max)}`); alert(JSON.stringify(await r.json())); }}>Range</button>
      </div>
      <div>
        <label>Probability p: {p}</label>
        <input type="range" min="0.1" max="0.9" step="0.05" value={p} onChange={e=>setP(Number(e.target.value))} />
        <label>Max Level: {maxLevel}</label>
        <input type="range" min="4" max="64" step="1" value={maxLevel} onChange={e=>setMaxLevel(Number(e.target.value))} />
        <button onClick={async ()=>{ await post('/api/config',{p, maxLevel}); }}>Apply</button>
      </div>
    </div>
  )
}
