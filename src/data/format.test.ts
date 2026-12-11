import { contributorCount, formatRatio } from './format'

test('a single contributor is not a plural', () => {
  expect(contributorCount(1)).toBe('1 contributor')
  expect(contributorCount(3)).toBe('3 contributors')
  expect(contributorCount(1024)).toBe('1,024 contributors')
})
test('a small ratio keeps a second decimal instead of being rounded to zero', () => {
  expect(formatRatio(12.34)).toBe('12.3')
  expect(formatRatio(0.1246)).toBe('0.1')
  expect(formatRatio(0.0976)).toBe('0.1')
  expect(formatRatio(0.0239)).toBe('0.02')
})
