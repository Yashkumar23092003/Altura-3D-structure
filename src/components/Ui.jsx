import { useProgress } from '@react-three/drei'
import { useStore } from '../store.js'
import ShowcaseUi from './ShowcaseUi.jsx'
import { SEASONS, THEMES } from '../lib/themes.js'
import { FLOORS } from '../lib/interior.js'
import { BASEMENTS } from '../lib/basement.js'
import { clockLabel } from '../lib/timeOfDay.js'

function Loader() {
  const { active, progress } = useProgress()
  if (!active && progress >= 100) return null
  return (
    <div className="loader">
      <div className="loader-title">Altura</div>
      <div className="loader-bar"><i style={{ width: `${progress}%` }} /></div>
    </div>
  )
}

function Toggle({ label, value, onChange }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span className="track" />
      {label}
    </label>
  )
}

function Swatches({ options, value, onPick }) {
  return (
    <div className="swatches">
      {Object.entries(options).map(([id, o]) => (
        <button
          key={id}
          title={o.label}
          className={id === value ? 'swatch on' : 'swatch'}
          style={{ background: o.swatch }}
          onClick={() => onPick(id)}
        />
      ))}
    </div>
  )
}

/** Lift-style floor selector on the right edge. */
function FloorPicker() {
  const floor = useStore((s) => s.floor)
  const floorMode = useStore((s) => s.floorMode)
  const selectFloor = useStore((s) => s.selectFloor)
  const set = useStore((s) => s.set)
  const planView = useStore((s) => s.planView)
  const label = (i) => (i === 0 ? 'G' : i)
  const title = floor === null ? 'All floors' : floor < 0 ? `Basement ${-floor}` : floor === 0 ? 'Ground floor' : `Floor ${floor}`

  return (
    <aside className="floors">
      <div className="floors-title">{title}</div>
      <button className={floor === null ? 'fl on' : 'fl'} onClick={() => selectFloor(null)}>All</button>
      {[...FLOORS].reverse().map((f) => (
        <button key={f.floor} className={floor === f.floor ? 'fl on' : 'fl'} onClick={() => selectFloor(f.floor)}>
          {label(f.floor)}
        </button>
      ))}
      {BASEMENTS.map((b) => (
        <button key={b.floor} className={floor === b.floor ? 'fl on' : 'fl'} onClick={() => selectFloor(b.floor)} title={`Parking basement ${-b.floor}`}>
          B{-b.floor}
        </button>
      ))}
      <div className="seg">
        <button className={floorMode === 'cut' ? 'on' : ''} onClick={() => set({ floorMode: 'cut' })} title="Hide floors above">Cut</button>
        <button className={floorMode === 'only' ? 'on' : ''} onClick={() => set({ floorMode: 'only' })} title="Show only this floor">Only</button>
      </div>
      {floor !== null && (
        <button className="fl plan" onClick={planView} title="Look straight down, like the drawing">Plan</button>
      )}
    </aside>
  )
}

export default function Ui() {
  const showcase = useStore((s) => s.mode === 'showcase')
  return (
    <>
      <Loader />
      {showcase ? <ShowcaseUi /> : <ExploreUi />}
    </>
  )
}

/** The plan viewer: every floor, theme and time-of-day control. */
function ExploreUi() {
  const s = useStore()
  return (
    <>
      <FloorPicker />
      <aside className="panel">
        <h1>Altura, Chembur <span>3D massing</span></h1>

        <section>
          <div className="row back">
            <button onClick={() => s.setMode('showcase')}>← Back to the showcase</button>
          </div>
          <div className="row">
            <button onClick={() => s.flyTo('tower')}>Tower</button>
            <button onClick={() => s.flyTo('area')}>Area</button>
            <button onClick={s.replayBuild}>↻ Build</button>
          </div>
        </section>

        <section>
          <h2>Time of day <b>{clockLabel(s.hour)}</b></h2>
          <input
            className="time"
            type="range" min="0" max="24" step="0.05"
            value={s.hour}
            onChange={(e) => s.set({ hour: +e.target.value, playing: false })}
            onKeyDown={(e) => e.stopPropagation()} // its arrow keys must not also move the view
          />
          <Toggle label="Play day cycle" value={s.playing} onChange={(playing) => s.set({ playing })} />
        </section>

        <section>
          <h2>Facade <b>{THEMES[s.theme].label}</b></h2>
          <Swatches options={THEMES} value={s.theme} onPick={(theme) => s.set({ theme })} />
          <h2>Trees <b>{SEASONS[s.season].label}</b></h2>
          <Swatches options={SEASONS} value={s.season} onPick={(season) => s.set({ season })} />
        </section>

        <section className="toggles">
          <Toggle label="Traffic" value={s.traffic} onChange={(traffic) => s.set({ traffic })} />
          <Toggle label="Room names" value={s.roomNames} onChange={(roomNames) => s.set({ roomNames })} />
          <Toggle label="Place names" value={s.labels} onChange={(labels) => s.set({ labels })} />
          <Toggle label="Slow orbit" value={s.autoRotate} onChange={(autoRotate) => s.set({ autoRotate })} />
          <Toggle label="Cinematic effects" value={s.effects} onChange={(effects) => s.set({ effects })} />
        </section>

        <p className="hint">Drag to rotate · scroll or pinch to zoom · right-drag or arrow keys to move</p>
      </aside>

      <footer className="note">
        Illustrative only, not the approved design. Room layouts, lifts, stairs and parking are traced from the architect's drawings; facade, furniture, neighbour heights, trees and vehicles are assumed. Map data ©{' '}
        <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> (ODbL).
      </footer>
    </>
  )
}
