import { render, screen } from '@testing-library/react'
import { formatCoord, Hud } from './Hud'

test('coordinates are signed and zero-padded', () => {
  expect(formatCoord(22.84)).toBe('+022.8')
  expect(formatCoord(-94.61)).toBe('−094.6')
  expect(formatCoord(0)).toBe('+000.0')
})
test('the readout shows the facing coordinates and the coverage', () => {
  render(<Hud lat={22.8} lon={-94.6} mapped={5196} countries={106} />)
  expect(screen.getByText('LAT +022.8')).toBeInTheDocument()
  expect(screen.getByText('LON −094.6')).toBeInTheDocument()
  expect(screen.getByText('5,196 SIGNALS · 106 REGIONS')).toBeInTheDocument()
})
