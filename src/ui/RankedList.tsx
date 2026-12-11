import { useState, type CSSProperties } from 'react'
import { formatNumber } from '../data/format'
import type { RankedItem } from '../data/types'
import s from './RankedList.module.css'

export interface Segment {
  key: string
  value: number
  color: string
}

/**
 * An ordered list of labeled values with a bar each: the site's replacement for tables and pies.
 * Rows report pointing and focus, and can be selected, so a list can drive the globe.
 */
export function RankedList({
  label,
  items,
  initial = 8,
  expandable = true,
  searchable = false,
  formatValue = formatNumber,
  max,
  activeKey,
  pinnedKey,
  onHover,
  onSelect,
  segments,
  divider,
}: {
  /** Accessible name of the list. */
  label: string
  items: RankedItem[]
  /** Rows shown before expanding. */
  initial?: number
  expandable?: boolean
  /** Adds a search field once the list is expanded. */
  searchable?: boolean
  formatValue?: (value: number) => string
  /** Value of a full-width bar; the largest value by default. */
  max?: number
  activeKey?: string | null
  pinnedKey?: string | null
  onHover?: (key: string | null) => void
  onSelect?: (key: string) => void
  /** Splits a row's bar into colored parts. */
  segments?: (item: RankedItem) => Segment[]
  /** Announces a second group, which starts after this many items. */
  divider?: { after: number; label: string }
}) {
  const [expanded, setExpanded] = useState(false)
  const [query, setQuery] = useState('')

  const scale = max ?? Math.max(1, ...items.map((item) => item.value))
  const share = (value: number) => `${Math.min(100, (value / scale) * 100)}%`
  const ranked = items.map((item, index) => ({ item, rank: index + 1 }))
  const needle = query.trim().toLowerCase()
  const visible = expanded
    ? ranked.filter(({ item }) => !needle || item.label.toLowerCase().includes(needle))
    : ranked.slice(0, initial)
  const dividerRank = divider && visible.find(({ rank }) => rank > divider.after)?.rank
  const interactive = Boolean(onHover || onSelect)

  return (
    <div className={s.root}>
      {searchable && expanded && (
        <input
          className={s.search}
          type="search"
          placeholder="Search"
          aria-label={`Search ${label}`}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      <ol className={s.list} aria-label={label} onMouseLeave={() => onHover?.(null)}>
        {visible.map(({ item, rank }) => {
          const parts = segments?.(item)
          // The split is also given as text: colors alone say nothing to a screen reader.
          const split = parts?.map((part) => `${part.key}: ${formatValue(part.value)}`).join(', ')
          const content = (
            <>
              <span className={s.rank}>{String(rank).padStart(2, '0')}</span>
              <span className={s.label}>{item.label}</span>
              <span className={s.value}>{formatValue(item.value)}</span>
              <span className={s.bar}>
                {parts ? (
                  parts.map((part) => (
                    <i
                      key={part.key}
                      data-segment={part.key}
                      style={{ width: share(part.value), '--part': part.color } as CSSProperties}
                    />
                  ))
                ) : (
                  <i data-bar style={{ width: share(item.value) }} />
                )}
              </span>
              {split && <span className="sr-only">{split}</span>}
            </>
          )
          return (
            <li key={item.key} className={s.row} data-active={activeKey === item.key || undefined}>
              {rank === dividerRank && <p className={s.divider}>{divider?.label}</p>}
              {interactive ? (
                <button
                  type="button"
                  className={s.hit}
                  aria-pressed={onSelect ? pinnedKey === item.key : undefined}
                  onMouseEnter={() => onHover?.(item.key)}
                  onFocus={() => onHover?.(item.key)}
                  onBlur={() => onHover?.(null)}
                  onClick={() => onSelect?.(item.key)}
                >
                  {content}
                </button>
              ) : (
                <div className={s.hit} title={split}>
                  {content}
                </div>
              )}
            </li>
          )
        })}
      </ol>
      {expanded && visible.length === 0 && <p className={s.empty}>No match.</p>}
      {expandable && items.length > initial && (
        <button
          type="button"
          className={s.more}
          aria-expanded={expanded}
          onClick={() => setExpanded((e) => !e)}
        >
          {expanded ? 'Show fewer' : `Show all ${items.length}`}
        </button>
      )}
    </div>
  )
}
