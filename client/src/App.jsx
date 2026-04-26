import React, { useEffect, useState } from 'react'
import ControlPanel from './components/ControlPanel'
import Visualization from './components/Visualization'
import Benchmark from './components/Benchmark'
import Toast from './components/Toast'

export default function App(){
  const [state, setState] = useState({ items: [], length:0, p:0.5, maxLevel:16 })

  const fetchState = async ()=>{
    const res = await fetch('/api/state');
    if(res.ok) setState(await res.json());
  }

  useEffect(()=>{ fetchState(); const id = setInterval(fetchState, 2000); return ()=>clearInterval(id); }, [])
  useEffect(()=>{
    // open WebSocket for real-time updates
    try{
      const loc = window.location;
      const protocol = loc.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${loc.host}`;
      const ws = new WebSocket(wsUrl);
      ws.onmessage = (ev)=>{
        try{ const msg = JSON.parse(ev.data); if(msg.type==='state') setState(msg.data); }catch(e){}
      };
      return ()=> ws.close();
    }catch(e){}
  }, [])

  return (
    <div className="container">
      <h1>Skiplist Dashboard</h1>
      <Toast />
      <div className="row">
        <ControlPanel onAction={fetchState} state={state} />
        <Visualization state={state} />
      </div>
      <Benchmark />
    </div>
  )
}
