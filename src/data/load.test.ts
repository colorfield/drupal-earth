import { loadDataset } from './load'

test('rejects with the file name when a file is missing', async () => {
  const fetcher = async (url: RequestInfo | URL) =>
    String(url).endsWith('meta.json') ? new Response('', { status: 404 }) : new Response('{}')
  await expect(loadDataset(fetcher as typeof fetch)).rejects.toMatchObject({
    name: 'DataError',
    file: 'meta.json',
  })
})
