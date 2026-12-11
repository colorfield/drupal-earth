import { useMemo, useState } from 'react'
import { useData } from '../data/DataProvider'
import { formatNumber, formatRatio } from '../data/format'
import { MIN_FOR_RATIO, orderCountries } from '../data/selectors'
import { activeSelection, useStore } from '../state/store'
import { CountUp } from '../ui/CountUp'
import { Panel } from '../ui/Panel'
import { RankedList } from '../ui/RankedList'
import { tabId, tabPanelId, Tabs } from '../ui/Tabs'
import s from './Geography.module.css'

type Order = 'count' | 'perMillion'

const ORDERS: { id: Order; label: string }[] = [
  { id: 'count', label: 'Contributors' },
  { id: 'perMillion', label: 'Per million' },
]

/** Where contributors live: the headline figures, the globe, the country ranking and the continents. */
export function Geography() {
  const { totals, countries, regions, meta } = useData()
  const [order, setOrder] = useState<Order>('count')
  const hover = useStore((state) => state.hover)
  const pinned = useStore((state) => state.pinned)
  const arc = useStore((state) => state.arc)
  const setHover = useStore((state) => state.setHover)
  const togglePin = useStore((state) => state.togglePin)
  const toggleArc = useStore((state) => state.toggleArc)
  const selection = activeSelection({ hover, pinned })

  const ranking = useMemo(() => {
    const ordered = orderCountries(countries, order)
    const ratio = order === 'perMillion'
    const enough = ordered.filter((c) => c.contributors >= MIN_FOR_RATIO)
    return {
      items: ordered.map((c) => ({
        key: c.code,
        label: c.name,
        value: ratio ? c.perMillion : c.contributors,
      })),
      // Small countries reach extreme ratios; bars are scaled to the countries that are ranked.
      max: ratio ? Math.max(1, ...enough.map((c) => c.perMillion)) : undefined,
      divider: ratio
        ? { after: enough.length, label: `Fewer than ${MIN_FOR_RATIO} contributors` }
        : undefined,
    }
  }, [countries, order])

  const from = countries.find((country) => country.code === meta.distance.from)
  const to = countries.find((country) => country.code === meta.distance.to)

  return (
    <>
      <div className={s.hero}>
        <div className={s.copy}>
          <p className="eyebrow">Chapter 01 — Geography</p>
          <h1 className={s.headline}>
            <b>
              <CountUp value={totals.listed} />
            </b>{' '}
            core contributors across{' '}
            <b>
              <CountUp value={totals.countries} />
            </b>{' '}
            countries
          </h1>
          <p className={s.lede}>{formatNumber(totals.mapped)} of them give a country on their profile.</p>
        </div>

        <div className={s.slot} data-globe-slot />

        <div className={s.fact}>
          <p className="eyebrow">Greatest distance between two countries of contributors</p>
          <p className={s.km}>{formatNumber(meta.distance.km)} km</p>
          <p className={s.between}>
            {from?.name ?? meta.distance.from} ↔ {to?.name ?? meta.distance.to}, from center to center. Half
            the Earth's circumference is 20,037 km.
          </p>
          {from && to && (
            <button type="button" className={s.arc} aria-pressed={arc} onClick={toggleArc}>
              {arc ? 'Hide the arc' : 'Trace the arc'}
            </button>
          )}
        </div>

        <aside className={s.rank}>
          <div className={s.rankHead}>
            <h2 className="eyebrow">Contributors by country</h2>
            <Tabs
              label="Order of the ranking"
              tabs={ORDERS}
              active={order}
              onChange={(id) => setOrder(id as Order)}
            />
          </div>
          <div className={s.rankBody} role="tabpanel" id={tabPanelId(order)} aria-labelledby={tabId(order)}>
            <RankedList
              label="Contributors by country"
              items={ranking.items}
              max={ranking.max}
              divider={ranking.divider}
              searchable
              formatValue={order === 'perMillion' ? formatRatio : undefined}
              activeKey={selection?.kind === 'country' ? selection.code : null}
              pinnedKey={pinned}
              onHover={(code) => setHover(code ? { kind: 'country', code } : null)}
              onSelect={togglePin}
            />
            {order === 'perMillion' && (
              <p className={s.note}>
                Countries with fewer than {MIN_FOR_RATIO} contributors are listed last.
                {ranking.items.length < countries.length &&
                  ' Territories without permanent residents are left out.'}
              </p>
            )}
          </div>
        </aside>
      </div>

      <div className={s.below}>
        <Panel eyebrow="From most to fewest" title="Contributors by continent">
          <RankedList
            label="Contributors by continent"
            items={regions}
            expandable={false}
            activeKey={selection?.kind === 'region' ? selection.name : null}
            onHover={(name) => setHover(name ? { kind: 'region', name } : null)}
          />
        </Panel>
      </div>
    </>
  )
}
