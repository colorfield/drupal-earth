import { render, screen } from '@testing-library/react'
import App from './App'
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
