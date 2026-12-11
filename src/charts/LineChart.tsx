import { scaleLinear, scalePoint } from 'd3-scale'
import { area, curveMonotoneX, line } from 'd3-shape'
import { useId, useRef, useState, type CSSProperties } from 'react'
import { formatNumber } from '../data/format'
import { useInView, useWidth } from '../ui/hooks'
import { versionRamp } from './colors'
import { showsLabel, spreadLabels } from './labels'
import s from './charts.module.css'

const MARGIN = { top: 14, right: 52, bottom: 30, left: 44 }
type Point = [number, number]
const compact = (v: number) => (v >= 1e6 ? `${v / 1e6}M` : v >= 1000 ? `${v / 1000}k` : String(v))

const readable = (v: number | null) => (v === null ? 'unknown' : formatNumber(v))

/**
 * One glowing line per series over a shared scale, with the series name at the end of its line.
 * Years whose value is unknown (null) are bridged by a dashed line.
 */
export function LineChart({
  label,
  x,
  series,
  height = 290,
}: {
  label: string
  x: number[]
  series: { key: string; label: string; values: (number | null)[] }[]
  height?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const width = useWidth(ref)
  const visible = useInView(ref, '-80px')
  const uid = useId().replace(/\W/g, '')
  const [activeSeries, setActiveSeries] = useState<string | null>(null)
  const [activeX, setActiveX] = useState<number | null>(null)

  const xScale = scalePoint<number>()
    .domain(x)
    .range([MARGIN.left, width - MARGIN.right])
  const top = Math.max(1, ...series.flatMap((d) => d.values.map((v) => v ?? 0)))
  const yScale = scaleLinear()
    .domain([0, top])
    .nice(4)
    .range([height - MARGIN.bottom, MARGIN.top])
  const colors = versionRamp(series.length)
  const step = xScale.step() || width
  const labelEvery = Math.ceil(x.length / Math.max(2, Math.floor((width - MARGIN.left - MARGIN.right) / 56)))

  const lines = series.map((d, i) => {
    // A version starts where it first appears, so a line begins one point before its first value.
    const first = Math.max(0, d.values.findIndex((v) => v !== null && v > 0) - 1)
    const points = x
      .map((year, j): Point | null => {
        const value = d.values[j] ?? null
        return value === null ? null : [xScale(year)!, yScale(value)]
      })
      .slice(first)
    const known = points.flatMap((point, j) => (point ? [{ point, j }] : []))
    const bridges = known
      .slice(1)
      .flatMap((to, k) => (to.j - known[k].j > 1 ? [[known[k].point, to.point]] : []))
    const end = known.at(-1)?.point ?? [xScale(x[x.length - 1])!, yScale(0)]
    return { ...d, color: colors[i], points, bridges, end }
  })
  // Lines that end close together would stack their names: move the names apart.
  const labelY = spreadLabels(
    lines.map((d) => d.end[1] + 4),
    13,
    MARGIN.top,
    height - MARGIN.bottom + 4,
  )
  const path = line<Point | null>()
    .defined((point) => point !== null)
    .x((point) => point![0])
    .y((point) => point![1])
    .curve(curveMonotoneX)
  const fill = area<Point | null>()
    .defined((point) => point !== null)
    .x((point) => point![0])
    .y0(yScale(0))
    .y1((point) => point![1])
    .curve(curveMonotoneX)

  const activeIndex = activeX === null ? null : x.indexOf(activeX)
  const tipLeft = activeX === null ? 0 : xScale(activeX)!
  return (
    <div ref={ref} className={s.chart} data-visible={visible || undefined}>
      <svg role="img" aria-label={label} width={width} height={height} onMouseLeave={() => setActiveX(null)}>
        <defs>
          <filter id={`${uid}-glow`} x="-20%" y="-40%" width="140%" height="180%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {lines.map((d, i) => (
            <linearGradient key={d.key} id={`${uid}-area-${i}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={d.color} stopOpacity="0.22" />
              <stop offset="1" stopColor={d.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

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
              {compact(tick)}
            </text>
          </g>
        ))}
        {x.map(
          (year, i) =>
            showsLabel(i, labelEvery, activeIndex) && (
              <text
                key={year}
                data-tick
                className={s.tickLabel}
                x={xScale(year)}
                y={height - 8}
                textAnchor="middle"
                data-active={year === activeX || undefined}
              >
                {year}
              </text>
            ),
        )}
        {activeX !== null && (
          <line className={s.cursor} x1={tipLeft} x2={tipLeft} y1={MARGIN.top} y2={height - MARGIN.bottom} />
        )}

        {lines.map((d, i) => (
          <path key={d.key} className={s.area} d={fill(d.points) ?? ''} fill={`url(#${uid}-area-${i})`} />
        ))}
        {lines.map((d, i) => (
          <g key={d.key} style={{ '--c': d.color } as CSSProperties}>
            <path
              className={s.line}
              data-series={d.key}
              data-active={activeSeries === d.key || undefined}
              d={path(d.points) ?? ''}
              pathLength={1}
              filter={`url(#${uid}-glow)`}
            />
            {d.bridges.map(([from, to]) => (
              <line
                key={from[0]}
                className={s.bridge}
                data-bridge={d.key}
                data-active={activeSeries === d.key || undefined}
                x1={from[0]}
                y1={from[1]}
                x2={to[0]}
                y2={to[1]}
              />
            ))}
            <text
              className={s.seriesLabel}
              data-active={activeSeries === d.key || undefined}
              x={d.end[0] + 10}
              y={labelY[i]}
            >
              {d.label}
            </text>
          </g>
        ))}

        {x.map((year) => (
          <rect
            key={year}
            data-year={year}
            className={s.hit}
            x={xScale(year)! - step / 2}
            y={MARGIN.top}
            width={step}
            height={height - MARGIN.top - MARGIN.bottom}
            onMouseEnter={() => setActiveX(year)}
          />
        ))}
        {lines.map((d) => (
          <path
            key={d.key}
            data-hit={d.key}
            className={s.lineHit}
            d={path(d.points) ?? ''}
            onMouseEnter={() => setActiveSeries(d.key)}
            onMouseLeave={() => setActiveSeries(null)}
          />
        ))}
      </svg>

      {activeX !== null && (
        <div
          className={s.tooltip}
          role="tooltip"
          data-side={tipLeft > width / 2 ? 'left' : 'right'}
          style={{ left: tipLeft }}
        >
          <strong>{activeX}</strong>
          {lines.map((d) => (
            <span key={d.key} style={{ '--c': d.color } as CSSProperties}>
              <i />
              <b>{d.label}</b>
              {readable(d.values[x.indexOf(activeX)])}
            </span>
          ))}
        </div>
      )}

      {/* The wrapper is what hides it: a table does not shrink below its content. */}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th>Year</th>
              {series.map((d) => (
                <th key={d.key}>{d.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {x.map((year, j) => (
              <tr key={year}>
                <th>{year}</th>
                {series.map((d) => (
                  <td key={d.key}>{readable(d.values[j])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
