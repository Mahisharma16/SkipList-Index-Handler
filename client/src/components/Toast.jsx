import React, { useState, useEffect } from 'react'

export default function Toast(){
  const [messages, setMessages] = useState([])
  useEffect(()=>{
    const handler = (ev)=>{
      try{
        const msg = JSON.parse(ev.data)
        if(msg.type==='notification') setMessages(m=>[msg.data, ...m].slice(0,5))
      }catch(e){}
    }
    const loc = window.location; const protocol = loc.protocol==='https:'?'wss:':'ws:'; const wsUrl = `${protocol}//${loc.host}`
    const ws = new WebSocket(wsUrl)
    ws.onmessage = handler
    return ()=> ws.close()
  },[])

  return (
    <div className="toast-container" style={{position:'fixed', right:12, top:12}}>
      {messages.map((m,i)=> (
        <div key={i} style={{background:'#222',color:'#fff',padding:'8px 12px',marginTop:8,borderRadius:6,opacity:0.95}}>
          <strong>{m.type}</strong>: {m.message}
        </div>
      ))}
    </div>
  )
}
