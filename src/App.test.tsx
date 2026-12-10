import { render, screen } from '@testing-library/react'
import App from './App'
import type { Dataset } from './data/types'
import { realDataset } from './test-data'

test('renders the header, the four chapters and the footer', async () => {
  const dataset = realDataset()
  const { container } = render(<App loader={async () => dataset} />)
  expect(await screen.findByRole('navigation', { name: 'Chapters' })).toBeInTheDocument()
  expect([...container.querySelectorAll('main > section')].map((s) => s.id)).toEqual([
    'geography',
    'community',
    'projects',
    'sources',
  ])
  expect(screen.getByRole('contentinfo')).toHaveTextContent('5,196 of 5,807 mapped')
  expect(screen.getByRole('contentinfo')).toHaveTextContent('1 May 2020')
})
test('says so instead of going blank when the page cannot be displayed', async () => {
  const broken = { ...realDataset(), meta: {} } as unknown as Dataset
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
  render(<App loader={async () => broken} />)
  expect(await screen.findByRole('alert')).toHaveTextContent('The page could not be displayed.')
  errors.mockRestore()
})
