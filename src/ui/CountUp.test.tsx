import { render } from '@testing-library/react'
import { CountUp } from './CountUp'

afterEach(() => vi.unstubAllGlobals())

test('shows the final value at once when motion is reduced', () => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    addEventListener() {},
    removeEventListener() {},
  }))
  const { container } = render(<CountUp value={5807} />)
  expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent('5,807')
})
test('always carries the final value for screen readers', () => {
  const { container } = render(<CountUp value={5807} />)
  expect(container.querySelector('.sr-only')).toHaveTextContent('5,807')
})
