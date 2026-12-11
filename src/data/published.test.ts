import { PUBLISHED, realDataset } from '../test-data'
import { contributionLabel, eventName } from './names'

// The figures change with every refresh; what must hold for any snapshot is checked here.
const ds = realDataset(PUBLISHED)

test('the totals are consistent with each other', () => {
  const { listed, withAccount, mapped, countries } = ds.totals
  expect(listed).toBeGreaterThan(5000)
  expect(withAccount).toBeLessThanOrEqual(listed)
  expect(mapped).toBeLessThanOrEqual(withAccount)
  expect(countries).toBeGreaterThan(90)
})
test('every country can be placed on the globe and compared', () => {
  for (const country of ds.countries) {
    expect(Number.isFinite(country.lat) && Number.isFinite(country.lon), country.name).toBe(true)
    // Contributors can also name a territory without permanent residents.
    if (country.code !== 'UM') expect(country.population, country.name).toBeGreaterThan(0)
  }
})
test('the two ends of the distance are countries of contributors', () => {
  const codes = ds.countries.map((country) => country.code)
  expect(codes).toContain(ds.meta.distance.from)
  expect(codes).toContain(ds.meta.distance.to)
})
test('charts and lists stop at the snapshot', () => {
  const year = Number(ds.meta.snapshot.slice(0, 4))
  expect(ds.joined.at(-1)!.year).toBeLessThanOrEqual(year)
  expect(ds.coreUsage.years.at(-1)).toBeLessThanOrEqual(year)
})
test('there are projects of each kind', () => {
  for (const rows of Object.values(ds.projects)) expect(rows.length).toBeGreaterThan(10)
})
test('labels are readable', () => {
  for (const { label } of [...ds.events, ...ds.contributions]) expect(label).not.toMatch(/_/)
  expect(contributionLabel('discover-drupal-mentor')).toBe('Discover Drupal mentor')
  expect(contributionLabel('drupalcon-north-america-2021-individual-sponsor')).toBe(
    'DrupalCon North America 2021 sponsor',
  )
  expect(eventName('northamerica_2021')).toBe('North America 2021')
  expect(eventName('mexico_city_2025')).toBe('Mexico City 2025')
})
