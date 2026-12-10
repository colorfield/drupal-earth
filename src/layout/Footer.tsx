import { useData } from '../data/DataProvider'
import { formatDate, formatNumber } from '../data/format'
import { REPOSITORY_URL } from './Header'
import s from './Footer.module.css'

export function Footer() {
  const { meta, totals } = useData()
  return (
    <footer className={s.footer}>
      <div className={s.brand}>Drupal Earth</div>
      <dl className={s.facts}>
        <div>
          <dt>Snapshot</dt>
          <dd>{formatDate(meta.snapshot)}</dd>
        </div>
        <div>
          <dt>Coverage</dt>
          <dd>
            {formatNumber(totals.mapped)} of {formatNumber(totals.listed)} mapped
          </dd>
        </div>
        <div>
          <dt>Sources</dt>
          <dd>
            <a href="#sources">Drupal.org API</a>
          </dd>
        </div>
        <div>
          <dt>Code</dt>
          <dd>
            <a href={REPOSITORY_URL}>GitHub ↗</a>
          </dd>
        </div>
      </dl>
    </footer>
  )
}
