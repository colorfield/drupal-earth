import { formatNumber } from '../data/format'
import s from './Globe.module.css'

/** +022.8, −094.6: signed, zero-padded, one decimal. */
export function formatCoord(value: number): string {
  const sign = value < 0 ? '−' : '+'
  return sign + Math.abs(value).toFixed(1).padStart(5, '0')
}

/** Instrument dressing around the globe: corner brackets and two readouts. */
export function Hud({
  lat,
  lon,
  mapped,
  countries,
}: {
  lat: number
  lon: number
  mapped: number
  countries: number
}) {
  return (
    <>
      <i className={s.bracket} data-corner="tl" />
      <i className={s.bracket} data-corner="tr" />
      <i className={s.bracket} data-corner="br" />
      <i className={s.bracket} data-corner="bl" />
      <p className={s.coords}>
        <span>LAT {formatCoord(lat)}</span>
        <span>LON {formatCoord(lon)}</span>
      </p>
      <p className={s.coverage}>
        {formatNumber(mapped)} SIGNALS · {formatNumber(countries)} REGIONS
      </p>
    </>
  )
}
