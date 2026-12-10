import type { KeyboardEvent } from 'react'
import s from './Tabs.module.css'

export const tabId = (id: string) => `tab-${id}`
export const tabPanelId = (id: string) => `tabpanel-${id}`

/** A tab list. The caller renders the panel, with `tabPanelId` as id and `tabId` as its label. */
export function Tabs({
  label,
  tabs,
  active,
  onChange,
}: {
  label: string
  tabs: { id: string; label: string }[]
  active: string
  onChange: (id: string) => void
}) {
  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const index = tabs.findIndex((tab) => tab.id === active)
    const next = tabs[(index + step + tabs.length) % tabs.length].id
    onChange(next)
    document.getElementById(tabId(next))?.focus()
  }

  return (
    <div className={s.tabs} role="tablist" aria-label={label} onKeyDown={onKeyDown}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          id={tabId(tab.id)}
          type="button"
          role="tab"
          aria-selected={tab.id === active}
          aria-controls={tabPanelId(tab.id)}
          tabIndex={tab.id === active ? 0 : -1}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
