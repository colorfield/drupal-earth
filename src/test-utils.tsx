import { render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { DataProvider } from './data/DataProvider'
import { realDataset } from './test-data'

/** Renders inside a DataProvider fed with the real published files, and waits for the content. */
export async function renderWithData(ui: ReactElement) {
  const dataset = realDataset()
  const result = render(
    <DataProvider loader={async () => dataset}>
      <div data-testid="ready">{ui}</div>
    </DataProvider>,
  )
  await screen.findByTestId('ready')
  return { ...result, dataset }
}
