import { plausibleTags, plausible } from './plausible'

test('injects the two Plausible scripts into the head', () => {
  const tags = plausibleTags()
  expect(tags).toHaveLength(2)
  expect(tags[0]).toMatchObject({
    tag: 'script',
    injectTo: 'head',
    attrs: { async: true, src: 'https://plausible.colorfield.dev/js/pa-x5mPhbSPHpkfcYdrTiS-a.js' },
  })
  expect(tags[1].children).toContain('plausible.init()')
})

test('applies to production builds only', () => {
  expect(plausible().apply).toBe('build')
})
