import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Tabs } from './Tabs'

const tabs = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma' },
]

test('marks the active tab and moves with the arrow keys', async () => {
  const onChange = vi.fn()
  render(<Tabs label="Kinds" tabs={tabs} active="a" onChange={onChange} />)
  expect(screen.getByRole('tablist', { name: 'Kinds' })).toBeInTheDocument()
  const alpha = screen.getByRole('tab', { name: 'Alpha' })
  expect(alpha).toHaveAttribute('aria-selected', 'true')
  expect(alpha).toHaveAttribute('tabindex', '0')
  expect(screen.getByRole('tab', { name: 'Beta' })).toHaveAttribute('tabindex', '-1')

  alpha.focus()
  await userEvent.keyboard('{ArrowRight}')
  expect(onChange).toHaveBeenLastCalledWith('b')
  await userEvent.keyboard('{ArrowLeft}')
  expect(onChange).toHaveBeenLastCalledWith('c')
})
test('selects on click', async () => {
  const onChange = vi.fn()
  render(<Tabs label="Kinds" tabs={tabs} active="a" onChange={onChange} />)
  await userEvent.click(screen.getByRole('tab', { name: 'Gamma' }))
  expect(onChange).toHaveBeenCalledWith('c')
})
