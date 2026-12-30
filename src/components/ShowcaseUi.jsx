import { useEffect, useRef, useState } from 'react'
import { CLEAN, useStore, viewInput } from '../store.js'
import { TOWER_PHOTO, roomPhoto } from '../lib/photos.js'
import PhotoLayer from './PhotoLayer.jsx'
import MiniMap from './MiniMap.jsx'
import { floorTag } from './FloorPick.jsx'
import { FLOORS } from '../lib/interior.js'
import { TOUR, floorCode, plateArea } from '../data/tour.js'

const LAST = FLOORS.length - 1

function Fact({ label, children }) {
  return <div className="fact"><span>{label}</span><b>{children}</b></div>
}

/** Bottom bar for the floor being pointed at. */
function FloorBar() {
  const pick = useStore((s) => s.pick)
  const set = useStore((s) => s.set)
  const enter = useStore((s) => s.enter)
  const { name, use, stops } = TOUR[pick]
  const step = (d) => set({ pick: Math.max(0, Math.min(LAST, pick + d)) })
  return (
    <div className="floor-bar">
      <div className="steps">
        <button onClick={() => step(1)} disabled={pick === LAST} aria-label="Floor above">↑</button>
        <button onClick={() => step(-1)} disabled={pick === 0} aria-label="Floor below">↓</button>
      </div>
      <div className="code">{floorCode(pick)}</div>
      <div className="floor-name"><em>{name}</em><span>{use}</span></div>
      <Fact label="Height">{Math.round(FLOORS[pick].y0)} m</Fact>
      <Fact label="Floor plate">≈ {Math.round(plateArea(pick) / 10) * 10} m²</Fact>
      <Fact label="Walk-in rooms">{stops.length}</Fact>
      <button className="enter" onClick={enter}>Enter</button>
    </div>
  )
}

/** Floor number beside the lit floor; FloorPick moves it. */
function FloorTag() {
  const pick = useStore((s) => s.hover ?? s.pick)
  return (
    <>
      {TOWER_PHOTO && <svg className="floor-glow"><path ref={(el) => { floorTag.outline = el }} /></svg>}
      <div className="floor-tag" ref={(el) => { floorTag.element = el }}>
        <div><i />{floorCode(pick)}</div>
      </div>
    </>
  )
}

const TOUCH = window.matchMedia('(pointer: coarse)').matches

/** Zoom buttons and a reminder of the gestures. A photo has one fixed camera, so it needs neither. */
function ViewControls() {
  const inside = useStore((s) => s.stage === 'inside')
  const photo = useStore((s) => (s.stage === 'inside' ? roomPhoto(s.pick, s.stop) : TOWER_PHOTO))
  if (photo) return inside ? null : <div className="view-controls"><p>Click a floor to select it</p></div>
  const nudge = (d) => () => { viewInput.zoom += d }
  const hints = inside
    ? TOUCH ? ['Drag to look', 'Pinch to walk'] : ['Drag to look', 'Scroll or ↑ ↓ to walk', '← → to turn']
    : TOUCH ? ['Drag to turn', 'Pinch to zoom', 'Tap a floor'] : ['Drag to turn', 'Scroll to zoom', 'Right-drag to move', 'Click a floor to select it']
  return (
    <div className="view-controls">
      <p>{hints.map((h) => <span key={h}>{h}</span>)}</p>
      <div>
        <button onClick={nudge(0.3)} aria-label={inside ? 'Walk forward' : 'Zoom in'} title={inside ? 'Walk forward' : 'Zoom in'}>+</button>
        <button onClick={nudge(-0.3)} aria-label={inside ? 'Walk back' : 'Zoom out'} title={inside ? 'Walk back' : 'Zoom out'}>−</button>
        <button className="reset" onClick={() => { viewInput.reset = true }}>Reset view</button>
      </div>
    </div>
  )
}

/** While in a room: the 2D layout, the room name and the ways on to other rooms and back to the tower. */
function Inside() {
  const pick = useStore((s) => s.pick)
  const stop = useStore((s) => s.stop)
  const { goTo, leave } = useNavigation()
  const { stops } = TOUR[pick]
  const next = (stop + 1) % stops.length
  return (
    <>
      <MiniMap onGo={goTo} />
      <button className="spot left" onClick={() => goTo(next)}>
        <i>←</i><span><small>Continue to</small>{stops[next].title}</span>
      </button>
      <button className="spot right" onClick={leave}>
        <span><small>Back to</small>The Tower</span><i>→</i>
      </button>
      <div className="room-title">
        <span>Floor {floorCode(pick)}</span>
        <em>{stops[stop].title}</em>
        <div className="dots">
          {stops.map((s, i) => (
            <button key={s.title} className={i === stop ? 'on' : ''} onClick={() => goTo(i)} title={s.title} aria-label={s.title} />
          ))}
        </div>
      </div>
    </>
  )
}

/** Moves between rooms behind the veil, so the cut is never seen. */
function useNavigation() {
  const set = useStore((s) => s.set)
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const behindVeil = (change) => {
    timers.current.forEach(clearTimeout)
    set({ veil: true })
    timers.current = [setTimeout(() => { change(); setTimeout(() => set({ veil: false }), 350) }, 500)]
  }
  return {
    goTo: (stop) => stop !== useStore.getState().stop && behindVeil(() => set({ stop })),
    leave: () => behindVeil(useStore.getState().leave),
  }
}

/** "Welcome to ..." while arriving on a floor. */
function Welcome() {
  const stage = useStore((s) => s.stage)
  const pick = useStore((s) => s.pick)
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (stage !== 'inside') return setShow(false)
    setShow(true)
    const t = setTimeout(() => setShow(false), 2800)
    return () => clearTimeout(t)
  }, [stage])
  return (
    <div className={show ? 'welcome on' : 'welcome'} aria-hidden={!show}>
      <span>Welcome to</span>
      <strong>{TOUR[pick].name}</strong>
      <span>{pick === 0 ? 'Ground floor' : `Floor ${pick}`}</span>
    </div>
  )
}

/** Nothing but the 3D view while frames are being exported. */
export default function ShowcaseUi() {
  return CLEAN ? null : <Page />
}

function Page() {
  const stage = useStore((s) => s.stage)
  const veil = useStore((s) => s.veil)
  const flying = useStore((s) => s.photoFlight) && Boolean(TOWER_PHOTO)
  const setMode = useStore((s) => s.setMode)

  useEffect(() => {
    const onKey = (e) => {
      const s = useStore.getState()
      if (s.stage === 'hero') {
        if (e.key === 'PageUp') s.set({ pick: Math.min(LAST, s.pick + 1) })
        if (e.key === 'PageDown') s.set({ pick: Math.max(0, s.pick - 1) })
        if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') s.enter()
      } else if (e.key === 'Escape') {
        s.leave()
        s.set({ veil: false })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={`showcase ${stage}`}>
      <PhotoLayer />
      <div className="shade" />
      <div className={veil ? 'veil on' : 'veil'} />
      <header>
        <div className="brand">Altura<span>Chembur, Mumbai</span></div>
        <button className="plans" onClick={() => setMode('explore')}>Explore the plans</button>
      </header>
      <Welcome />
      {stage === 'hero' && !flying && <><FloorTag /><FloorBar /><ViewControls /></>}
      {stage === 'inside' && <><Inside /><ViewControls /></>}
      <p className="small-print">
        Illustrative only, not the approved design. Facade, finishes, furniture and surroundings are assumed. Map data ©{' '}
        <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> (ODbL).
      </p>
    </div>
  )
}
