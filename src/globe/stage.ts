/** Below this viewport width the globe sits in the page instead of behind it. */
export const INLINE_BELOW = 900

/**
 * How the globe is placed: `fixed` behind the content, moving aside after the first chapter, or
 * `inline` in the first chapter, scrolling with it.
 */
export function stageLayout(o: { width: number; reducedMotion: boolean }): 'fixed' | 'inline' {
  return o.width < INLINE_BELOW || o.reducedMotion ? 'inline' : 'fixed'
}

/** Share of the viewport height the first chapter still covers when the globe is fully aside. */
const AMBIENT_AT = 0.35

/**
 * How far the globe has moved aside, from 0 (hero) to 1 (ambient), as the bottom of the
 * Geography chapter rises from the bottom of the viewport.
 */
export function ambientProgress(geographyBottom: number, viewportHeight: number): number {
  const progress = (viewportHeight - geographyBottom) / (viewportHeight * (1 - AMBIENT_AT))
  return Math.min(1, Math.max(0, progress))
}

/** Diameter of the globe over the shorter side of the box it is fitted in. */
export const FILL = 0.78

/** Radius, in pixels, of a globe fitted in a box. */
export const fitGlobe = (box: { width: number; height: number }) =>
  (FILL / 2) * Math.min(box.width, box.height)

/** Where the globe is drawn in its canvas: its center and its radius, in CSS pixels. */
export interface Placement {
  x: number
  y: number
  radius: number
}

/** A globe in the middle of its canvas, as large as the canvas allows. */
export const centerPlacement = (size: { width: number; height: number }): Placement => ({
  x: size.width / 2,
  y: size.height / 2,
  radius: fitGlobe(size),
})

/** Space the readout frame keeps around the globe's box, so the frame lines up with the slot. */
const FRAME_MARGIN = 14
/** The globe once aside: shift in stage widths, growth, and remaining opacity. */
const ASIDE = { shift: 0.38, scale: 1.25, opacity: 0.3 }

/**
 * Where the globe is drawn in the fixed stage, which covers the viewport: centered on the slot
 * in the hero, then further right, larger and dimmed as it moves aside. `aside` is the eased
 * share of that move, from 0 to 1.
 */
export function stagePlacement(o: {
  /** Horizontal extent of the hero's globe slot, in stage coordinates. */
  slot: { left: number; width: number }
  stage: { width: number; height: number }
  /** From `ambientProgress`. */
  progress: number
}): Placement & { opacity: number; aside: number } {
  // Smoothstep: the move starts and ends gently.
  const aside = o.progress * o.progress * (3 - 2 * o.progress)
  const radius = fitGlobe({ width: o.slot.width + 2 * FRAME_MARGIN, height: o.stage.height })
  return {
    x: o.slot.left + o.slot.width / 2 + aside * ASIDE.shift * o.stage.width,
    y: o.stage.height / 2,
    radius: radius * (1 + (ASIDE.scale - 1) * aside),
    opacity: 1 - (1 - ASIDE.opacity) * aside,
    aside,
  }
}

/** How fast the shown progress catches up with the scroll position, per second. */
const EASE_RATE = 7

/**
 * Next value of the progress shown on screen: it trails the scroll position, so a wheel step
 * becomes a glide, and lands on it once close enough.
 */
export function easeToward(shown: number, target: number, seconds: number): number {
  const next = shown + (target - shown) * (1 - Math.exp(-seconds * EASE_RATE))
  return Math.abs(target - next) < 0.001 ? target : next
}
