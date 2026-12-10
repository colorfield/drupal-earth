import { useEffect } from 'react'
import { Community } from './chapters/Community'
import { Geography } from './chapters/Geography'
import { Projects } from './chapters/Projects'
import { Sources } from './chapters/Sources'
import { DataProvider } from './data/DataProvider'
import type { Dataset } from './data/types'
import { GlobeStage } from './globe/GlobeStage'
import { Chapter } from './layout/Chapter'
import { Footer } from './layout/Footer'
import { Header } from './layout/Header'
import { legacyAnchor } from './layout/legacyRoutes'
import s from './App.module.css'

/** Sends URLs of the 2020 site, and anchors present at load, to their chapter once it exists. */
function useInitialAnchor() {
  useEffect(() => {
    const legacy = legacyAnchor(window.location.pathname)
    if (legacy) window.history.replaceState(null, '', `/#${legacy}`)
    const id = legacy ?? window.location.hash.slice(1)
    if (id) document.getElementById(id)?.scrollIntoView?.()
  }, [])
}

function Page() {
  useInitialAnchor()
  return (
    <>
      <Header />
      <main className={s.main}>
        <Chapter id="geography" number={1} title="Geography" heading={false}>
          <Geography />
        </Chapter>
        <Chapter id="community" number={2} title="Community">
          <Community />
        </Chapter>
        <Chapter id="projects" number={3} title="Projects">
          <Projects />
        </Chapter>
        <Chapter id="sources" number={4} title="Sources">
          <Sources />
        </Chapter>
      </main>
      <Footer />
      <GlobeStage />
    </>
  )
}

export default function App({ loader }: { loader?: () => Promise<Dataset> }) {
  return (
    <DataProvider loader={loader}>
      <Page />
    </DataProvider>
  )
}
