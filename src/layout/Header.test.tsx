import { act, screen, within } from '@testing-library/react'
import { useStore } from '../state/store'
import { renderWithData } from '../test-utils'
import { Header } from './Header'

beforeEach(() => useStore.setState(useStore.getInitialState()))

test('links to the four chapters and marks the current one', async () => {
  await renderWithData(<Header />)
  const nav = screen.getByRole('navigation', { name: 'Chapters' })
  const links = within(nav).getAllByRole('link')
  expect(links.map((a) => a.getAttribute('href'))).toEqual([
    '#geography',
    '#community',
    '#projects',
    '#sources',
  ])

  act(() => useStore.getState().setChapter('projects'))
  expect(within(nav).getByRole('link', { name: /Projects/ })).toHaveAttribute('aria-current', 'true')
  expect(within(nav).getByRole('link', { name: /Geography/ })).not.toHaveAttribute('aria-current')
})
test('labels the snapshot from the data', async () => {
  await renderWithData(<Header />)
  expect(screen.getByText('Snapshot 2020.05')).toBeInTheDocument()
})
