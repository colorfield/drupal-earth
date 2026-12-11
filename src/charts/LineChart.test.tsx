import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LineChart } from './LineChart'

const x = [2018, 2019, 2020]
const series = [
  { key: '8.x', label: '8.x', values: [10, 20, 30] },
  { key: '9.x', label: '9.x', values: [0, 0, 5] },
]
const setup = () => render(<LineChart label="Core usage" x={x} series={series} />)
const points = (path: Element) => path.getAttribute('d')!.match(/[MLC]/g)!.length

test('draws one named line per series', () => {
  const { container } = setup()
  const svg = screen.getByRole('img', { name: 'Core usage' })
  expect(svg.tagName.toLowerCase()).toBe('svg')
  expect(container.querySelectorAll('path[data-series]')).toHaveLength(2)
  expect(within(svg).getByText('8.x')).toBeInTheDocument()
  expect(within(svg).getByText('9.x')).toBeInTheDocument()
})
test('a line starts one point before its first non-zero value', () => {
  const { container } = setup()
  expect(points(container.querySelector('path[data-series="8.x"]')!)).toBe(3)
  expect(points(container.querySelector('path[data-series="9.x"]')!)).toBe(2)
})
test('offers the values as a table to screen readers', () => {
  const { container } = setup()
  const table = container.querySelector('.sr-only table') as HTMLElement
  const rows = within(table).getAllByRole('row')
  expect(rows).toHaveLength(4)
  expect(rows[3]).toHaveTextContent('2020305')
})
test('highlights the line pointed at', async () => {
  const { container } = setup()
  await userEvent.hover(container.querySelector('path[data-hit="9.x"]')!)
  expect(container.querySelector('path[data-series="9.x"]')).toHaveAttribute('data-active', 'true')
  expect(container.querySelector('path[data-series="8.x"]')).not.toHaveAttribute('data-active')
})
test('shows the values of the year pointed at', async () => {
  const { container } = setup()
  await userEvent.hover(container.querySelector('rect[data-year="2020"]')!)
  const tip = screen.getByRole('tooltip')
  expect(tip).toHaveTextContent('2020')
  expect(tip).toHaveTextContent('8.x30')
  expect(tip).toHaveTextContent('9.x5')
})
test('year labels next to the year pointed at give way to it', async () => {
  const years = Array.from({ length: 30 }, (_, i) => 1990 + i)
  const { container } = render(
    <LineChart
      label="Long"
      x={years}
      series={[{ key: 'a', label: 'a', values: years.map((_, i) => i + 1) }]}
    />,
  )
  const labels = () => [...container.querySelectorAll('text[data-tick]')].map((node) => node.textContent)
  expect(labels()).toContain('1990')
  expect(labels()).not.toContain('1991')
  await userEvent.hover(container.querySelector('rect[data-year="1991"]')!)
  expect(labels()).toContain('1991')
  expect(labels()).not.toContain('1990')
})
describe('a series with unknown years', () => {
  const gap = [{ key: '7.x', label: '7.x', values: [40, 30, null, null, 5] }]
  const years = [2019, 2020, 2021, 2022, 2023]
  const draw = () => render(<LineChart label="Gap" x={years} series={gap} />)

  test('is not drawn as zero: a dashed bridge joins the known years', () => {
    const { container } = draw()
    const solid = container.querySelector('path[data-series="7.x"]')!
    const bridges = container.querySelectorAll('line[data-bridge="7.x"]')
    expect(points(solid)).toBeLessThan(5)
    expect(bridges).toHaveLength(1)
    // The bridge ends on the last known year, where the name of the series is.
    expect(Number(bridges[0].getAttribute('x2'))).toBeGreaterThan(Number(bridges[0].getAttribute('x1')))
  })
  test('says that the value is unknown', async () => {
    const { container } = draw()
    await userEvent.hover(container.querySelector('rect[data-year="2021"]')!)
    expect(screen.getByRole('tooltip')).toHaveTextContent('7.xunknown')
    const table = container.querySelector('.sr-only table') as HTMLElement
    expect(within(table).getAllByRole('row')[3]).toHaveTextContent('2021unknown')
  })
})
test('writes millions as such on the axis', () => {
  const { container } = render(
    <LineChart
      label="Large"
      x={[2019, 2020]}
      series={[{ key: 'a', label: 'a', values: [800000, 1200000] }]}
    />,
  )
  expect(container.querySelector('svg')).toHaveTextContent('1.2M')
  expect(container.querySelector('svg')).toHaveTextContent('800k')
})
