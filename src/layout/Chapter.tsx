import { useEffect, useRef, type ReactNode } from 'react'
import { useStore, type ChapterId } from '../state/store'
import s from './Chapter.module.css'

/**
 * One chapter of the page: a section with an anchor, which reports itself as the current chapter
 * while it crosses the middle of the viewport.
 */
export function Chapter({
  id,
  number,
  title,
  heading = true,
  children,
}: {
  id: ChapterId
  number: number
  title: string
  /** Set to false when the chapter provides its own heading. */
  heading?: boolean
  children?: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const setChapter = useStore((state) => state.setChapter)

  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => entries.some((entry) => entry.isIntersecting) && setChapter(id),
      { rootMargin: '-50% 0px -50% 0px' },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [id, setChapter])

  return (
    <section ref={ref} id={id} className={s.chapter} aria-label={title}>
      {heading && (
        <header className={s.head}>
          <p className="eyebrow">
            Chapter 0{number} — {title}
          </p>
          <h2 className={s.title}>{title}</h2>
        </header>
      )}
      {children}
    </section>
  )
}
