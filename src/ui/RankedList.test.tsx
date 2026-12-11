import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { RankedItem } from '../data/types'
import { RankedList } from './RankedList'

const items: RankedItem[] = Array.from({ length: 12 }, (_, i) => ({
  key: `k${i + 1}`,
  label: `Item ${i + 1}`,
  value: 120 - i * 10,
}))
const rows = () => within(screen.getByRole('list', { name: 'Things' })).getAllByRole('listitem')

test('shows the first rows and expands to the full list', async () => {
  render(<RankedList label="Things" items={items} />)
  expect(rows()).toHaveLength(8)
  await userEvent.click(screen.getByRole('button', { name: 'Show all 12' }))
  expect(rows()).toHaveLength(12)
  await userEvent.click(screen.getByRole('button', { name: 'Show fewer' }))
  expect(rows()).toHaveLength(8)
})
test('has no expand button when not expandable', () => {
  render(<RankedList label="Things" items={items} expandable={false} />)
  expect(rows()).toHaveLength(8)
  expect(screen.queryByRole('button', { name: /Show/ })).not.toBeInTheDocument()
})
test('filters with the search field once expanded', async () => {
  render(<RankedList label="Things" items={items} searchable />)
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Show all 12' }))
  await userEvent.type(screen.getByRole('searchbox'), 'item 12')
  expect(rows()).toHaveLength(1)
  expect(rows()[0]).toHaveTextContent('12Item 1210')
})
test('shows rank, label and formatted value', () => {
  const { rerender } = render(<RankedList label="Things" items={items} />)
  expect(rows()[0]).toHaveTextContent('01Item 1120')
  rerender(<RankedList label="Things" items={items} formatValue={(v) => `${v} km`} />)
  expect(rows()[0]).toHaveTextContent('120 km')
})
test('bars are proportional to the largest value', () => {
  render(<RankedList label="Things" items={items} />)
  expect(rows()[0].querySelector('[data-bar]')).toHaveStyle({ width: '100%' })
  expect(rows()[6].querySelector('[data-bar]')).toHaveStyle({ width: '50%' })
})
test('reports the row pointed at or focused', async () => {
  const onHover = vi.fn()
  render(<RankedList label="Things" items={items} onHover={onHover} />)
  await userEvent.hover(within(rows()[0]).getByRole('button'))
  expect(onHover).toHaveBeenLastCalledWith('k1')
  await userEvent.unhover(screen.getByRole('list', { name: 'Things' }))
  expect(onHover).toHaveBeenLastCalledWith(null)
  await userEvent.tab()
  expect(onHover).toHaveBeenLastCalledWith('k1')
})
test('selects with Enter and marks the pinned and active rows', async () => {
  const onSelect = vi.fn()
  render(<RankedList label="Things" items={items} onSelect={onSelect} pinnedKey="k2" activeKey="k3" />)
  await userEvent.tab()
  await userEvent.keyboard('{Enter}')
  expect(onSelect).toHaveBeenCalledWith('k1')
  expect(within(rows()[1]).getByRole('button')).toHaveAttribute('aria-pressed', 'true')
  expect(within(rows()[0]).getByRole('button')).toHaveAttribute('aria-pressed', 'false')
  expect(rows()[2]).toHaveAttribute('data-active', 'true')
  expect(rows()[0]).not.toHaveAttribute('data-active')
})
test('draws one bar part per segment', () => {
  render(
    <RankedList
      label="Things"
      items={items}
      segments={(item) => [
        { key: 'a', value: item.value / 2, color: '#111' },
        { key: 'b', value: item.value / 2, color: '#222' },
      ]}
    />,
  )
  expect(rows()[0].querySelectorAll('[data-segment]')).toHaveLength(2)
})
test('a bar never exceeds the full width', () => {
  render(<RankedList label="Things" items={items} max={60} />)
  expect(rows()[0].querySelector('[data-bar]')).toHaveStyle({ width: '100%' })
  expect(rows()[7].querySelector('[data-bar]')).toHaveStyle({ width: `${(50 / 60) * 100}%` })
})
test('a bar split into parts also gives the parts as text', () => {
  render(
    <RankedList
      label="Things"
      items={items.slice(0, 2)}
      segments={(item) => [
        { key: '7.x', value: item.value - 20, color: 'red' },
        { key: '8.x', value: 20, color: 'blue' },
      ]}
    />,
  )
  expect(rows()[0]).toHaveTextContent('7.x: 100, 8.x: 20')
  expect(rows()[1]).toHaveTextContent('7.x: 90, 8.x: 20')
})
test('a divider announces where a second group starts, also in search results', async () => {
  const items = ['Alpha', 'Beta', 'Gamma', 'Delta'].map((label, i) => ({ key: label, label, value: 9 - i }))
  render(
    <RankedList label="Test" items={items} initial={2} searchable divider={{ after: 2, label: 'Small' }} />,
  )
  expect(screen.queryByText('Small')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Show all 4' }))
  expect(screen.getAllByText('Small')).toHaveLength(1)
  expect(screen.getAllByRole('listitem')[2]).toHaveTextContent('Small03Gamma')
  await userEvent.type(screen.getByRole('searchbox'), 'delta')
  expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Small04Delta')
})
