import { contributionLabel, countryName, eventName } from './names'
import type {
  CountryStat,
  Dataset,
  ProjectRow,
  RankedItem,
  RawCoreRow,
  RawCountries,
  RawFiles,
  RawProject,
  RawUsers,
  VersionSeries,
  YearCount,
} from './types'

/** Below this number of contributors a per-million ratio says little, so the country is listed last. */
export const MIN_FOR_RATIO = 10
const INDUSTRIES_SHOWN = 20

const major = (version: string) => parseInt(version, 10)
/** "7.x", or "8.x+" for 8.x and later. */
const isVersion = (key: string) => /^\d+\.x\+?$/.test(key)

/** Orders "9.x" before "10.x". */
export function compareVersions(a: string, b: string): number {
  return major(a) - major(b)
}

const byValueDesc = (a: RankedItem, b: RankedItem) => b.value - a.value

function rank(counts: Record<string, number>, label: (key: string) => string = (k) => k): RankedItem[] {
  return Object.entries(counts)
    .map(([key, value]) => ({ key, label: label(key), value }))
    .sort(byValueDesc)
}

function joinCountries(users: RawUsers, countries: RawCountries): CountryStat[] {
  return Object.entries(users.countries)
    .filter(([code]) => code in countries)
    .map(([code, contributors]) => {
      const c = countries[code]
      return {
        code,
        name: countryName(code, c.name),
        lat: c.latitude,
        lon: c.longitude,
        population: c.population,
        region: c.region,
        contributors,
        perMillion: c.population > 0 ? (contributors / c.population) * 1e6 : 0,
      }
    })
    .sort((a, b) => b.contributors - a.contributors)
}

/** A territory without permanent residents has no ratio, so it is left out of the order per million. */
export function orderCountries(list: CountryStat[], order: 'count' | 'perMillion'): CountryStat[] {
  const byCount = [...list].sort((a, b) => b.contributors - a.contributors)
  if (order === 'count') return byCount
  const inhabited = byCount.filter((c) => c.population > 0)
  const byRatio = (a: CountryStat, b: CountryStat) => b.perMillion - a.perMillion
  const enough = inhabited.filter((c) => c.contributors >= MIN_FOR_RATIO)
  const few = inhabited.filter((c) => c.contributors < MIN_FOR_RATIO)
  return [...enough.sort(byRatio), ...few.sort(byRatio)]
}

function regionTotals(countries: CountryStat[]): RankedItem[] {
  const totals: Record<string, number> = {}
  for (const c of countries) totals[c.region] = (totals[c.region] ?? 0) + c.contributors
  return rank(totals)
}

function joinedByYear(years: Record<string, number>): YearCount[] {
  const known = Object.keys(years).map(Number)
  if (known.length === 0) return []
  // Every year of the range, so a year when nobody joined still has its place on the axis.
  const first = Math.min(...known)
  const last = Math.max(...known)
  let cumulative = 0
  return Array.from({ length: last - first + 1 }, (_, i) => {
    const year = first + i
    const count = years[year] ?? 0
    return { year, count, cumulative: (cumulative += count) }
  })
}

/** Merges spellings that differ only by case or surrounding spaces, labeled by the most used one. */
function mergeIndustries(counts: Record<string, number>): RankedItem[] {
  const groups = new Map<string, { value: number; label: string; best: number }>()
  for (const [spelling, value] of Object.entries(counts)) {
    const key = spelling.trim().toLowerCase()
    if (!key) continue
    const group = groups.get(key) ?? { value: 0, label: spelling.trim(), best: 0 }
    group.value += value
    if (value > group.best) {
      group.best = value
      group.label = spelling.trim()
    }
    groups.set(key, group)
  }
  return [...groups].map(([key, g]) => ({ key, label: g.label, value: g.value })).sort(byValueDesc)
}

function coreUsage(rows: RawCoreRow[]): VersionSeries {
  const sorted = [...rows].sort((a, b) => Number(a.year) - Number(b.year))
  const versions = [...new Set(sorted.flatMap((row) => Object.keys(row).filter(isVersion)))].sort(compareVersions)
  const values: VersionSeries['values'] = {}
  for (const v of versions) values[v] = sorted.map((row) => (v in row ? Number(row[v]) : null))
  return { versions, years: sorted.map((row) => Number(row.year)), values }
}

function projectRows(rows: RawProject[]): ProjectRow[] {
  return rows
    .map((row) => {
      const byVersion: Record<string, number> = {}
      for (const key of Object.keys(row).filter(isVersion).sort(compareVersions)) byVersion[key] = Number(row[key])
      return { title: String(row.title), total: Number(row.total), byVersion }
    })
    .sort((a, b) => b.total - a.total)
}

export function buildDataset(raw: RawFiles): Dataset {
  const countries = joinCountries(raw.users, raw.countries)
  const joined = joinedByYear(raw.users.years)
  const industries = mergeIndustries(raw.users.industries)
  const projects = {
    module: projectRows(raw.module),
    theme: projectRows(raw.theme),
    distribution: projectRows(raw.distribution),
  }
  const projectVersions = [
    ...new Set(Object.values(projects).flatMap((rows) => rows.flatMap((r) => Object.keys(r.byVersion)))),
  ].sort(compareVersions)
  return {
    meta: raw.meta,
    totals: {
      listed: raw.users.totalUsers,
      withAccount: joined.at(-1)?.cumulative ?? 0,
      mapped: countries.reduce((sum, c) => sum + c.contributors, 0),
      countries: countries.length,
    },
    countries,
    regions: regionTotals(countries),
    joined,
    primaryLanguages: rank(raw.users.primary_languages),
    languages: rank(raw.users.languages),
    contributions: rank(raw.users.contributions, contributionLabel),
    industries: industries.slice(0, INDUSTRIES_SHOWN),
    industriesTotal: industries.length,
    events: rank(raw.users.events, eventName),
    coreUsage: coreUsage(raw.coreProject),
    projects,
    projectVersions,
  }
}
