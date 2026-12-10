import { create } from 'zustand'

export type ChapterId = 'geography' | 'community' | 'projects' | 'sources'

export const CHAPTERS: { id: ChapterId; label: string }[] = [
  { id: 'geography', label: 'Geography' },
  { id: 'community', label: 'Community' },
  { id: 'projects', label: 'Projects' },
  { id: 'sources', label: 'Sources' },
]

/** What the visitor is pointing at: a country, or a continent with all its countries. */
export type Selection = { kind: 'country'; code: string } | { kind: 'region'; name: string } | null

export interface State {
  /** Transient selection, from pointing at or focusing a row or a column. */
  hover: Selection
  /** Country code kept selected after a click. */
  pinned: string | null
  /** Whether the distance arc is shown. */
  arc: boolean
  /** Chapter currently in view. */
  chapter: ChapterId
  setHover(selection: Selection): void
  togglePin(code: string): void
  toggleArc(): void
  setChapter(chapter: ChapterId): void
}

/** State shared by the globe, the lists and the header. */
export const useStore = create<State>()((set) => ({
  hover: null,
  pinned: null,
  arc: false,
  chapter: 'geography',
  setHover: (hover) => set({ hover }),
  togglePin: (code) => set((s) => ({ pinned: s.pinned === code ? null : code })),
  toggleArc: () => set((s) => ({ arc: !s.arc })),
  setChapter: (chapter) => set({ chapter }),
}))

/** The selection to show: what is pointed at, otherwise the pinned country. */
export function activeSelection(s: Pick<State, 'hover' | 'pinned'>): Selection {
  return s.hover ?? (s.pinned ? { kind: 'country', code: s.pinned } : null)
}
