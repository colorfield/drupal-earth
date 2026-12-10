import { render, screen } from '@testing-library/react'
import { realDataset } from '../test-data'
import { DataProvider } from './DataProvider'
import { DataError } from './load'

test('shows an error naming the file when the data cannot be loaded', async () => {
  render(
    <DataProvider loader={() => Promise.reject(new DataError('meta.json'))}>
      <p>content</p>
    </DataProvider>,
  )
  expect(await screen.findByRole('alert')).toHaveTextContent('meta.json')
  expect(screen.queryByText('content')).not.toBeInTheDocument()
})
test('renders its children once the data is there', async () => {
  const dataset = realDataset()
  render(
    <DataProvider loader={async () => dataset}>
      <p>content</p>
    </DataProvider>,
  )
  expect(await screen.findByText('content')).toBeInTheDocument()
})
