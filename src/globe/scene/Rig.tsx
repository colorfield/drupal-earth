import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import type { Group } from 'three'
import type { CountryStat } from '../../data/types'
import { activeSelection, useStore } from '../../state/store'
import { DEG, facing, rotationFor, shortestAngle } from '../math'
import { FOV } from './constants'
import { usePlacement } from './placement'

const START = { lat: 22, lon: 12 }
const SPIN = 3 * DEG // per second
const MAX_DRAG_PITCH = 65 * DEG
/** A press that moves less than this, in pixels, is a click and not a drag. */
const DRAG_SLOP = 4
/** Idle time after a drag before the globe starts turning again. */
const RESUME_MS = 2500
/** How far from the globe's center a drag can start, in radii: the globe and its glow. */
const GRAB_REACH = 1.2
const REPORT_MS = 200

type Rotation = { yaw: number; pitch: number }

/**
 * Owns the rotation of the globe: slow spin when idle, easing toward the selected country or the
 * arc, and dragging. Its children turn with the globe.
 */
export function Rig({
  countries,
  arcRotation,
  interactive,
  autoRotate,
  instant,
  pointingRef,
  reportRef,
  children,
}: {
  countries: CountryStat[]
  /** Rotation that shows the arc, when there is one. */
  arcRotation: Rotation | null
  /** When false the globe ignores the pointer and the shared selection. */
  interactive: boolean
  autoRotate: boolean
  /** Jumps to a target instead of easing toward it. */
  instant: boolean
  /** Code of the country whose column is under the pointer. */
  pointingRef: RefObject<string | null>
  /** Receives the coordinates facing the viewer, a few times per second. */
  reportRef: RefObject<((at: { lat: number; lon: number }) => void) | null>
  children: ReactNode
}) {
  const group = useRef<Group>(null)
  const rotation = useRef<Rotation>({ yaw: -START.lon * DEG, pitch: START.lat * DEG })
  const drag = useRef<{ x: number; y: number; travelled: number } | null>(null)
  const frame = useRef({
    last: 0,
    released: -Infinity,
    reported: 0,
    target: null as string | null,
    cancelled: false,
  })
  const canvas = useThree((state) => state.gl.domElement)
  const place = usePlacement()
  const byCode = useMemo(() => new Map(countries.map((country) => [country.code, country])), [countries])

  useEffect(() => {
    if (!interactive) return
    const dragging = () => (drag.current?.travelled ?? 0) > DRAG_SLOP
    const placed = () => place({ width: canvas.clientWidth, height: canvas.clientHeight })
    // The canvas is larger than the globe: only the globe can be grabbed.
    const within = (event: PointerEvent) => {
      const at = placed()
      return Math.hypot(event.offsetX - at.x, event.offsetY - at.y) < at.radius * GRAB_REACH
    }
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || !within(event)) return
      drag.current = { x: event.clientX, y: event.clientY, travelled: 0 }
      canvas.setPointerCapture(event.pointerId)
    }
    const move = (event: PointerEvent) => {
      const state = drag.current
      if (!state) {
        canvas.style.cursor = within(event) ? 'grab' : ''
        return
      }
      const dx = event.clientX - state.x
      const dy = event.clientY - state.y
      const wasDragging = dragging()
      Object.assign(state, {
        x: event.clientX,
        y: event.clientY,
        travelled: state.travelled + Math.abs(dx) + Math.abs(dy),
      })
      if (!dragging()) return
      if (!wasDragging) {
        frame.current.cancelled = true
        canvas.style.cursor = 'grabbing'
      }
      // The surface follows the pointer.
      const { radius } = placed()
      const next = rotation.current.pitch + dy / radius
      rotation.current.yaw += dx / radius
      rotation.current.pitch = Math.min(MAX_DRAG_PITCH, Math.max(-MAX_DRAG_PITCH, next))
    }
    const up = (event: PointerEvent) => {
      if (!drag.current) return
      if (dragging()) frame.current.released = performance.now()
      drag.current = null
      canvas.style.cursor = within(event) ? 'grab' : ''
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    return () => {
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.style.cursor = ''
    }
  }, [canvas, interactive, place])

  useFrame(({ camera, size }) => {
    if (!group.current) return
    const now = performance.now()
    const state = frame.current
    const dt = Math.min(0.1, (now - (state.last || now)) / 1000)
    state.last = now

    // The camera's distance gives the globe its radius on screen. Its position on screen comes
    // from shifting the view, which keeps it a circle wherever it is drawn.
    const at = place(size)
    const share = ((2 * at.radius) / size.height) * Math.tan((FOV * DEG) / 2)
    camera.position.set(0, 0, 1 / Math.sin(Math.atan(share)))
    camera.setViewOffset(
      size.width,
      size.height,
      size.width / 2 - at.x,
      size.height / 2 - at.y,
      size.width,
      size.height,
    )

    const store = useStore.getState()
    const selection = interactive ? activeSelection(store) : null
    const showArc = interactive && store.arc && !selection ? arcRotation : null
    const key = selection
      ? `${selection.kind}:${selection.kind === 'country' ? selection.code : selection.name}`
      : showArc
        ? 'arc'
        : null
    if (key !== state.target) {
      state.target = key
      state.cancelled = false
    }

    // A country pointed at on the globe itself stays where it is: turning would move it from under the pointer.
    const country =
      selection?.kind === 'country' && pointingRef.current !== selection.code
        ? byCode.get(selection.code)
        : undefined
    const target = country ? rotationFor(country.lat, country.lon) : showArc
    const current = rotation.current

    if (drag.current && drag.current.travelled > DRAG_SLOP) {
      // The pointer is in charge.
    } else if (target && !state.cancelled) {
      const ease = instant ? 1 : 1 - Math.exp(-dt * 4.5)
      current.yaw += shortestAngle(current.yaw, target.yaw) * ease
      current.pitch += (target.pitch - current.pitch) * ease
    } else if (!key && autoRotate && now - state.released > RESUME_MS) {
      current.yaw += SPIN * dt
      current.pitch += (START.lat * DEG - current.pitch) * (1 - Math.exp(-dt * 1.2))
    }
    group.current.rotation.set(current.pitch, current.yaw, 0)

    if (reportRef.current && now - state.reported > REPORT_MS) {
      state.reported = now
      reportRef.current(facing(current.yaw, current.pitch))
    }
  })

  return <group ref={group}>{children}</group>
}
