import { versionRamp } from './colors'

test('ramp goes from dim blue to near white', () => {
  expect(versionRamp(1)).toHaveLength(1)
  const r = versionRamp(8)
  expect(new Set(r).size).toBe(8)
  expect(r[0].toLowerCase()).toBe('#2f6aa8')
  expect(r.at(-1)!.toLowerCase()).toBe('#eaf6ff')
  expect(r.map((c) => c.toLowerCase())).not.toContain('#ffb454')
})
