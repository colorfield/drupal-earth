const STOPS = ['#2f6aa8', '#4fb4ff', '#eaf6ff']

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

function mix(a: string, b: string, t: number): string {
  const [ca, cb] = [channels(a), channels(b)]
  return '#' + ca.map((v, i) => Math.round(v + (cb[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

/**
 * Colors for a sequence of versions: dim blue for the oldest, near white for the newest.
 * Amber is never part of it; it is reserved for selection and highlight.
 */
export function versionRamp(n: number): string[] {
  if (n <= 1) return [STOPS[1]]
  return Array.from({ length: n }, (_, i) => {
    const t = (i / (n - 1)) * (STOPS.length - 1)
    const stop = Math.min(Math.floor(t), STOPS.length - 2)
    return mix(STOPS[stop], STOPS[stop + 1], t - stop)
  })
}

/**
 * Which axis labels to draw when there is room for one label in every `every` positions: the
 * regular ones, except those too close to the highlighted position, which is always labelled.
 */
export function showsLabel(index: number, every: number, active: number | null): boolean {
  if (index === active) return true
  return index % every === 0 && (active === null || Math.abs(index - active) >= every)
}
