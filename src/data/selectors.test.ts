import { realDataset, realRawFiles } from '../test-data'
import { contributionLabel, eventName } from './names'
import { buildDataset, compareVersions, MIN_FOR_RATIO, orderCountries } from './selectors'

const rawFiles = realRawFiles()
const ds = realDataset()

test('totals keep the three denominators apart', () => {
  expect(ds.totals).toEqual({ listed: 5807, withAccount: 5419, mapped: 5196, countries: 106 })
})
test('countries are ordered by contributors with short names', () => {
  expect(ds.countries[0]).toMatchObject({ code: 'US', name: 'United States', contributors: 1539 })
  expect(ds.countries.find((c) => c.code === 'GB')!.name).toBe('United Kingdom')
})
test('per-million order lists countries under 10 contributors last', () => {
  const o = orderCountries(ds.countries, 'perMillion')
  expect(o[0].code).toBe('BE')
  expect(o[0].perMillion).toBeCloseTo(16.08, 1)
  expect(o.at(-1)!.contributors).toBeLessThan(MIN_FOR_RATIO)
  expect(o).toHaveLength(106)
  const few = o.filter((c) => c.contributors < MIN_FOR_RATIO)
  expect(o.slice(-few.length)).toEqual(few)
  expect(few).toEqual([...few].sort((x, y) => y.perMillion - x.perMillion))
})
test('regions', () => {
  expect(ds.regions.map((r) => [r.label, r.value])).toEqual([
    ['Europe', 2303],
    ['Americas', 1966],
    ['Asia', 702],
    ['Oceania', 184],
    ['Africa', 41],
  ])
})
test('joined by year has every year of its range, also those when nobody joined', () => {
  expect(ds.joined.map((y) => y.year)).toEqual(Array.from({ length: 20 }, (_, i) => 2001 + i))
  expect(ds.joined.find((y) => y.year === 2002)).toEqual({ year: 2002, count: 0, cumulative: 25 })
})
test('joined by year carries a cumulative total', () => {
  expect(ds.joined.find((y) => y.year === 2008)).toEqual({ year: 2008, count: 655, cumulative: 1735 })
  expect(ds.joined.at(-1)!.cumulative).toBe(5419)
})
test('industries merge case variants and keep the top 20', () => {
  expect(ds.industries).toHaveLength(20)
  expect(ds.industriesTotal).toBe(2172)
  expect(ds.industries[0]).toMatchObject({ label: 'Education', value: 252 })
  expect(ds.industries[1]).toMatchObject({ label: 'Web Development', value: 234 })
})
test('contributions and events get display labels', () => {
  expect(ds.contributions[0]).toMatchObject({ label: 'Patches', value: 3216 })
  expect(contributionLabel('drupalorg')).toBe('Drupal.org')
  expect(contributionLabel('irc')).toBe('IRC')
  expect(eventName('portland_2013')).toBe('Portland 2013')
  expect(eventName('sf_2010')).toBe('San Francisco 2010')
  expect(eventName('szeged_hungary_2008')).toBe('Szeged 2008')
  expect(ds.events[0]).toMatchObject({ label: 'Portland 2013', value: 689 })
})
test('core usage reads versions and years from the file', () => {
  expect(ds.coreUsage.versions).toEqual(['5.x', '6.x', '7.x', '8.x', '9.x'])
  expect(ds.coreUsage.years).toEqual([2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020])
  expect(ds.coreUsage.values['7.x'].at(-1)).toBe(707012)
})
test('versions sort by major number', () => {
  expect(['10.x', '9.x', '12.x', '8.x'].sort(compareVersions)).toEqual(['8.x', '9.x', '10.x', '12.x'])
})
test('projects are ordered by total with numeric values', () => {
  expect(ds.projects.module).toHaveLength(99)
  expect(ds.projects.module[0]).toEqual({
    title: 'Chaos Tool Suite (ctools)',
    total: 742549,
    byVersion: { '6.x': 9702, '7.x': 611564, '8.x': 121283 },
  })
  expect(ds.projectVersions).toEqual(['6.x', '7.x', '8.x'])
})
test('a country code without country data is skipped', () => {
  const raw = structuredClone(rawFiles)
  raw.users.countries.ZZ = 7
  const d = buildDataset(raw)
  expect(d.totals.mapped).toBe(5196)
  expect(d.countries.some((c) => c.code === 'ZZ')).toBe(false)
})
test('a version missing from a year is unknown, not zero', () => {
  const raw = realRawFiles()
  const { coreUsage } = buildDataset({
    ...raw,
    coreProject: [
      { year: '2020', '7.x': 7, '8.x': 8 },
      { year: '2021', '8.x': 9 },
    ],
  })
  expect(coreUsage.values).toEqual({ '7.x': [7, null], '8.x': [8, 9] })
})
test('projects can group Drupal 8 and later', () => {
  const raw = realRawFiles()
  const { projects, projectVersions } = buildDataset({
    ...raw,
    module: [{ title: 'Webform', '7.x': 60, '8.x+': 193, total: 253 }],
    theme: [],
    distribution: [],
  })
  expect(projects.module[0].byVersion).toEqual({ '7.x': 60, '8.x+': 193 })
  expect(projectVersions).toEqual(['7.x', '8.x+'])
})
