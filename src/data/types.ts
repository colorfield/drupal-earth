export interface CountryStat {
  code: string
  name: string
  lat: number
  lon: number
  population: number
  region: string
  contributors: number
  perMillion: number
}
export interface RankedItem {
  key: string
  label: string
  value: number
}
export interface YearCount {
  year: number
  count: number
  cumulative: number
}
export interface VersionSeries {
  versions: string[]
  years: number[]
  /** One value per year; null when the figure for that year is unknown. */
  values: Record<string, (number | null)[]>
}
export interface ProjectRow {
  title: string
  total: number
  byVersion: Record<string, number>
}
export type ProjectType = 'module' | 'theme' | 'distribution'
export interface Meta {
  /** ISO date of the data snapshot. */
  snapshot: string
  /** Greatest distance between two contributors; `from` and `to` are country codes. */
  distance: { km: number; from: string; to: string }
}
export interface Totals {
  /** Contributors listed as core contributors. */
  listed: number
  /** Contributors whose Drupal.org account was found. */
  withAccount: number
  /** Contributors who give a country that has geographic data. */
  mapped: number
  countries: number
}
export interface Dataset {
  meta: Meta
  totals: Totals
  countries: CountryStat[]
  regions: RankedItem[]
  joined: YearCount[]
  primaryLanguages: RankedItem[]
  languages: RankedItem[]
  contributions: RankedItem[]
  industries: RankedItem[]
  /** Distinct industries after merging case variants. */
  industriesTotal: number
  events: RankedItem[]
  coreUsage: VersionSeries
  projects: Record<ProjectType, ProjectRow[]>
  projectVersions: string[]
}

type Counts = Record<string, number>
export interface RawUsers {
  countries: Counts
  primary_languages: Counts
  languages: Counts
  years: Counts
  industries: Counts
  contributions: Counts
  events: Counts
  totalUsers: number
}
export interface RawCountry {
  name: string
  population: number
  region: string
  latitude: number
  longitude: number
}
export type RawCountries = Record<string, RawCountry>
/** One year of core usage: `year` plus one key per major version ("8.x"). */
export type RawCoreRow = Record<string, string | number>
/** One project: `title`, `total` plus one key per version of Drupal ("7.x", "8.x+" for 8.x and later). */
export type RawProject = Record<string, string | number>
export interface RawFiles {
  users: RawUsers
  countries: RawCountries
  coreProject: RawCoreRow[]
  module: RawProject[]
  theme: RawProject[]
  distribution: RawProject[]
  meta: Meta
}
