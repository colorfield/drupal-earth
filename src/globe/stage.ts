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
