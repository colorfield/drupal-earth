import { ambientProgress, easeToward, FILL, fitGlobe, stageLayout, stagePlacement } from './stage'

test('layout', () => {
  expect(stageLayout({ width: 1280, reducedMotion: false })).toBe('fixed')
  expect(stageLayout({ width: 899, reducedMotion: false })).toBe('inline')
  expect(stageLayout({ width: 1280, reducedMotion: true })).toBe('inline')
})
test('ambient progress follows the bottom of the geography chapter', () => {
  expect(ambientProgress(1200, 800)).toBe(0)
  expect(ambientProgress(800, 800)).toBe(0)
  expect(ambientProgress(540, 800)).toBeCloseTo(0.5)
  expect(ambientProgress(280, 800)).toBe(1)
  expect(ambientProgress(-500, 800)).toBe(1)
})
test('a globe fitted in a box takes a fixed share of its shorter side', () => {
  expect(fitGlobe({ width: 600, height: 400 })).toBeCloseTo((FILL / 2) * 400)
  expect(fitGlobe({ width: 300, height: 400 })).toBeCloseTo((FILL / 2) * 300)
})
test('in the hero the globe is centered on its slot', () => {
  const at = stagePlacement({
    slot: { left: 400, width: 500 },
    stage: { width: 1280, height: 560 },
    progress: 0,
  })
  expect(at.x).toBe(650)
  expect(at.y).toBe(280)
  expect(at.radius).toBeCloseTo(fitGlobe({ width: 528, height: 560 }))
  expect(at.opacity).toBe(1)
})
test('a short viewport limits the size of the globe', () => {
  const at = stagePlacement({
    slot: { left: 400, width: 900 },
    stage: { width: 1800, height: 500 },
    progress: 0,
  })
  expect(at.radius).toBeCloseTo(fitGlobe({ width: 500, height: 500 }))
})
test('aside, the globe is further right, larger and dimmed', () => {
  const o = { slot: { left: 400, width: 500 }, stage: { width: 1280, height: 560 } }
  const hero = stagePlacement({ ...o, progress: 0 })
  const aside = stagePlacement({ ...o, progress: 1 })
  expect(aside.x).toBeCloseTo(hero.x + 0.38 * 1280)
  expect(aside.y).toBe(hero.y)
  expect(aside.radius).toBeCloseTo(hero.radius * 1.25)
  expect(aside.opacity).toBeCloseTo(0.3)
})
test('the move aside starts and ends gently', () => {
  const o = { slot: { left: 400, width: 500 }, stage: { width: 1280, height: 560 } }
  const x = (progress: number) => stagePlacement({ ...o, progress }).x
  const span = x(1) - x(0)
  expect(x(0.5)).toBeCloseTo(x(0) + span / 2)
  expect(x(0.1) - x(0)).toBeLessThan(span * 0.05)
  expect(x(1) - x(0.9)).toBeLessThan(span * 0.05)
})
test('the shown progress eases toward the scroll position and then settles on it', () => {
  expect(easeToward(0, 1, 0)).toBe(0)
  const step = easeToward(0, 1, 1 / 60)
  expect(step).toBeGreaterThan(0.05)
  expect(step).toBeLessThan(0.2)
  expect(easeToward(0.9995, 1, 1 / 60)).toBe(1)
  expect(easeToward(1, 0, 10)).toBe(0)
})
