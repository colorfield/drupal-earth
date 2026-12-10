import { Component, createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { DataError, loadDataset } from './load'
import type { Dataset } from './types'
import s from './DataProvider.module.css'

const DataContext = createContext<Dataset | null>(null)

type Status = { state: 'loading' } | { state: 'error'; file: string } | { state: 'ready'; dataset: Dataset }

/** Something threw while the page was drawn: say so instead of leaving a blank screen. */
class DisplayBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <p className={s.notice} role="alert">
        The page could not be displayed.
      </p>
    )
  }
}

/** Loads the dataset once and gives it to the page; shows a notice while loading or on failure. */
export function DataProvider({
  loader = loadDataset,
  children,
}: {
  loader?: () => Promise<Dataset>
  children: ReactNode
}) {
  const [status, setStatus] = useState<Status>({ state: 'loading' })

  useEffect(() => {
    let alive = true
    loader().then(
      (dataset) => alive && setStatus({ state: 'ready', dataset }),
      (error: unknown) =>
        alive && setStatus({ state: 'error', file: error instanceof DataError ? error.file : 'unknown file' }),
    )
    return () => {
      alive = false
    }
  }, [loader])

  if (status.state === 'loading') return <p className={s.notice}>Loading data…</p>
  if (status.state === 'error')
    return (
      <p className={s.notice} role="alert">
        The data could not be loaded (<code>{status.file}</code>).
      </p>
    )
  return (
    <DisplayBoundary>
      <DataContext.Provider value={status.dataset}>{children}</DataContext.Provider>
    </DisplayBoundary>
  )
}

export function useData(): Dataset {
  const dataset = useContext(DataContext)
  if (!dataset) throw new Error('useData must be used inside a DataProvider')
  return dataset
}
