import React from 'react'

// Visualization that draws levels (rows) and forward pointers approximated
export default function Visualization({ state }){
  const items = state.items || []
  const maxLevel = state.maxLevel || 6
  const visible = items.slice(0, 20)
  const width = Math.max(800, visible.length * 80 + 60)
  const levelHeight = 24

  // helper: for given level, find next node index that has level >= lvl
  const nextIndexForLevel = (idx, lvl) => {
    for (let j = idx+1; j < visible.length; j++) if ((visible[j].level || 0) >= lvl) return j
    return -1
  }

  return (
    <div className="viz">
      <h3>Skiplist Visualization (first {visible.length} nodes)</h3>
      <svg width={width} height={(maxLevel+2) * (levelHeight + 8)}>
        {/* levels top to bottom: highest at top */}
        {Array.from({length: maxLevel+1}).map((_, lvl)=>{
          const y = 8 + (maxLevel - lvl) * (levelHeight + 8)
          return (
            <g key={lvl}>
              <text x={8} y={y+16} fontSize={12} fill="#666">L{lvl}</text>
              {visible.map((it,i)=>{
                const x = 40 + i*80
                const has = (it.level || 0) >= lvl
                const next = nextIndexForLevel(i, lvl)
                return (
                  <g key={it.key + '-' + lvl}>
                    {has ? <rect x={x} y={y} width={60} height={levelHeight} fill="#fff" stroke="#333" /> : <rect x={x} y={y} width={60} height={levelHeight} fill="#eee" stroke="#ddd" />}
                    {has && <text x={x+30} y={y+16} textAnchor="middle" fontSize={12}>{it.key}</text>}
                    {/* draw pointer to next at same level */}
                    {has && next !== -1 && (
                      <line x1={x+60} y1={y+levelHeight/2} x2={40 + next*80} y2={y+levelHeight/2} stroke="#2b6cb0" strokeWidth={1.5} markerEnd="url(#arrow)" />
                    )}
                  </g>
                )
              })}
            </g>
          )
        })}
        <defs>
          <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L0,6 L6,3 z" fill="#2b6cb0" />
          </marker>
        </defs>
      </svg>
      <div>Length: {state.length} | p: {state.p} | maxLevel: {state.maxLevel}</div>
    </div>
  )
}
