import { buildDataset } from './selectors'
import type { Dataset, RawFiles } from './types'

/** A published data file could not be fetched or parsed, or does not hold what the app expects. */
export class DataError extends Error {
  file: string
  constructor(file: string, cause?: unknown) {
    super(`Could not load ${file}`, { cause })
    this.name = 'DataError'
    this.file = file
  }
}

const FILES: Record<keyof RawFiles, string> = {
  users: 'core_users.json',
  countries: 'countries.json',
  coreProject: 'core_project.json',
  module: 'projects_module.json',
  theme: 'projects_theme.json',
  distribution: 'projects_distribution.json',
  meta: 'meta.json',
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isRows = (value: unknown) => Array.isArray(value) && value.every(isRecord)
const COUNTS = ['countries', 'primary_languages', 'languages', 'years', 'industries', 'contributions', 'events']

/** What the app relies on in each file. A file of another shape is reported like a missing one. */
const EXPECTED: Record<keyof RawFiles, (value: unknown) => boolean> = {
  users: (value) =>
    isRecord(value) && typeof value.totalUsers === 'number' && COUNTS.every((key) => isRecord(value[key])),
  countries: (value) => isRecord(value) && Object.values(value).every(isRecord),
  coreProject: isRows,
  module: isRows,
  theme: isRows,
  distribution: isRows,
  meta: (value) =>
    isRecord(value) &&
    typeof value.snapshot === 'string' &&
    !Number.isNaN(Date.parse(value.snapshot)) &&
    isRecord(value.distance) &&
    typeof value.distance.km === 'number' &&
    typeof value.distance.from === 'string' &&
    typeof value.distance.to === 'string',
}

async function fetchJson(file: string, fetcher: typeof fetch): Promise<unknown> {
  try {
    const response = await fetcher(`${import.meta.env.BASE_URL}data/${file}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return await response.json()
  } catch (cause) {
    throw new DataError(file, cause)
  }
}

/** Fetches the published JSON files and builds the dataset the app works with. */
export async function loadDataset(fetcher: typeof fetch = fetch): Promise<Dataset> {
  const keys = Object.keys(FILES) as (keyof RawFiles)[]
  const parts = await Promise.all(keys.map((key) => fetchJson(FILES[key], fetcher)))
  keys.forEach((key, i) => {
    if (!EXPECTED[key](parts[i])) throw new DataError(FILES[key], new Error('Unexpected content'))
  })
  const raw = Object.fromEntries(keys.map((key, i) => [key, parts[i]])) as unknown as RawFiles
  return buildDataset(raw)
}
