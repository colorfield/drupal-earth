import { YearBars } from '../charts/YearBars'
import { useData } from '../data/DataProvider'
import { formatNumber } from '../data/format'
import { Panel } from '../ui/Panel'
import { RankedList } from '../ui/RankedList'
import s from './Community.module.css'

/** Who the contributors are: when they joined, what they speak, how they contribute, where they work and meet. */
export function Community() {
  const data = useData()
  return (
    <div className={s.grid}>
      <div className={s.wide}>
        <Panel
          brackets
          eyebrow={`Account creation, ${data.joined[0]?.year} to ${data.joined.at(-1)?.year}`}
          title="When contributors joined"
          caption={`${formatNumber(data.totals.withAccount)} contributors with a Drupal.org account, by the year it was created.`}
        >
          <YearBars label="Contributors by the year their account was created" data={data.joined} />
        </Panel>
      </div>
      <Panel eyebrow="From the profile" title="Primary language">
        <RankedList label="Primary language" items={data.primaryLanguages} />
      </Panel>
      <Panel eyebrow="From the profile" title="Languages spoken">
        <RankedList label="Languages spoken" items={data.languages} />
      </Panel>
      <Panel
        eyebrow="How they contribute"
        title="Contribution types"
        caption="A contributor can tick several types."
      >
        <RankedList label="Contribution types" items={data.contributions} />
      </Panel>
      <Panel eyebrow="Where they meet" title="DrupalCons attended">
        <RankedList label="DrupalCons attended" items={data.events} />
      </Panel>
      <div className={s.wide}>
        <Panel
          eyebrow="Where they work"
          title="Industries"
          caption={`Top ${data.industries.length} of ${formatNumber(data.industriesTotal)} industries. Free-text answers; spellings that differ only by letter case are merged.`}
        >
          <div className={s.columns}>
            <RankedList
              label="Industries"
              items={data.industries}
              initial={data.industries.length}
              expandable={false}
            />
          </div>
        </Panel>
      </div>
    </div>
  )
}
