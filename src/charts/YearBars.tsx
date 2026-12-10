import { scaleBand, scaleLinear } from 'd3-scale'
import { useRef, useState } from 'react'
import { formatNumber } from '../data/format'
import type { YearCount } from '../data/types'
import { useInView, useWidth } from '../ui/hooks'
import { showsLabel } from './labels'
import s from './charts.module.css'

const MARGIN = { top: 14, right: 12, bottom: 30, left: 44 }
const SEGMENT = 7

/** Segmented bars, one per year, with a readout of the year in focus and the running total. */
export function YearBars({
  label,
  data,
  height = 290,
}: {
  label: string
  data: YearCount[]
  height?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const width = useWidth(ref)
  const visible = useInView(ref, '-80px')
  const peak = data.reduce((best, d) => (d.count > best.count ? d : best), data[0])
  const [pointed, setPointed] = useState<number | null>(null)
  const active = data.find((d) => d.year === pointed) ?? peak

  const xScale = scaleBand<number>()
    .domain(data.map((d) => d.year))
    .range([MARGIN.left, width - MARGIN.right])
    .padding(0.35)
  const yScale = scaleLinear()
    .domain([0, peak?.count ?? 1])
    .nice(4)
    .range([height - MARGIN.bottom, MARGIN.top])
  const labelEvery = Math.ceil(
    data.length / Math.max(2, Math.floor((width - MARGIN.left - MARGIN.right) / 56)),
  )

  if (!active) return null
  const activeIndex = data.indexOf(active)
  return (
    <div ref={ref} className={s.chart} data-visible={visible || undefined}>
      <p className={s.readout} data-readout aria-live="polite">
        {active.year} · {formatNumber(active.count)} joined · {formatNumber(active.cumulative)} by then
      </p>
      <svg role="img" aria-label={label} width={width} height={height} onMouseLeave={() => setPointed(null)}>
        {yScale.ticks(4).map((tick) => (
          <g key={tick} className={s.tick}>
            <line
              x1={MARGIN.left}
              x2={width - MARGIN.right}
              y1={yScale(tick)}
              y2={yScale(tick)}
              data-base={tick === 0 || undefined}
            />
            <text x={MARGIN.left - 10} y={yScale(tick) + 4} textAnchor="end">
              {tick}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const isActive = d.year === active.year
          const barHeight = yScale(0) - yScale(d.count)
          const segments = d.count > 0 ? Math.max(1, Math.round(barHeight / SEGMENT)) : 0
          const x = xScale(d.year)!
          return (
            <g
              key={d.year}
              className={s.bar}
              data-year={d.year}
              data-active={isActive || undefined}
              tabIndex={0}
              style={{ transitionDelay: `${i * 25}ms` }}
              onMouseEnter={() => setPointed(d.year)}
              onFocus={() => setPointed(d.year)}
              onBlur={() => setPointed(null)}
            >
              <rect
                className={s.hit}
                x={x - 2}
                y={MARGIN.top}
                width={xScale.bandwidth() + 4}
                height={height - MARGIN.top - MARGIN.bottom}
              />
              {Array.from({ length: segments }, (_, k) => (
                <rect
                  key={k}
                  data-lit
                  x={x}
                  y={yScale(0) - (k + 1) * SEGMENT + 2}
                  width={xScale.bandwidth()}
                  height={SEGMENT - 2}
                  opacity={0.45 + 0.55 * (k / segments)}
                />
              ))}
              {showsLabel(i, labelEvery, activeIndex) && (
                <text
                  className={s.tickLabel}
                  x={x + xScale.bandwidth() / 2}
                  y={height - 8}
                  textAnchor="middle"
                  data-active={isActive || undefined}
                >
                  {d.year}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      {/* The wrapper is what hides it: a table does not shrink below its content. */}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th>Year</th>
              <th>Joined</th>
              <th>Total by then</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.year}>
                <th>{d.year}</th>
                <td>{formatNumber(d.count)}</td>
                <td>{formatNumber(d.cumulative)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
