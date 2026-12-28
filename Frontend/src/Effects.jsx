import { useEffect, useState } from 'react'

// One listener drives the background parallax, card spotlight and 3D tilt.
export function usePointerEffects() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)').matches) return
    let last
    const move = e => {
      const root = document.documentElement.style
      root.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3))
      root.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3))
      const card = e.target.closest?.('.card')
      if (last && last !== card) ['--rx', '--ry'].forEach(p => last.style.removeProperty(p))
      last = card
      if (!card) return
      const box = card.getBoundingClientRect()
      const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height
      card.style.setProperty('--x', `${x * 100}%`)
      card.style.setProperty('--y', `${y * 100}%`)
      card.style.setProperty('--rx', `${(0.5 - y) * 7}deg`)
      card.style.setProperty('--ry', `${(x - 0.5) * 7}deg`)
    }
    addEventListener('pointermove', move)
    return () => removeEventListener('pointermove', move)
  }, [])
}

export function Insights({ tasks, percent }) {
  const days = [...Array(7)].map((_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - 6 + i)
    // The API sends UTC times, sometimes without a "Z" (SQLite), so add it.
    const count = tasks.filter(t => t.completed_at &&
      new Date(/Z|\+\d\d:\d\d$/.test(t.completed_at) ? t.completed_at : `${t.completed_at}Z`).toDateString() === d.toDateString()).length
    return { label: d.toLocaleDateString(undefined, { weekday: 'short' }), count }
  })
  const max = Math.max(1, ...days.map(d => d.count))
  return (
    <div className="grid gap-3 md:grid-cols-[16rem_1fr]">
      <div className="card grid place-items-center">
        <div className="orb" style={{ '--p': percent }} role="img" aria-label={`${percent}% complete`}><span>{percent}%</span></div>
      </div>
      <div className="card">
        <h2 className="font-semibold">Completed in the last 7 days</h2>
        <ul className="mt-3 flex h-32 items-end gap-2">
          {days.map((d, i) => (
            <li key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1 text-xs">
              <span>{d.count}</span>
              <div className="bar" style={{ height: `${(d.count / max) * 65}%` }} />
              <span className="text-(--muted)">{d.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export function Burst() {
  const [show, setShow] = useState(true)
  useEffect(() => { const t = setTimeout(() => setShow(false), 1200); return () => clearTimeout(t) }, [])
  return show && (
    <div className="burst" aria-hidden="true">
      {[...Array(28)].map((_, i) => <i key={i} style={{ '--a': `${i * 13}deg`, '--d': `${90 + (i % 5) * 35}px`, '--h': i * 37 }} />)}
    </div>
  )
}
