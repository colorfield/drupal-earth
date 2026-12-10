import { arcPoints, columnHeight, DEG, facing, latLonToVec3, rotationFor, shortestAngle, type Vec3 } from './math'

test('latLonToVec3 axes', () => {
  expect(latLonToVec3(0, 0)).toEqual([0, 0, 1])
  const n = latLonToVec3(90, 0)
  expect(n[1]).toBeCloseTo(1)
  const e = latLonToVec3(0, 90)
  expect(e[0]).toBeCloseTo(1)
  expect(e[2]).toBeCloseTo(0)
})
test('column height grows with the square root', () => {
  expect(columnHeight(1539, 1539)).toBeCloseTo(0.315)
  expect(columnHeight(1, 1539)).toBeCloseTo(0.015 + 0.3 * Math.sqrt(1 / 1539))
})
test('arc starts and ends on the surface and rises in between', () => {
  const ar = { lat: -34, lon: -64 }
  const cn = { lat: 35, lon: 105 }
  const p = arcPoints(ar, cn)
  const len = (v: Vec3) => Math.hypot(...v)
  expect(p).toHaveLength(97)
  expect(p[0]).toEqual(latLonToVec3(ar.lat, ar.lon).map((x) => expect.closeTo(x, 5)))
  expect(p[96]).toEqual(latLonToVec3(cn.lat, cn.lon).map((x) => expect.closeTo(x, 5)))
  expect(len(p[96])).toBeCloseTo(1)
  expect(len(p[48])).toBeCloseTo(1.2)
  expect(p.every((v) => len(v) >= 1 - 1e-9)).toBe(true)
})
test('rotationFor brings a country to the front, a little above center', () => {
  const r = rotationFor(38, -97)
  expect(r.yaw).toBeCloseTo(97 * DEG)
  expect(r.pitch).toBeCloseTo(12 * DEG)
  expect(rotationFor(-80, 0).pitch).toBeCloseTo(-50 * DEG)
  expect(facing(r.yaw, r.pitch).lon).toBeCloseTo(-97)
  expect(facing(r.yaw, r.pitch).lat).toBeCloseTo(12)
})
test('shortestAngle takes the short way round', () => {
  expect(shortestAngle(170 * DEG, -170 * DEG)).toBeCloseTo(20 * DEG)
  expect(shortestAngle(-170 * DEG, 170 * DEG)).toBeCloseTo(-20 * DEG)
})
