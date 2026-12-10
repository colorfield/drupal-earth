import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { realDataset } from '../test-data'
import { YearBars } from './YearBars'

const data = realDataset().joined
const setup = () => render(<YearBars label="Joined by year" data={data} />)

test('draws one bar per year', () => {
  const { container } = setup()
  expect(screen.getByRole('img', { name: 'Joined by year' })).toBeInTheDocument()
  expect(container.querySelectorAll('g[data-year]')).toHaveLength(20)
})
test('reads out the peak year by default', () => {
  const { container } = setup()
  expect(container.querySelector('[data-readout]')).toHaveTextContent('2008 · 655 joined · 1,735 by then')
  expect(container.querySelector('g[data-year="2008"]')).toHaveAttribute('data-active', 'true')
})
test('reads out the year pointed at or focused', async () => {
  const { container } = setup()
  const bar = container.querySelector('g[data-year="2012"]')!
  await userEvent.hover(bar)
  expect(container.querySelector('[data-readout]')).toHaveTextContent('2012 · 469 joined · 3,927 by then')
  expect(bar).toHaveAttribute('data-active', 'true')
  expect(container.querySelector('g[data-year="2008"]')).not.toHaveAttribute('data-active')
  await userEvent.unhover(bar)
  ;(container.querySelector('g[data-year="2005"]') as SVGGElement).focus()
  expect(await screen.findByText(/2005 · 179 joined/)).toBeInTheDocument()
})
test('offers the values as a table to screen readers', () => {
  const { container } = setup()
  const rows = within(container.querySelector('.sr-only table') as HTMLElement).getAllByRole('row')
  expect(rows).toHaveLength(21)
  expect(rows.find((r) => r.textContent!.startsWith('2008'))).toHaveTextContent('20086551,735')
})
test('year labels next to the highlighted year give way to it', async () => {
  const { container } = setup()
  const label = (year: number) => container.querySelector(`g[data-year="${year}"] text`)
  expect(label(2008)).toHaveTextContent('2008')
  expect(label(2007)).not.toBeInTheDocument()
  await userEvent.hover(container.querySelector('g[data-year="2012"]')!)
  expect(label(2007)).toHaveTextContent('2007')
  expect(label(2011)).not.toBeInTheDocument()
})
test('a year without anyone has no bar', () => {
  const { container } = setup()
  const lit = (year: number) => container.querySelectorAll(`g[data-year="${year}"] rect[data-lit]`)
  expect(lit(2001).length).toBeGreaterThan(0)
  expect(lit(2002)).toHaveLength(0)
})
