import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DataProvider } from '../data/DataProvider'
import { realDataset } from '../test-data'
import { renderWithData } from '../test-utils'
import { Projects } from './Projects'

const panel = (title: string) => within(screen.getByRole('region', { name: title }))
const projectRows = () => within(screen.getByRole('tabpanel')).getAllByRole('listitem')

test('charts core usage by major version', async () => {
  await renderWithData(<Projects />)
  const usage = panel('Core usage by major version')
  const chart = within(usage.getByRole('img', { name: 'Core usage by major version' }))
  for (const version of ['5.x', '6.x', '7.x', '8.x', '9.x'])
    expect(chart.getByText(version)).toBeInTheDocument()
  expect(usage.getByText('Average weekly installations per year, 2012–2020.')).toBeInTheDocument()
})
test('draws majors beyond 9.x, in order', async () => {
  const dataset = realDataset()
  const later = {
    ...dataset,
    coreUsage: {
      versions: ['9.x', '10.x', '11.x'],
      years: [2023, 2024],
      values: { '9.x': [300, 200], '10.x': [100, 250], '11.x': [0, 40] },
    },
  }
  const { container } = render(
    <DataProvider loader={async () => later}>
      <Projects />
    </DataProvider>,
  )
  expect(await screen.findByText('Average weekly installations per year, 2023–2024.')).toBeInTheDocument()
  const drawn = [...container.querySelectorAll('path[data-series]')].map((path) =>
    path.getAttribute('data-series'),
  )
  expect(drawn).toEqual(['9.x', '10.x', '11.x'])
})
test('lists modules first, with a tab per kind of project', async () => {
  await renderWithData(<Projects />)
  const tabs = within(screen.getByRole('tablist', { name: 'Contributed projects' })).getAllByRole('tab')
  expect(tabs.map((tab) => tab.textContent)).toEqual(['Modules', 'Themes', 'Distributions'])
  expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
  expect(screen.getByRole('tabpanel')).toHaveAccessibleName('Modules')
  expect(projectRows()).toHaveLength(10)
  expect(projectRows()[0]).toHaveTextContent('01Chaos Tool Suite (ctools)742,549')
  expect(screen.getByRole('button', { name: 'Show all 99' })).toBeInTheDocument()
})
test('splits each bar by Drupal version', async () => {
  await renderWithData(<Projects />)
  const segments = [...projectRows()[0].querySelectorAll('[data-segment]')]
  expect(segments.map((segment) => segment.getAttribute('data-segment'))).toEqual(['6.x', '7.x', '8.x'])
})
test('switches to themes and distributions', async () => {
  await renderWithData(<Projects />)
  await userEvent.click(screen.getByRole('tab', { name: 'Themes' }))
  expect(projectRows()[0]).toHaveTextContent('01Bootstrap163,439')
  await userEvent.click(screen.getByRole('tab', { name: 'Distributions' }))
  expect(projectRows()[0]).toHaveTextContent('01Commerce Kickstart5,519')
  expect(screen.getByRole('tabpanel')).toHaveAccessibleName('Distributions')
})
test('the legend lists each version once', async () => {
  await renderWithData(<Projects />)
  const legend = within(screen.getByRole('list', { name: 'Drupal versions' })).getAllByRole('listitem')
  expect(legend.map((item) => item.textContent)).toEqual(['6.x', '7.x', '8.x'])
})
