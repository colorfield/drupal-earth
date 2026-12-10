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
import { ambientProgress, stageLayout } from './stage'
import { hasWebGL } from './webgl'
import s from './GlobeStage.module.css'

/**
 * How far the canvas extends beyond the slot on each side, in pixels: the margin the readout
 * frame keeps from the canvas edge, so the frame lines up with the slot.
 */
const BLEED = 14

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
 * Loads the globe after the first paint and places it: behind the content on wide screens, where
 * it moves aside and dims once the Geography chapter has scrolled away, or inside the chapter's
 * slot on small screens and under reduced motion. Renders nothing without WebGL.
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

  // Fixed: follow the slot horizontally, and the scroll position for the move aside.
  useEffect(() => {
    if (layout !== 'fixed' || !loaded) return
    const geography = document.getElementById('geography')
    let request = 0
    const update = () => {
      request = 0
      const element = frame.current
      if (!element) return
      const progress = geography
        ? ambientProgress(geography.getBoundingClientRect().bottom, window.innerHeight)
        : 0
      const rect = slot?.getBoundingClientRect()
      if (rect) {
        element.style.left = `${rect.left - BLEED}px`
        element.style.width = `${rect.width + 2 * BLEED}px`
      }
      element.style.setProperty('--progress', progress.toFixed(3))
      // Panels turn more opaque as soon as the globe starts moving behind them.
      document.documentElement.toggleAttribute('data-ambient', progress > 0)
      setAmbient(progress >= 0.5)
    }
    const schedule = () => {
      request ||= requestAnimationFrame(update)
    }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(request)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      document.documentElement.removeAttribute('data-ambient')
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
