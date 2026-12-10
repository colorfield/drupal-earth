import { act, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { DataProvider } from './data/DataProvider'
import { realDataset } from './test-data'

/**
 * Renders inside a DataProvider fed with the frozen snapshot. The data is loaded and the effects
 * have run when it returns: a component that is not subscribed to the store yet would miss a change.
 */
export async function renderWithData(ui: ReactElement) {
  const dataset = realDataset()
  const result = render(
    <DataProvider loader={async () => dataset}>
      <div data-testid="ready">{ui}</div>
    </DataProvider>,
  )
  await act(async () => {})
  screen.getByTestId('ready')
  return { ...result, dataset }
}
