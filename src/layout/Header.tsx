import { useState } from 'react'
import { useData } from '../data/DataProvider'
import { snapshotLabel } from '../data/format'
import { CHAPTERS, useStore } from '../state/store'
import { Logo } from './Logo'
import s from './Header.module.css'

export const REPOSITORY_URL = 'https://github.com/colorfield/drupal-earth'

export function Header() {
  const { meta } = useData()
  const chapter = useStore((state) => state.chapter)
  const [open, setOpen] = useState(false)

  return (
    <header className={s.header}>
      <a className={s.brand} href="#geography">
        <Logo className={s.mark} />
        <span>Drupal Earth</span>
      </a>
      <span className={s.meta}>Snapshot {snapshotLabel(meta.snapshot)}</span>
      <button
        className={s.menu}
        type="button"
        aria-expanded={open}
        aria-controls="chapters"
        onClick={() => setOpen((o) => !o)}
      >
        Menu
      </button>
      <nav id="chapters" className={s.nav} aria-label="Chapters" data-open={open}>
        {CHAPTERS.map((c, i) => (
          <a
            key={c.id}
            href={`#${c.id}`}
            aria-current={chapter === c.id ? 'true' : undefined}
            onClick={() => setOpen(false)}
          >
            <span className={s.number} aria-hidden="true">
              0{i + 1}
            </span>
            {c.label}
          </a>
        ))}
      </nav>
      <a className={s.gh} href={REPOSITORY_URL}>
        GitHub ↗
      </a>
    </header>
  )
}
