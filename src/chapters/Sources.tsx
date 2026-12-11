import { useData } from '../data/DataProvider'
import { formatDate } from '../data/format'
import { REPOSITORY_URL } from '../layout/Header'
import { Panel } from '../ui/Panel'
import s from './Sources.module.css'

const DRUPAL_API = 'https://www.drupal.org/drupalorg/docs/apis/rest-and-other-apis'

/** Where the project and its data come from, and what the site is built with. */
export function Sources() {
  const { meta } = useData()
  return (
    <div className={s.grid}>
      <div className={s.project}>
        <Panel title="The project">
          <div className={s.prose}>
            <p>
              Drupal Earth started as a playground to get more familiar with Python, aggregating data from the{' '}
              <a href={DRUPAL_API}>Drupal.org APIs</a> to answer two questions: where do Drupal contributors
              live, and what is the greatest distance between two of them?
            </p>
            <p>
              Other questions quickly followed. How do they contribute? Which languages do they speak? How
              many core contributors joined each year? What do they work on? And for projects: how did the
              usage of each core version change over the years, and what about contributed projects?
            </p>
            <p>
              Some of this is available as is on <a href="https://www.drupal.org/project/usage">Drupal.org</a>
              ; this site aggregates it or shows it in another way.
            </p>
            <p>
              The site first went online with data from 2020 and was redesigned in 2026. It shows the snapshot
              of {formatDate(meta.snapshot)}.
            </p>
          </div>
        </Panel>
      </div>

      <Panel title="Data sources">
        <dl className={s.sources}>
          <dt>Contributors</dt>
          <dd>
            Everyone credited in the commit messages of{' '}
            <a href="https://git.drupalcode.org/project/drupal">Drupal core</a> under a name that matches a
            Drupal.org account. Names without an account are left out: many are former names of people who are
            already counted. The public profiles (country, languages, contribution types, industry, events,
            account creation) come from the <a href={DRUPAL_API}>Drupal.org API</a>.
          </dd>
          <dt>Countries</dt>
          <dd>
            Names, continents and coordinates come from{' '}
            <a href="https://github.com/mledoze/countries">mledoze/countries</a>, populations from the{' '}
            <a href="https://data.worldbank.org/indicator/SP.POP.TOTL">World Bank</a>.
          </dd>
          <dt>Core usage</dt>
          <dd>
            The <a href="https://www.drupal.org/project/usage/drupal">usage statistics for Drupal core</a>,
            averaged per year. They no longer cover Drupal 5, 6 and 7: for these versions the figures stop in
            early 2020, then resume with the week of the snapshot.
          </dd>
          <dt>Contributed projects</dt>
          <dd>
            The <a href={DRUPAL_API}>Drupal.org API</a>: every published module, theme and distribution,
            ordered by the number of sites that report using it.
          </dd>
          <dt>Distance</dt>
          <dd>Computed between the centers of the countries that contributors give on their profile.</dd>
        </dl>
      </Panel>

      <Panel title="Stack">
        <div className={s.prose}>
          <p>
            React and TypeScript for the interface, three.js with React Three Fiber for the globe, D3 scales
            and shapes for the charts, and Vite to build it. The data is prepared by Python scripts and
            published as static JSON files.
          </p>
          <p>
            The code is on <a href={REPOSITORY_URL}>GitHub</a>.
          </p>
        </div>
      </Panel>
    </div>
  )
}
