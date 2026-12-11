import { Canvas } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { contributorCount, formatNumber } from '../data/format'
import type { CountryStat, Meta } from '../data/types'
import { activeSelection, useStore } from '../state/store'
import { useReducedMotion } from '../ui/hooks'
import { Hud } from './Hud'
import { arcRotation } from './math'
import { Arc } from './scene/Arc'
import { Atmosphere } from './scene/Atmosphere'
import { Callout } from './scene/Callout'
import { Columns } from './scene/Columns'
import { FOV } from './scene/constants'
import { Earth } from './scene/Earth'
import { PlacementContext } from './scene/placement'
import { Rig } from './scene/Rig'
import { Stars } from './scene/Stars'
import type { Placement } from './stage'
import s from './Globe.module.css'

export interface GlobeProps {
  countries: CountryStat[]
  distance: Meta['distance']
  /** False in ambient mode: no pointer, no selection, no arc, no readout. */
  interactive: boolean
  /** False when the visitor prefers reduced motion. */
  autoRotate: boolean
  /** True when off-screen or in a hidden tab: rendering stops. */
  paused: boolean
  /** Where to draw the globe in the canvas, read every frame. Without it the globe fills the canvas. */
  placementRef?: RefObject<Placement | null>
}

type LatLon = { lat: number; lon: number }
type Report = (at: LatLon) => void

/** The brackets and readouts. It keeps the coordinates itself, so the scene is not rendered again when they change. */
function HudFrame({
  reportRef,
  mapped,
  countries,
}: {
  reportRef: RefObject<Report | null>
  mapped: number
  countries: number
}) {
  const [at, setAt] = useState<LatLon>({ lat: 22, lon: 12 })
  useEffect(() => {
    reportRef.current = (next) =>
      setAt((previous) =>
        Math.abs(previous.lat - next.lat) < 0.05 && Math.abs(previous.lon - next.lon) < 0.05
          ? previous
          : next,
      )
    return () => {
      reportRef.current = null
    }
  }, [reportRef])
  return (
    <div className={s.hud}>
      <Hud lat={at.lat} lon={at.lon} mapped={mapped} countries={countries} />
    </div>
  )
}

/** The 3D globe: land, columns per country, the distance arc, and the labels drawn over the canvas. */
export default function Globe({
  countries,
  distance,
  interactive,
  autoRotate,
  paused,
  placementRef,
}: GlobeProps) {
  const hover = useStore((state) => state.hover)
  const pinned = useStore((state) => state.pinned)
  const arcOn = useStore((state) => state.arc)
  const reduced = useReducedMotion()

  const pointingRef = useRef<string | null>(null)
  const reportRef = useRef<Report | null>(null)
  const calloutRef = useRef<HTMLDivElement>(null)
  const fromRef = useRef<HTMLDivElement>(null)
  const toRef = useRef<HTMLDivElement>(null)
  const distanceRef = useRef<HTMLDivElement>(null)
  const arcLabels = useMemo(() => ({ from: fromRef, to: toRef, distance: distanceRef }), [])

  const totals = useMemo(
    () => ({
      mapped: countries.reduce((sum, country) => sum + country.contributors, 0),
      max: Math.max(1, ...countries.map((country) => country.contributors)),
    }),
    [countries],
  )
  // The arc needs both of its countries; without them there is simply no arc.
  const arc = useMemo(() => {
    const from = countries.find((country) => country.code === distance.from)
    const to = countries.find((country) => country.code === distance.to)
    return from && to ? { from, to, rotation: arcRotation(from, to) } : null
  }, [countries, distance])

  const selection = interactive ? activeSelection({ hover, pinned }) : null
  const selected =
    selection?.kind === 'country' ? countries.find((c) => c.code === selection.code) : undefined
  const showArc = interactive && arcOn && arc !== null

  return (
    <div className={s.globe} data-interactive={interactive}>
      <Canvas
        flat
        dpr={[1, 2]}
        frameloop={paused ? 'never' : 'always'}
        gl={{ alpha: true, antialias: true }}
        camera={{ fov: FOV, near: 0.1, far: 50, position: [0, 0, 5] }}
      >
        <Stars />
        <PlacementContext value={placementRef ?? null}>
          <Rig
            countries={countries}
            arcRotation={arc?.rotation ?? null}
            interactive={interactive}
            autoRotate={autoRotate}
            instant={reduced}
            pointingRef={pointingRef}
            reportRef={reportRef}
          >
            <Earth blocking={interactive} />
            <Columns countries={countries} interactive={interactive} pointingRef={pointingRef} />
            {showArc && <Arc from={arc.from} to={arc.to} instant={reduced} labels={arcLabels} />}
            {interactive && <Callout country={selected} max={totals.max} labelRef={calloutRef} />}
          </Rig>
        </PlacementContext>
        <Atmosphere />
      </Canvas>
      {interactive && (
        <div className={s.overlay} aria-hidden="true">
          <HudFrame reportRef={reportRef} mapped={totals.mapped} countries={countries.length} />
          <div ref={calloutRef} className={s.anchor}>
            {selected && (
              <>
                <svg className={s.leader} viewBox="0 0 144 24">
                  <path d="M0 24 24 0H144" />
                </svg>
                <span className={s.name}>{selected.name}</span>
                <span className={s.count}>{contributorCount(selected.contributors)}</span>
              </>
            )}
          </div>
          {showArc && (
            <>
              <div ref={fromRef} className={s.anchor} data-side="left">
                <span className={s.place}>{arc.from.name}</span>
              </div>
              <div ref={toRef} className={s.anchor}>
                <span className={s.place}>{arc.to.name}</span>
              </div>
              <div ref={distanceRef} className={s.anchor}>
                <span className={s.km}>{formatNumber(distance.km)} KM</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
