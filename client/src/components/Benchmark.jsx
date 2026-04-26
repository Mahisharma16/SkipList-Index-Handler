import React, { useState } from 'react'
import { Chart as ChartJS, LineElement, PointElement, LinearScale, CategoryScale } from 'chart.js'
import { Line } from 'react-chartjs-2'

ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale)

export default function Benchmark(){
  const [data,setData] = useState(null)
  const run = async ()=>{
    const res = await fetch('/api/benchmark', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ sampleSize:1000, queries:500 }) })
    const json = await res.json()
    setData(json)
  }
  return (
    <div className="benchmark">
      <h3>Benchmark</h3>
      <button onClick={run}>Run Benchmark</button>
      {data && (
        <div>
          <Line data={{ labels:['skiplist','array','mongodb'], datasets:[{ label:'ms', data:[data.skiplist_ms, data.array_ms, data.mongodb_ms], borderColor:'blue' }] }} />
          <pre>{JSON.stringify(data,null,2)}</pre>
        </div>
      )}
    </div>
  )
}
