import { useId, type ReactNode } from 'react'
import s from './Panel.module.css'

/** A framed block with a title: the container of every list and chart. */
export function Panel({
  eyebrow,
  title,
  caption,
  brackets = false,
  children,
}: {
  eyebrow?: string
  title: string
  caption?: ReactNode
  /** Draws corner brackets, for the panels that matter most on a screen. */
  brackets?: boolean
  children: ReactNode
}) {
  const id = useId()
  return (
    <section className={s.panel} data-brackets={brackets || undefined} aria-labelledby={id}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h3 id={id} className={s.title}>
        {title}
      </h3>
      {caption && <p className={s.caption}>{caption}</p>}
      {children}
    </section>
  )
}
