import { ambientProgress, stageLayout } from './stage'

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
