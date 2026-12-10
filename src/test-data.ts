import { readFileSync } from 'node:fs'
import { buildDataset } from './data/selectors'
import type { Dataset, RawFiles } from './data/types'

const read = (name: string) => JSON.parse(readFileSync(`public/data/${name}.json`, 'utf8'))

/** The real published files, for tests. */
export function realRawFiles(): RawFiles {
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

export function realDataset(): Dataset {
  return buildDataset(realRawFiles())
}
