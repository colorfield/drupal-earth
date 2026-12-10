/**
 * Which axis labels to draw when there is room for one label in every `every` positions: the
 * regular ones, except those too close to the highlighted position, which is always labelled.
 */
export function showsLabel(index: number, every: number, active: number | null): boolean {
  if (index === active) return true
  return index % every === 0 && (active === null || Math.abs(index - active) >= every)
}

/**
 * Moves labels placed along one axis apart so that none is closer than `gap` to another, keeping
 * them between `min` and `max` when there is room. Positions come back in the order given.
 */
export function spreadLabels(positions: number[], gap: number, min: number, max: number): number[] {
  const order = positions.map((_, i) => i).sort((a, b) => positions[a] - positions[b])
  const placed = order.map((i) => positions[i])
  placed.forEach((position, i) => {
    placed[i] = Math.max(position, i === 0 ? min : placed[i - 1] + gap)
  })
  for (let i = placed.length - 1; i >= 0; i--) {
    const limit = i === placed.length - 1 ? max : placed[i + 1] - gap
    if (placed[i] <= limit) break
    placed[i] = limit
  }
  const out = new Array<number>(positions.length)
  order.forEach((index, rank) => (out[index] = placed[rank]))
  return out
}
