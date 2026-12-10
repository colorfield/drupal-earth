import {
  Component,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useData } from '../data/DataProvider'
import { useReducedMotion } from '../ui/hooks'
import type { GlobeProps } from './Globe'
import { ambientProgress, easeToward, FILL, stageLayout, stagePlacement, type Placement } from './stage'
import { hasWebGL } from './webgl'
import s from './GlobeStage.module.css'

/** The page works without the globe: if the 3D scene throws, it is simply removed. */
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function subscribeResize(onChange: () => void) {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}

/**
 * Loads the globe after the first paint and places it: on a canvas that covers the viewport
 * behind the content on wide screens, where the globe glides aside and dims once the Geography
 * chapter has scrolled away, or inside the chapter's slot on small screens and under reduced
 * motion. Renders nothing without WebGL.
 */
export function GlobeStage() {
  const { countries, meta } = useData()
  const reducedMotion = useReducedMotion()
  const layout = useSyncExternalStore(subscribeResize, () =>
    stageLayout({ width: window.innerWidth, reducedMotion }),
  )
  const [loaded, setLoaded] = useState<{ Globe: ComponentType<GlobeProps>; slot: Element | null } | null>(
    null,
  )
  const [ambient, setAmbient] = useState(false)
  const [tabHidden, setTabHidden] = useState(false)
  const [slotInView, setSlotInView] = useState(true)
  const frame = useRef<HTMLDivElement>(null)
  const placement = useRef<Placement | null>(null)
  const slot = loaded?.slot ?? null

  useEffect(() => {
    if (!hasWebGL()) return
    let alive = true
    import('./Globe')
      .then((module) => {
        if (alive) setLoaded({ Globe: module.default, slot: document.querySelector('[data-globe-slot]') })
      })
      .catch(() => {
        // The 3D code did not load: the page stays as it is, without the globe.
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const onChange = () => setTabHidden(document.hidden)
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])

  // Inline: stop rendering while the slot is out of view.
  useEffect(() => {
    if (layout !== 'inline' || !slot || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setSlotInView(entry.isIntersecting))
    observer.observe(slot)
    return () => observer.disconnect()
  }, [layout, slot])

  // Fixed: the globe sits on the slot, then glides aside as the Geography chapter scrolls away.
  useEffect(() => {
    if (layout !== 'fixed' || !loaded) return
    const geography = document.getElementById('geography')
    let request = 0
    let last = 0
    let shown: number | null = null
    const tick = (now: number) => {
      request = 0
      const element = frame.current
      if (!element) return
      const target = geography
        ? ambientProgress(geography.getBoundingClientRect().bottom, window.innerHeight)
        : 0
      // The first placement is immediate; after that the globe trails the scroll position.
      shown =
        shown === null
          ? target
          : easeToward(shown, target, last ? Math.min(0.1, (now - last) / 1000) : 1 / 60)
      const stage = element.getBoundingClientRect()
      const rect = slot?.getBoundingClientRect()
      const at = stagePlacement({
        slot: rect ? { left: rect.left - stage.left, width: rect.width } : { left: 0, width: stage.width },
        stage,
        progress: shown,
      })
      placement.current = at
      // The readout frame and the labels, which are DOM elements, follow through these.
      element.style.setProperty('--globe-x', `${at.x.toFixed(1)}px`)
      element.style.setProperty('--globe-y', `${at.y.toFixed(1)}px`)
      element.style.setProperty('--globe-box', `${((2 * at.radius) / FILL).toFixed(1)}px`)
      element.style.setProperty('--aside', at.aside.toFixed(3))
      element.style.opacity = at.opacity.toFixed(3)
      // Panels turn more opaque as soon as the globe starts moving behind them.
      document.documentElement.toggleAttribute('data-ambient', shown > 0)
      setAmbient(shown >= 0.5)
      last = shown === target ? 0 : now
      if (shown !== target) request = requestAnimationFrame(tick)
    }
    const schedule = () => {
      request ||= requestAnimationFrame(tick)
    }
    tick(performance.now())
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(request)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      document.documentElement.removeAttribute('data-ambient')
      placement.current = null
    }
  }, [layout, loaded, slot])

  if (!loaded) return null
  const { Globe } = loaded
  const inline = layout === 'inline'
  const globe = (
    <Globe
      countries={countries}
      distance={meta.distance}
      interactive={inline || !ambient}
      autoRotate={!reducedMotion}
      paused={tabHidden || (inline && !slotInView)}
      placementRef={inline ? undefined : placement}
    />
  )

  if (inline) {
    if (!slot) return null
    return createPortal(
      <Boundary>
        <div className={s.inline} data-globe="inline">
          {globe}
        </div>
      </Boundary>,
      slot,
    )
  }
  return (
    <Boundary>
      <div className={s.stage} data-globe="fixed">
        <div ref={frame} className={s.frame}>
          {globe}
        </div>
      </div>
    </Boundary>
  )
}
