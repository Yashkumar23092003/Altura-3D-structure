import { useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import { useStore } from '../store.js'
import { FLIGHT_VIDEO, TOWER_PHOTO, roomPhoto } from '../lib/photos.js'

const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Photo-real pictures laid over the live 3D, wherever they exist. */
export default function PhotoLayer() {
  const stage = useStore((s) => s.stage)
  const pick = useStore((s) => s.pick)
  const stop = useStore((s) => s.stop)
  const flying = useStore((s) => s.photoFlight)
  const set = useStore((s) => s.set)
  const [playable, setPlayable] = useState(Boolean(FLIGHT_VIDEO) && !still)

  const video = useRef()
  const loaded = useProgress((p) => !p.active && p.progress >= 100)

  // hold the first frame until the loading screen has gone; if the browser refuses, show the end photo
  useEffect(() => {
    if (loaded) video.current?.play().catch(() => setPlayable(false))
  }, [loaded])

  useEffect(() => { if (!playable) set({ photoFlight: false }) }, [playable, set])

  if (stage === 'inside') {
    const url = roomPhoto(pick, stop)
    return url ? <img className="photo" src={url} alt="" /> : null
  }
  if (!TOWER_PHOTO) return null
  return (
    <>
      <img className="photo" src={TOWER_PHOTO} alt="" />
      {playable && flying && (
        <video
          ref={video} className="photo" src={FLIGHT_VIDEO} preload="auto" muted playsInline
          onEnded={() => set({ photoFlight: false })}
          onError={() => setPlayable(false)}
        />
      )}
    </>
  )
}
