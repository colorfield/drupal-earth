import { realRawFiles } from '../test-data'
import { loadDataset } from './load'

/** Serves the real files, with some of them replaced. */
function serving(replaced: Record<string, unknown>): typeof fetch {
  const real = realRawFiles()
  const files: Record<string, unknown> = {
    'core_users.json': real.users,
    'countries.json': real.countries,
    'core_project.json': real.coreProject,
    'projects_module.json': real.module,
    'projects_theme.json': real.theme,
    'projects_distribution.json': real.distribution,
    'meta.json': real.meta,
    ...replaced,
  }
  return (async (url: RequestInfo | URL) =>
    new Response(JSON.stringify(files[String(url).split('/').pop()!]))) as typeof fetch
}

test('rejects with the file name when a file is missing', async () => {
  const fetcher = async (url: RequestInfo | URL) =>
    String(url).endsWith('meta.json') ? new Response('', { status: 404 }) : new Response('{}')
  await expect(loadDataset(fetcher as typeof fetch)).rejects.toMatchObject({
    name: 'DataError',
    file: 'meta.json',
  })
})
test('loads the published files', async () => {
  const dataset = await loadDataset(serving({}))
  expect(dataset.totals.countries).toBe(106)
})
test.each([
  ['meta.json', {}],
  ['meta.json', { snapshot: '2020-05-01' }],
  ['meta.json', { snapshot: 'soon', distance: { km: 1, from: 'AR', to: 'CN' } }],
  ['core_users.json', {}],
  ['core_users.json', []],
  ['countries.json', null],
  ['core_project.json', {}],
  ['projects_theme.json', 'none'],
])('rejects with the file name when %s does not have the expected shape: %j', async (file, content) => {
  await expect(loadDataset(serving({ [file]: content }))).rejects.toMatchObject({ name: 'DataError', file })
})
