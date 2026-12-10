import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { DataError, loadDataset } from './load'
import type { Dataset } from './types'
import s from './DataProvider.module.css'

const DataContext = createContext<Dataset | null>(null)

type Status = { state: 'loading' } | { state: 'error'; file: string } | { state: 'ready'; dataset: Dataset }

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
  return <DataContext.Provider value={status.dataset}>{children}</DataContext.Provider>
}

export function useData(): Dataset {
  const dataset = useContext(DataContext)
  if (!dataset) throw new Error('useData must be used inside a DataProvider')
  return dataset
}
