import type { ChapterId } from '../state/store'

/** Maps a URL of the 2020 site to the chapter that now holds its content. */
export function legacyAnchor(pathname: string): ChapterId | null {
  const path = pathname.replace(/\/+$/, '')
  if (path === '/users') return 'geography'
  if (path.startsWith('/users/')) return 'community'
  if (path.startsWith('/projects')) return 'projects'
  if (path.startsWith('/about')) return 'sources'
  return null
}
