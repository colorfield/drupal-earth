import { buildDataset } from './selectors'
import type { Dataset, RawFiles } from './types'

/** A published data file could not be fetched or parsed. */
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
  const raw = Object.fromEntries(keys.map((key, i) => [key, parts[i]])) as unknown as RawFiles
  return buildDataset(raw)
}
