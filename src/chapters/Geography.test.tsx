import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DataProvider } from '../data/DataProvider'
import { useStore } from '../state/store'
import { realDataset } from '../test-data'
import { renderWithData } from '../test-utils'
import { Geography } from './Geography'

beforeEach(() => useStore.setState(useStore.getInitialState()))

const countryRows = () =>
  within(screen.getByRole('list', { name: 'Contributors by country' })).getAllByRole('listitem')

test('the headline gives the number of contributors and countries', async () => {
  await renderWithData(<Geography />)
  const headline = screen.getByRole('heading', { level: 1 })
  expect(headline).toHaveTextContent('5,807')
  expect(headline).toHaveTextContent('106')
  expect(headline).toHaveTextContent(/core contributors across .* countries/)
  expect(screen.getByText('5,196 of them give a country on their profile.')).toBeInTheDocument()
})
test('the ranking starts with the United States and shows 8 of 106 countries', async () => {
  await renderWithData(<Geography />)
  expect(countryRows()).toHaveLength(8)
  expect(countryRows()[0]).toHaveTextContent('01United States1,539')
  expect(screen.getByRole('button', { name: 'Show all 106' })).toBeInTheDocument()
})
test('the ranking can be ordered per million inhabitants', async () => {
  await renderWithData(<Geography />)
  expect(
    screen.queryByText('Countries with fewer than 10 contributors are listed last.'),
  ).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('tab', { name: 'Per million' }))
  expect(countryRows()[0]).toHaveTextContent('01Belgium16.1')
  expect(screen.getByText('Countries with fewer than 10 contributors are listed last.')).toBeInTheDocument()
})
test('pointing at a country selects it and clicking pins it', async () => {
  await renderWithData(<Geography />)
  const india = screen.getByRole('button', { name: /India/ })
  await userEvent.hover(india)
  expect(useStore.getState().hover).toEqual({ kind: 'country', code: 'IN' })
  await userEvent.click(india)
  expect(useStore.getState().pinned).toBe('IN')
  expect(india).toHaveAttribute('aria-pressed', 'true')
})
test('the distance panel traces the arc', async () => {
  await renderWithData(<Geography />)
  expect(screen.getByText('19,996 km')).toBeInTheDocument()
  expect(screen.getByText(/Argentina ↔ China/)).toBeInTheDocument()
  const button = screen.getByRole('button', { name: 'Trace the arc' })
  expect(button).toHaveAttribute('aria-pressed', 'false')
  await userEvent.click(button)
  expect(useStore.getState().arc).toBe(true)
  expect(button).toHaveAttribute('aria-pressed', 'true')
  expect(button).toHaveTextContent('Hide the arc')
})
test('without one of the two countries, the distance is shown but no arc is offered', async () => {
  const dataset = realDataset()
  const incomplete = { ...dataset, countries: dataset.countries.filter((country) => country.code !== 'AR') }
  render(
    <DataProvider loader={async () => incomplete}>
      <Geography />
    </DataProvider>,
  )
  expect(await screen.findByText('19,996 km')).toBeInTheDocument()
  expect(screen.getByText(/AR ↔ China/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Trace the arc' })).not.toBeInTheDocument()
})
test('pointing at a continent selects it', async () => {
  await renderWithData(<Geography />)
  const rows = within(screen.getByRole('list', { name: 'Contributors by continent' })).getAllByRole(
    'listitem',
  )
  expect(rows[0]).toHaveTextContent('01Europe2,303')
  await userEvent.hover(within(rows[0]).getByRole('button'))
  expect(useStore.getState().hover).toEqual({ kind: 'region', name: 'Europe' })
})
test('the hero has a slot for the globe', async () => {
  const { container } = await renderWithData(<Geography />)
  expect(container.querySelector('[data-globe-slot]')).toBeInTheDocument()
})
test('a territory without residents is left out of the ranking per million, and the note says so', async () => {
  const dataset = realDataset()
  const [first, ...others] = dataset.countries
  const empty = { ...first, code: 'UM', name: 'Empty islands', population: 0, perMillion: 0, contributors: 1 }
  render(
    <DataProvider loader={async () => ({ ...dataset, countries: [...others.slice(0, 5), empty] })}>
      <Geography />
    </DataProvider>,
  )
  expect(await screen.findByText('Empty islands')).toBeInTheDocument()
  expect(screen.queryByText(/without permanent residents/)).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('tab', { name: 'Per million' }))
  expect(screen.queryByText('Empty islands')).not.toBeInTheDocument()
  expect(countryRows()).toHaveLength(5)
  expect(screen.getByText(/Territories without permanent residents are left out\./)).toBeInTheDocument()
})
test('per million, countries with few contributors form a second group', async () => {
  await renderWithData(<Geography />)
  await userEvent.click(screen.getByRole('tab', { name: 'Per million' }))
  await userEvent.click(screen.getByRole('button', { name: 'Show all 106' }))
  expect(screen.getByText('Fewer than 10 contributors')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('tab', { name: 'Contributors' }))
  expect(screen.queryByText('Fewer than 10 contributors')).not.toBeInTheDocument()
})
