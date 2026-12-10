import { legacyAnchor } from './legacyRoutes'

test.each([
  ['/', null],
  ['/users', 'geography'],
  ['/users/languages', 'community'],
  ['/users/years', 'community'],
  ['/projects/core', 'projects'],
  ['/projects/contributed/theme', 'projects'],
  ['/about', 'sources'],
  ['/about-sources', 'sources'],
  ['/about-stack', 'sources'],
  ['/nope', null],
])('%s -> %s', (path, id) => expect(legacyAnchor(path)).toBe(id))
