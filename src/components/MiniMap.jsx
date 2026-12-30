import { useMemo } from 'react'
import columns from '../data/columns.json'
import { CORE, PLANS, SHEET_OF } from '../data/plans.js'
import { TOUR, outlineOf } from '../data/tour.js'
import { mapper } from '../lib/plan.js'
import { useStore } from '../store.js'

/** The visitor's marker; ShowcaseRig moves it every frame. */
export const youAreHere = { element: null }

/** A room name a word to a line, sized to fit its room; left out where it would be unreadably small. */
function label([name, , x0, y0, x1, y1], { X, Z }) {
  const words = name.split(' ')
  const size = Math.min(1.7, (X(x1) - X(x0)) / (Math.max(...words.map((w) => w.length)) * 0.6), (Z(y1) - Z(y0)) / (words.length * 1.15))
  return size < 0.8 ? null : { name, words, size, x: X((x0 + x1) / 2), y: Z((y0 + y1) / 2) }
}

/**
 * 2D layout of the floor being walked, north up like the drawings. Units are model metres.
 * Rooms on the walk-in tour can be clicked to go there.
 */
export default function MiniMap({ onGo }) {
  const pick = useStore((s) => s.pick)
  const stop = useStore((s) => s.stop)

  const plan = useMemo(() => {
    const { walls, rooms, anchor } = { ...PLANS[pick] }
    const { X, Z } = mapper(anchor)
    const core = mapper(CORE.anchor)
    const rect = (m, [x0, y0, x1, y1]) => ({ x: m.X(x0), y: m.Z(y0), width: m.X(x1) - m.X(x0), height: m.Z(y1) - m.Z(y0) })
    const outline = outlineOf(pick)
    const xs = outline.map((p) => p[0])
    const zs = outline.map((p) => p[1])
    const [left, top] = [Math.min(...xs) - 1, Math.min(...zs) - 1]
    return {
      viewBox: `${left} ${top} ${Math.max(...xs) + 1 - left} ${Math.max(...zs) + 1 - top}`,
      outline: outline.map((p) => p.join(',')).join(' '),
      walls: walls.map(([x0, y0, x1, y1]) => `M${X(x0)} ${Z(y0)}L${X(x1)} ${Z(y1)}`).join(''),
      columns: columns[SHEET_OF[pick]].map((c) => rect({ X, Z }, c)).filter((c) => c.x >= -19.5),
      lifts: CORE.lifts.map(([, ...r]) => rect(core, r)),
      stairs: CORE.stairs.map((r) => rect(core, r)),
      labels: rooms.filter((r) => r[0]).map((r) => label(r, { X, Z })).filter(Boolean),
      stops: TOUR[pick].stops.map((s) => rect({ X, Z }, rooms.filter((r) => r[0] === s.room)[s.nth ?? 0].slice(2))),
    }
  }, [pick])

  return (
    <svg className="mini-map" viewBox={plan.viewBox} role="group" aria-label={`Floor plan, you are in ${TOUR[pick].stops[stop].title}`}>
      <polygon className="floor" points={plan.outline} />
      {TOUR[pick].stops.map((s, i) => (
        <rect
          key={s.title} className={i === stop ? 'room here' : 'room'} {...plan.stops[i]}
          role="button" tabIndex={0} aria-label={`Go to ${s.title}`}
          onClick={() => onGo(i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onGo(i) } }}
        >
          <title>{`Go to ${s.title}`}</title>
        </rect>
      ))}
      {plan.lifts.map((r, i) => <rect key={i} className="lift" {...r} />)}
      {plan.stairs.map((r, i) => <rect key={i} className="stair" {...r} />)}
      <path className="walls" d={plan.walls} />
      {plan.columns.map((r, i) => <rect key={i} className="column" {...r} />)}
      {plan.labels.map((l, i) => (
        <text key={i} fontSize={l.size}>
          {l.words.map((w, j) => <tspan key={j} x={l.x} y={l.y + (j - (l.words.length - 1) / 2) * l.size * 1.1}>{w}</tspan>)}
        </text>
      ))}
      <g ref={(el) => { youAreHere.element = el }}>
        <path className="facing" d="M0 0L-2.6 4.4A5 5 0 0 0 2.6 4.4Z" />
        <circle className="dot" r="1" />
      </g>
    </svg>
  )
}
