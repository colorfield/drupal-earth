import { useMemo, useState, type CSSProperties } from 'react'
import { versionRamp } from '../charts/colors'
import { LineChart } from '../charts/LineChart'
import { useData } from '../data/DataProvider'
import type { ProjectType } from '../data/types'
import { Panel } from '../ui/Panel'
import { RankedList } from '../ui/RankedList'
import { tabId, tabPanelId, Tabs } from '../ui/Tabs'
import s from './Projects.module.css'

const KINDS: { id: ProjectType; label: string }[] = [
  { id: 'module', label: 'Modules' },
  { id: 'theme', label: 'Themes' },
  { id: 'distribution', label: 'Distributions' },
]

/** What sites run: core by major version over the years, and the most installed contributed projects. */
export function Projects() {
  const { coreUsage, projects, projectVersions } = useData()
  const [kind, setKind] = useState<ProjectType>('module')

  const series = coreUsage.versions.map((version) => ({
    key: version,
    label: version,
    values: coreUsage.values[version] ?? [],
  }))
  const hasUnknown = series.some((entry) => entry.values.includes(null))
  // A version keeps its color in every tab and in the legend.
  const colors = useMemo(() => {
    const ramp = versionRamp(projectVersions.length)
    return new Map(projectVersions.map((version, i) => [version, ramp[i]]))
  }, [projectVersions])

  const rows = projects[kind]
  const items = rows.map((row, i) => ({ key: String(i), label: row.title, value: row.total }))

  return (
    <div className={s.stack}>
      <Panel
        brackets
        eyebrow="Sites reporting to Drupal.org"
        title="Core usage by major version"
        caption={
          `Average weekly installations per year, ${coreUsage.years[0]}–${coreUsage.years.at(-1)}.` +
          (hasUnknown ? ' Dashed: years for which Drupal.org no longer publishes the figures.' : '')
        }
      >
        <LineChart label="Core usage by major version" x={coreUsage.years} series={series} height={340} />
      </Panel>

      <Panel
        eyebrow="Most installed"
        title="Contributed projects"
        caption="Sites reporting each project, split by the Drupal version they run. Since Drupal 8 one release can run on several major versions, so they are counted together."
      >
        <div className={s.controls}>
          <Tabs
            label="Contributed projects"
            tabs={KINDS}
            active={kind}
            onChange={(id) => setKind(id as ProjectType)}
          />
          <ul className={s.legend} aria-label="Drupal versions">
            {projectVersions.map((version) => (
              <li key={version} style={{ '--swatch': colors.get(version) } as CSSProperties}>
                {version}
              </li>
            ))}
          </ul>
        </div>
        <div role="tabpanel" id={tabPanelId(kind)} aria-labelledby={tabId(kind)}>
          <RankedList
            key={kind}
            label={KINDS.find((entry) => entry.id === kind)!.label}
            items={items}
            initial={10}
            searchable
            segments={(item) =>
              projectVersions
                .map((version) => ({
                  key: version,
                  value: rows[Number(item.key)].byVersion[version] ?? 0,
                  color: colors.get(version)!,
                }))
                .filter((part) => part.value > 0)
            }
          />
        </div>
      </Panel>
    </div>
  )
}
