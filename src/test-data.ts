import { readFileSync } from 'node:fs'
import { buildDataset } from './data/selectors'
import type { Dataset, RawFiles } from './data/types'

/** The snapshot of May 2020: real data that no longer changes, so tests can assert on its figures. */
const FROZEN = 'data/archive/2020-05-01'
export const PUBLISHED = 'public/data'

export function realRawFiles(directory = FROZEN): RawFiles {
  const read = (name: string) => JSON.parse(readFileSync(`${directory}/${name}.json`, 'utf8'))
  return {
    users: read('core_users'),
    countries: read('countries'),
    coreProject: read('core_project'),
    module: read('projects_module'),
    theme: read('projects_theme'),
    distribution: read('projects_distribution'),
    meta: read('meta'),
  }
}

export function realDataset(directory = FROZEN): Dataset {
  return buildDataset(realRawFiles(directory))
}
