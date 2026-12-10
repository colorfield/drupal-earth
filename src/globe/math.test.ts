import {
  arcPoints,
  arcRotation,
  columnHeight,
  DEG,
  facing,
  latLonToVec3,
  rotationFor,
  shortestAngle,
  vec3ToLatLon,
  type Vec3,
} from './math'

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
test('vec3ToLatLon reverses latLonToVec3', () => {
  const back = vec3ToLatLon(latLonToVec3(35, 105, 1.2))
  expect(back.lat).toBeCloseTo(35)
  expect(back.lon).toBeCloseTo(105)
})
test('arcRotation faces the middle of the arc, tilted so the arc bows', () => {
  const r = arcRotation({ lat: 0, lon: 0 }, { lat: 0, lon: 90 })
  expect(r.yaw).toBeCloseTo(-45 * DEG)
  expect(r.pitch).toBeCloseTo(-34 * DEG)
  expect(arcRotation({ lat: -60, lon: 10 }, { lat: -60, lon: 12 }).pitch).toBeCloseTo(-55 * DEG)
})
test('arcRotation keeps both ends of a nearly antipodal arc in view', () => {
  const argentina = { lat: -34, lon: -64 }
  const china = { lat: 35, lon: 105 }
  const r = arcRotation(argentina, china)
  const center = facing(r.yaw, r.pitch)
  const view = latLonToVec3(center.lat, center.lon)
  const toward = (place: { lat: number; lon: number }) =>
    latLonToVec3(place.lat, place.lon).reduce((sum, value, k) => sum + value * view[k], 0)
  // Cosine of the angle between the center of the view and each end: both close to the limb,
  // neither behind it, and the middle of the arc in the upper half.
  expect(toward(argentina)).toBeGreaterThan(-0.05)
  expect(toward(china)).toBeGreaterThan(-0.05)
  expect(Math.abs(toward(argentina) - toward(china))).toBeLessThan(0.02)
  expect(center.lat).toBeLessThan(vec3ToLatLon(arcPoints(argentina, china, 2, 0)[1]).lat)
})
