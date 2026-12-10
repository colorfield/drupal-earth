import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type RefObject } from 'react'
import {
  AdditiveBlending,
  CatmullRomCurve3,
  DoubleSide,
  Quaternion,
  Vector3,
  type Group,
  type Mesh,
} from 'three'
import { arcPoints } from '../math'
import { COLORS } from './constants'
import { anchor } from './project'

const SEGMENTS = 96
const SIDES = 6
const TRACE_MS = 1900
const world = new Vector3()

type Place = { lat: number; lon: number }
type LabelRef = RefObject<HTMLDivElement | null>

/**
 * The arc between the two most distant contributors: it rises above the surface, traces itself,
 * and carries three DOM labels, one per end and the distance above its middle.
 */
export function Arc({
  from,
  to,
  instant,
  labels,
}: {
  from: Place
  to: Place
  /** Shows the arc at once, without tracing it. */
  instant: boolean
  labels: { from: LabelRef; to: LabelRef; distance: LabelRef }
}) {
  const origin = useRef<Group>(null)
  const line = useRef<Mesh>(null)
  const halo = useRef<Mesh>(null)
  const started = useRef<number | null>(null)

  const shape = useMemo(() => {
    const points = arcPoints(from, to, SEGMENTS).map((point) => new Vector3(...point))
    const forward = new Vector3(0, 0, 1)
    const end = (point: Vector3) => ({
      position: point.clone().multiplyScalar(1.004),
      quaternion: new Quaternion().setFromUnitVectors(forward, point.clone().normalize()),
    })
    return {
      curve: new CatmullRomCurve3(points),
      ends: [end(points[0]), end(points[SEGMENTS])],
      first: points[0],
      middle: points[SEGMENTS / 2],
      last: points[SEGMENTS],
    }
  }, [from, to])

  useFrame(({ camera, size }) => {
    if (!origin.current) return
    const now = performance.now()
    started.current ??= now
    const progress = instant ? 1 : Math.min(1, (now - started.current) / TRACE_MS)
    const drawn = Math.floor(progress * SEGMENTS) * SIDES * 6
    line.current?.geometry.setDrawRange(0, drawn)
    halo.current?.geometry.setDrawRange(0, drawn)

    origin.current.updateWorldMatrix(true, false)
    const place = (label: LabelRef, point: Vector3, show = true) =>
      anchor(label.current, world.copy(point).applyMatrix4(origin.current!.matrixWorld), camera, size, show)
    place(labels.from, shape.first)
    place(labels.to, shape.last)
    place(labels.distance, shape.middle, progress >= 1)
  })

  return (
    <group ref={origin}>
      <mesh ref={line}>
        <tubeGeometry args={[shape.curve, SEGMENTS, 0.0045, SIDES, false]} />
        <meshBasicMaterial color={COLORS.select} />
      </mesh>
      <mesh ref={halo}>
        <tubeGeometry args={[shape.curve, SEGMENTS, 0.016, SIDES, false]} />
        <meshBasicMaterial
          color={COLORS.select}
          transparent
          opacity={0.16}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {shape.ends.map((end, i) => (
        <mesh key={i} position={end.position} quaternion={end.quaternion}>
          <ringGeometry args={[0.015, 0.021, 28]} />
          <meshBasicMaterial color={COLORS.select} side={DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}
