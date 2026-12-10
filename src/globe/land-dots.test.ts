import dots from './land-dots.json'

const points: [number, number][] = []
for (let i = 0; i < dots.length; i += 2) points.push([dots[i], dots[i + 1]])
const near = (lat: number, lon: number, within: number) =>
  points.some(([pLon, pLat]) => Math.abs(pLat - lat) <= within && Math.abs(pLon - lon) <= within)

test('is a flat list of lon, lat pairs within range', () => {
  expect(dots.length % 2).toBe(0)
  expect(points.length).toBeGreaterThan(3000)
  expect(points.length).toBeLessThan(8000)
  expect(points.every(([lon, lat]) => Math.abs(lon) <= 180 && Math.abs(lat) <= 85)).toBe(true)
})
test('covers land and leaves the ocean empty', () => {
  expect(near(47, 8, 2)).toBe(true)
  expect(near(-25, 134, 2)).toBe(true)
  expect(near(0, -150, 8)).toBe(false)
})
