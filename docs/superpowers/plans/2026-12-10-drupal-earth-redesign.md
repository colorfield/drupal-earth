# Drupal Earth Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 2020 Create React App site with a single scrolling page in four chapters, a custom 3D globe and custom SVG charts, in the approved "Hologramme" look.

**Architecture:** A Vite + React 19 + TypeScript app replaces the old app in place. A pure data layer turns the six JSON files of `public/data/` (plus a new `meta.json`) into one typed `Dataset`; a small Zustand store carries what the globe, lists and charts share. The globe is a React Three Fiber scene loaded as a separate chunk after first paint; charts and lists are our own components.

**Tech Stack:** Node 24, pnpm 10, Vite 8, React 19.3, TypeScript (strict), three 0.187 + @react-three/fiber 9, Zustand 5, d3-scale, d3-shape, Vitest + Testing Library, ESLint, Prettier.

**Spec:** `docs/superpowers/specs/2026-12-10-drupal-earth-redesign-design.md`. Visual reference: `docs/superpowers/specs/2026-12-10-drupal-earth-redesign-mockup.html` (open it in a browser before any visual task; its CSS and drawing code hold the exact colors, sizes and proportions).

## Global Constraints

- Work on branch `redesign`, created from `master`. Commit after each task. Never push, never touch `master` or `backup/cra-2020`.
- The JSON files in `public/data/` keep their names and shapes and are fetched at runtime. The Python pipeline in `data/` is not modified.
- No value from the data is hardcoded in components: versions, years, counts and dates come from the files.
- No third-party requests at runtime except Plausible. Fonts are self-hosted; land shapes are bundled.
- Build output goes to `build/`.
- Tokens: background `#04070E` (top glow `#0A1628`), panel `rgba(10,22,40,.62)` with border `rgba(79,180,255,.24)`, text `#DCEBFA`, secondary text `#6F8AA6`, accent `#4FB4FF`, selection `#FFB454`, globe dots `rgb(124,200,255)`.
- Amber `#FFB454` means selected or highlighted, everywhere. It is never an ordinary series color.
- Titles (headline, section and chart titles): Instrument Sans, weight 500, letter-spacing `-0.02em`. Interface and running text: Chakra Petch. Data, labels, eyebrows, navigation: JetBrains Mono.
- All motion is off under `prefers-reduced-motion: reduce`.
- Every interaction works from the keyboard with visible focus. Text contrast meets WCAG AA. Usable from 360px wide.
- Site copy is in English. Numbers are formatted with `en-US` (`1,539`).
- Dependencies: no chart library, no router, no CSS framework, no drei, no post-processing package. Glow comes from additive-blended materials.
- If `typescript-eslint` does not accept the latest TypeScript, pin TypeScript to the newest version it accepts.

## Review Focus

1. **Fresh data with majors 10.x–12.x**: versions sort numerically (`9.x` before `10.x`) and every version in the files is drawn. Tests in Task 2 (`compareVersions`, `coreUsage`) and Task 5 (`versionRamp(8)`).
2. **A country code in `core_users.json` missing from `countries.json`**: the country is skipped, nothing crashes, `totals.mapped` counts only joined countries. Test in Task 2.
3. **A data file fails to load** (network error, 404 on `meta.json`): the page shows an error panel naming the file, not a blank screen. Tests in Task 2 (`loadDataset`) and Task 3 (`DataProvider`).
4. **No WebGL, or the 3D chunk fails to load**: the globe is omitted and every list, chart and button still works. Test in Task 9.
5. **`prefers-reduced-motion`**: numbers show their final value at once, the globe does not auto-rotate, there is no ambient mode. Tests in Task 4 (`CountUp`) and Task 9 (`stageLayout`).

## File Structure

```
index.html                      page shell, meta tags
vite.config.ts                  react + plausible plugins, outDir build, vitest config
plugins/plausible.ts            injects the Plausible snippet, build only
scripts/build-land-dots.ts      writes src/globe/land-dots.json from world-atlas
public/data/meta.json           snapshot date and distance fact
src/main.tsx  src/App.tsx
src/styles/tokens.css  global.css
src/data/types.ts               Dataset and its parts
src/data/names.ts               display names: countries, contributions, events
src/data/selectors.ts           pure transforms, raw files -> Dataset
src/data/load.ts                fetch + DataError
src/data/DataProvider.tsx       loading / error states, useData()
src/state/store.ts              shared selection, arc, chapter
src/layout/Header.tsx  Footer.tsx  Chapter.tsx  legacyRoutes.ts
src/ui/Panel.tsx  RankedList.tsx  CountUp.tsx  Tabs.tsx  hooks.ts
src/charts/colors.ts  LineChart.tsx  YearBars.tsx
src/globe/math.ts  land-dots.json  webgl.ts  stage.ts
src/globe/Globe.tsx             default export, the lazy chunk (Canvas + scene)
src/globe/scene/Earth.tsx  Atmosphere.tsx  Columns.tsx  Arc.tsx  Stars.tsx  Rig.tsx
src/globe/GlobeStage.tsx        lazy wrapper, fallback, hero/ambient/inline
src/globe/Hud.tsx               brackets, lat/lon readout, selection label (DOM)
src/chapters/Geography.tsx  Community.tsx  Projects.tsx  Sources.tsx
```

Each component has a CSS module beside it. Tests sit beside the file they test (`x.test.ts[x]`).

---

### Task 1: Toolchain and empty app

**Files:**
- Create: `package.json`, `pnpm-lock.yaml`, `.nvmrc`, `tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `.prettierrc`, `index.html`, `plugins/plausible.ts`, `plugins/plausible.test.ts`, `src/main.tsx`, `src/App.tsx`, `src/App.test.tsx`, `src/test-setup.ts`
- Move: `src/logo-*.svg` → `src/assets/`, `public/data-20191229/` → `data/archive/2019-12-29/`
- Delete: everything else in `src/`, `REACT-README.md`, `yarn.lock`, `public/index.html`
- Modify: `.gitignore`, `public/manifest.json`

**Interfaces:**
- Produces: scripts `pnpm dev`, `pnpm build` (`tsc --noEmit && vite build`), `pnpm preview`, `pnpm test` (`vitest run`), `pnpm lint`, `pnpm format`; `plausibleTags(): HtmlTagDescriptor[]` and `plausible(): Plugin` in `plugins/plausible.ts`; `App` default export.

- [ ] **Step 1: Branch and clear the old app**

```bash
git switch -c redesign
mkdir -p src/assets data/archive
git mv src/logo-black.svg src/logo-blue.svg src/logo-white.svg src/assets/
git mv public/data-20191229 data/archive/2019-12-29
git rm -r -q REACT-README.md yarn.lock public/index.html src/App.css src/App.js src/App.test.js src/index.css src/index.js src/index.scss src/serviceWorker.js src/setupTests.js src/components src/layout src/lib src/pages
```

- [ ] **Step 2: Write the config files**

`package.json`: `"name": "drupal-earth"`, `"private": true`, `"type": "module"`, `"packageManager": "pnpm@10.33.4"`, `"engines": {"node": ">=24"}`, the scripts above plus `"build:land": "tsx scripts/build-land-dots.ts"`. `.nvmrc`: `24`. `tsconfig.json`: strict, `"jsx": "react-jsx"`, `"moduleResolution": "bundler"`, `"resolveJsonModule": true`, includes `src`, `plugins`, `scripts`, `vite.config.ts`. `vite.config.ts`: plugins `react()` and `plausible()`, `build.outDir: 'build'`, `test: { environment: 'jsdom', setupFiles: 'src/test-setup.ts', css: false }`. `.gitignore`: `node_modules`, `build`, `coverage`, `data/output`, `.env*`, `.DS_Store`, `.superpowers`. `public/manifest.json`: `theme_color` and `background_color` become `#04070E`.

Install with Node 24 active (`nvm use`):

```bash
pnpm add react react-dom three @react-three/fiber zustand d3-scale d3-shape @fontsource-variable/instrument-sans @fontsource/chakra-petch @fontsource-variable/jetbrains-mono
pnpm add -D vite @vitejs/plugin-react typescript vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom eslint typescript-eslint eslint-plugin-react-hooks prettier tsx world-atlas topojson-client d3-geo @types/react @types/react-dom @types/three @types/d3-scale @types/d3-shape @types/d3-geo @types/topojson-client
```

- [ ] **Step 3: Write the failing tests**

`plugins/plausible.test.ts`:

```ts
import { plausibleTags, plausible } from './plausible'

test('injects the two Plausible scripts into the head', () => {
  const tags = plausibleTags()
  expect(tags).toHaveLength(2)
  expect(tags[0]).toMatchObject({
    tag: 'script',
    injectTo: 'head',
    attrs: { async: true, src: 'https://plausible.colorfield.dev/js/pa-x5mPhbSPHpkfcYdrTiS-a.js' },
  })
  expect(tags[1].children).toContain('plausible.init()')
})

test('applies to production builds only', () => {
  expect(plausible().apply).toBe('build')
})
```

`src/App.test.tsx`: renders `<App />` and expects a level-1 heading to exist.

- [ ] **Step 4: Run them and see them fail**

Run: `pnpm test`. Expected: FAIL, modules not found.

- [ ] **Step 5: Implement**

`plugins/plausible.ts`: `plausibleTags()` returns the two tags; the inline script body is exactly the one in the spec's Analytics section. `plausible()` returns a plugin named `plausible` with `apply: 'build'` whose `transformIndexHtml` returns `plausibleTags()`.

`index.html` (root): `lang="en"`, charset, viewport, `<meta name="theme-color" content="#04070E">`, description `Data visualization based on the Drupal.org API`, favicon and manifest links, `<title>Drupal Earth</title>`, `<div id="root">`, module script `/src/main.tsx`. No Google Analytics.

`src/App.tsx`: a placeholder `<h1>Drupal Earth</h1>` for now. `src/main.tsx`: `createRoot` in `StrictMode`.

- [ ] **Step 6: Verify**

Run: `pnpm test && pnpm lint && pnpm build && grep -c "plausible.colorfield.dev" build/index.html && ls build/data`
Expected: tests pass, lint clean, build succeeds, grep prints `1`, the six JSON files are listed and `data-20191229` is absent.

Run: `pnpm dev`, fetch `http://localhost:5173/`. Expected: the page source contains no `plausible`.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "build: replace Create React App with Vite, React 19 and pnpm"
```

---

### Task 2: Data layer

**Files:**
- Create: `public/data/meta.json`, `src/data/types.ts`, `src/data/names.ts`, `src/data/selectors.ts`, `src/data/load.ts`, `src/test-data.ts`
- Test: `src/data/selectors.test.ts`, `src/data/load.test.ts`

**Interfaces:**
- Produces (`types.ts`):

```ts
export interface CountryStat { code: string; name: string; lat: number; lon: number; population: number; region: string; contributors: number; perMillion: number }
export interface RankedItem { key: string; label: string; value: number }
export interface YearCount { year: number; count: number; cumulative: number }
export interface VersionSeries { versions: string[]; years: number[]; values: Record<string, number[]> }
export interface ProjectRow { title: string; total: number; byVersion: Record<string, number> }
export type ProjectType = 'module' | 'theme' | 'distribution'
export interface Meta { snapshot: string; distance: { km: number; from: string; to: string } }
export interface Totals { listed: number; withAccount: number; mapped: number; countries: number }
export interface Dataset {
  meta: Meta; totals: Totals; countries: CountryStat[]; regions: RankedItem[]; joined: YearCount[]
  primaryLanguages: RankedItem[]; languages: RankedItem[]; contributions: RankedItem[]
  industries: RankedItem[]; events: RankedItem[]; coreUsage: VersionSeries
  industriesTotal: number            // distinct industries after merging case variants
  projects: Record<ProjectType, ProjectRow[]>; projectVersions: string[]
}
export interface RawFiles { users: RawUsers; countries: RawCountries; coreProject: RawCoreRow[]; module: RawProject[]; theme: RawProject[]; distribution: RawProject[]; meta: Meta }
```

- Produces (`selectors.ts`): `buildDataset(raw: RawFiles): Dataset`, and for direct use `compareVersions(a: string, b: string): number`, `orderCountries(list: CountryStat[], order: 'count' | 'perMillion'): CountryStat[]`, `MIN_FOR_RATIO = 10`.
- Produces (`names.ts`): `countryName(code: string, official: string): string`, `contributionLabel(key: string): string`, `eventName(key: string): string`.
- Produces (`src/test-data.ts`, for tests only): `realRawFiles(): RawFiles` and `realDataset(): Dataset`, which read the real files of `public/data/` with `fs`.
- Produces (`load.ts`): `loadDataset(fetcher?: typeof fetch): Promise<Dataset>`, `class DataError extends Error { file: string }`. Files are fetched from `${import.meta.env.BASE_URL}data/<name>.json`.

- [ ] **Step 1: Create `public/data/meta.json`**

```json
{ "snapshot": "2020-05-01", "distance": { "km": 19996, "from": "AR", "to": "CN" } }
```

- [ ] **Step 2: Write the failing tests**

`selectors.test.ts` uses `const rawFiles = realRawFiles()` and `const ds = realDataset()`:

```ts
test('totals keep the three denominators apart', () => {
  expect(ds.totals).toEqual({ listed: 5807, withAccount: 5419, mapped: 5196, countries: 106 })
})
test('countries are ordered by contributors with short names', () => {
  expect(ds.countries[0]).toMatchObject({ code: 'US', name: 'United States', contributors: 1539 })
  expect(ds.countries.find(c => c.code === 'GB')!.name).toBe('United Kingdom')
})
test('per-million order lists countries under 10 contributors last', () => {
  const o = orderCountries(ds.countries, 'perMillion')
  expect(o[0].code).toBe('BE')
  expect(o[0].perMillion).toBeCloseTo(16.08, 1)
  expect(o.at(-1)!.contributors).toBeLessThan(MIN_FOR_RATIO)
  expect(o).toHaveLength(106)
})
test('regions', () => {
  expect(ds.regions.map(r => [r.label, r.value])).toEqual(
    [['Europe', 2303], ['Americas', 1966], ['Asia', 702], ['Oceania', 184], ['Africa', 41]])
})
test('joined by year carries a cumulative total', () => {
  expect(ds.joined.find(y => y.year === 2008)).toEqual({ year: 2008, count: 655, cumulative: 1735 })
  expect(ds.joined.at(-1)!.cumulative).toBe(5419)
})
test('industries merge case variants and keep the top 20', () => {
  expect(ds.industries).toHaveLength(20)
  expect(ds.industriesTotal).toBe(2173)
  expect(ds.industries[0]).toMatchObject({ label: 'Education', value: 252 })
  expect(ds.industries[1]).toMatchObject({ label: 'Web Development', value: 234 })
})
test('contributions and events get display labels', () => {
  expect(ds.contributions[0]).toMatchObject({ label: 'Patches', value: 3216 })
  expect(contributionLabel('drupalorg')).toBe('Drupal.org')
  expect(contributionLabel('irc')).toBe('IRC')
  expect(eventName('portland_2013')).toBe('Portland 2013')
  expect(eventName('sf_2010')).toBe('San Francisco 2010')
  expect(eventName('szeged_hungary_2008')).toBe('Szeged 2008')
  expect(ds.events[0]).toMatchObject({ label: 'Portland 2013', value: 689 })
})
test('core usage reads versions and years from the file', () => {
  expect(ds.coreUsage.versions).toEqual(['5.x', '6.x', '7.x', '8.x', '9.x'])
  expect(ds.coreUsage.years).toEqual([2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020])
  expect(ds.coreUsage.values['7.x'].at(-1)).toBe(707012)
})
test('versions sort by major number', () => {
  expect(['10.x', '9.x', '12.x', '8.x'].sort(compareVersions)).toEqual(['8.x', '9.x', '10.x', '12.x'])
})
test('projects are ordered by total with numeric values', () => {
  expect(ds.projects.module).toHaveLength(99)
  expect(ds.projects.module[0]).toEqual({ title: 'Chaos Tool Suite (ctools)', total: 742549, byVersion: { '6.x': 9702, '7.x': 611564, '8.x': 121283 } })
  expect(ds.projectVersions).toEqual(['6.x', '7.x', '8.x'])
})
test('a country code without country data is skipped', () => {
  const raw = structuredClone(rawFiles); raw.users.countries.ZZ = 7
  const d = buildDataset(raw)
  expect(d.totals.mapped).toBe(5196)
  expect(d.countries.some(c => c.code === 'ZZ')).toBe(false)
})
```

`load.test.ts`, with a stub fetcher:

```ts
test('rejects with the file name when a file is missing', async () => {
  const fetcher = async (url: RequestInfo | URL) =>
    String(url).endsWith('meta.json') ? new Response('', { status: 404 }) : new Response('{}')
  await expect(loadDataset(fetcher as typeof fetch)).rejects.toMatchObject({ name: 'DataError', file: 'meta.json' })
})
```

- [ ] **Step 3: Run them and see them fail**

Run: `pnpm test src/data`. Expected: FAIL, modules not found.

- [ ] **Step 4: Implement**

- `countryName`: a map for the eight long official names (US → United States, GB → United Kingdom, IR → Iran, KR → South Korea, MD → Moldova, VE → Venezuela, BO → Bolivia, SH → Saint Helena, plus RU → Russia, SY → Syria, PS → Palestine, SZ → Eswatini); otherwise the official name.
- `contributionLabel`: map `irc` → IRC, `drupalorg` → Drupal.org, `drupalcon` → DrupalCon; otherwise capitalize.
- `eventName`: split the trailing `_YYYY`; city overrides `sf` → San Francisco, `dc` → Washington, D.C., `losangeles` → Los Angeles, `neworleans` → New Orleans, `latinamerica` → Latin America, `szeged_hungary` → Szeged, `oscms` → OSCMS Summit; otherwise capitalize.
- `perMillion = contributors / population * 1e6`, `0` when population is missing or zero.
- `orderCountries(…, 'perMillion')`: countries with at least `MIN_FOR_RATIO` contributors by ratio descending, then the others by count descending.
- Industries: group by `trim().toLowerCase()`, sum, label with the spelling that has the highest count in the group, keep 20.
- `totals.listed` is `users.totalUsers`; `withAccount` is the sum of `users.years`; `mapped` is the sum over joined countries.
- `loadDataset` fetches the seven files in parallel and throws `DataError` (with `name = 'DataError'`) on a network error, a non-2xx status or invalid JSON.

- [ ] **Step 5: Run the tests and see them pass**

Run: `pnpm test src/data`. Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: typed data layer over the published JSON files"
```

---

### Task 3: Page shell — tokens, fonts, header, footer, chapters

**Files:**
- Create: `src/test-utils.tsx`, `src/styles/tokens.css`, `src/styles/global.css`, `src/state/store.ts`, `src/data/DataProvider.tsx`, `src/layout/Header.tsx`, `src/layout/Footer.tsx`, `src/layout/Chapter.tsx`, `src/layout/legacyRoutes.ts`, CSS modules
- Modify: `src/App.tsx`, `src/main.tsx`
- Test: `src/state/store.test.ts`, `src/layout/legacyRoutes.test.ts`, `src/layout/Header.test.tsx`, `src/data/DataProvider.test.tsx`

**Interfaces:**
- Consumes: `loadDataset`, `DataError`, `Dataset` (Task 2).
- Produces (`store.ts`):

```ts
export type ChapterId = 'geography' | 'community' | 'projects' | 'sources'
export const CHAPTERS: { id: ChapterId; label: string }[]   // Geography, Community, Projects, Sources
export type Selection = { kind: 'country'; code: string } | { kind: 'region'; name: string } | null
export interface State {
  hover: Selection; pinned: string | null; arc: boolean; chapter: ChapterId
  setHover(s: Selection): void; togglePin(code: string): void; toggleArc(): void; setChapter(c: ChapterId): void
}
export const useStore: UseBoundStore<StoreApi<State>>
export function activeSelection(s: Pick<State, 'hover' | 'pinned'>): Selection
```

- Produces: `renderWithData(ui: ReactElement)` in `src/test-utils.tsx`, which renders inside a `DataProvider` whose loader resolves with `realDataset()` and waits for the children; `<DataProvider loader?>` and `useData(): Dataset`; `<Chapter id number title>` (a `<section id>` with the eyebrow `Chapter 0N — Title`, which calls `setChapter` when it crosses the middle of the viewport); `legacyAnchor(pathname: string): ChapterId | null`; CSS custom properties `--bg --panel --rule --ink --muted --accent --select --dot --font-title --font-ui --font-mono`.

- [ ] **Step 1: Write the failing tests**

```ts
// store.test.ts
test('hover wins over the pinned country', () => {
  expect(activeSelection({ hover: null, pinned: 'BE' })).toEqual({ kind: 'country', code: 'BE' })
  expect(activeSelection({ hover: { kind: 'region', name: 'Asia' }, pinned: 'BE' })).toEqual({ kind: 'region', name: 'Asia' })
  expect(activeSelection({ hover: null, pinned: null })).toBeNull()
})
test('pinning the pinned country unpins it', () => {
  useStore.getState().togglePin('BE'); expect(useStore.getState().pinned).toBe('BE')
  useStore.getState().togglePin('BE'); expect(useStore.getState().pinned).toBeNull()
})

// legacyRoutes.test.ts
test.each([
  ['/', null], ['/users', 'geography'], ['/users/languages', 'community'], ['/users/years', 'community'],
  ['/projects/core', 'projects'], ['/projects/contributed/theme', 'projects'],
  ['/about', 'sources'], ['/about-sources', 'sources'], ['/about-stack', 'sources'], ['/nope', null],
])('%s -> %s', (path, id) => expect(legacyAnchor(path)).toBe(id))
```

`Header.test.tsx`: the header has a navigation landmark with four links whose `href` are `#geography`, `#community`, `#projects`, `#sources`; after `useStore.getState().setChapter('projects')` the Projects link has `aria-current="true"` and the others do not.

`DataProvider.test.tsx`: with a loader that rejects with `new DataError('meta.json')`, an element with role `alert` appears and contains `meta.json`; with a loader that resolves, the children render.

- [ ] **Step 2: Run them and see them fail**

Run: `pnpm test src/state src/layout src/data/DataProvider.test.tsx`. Expected: FAIL.

- [ ] **Step 3: Implement**

- `tokens.css`: the values of Global Constraints. `--font-title: 'Instrument Sans Variable'`, `--font-ui: 'Chakra Petch'`, `--font-mono: 'JetBrains Mono Variable'`. Import the three font packages in `main.tsx` (Chakra Petch weights 400, 500, 600).
- `global.css`: page background as in the mockup's `body[data-theme=c] .site`, `scroll-behavior: smooth` unless reduced motion, `scroll-margin-top` on sections equal to the header height (60px), a visible `:focus-visible` outline in `--accent`, a `.sr-only` class.
- `Header`: fixed, 60px, built as the mockup's theme C header: brand mark and "Drupal Earth" in capitals, the snapshot label `Snapshot 2020.05` derived from `meta.snapshot`, links numbered `01`–`04` in mono capitals, a GitHub link to `https://github.com/colorfield/drupal-earth`. Under 800px the links collapse behind a menu button with `aria-expanded`.
- `Footer`: brand, then `Snapshot` (date formatted `1 May 2020`), `Coverage` (`5,196 of 5,807 mapped`, from `totals`), `Sources` (link to `#sources`), `Code` (GitHub).
- `App`: `<DataProvider>` around `<Header>`, a `<main>` with four `<Chapter>` (empty for now), `<Footer>`. On mount, if `legacyAnchor(location.pathname)` is not null, `history.replaceState(null, '', '/#' + id)` and scroll to it.
- `DataProvider`: while loading, a short mono line "Loading data…"; on error, a panel with `role="alert"`: "The data could not be loaded (`<file>`)."

- [ ] **Step 4: Run the tests and see them pass**

Run: `pnpm test && pnpm lint`. Expected: PASS, clean.

- [ ] **Step 5: Check in a browser**

Run `pnpm dev`. Expected: dark page, header and footer matching the mockup's theme C at desktop width, the highlighted chapter changes while scrolling, the menu button appears under 800px, `http://localhost:5173/projects/core` lands on `#projects`.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: page shell with header, footer and chapters"
```

---

### Task 4: Panels, ranked lists, counters, tabs

**Files:**
- Create: `src/ui/hooks.ts`, `src/ui/Panel.tsx`, `src/ui/RankedList.tsx`, `src/ui/CountUp.tsx`, `src/ui/Tabs.tsx`, CSS modules
- Test: `src/ui/RankedList.test.tsx`, `src/ui/CountUp.test.tsx`, `src/ui/Tabs.test.tsx`

**Interfaces:**
- Consumes: `RankedItem` (Task 2).
- Produces:

```ts
// hooks.ts
export function useReducedMotion(): boolean
export function useInView(ref: RefObject<Element | null>, rootMargin?: string): boolean   // true once seen, stays true
// Panel.tsx — title is an <h3> in the title font
export function Panel(p: { eyebrow?: string; title: string; caption?: ReactNode; brackets?: boolean; children: ReactNode }): JSX.Element
// RankedList.tsx
export interface Segment { key: string; value: number; color: string }
export function RankedList(p: {
  label: string                      // accessible name of the list
  items: RankedItem[]
  initial?: number                   // rows shown before expanding, default 8
  expandable?: boolean               // default true
  searchable?: boolean               // default false; search field appears once expanded
  formatValue?: (v: number) => string
  max?: number                       // bar scale; default: largest value
  activeKey?: string | null
  pinnedKey?: string | null
  onHover?: (key: string | null) => void
  onSelect?: (key: string) => void
  segments?: (item: RankedItem) => Segment[]   // stacked bar instead of a single bar
}): JSX.Element
// CountUp.tsx
export function CountUp(p: { value: number; durationMs?: number }): JSX.Element
// Tabs.tsx — ARIA tablist; the panel is rendered by the caller
export function Tabs(p: { label: string; tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void }): JSX.Element
```

- [ ] **Step 1: Write the failing tests**

`RankedList.test.tsx`, with 12 items `{ key: 'k1'…'k12', label: 'Item 1'…, value: 120, 110, … 10 }`:

- shows 8 rows, and a button named "Show all 12"; clicking it shows 12 rows and the button reads "Show fewer".
- with `expandable={false}` there is no button.
- with `searchable`, after expanding, typing "item 12" in the search field leaves one row.
- rows show rank `01`, the label and the value formatted `120`; with `formatValue={v => v + ' km'}` the value reads `120 km`.
- the first bar's inline width is `100%` and the row of value 60 has `50%`.
- hovering a row calls `onHover('k1')`, leaving the list calls `onHover(null)`; focusing a row (Tab) calls `onHover` with its key.
- pressing Enter on a focused row calls `onSelect` with its key; the row whose key equals `pinnedKey` has `aria-pressed="true"`.
- the row whose key equals `activeKey` has the attribute `data-active="true"`.
- with `segments`, a row renders one bar child per segment.

`CountUp.test.tsx`: with `matchMedia('(prefers-reduced-motion: reduce)')` stubbed to match, `<CountUp value={5807} />` shows `5,807` on first render. An element with class `sr-only` (or `aria-label`) always carries the final value.

`Tabs.test.tsx`: three tabs; the active one has `aria-selected="true"` and `tabIndex=0`; ArrowRight on it calls `onChange` with the next id, ArrowLeft on the first wraps to the last.

- [ ] **Step 2: Run them and see them fail**

Run: `pnpm test src/ui`. Expected: FAIL.

- [ ] **Step 3: Implement**

Rows are `<li>` containing a `<button>` when `onSelect` is given, so they are focusable and announce their state. Style from the mockup's theme C `.rank` rules: hairline rows, mono rank and value, a 4px segmented bar (`repeating-linear-gradient`, 4px on, 2px off) in `--accent`, `--select` when active or pinned. `Panel` follows the mockup's theme C `.panel`, with corner brackets when `brackets` is set. `CountUp` animates with `requestAnimationFrame` from 0 once in view, using `useInView` and `useReducedMotion`.

- [ ] **Step 4: Run the tests and see them pass**

Run: `pnpm test src/ui && pnpm lint`. Expected: PASS, clean.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: panel, ranked list, counter and tabs components"
```

---

### Task 5: Line chart and year bars

**Files:**
- Create: `src/charts/colors.ts`, `src/charts/LineChart.tsx`, `src/charts/YearBars.tsx`, CSS modules
- Test: `src/charts/colors.test.ts`, `src/charts/LineChart.test.tsx`, `src/charts/YearBars.test.tsx`

**Interfaces:**
- Consumes: `YearCount` (Task 2), `useInView`, `useReducedMotion` (Task 4).
- Produces:

```ts
export function versionRamp(n: number): string[]   // n colors, dim blue -> near white, never amber
export function LineChart(p: {
  label: string
  x: number[]
  series: { key: string; label: string; values: number[] }[]
  height?: number                    // default 290
}): JSX.Element
export function YearBars(p: { label: string; data: YearCount[]; height?: number }): JSX.Element
```

- [ ] **Step 1: Write the failing tests**

```ts
// colors.test.ts
test('ramp goes from dim blue to near white', () => {
  expect(versionRamp(1)).toHaveLength(1)
  const r = versionRamp(8)
  expect(new Set(r).size).toBe(8)
  expect(r[0].toLowerCase()).toBe('#2f6aa8')
  expect(r.at(-1)!.toLowerCase()).toBe('#eaf6ff')
  expect(r.map(c => c.toLowerCase())).not.toContain('#ffb454')
})
```

`LineChart.test.tsx`, with `x = [2018, 2019, 2020]` and series `8.x: [10, 20, 30]`, `9.x: [0, 0, 5]`:

- the root is an `<svg role="img">` whose accessible name is `label`.
- there is one `path[data-series]` per series, and the text labels `8.x` and `9.x`.
- the `9.x` line starts at 2019, one point before its first non-zero value: its `d` attribute has 2 points, the `8.x` one has 3.
- a `table.sr-only` holds one row per year with the values (`30` and `5` in the 2020 row).
- hovering a line's hit area sets `data-active="true"` on that path.
- hovering the 2020 column shows a tooltip (`role="tooltip"`) containing `2020`, `8.x`, `30`, `9.x` and `5`.

`YearBars.test.tsx`, with `realDataset().joined` (Task 2):

- one `g[data-year]` per year (19).
- the readout shows the peak by default: `2008 · 655 joined · 1,735 by then`.
- hovering or focusing the 2012 bar changes it to `2012 · 469 joined · 3,927 by then` and sets `data-active="true"` on that bar.
- a `table.sr-only` lists every year with its count and cumulative total.

- [ ] **Step 2: Run them and see them fail**

Run: `pnpm test src/charts`. Expected: FAIL.

- [ ] **Step 3: Implement**

Follow the mockup's theme C `lineChart()` and `barChart()` for proportions: margins, hairline grid at four ticks, mono tick labels, y ticks as `100k`. Lines use `d3-shape` `line()` with `curveMonotoneX`, a glow filter and a gradient area to the baseline; the series label sits at the end of each line. Bars are stacks of 5px segments with 2px gaps, opacity rising toward the top; the active bar is `--select` with a leader line to the readout. Width follows the container (`ResizeObserver`). Bars are focusable (`tabIndex=0`). Lines draw in and bars rise when the chart enters the viewport, unless reduced motion. Colors come from `versionRamp(series.length)`; an active line turns `--select`. The tooltip is styled as a small panel and lists the year and each series' value.

- [ ] **Step 4: Run the tests and see them pass**

Run: `pnpm test src/charts && pnpm lint`. Expected: PASS, clean.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: line chart and year bars"
```

---

### Task 6: Globe geometry and land points

**Files:**
- Create: `src/globe/math.ts`, `scripts/build-land-dots.ts`, `src/globe/land-dots.json` (generated, committed), `src/globe/webgl.ts`
- Test: `src/globe/math.test.ts`, `src/globe/land-dots.test.ts`

**Interfaces:**
- Produces:

```ts
export type Vec3 = [number, number, number]
export const DEG: number                                            // Math.PI / 180
export function latLonToVec3(lat: number, lon: number, radius?: number): Vec3   // y up; lat 0, lon 0 -> +z; lon 90 -> +x
export function columnHeight(n: number, max: number): number        // 0.015 + 0.3 * sqrt(n / max)
export function arcPoints(a: { lat: number; lon: number }, b: { lat: number; lon: number }, segments?: number, lift?: number): Vec3[]  // defaults 96, 0.2
export function rotationFor(lat: number, lon: number): { yaw: number; pitch: number }   // radians, for the globe group
export function shortestAngle(from: number, to: number): number     // signed difference in (-PI, PI]
export function facing(yaw: number, pitch: number): { lat: number; lon: number }        // degrees at the screen center
export function hasWebGL(): boolean                                 // webgl.ts
```

- `land-dots.json`: a flat array `[lon, lat, lon, lat, …]`, one decimal each.

- [ ] **Step 1: Write the failing tests**

```ts
test('latLonToVec3 axes', () => {
  expect(latLonToVec3(0, 0)).toEqual([0, 0, 1])
  const n = latLonToVec3(90, 0); expect(n[1]).toBeCloseTo(1)
  const e = latLonToVec3(0, 90); expect(e[0]).toBeCloseTo(1); expect(e[2]).toBeCloseTo(0)
})
test('column height grows with the square root', () => {
  expect(columnHeight(1539, 1539)).toBeCloseTo(0.315)
  expect(columnHeight(1, 1539)).toBeCloseTo(0.015 + 0.3 * Math.sqrt(1 / 1539))
})
test('arc starts and ends on the surface and rises in between', () => {
  const ar = { lat: -34, lon: -64 }, cn = { lat: 35, lon: 105 }
  const p = arcPoints(ar, cn)
  const len = (v: Vec3) => Math.hypot(...v)
  expect(p).toHaveLength(97)
  expect(p[0]).toEqual(latLonToVec3(ar.lat, ar.lon).map(x => expect.closeTo(x, 5)))
  expect(len(p[96])).toBeCloseTo(1); expect(len(p[48])).toBeCloseTo(1.2)
  expect(p.every(v => len(v) >= 1 - 1e-9)).toBe(true)
})
test('rotationFor brings a country to the front, a little above center', () => {
  const r = rotationFor(38, -97)
  expect(r.yaw).toBeCloseTo(97 * DEG); expect(r.pitch).toBeCloseTo(12 * DEG)
  expect(rotationFor(-80, 0).pitch).toBeCloseTo(-50 * DEG)   // clamped
  expect(facing(r.yaw, r.pitch).lon).toBeCloseTo(-97)
})
test('shortestAngle takes the short way round', () => {
  expect(shortestAngle(170 * DEG, -170 * DEG)).toBeCloseTo(20 * DEG)
})
```

`land-dots.test.ts`: the array has an even length; between 3,000 and 8,000 points; every lon in [-180, 180] and lat in [-85, 85]; at least one point within 2° of (lat 47, lon 8) and of (lat -25, lon 134); none within 8° of (lat 0, lon -150).

- [ ] **Step 2: Run them and see them fail**

Run: `pnpm test src/globe`. Expected: FAIL.

- [ ] **Step 3: Implement**

- `rotationFor`: `yaw = -lon * DEG`, `pitch = clamp(lat - 26, -50, 50) * DEG`. The globe group is rotated by `pitch` about x after `yaw` about y; a positive pitch tips the north toward the camera.
- `arcPoints`: spherical interpolation between the two unit vectors, each point scaled by `1 + lift * sin(PI * t)`.
- `scripts/build-land-dots.ts`: load `world-atlas/land-110m.json`, convert with `topojson-client` `feature`, walk latitudes from -84 to 84 in steps of 1.45°, on each latitude place `round(360 / 1.45 * cos(lat))` evenly spaced longitudes, keep the points for which `d3-geo` `geoContains(land, [lon, lat])` is true, write the flat array.

Run: `pnpm build:land`. Expected: the script prints the number of points and writes the file.

- [ ] **Step 4: Run the tests and see them pass**

Run: `pnpm test src/globe && pnpm lint`. Expected: PASS, clean.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: globe geometry helpers and precomputed land points"
```

---

### Task 7: The globe scene

**Files:**
- Create: `src/globe/Globe.tsx`, `src/globe/scene/Earth.tsx`, `Atmosphere.tsx`, `Columns.tsx`, `Arc.tsx`, `Stars.tsx`, `Rig.tsx`, `src/globe/Hud.tsx`, CSS module
- Test: `src/globe/Hud.test.tsx`

**Interfaces:**
- Consumes: `math.ts`, `land-dots.json` (Task 6); `useStore`, `activeSelection` (Task 3); `CountryStat`, `Meta` (Task 2).
- Produces:

```ts
// Globe.tsx — default export, loaded lazily by GlobeStage (Task 9)
export interface GlobeProps {
  countries: CountryStat[]
  distance: Meta['distance']
  interactive: boolean        // false in ambient mode: no pointer, no selection, no arc, no HUD
  autoRotate: boolean         // false under reduced motion
  paused: boolean             // true when off-screen or tab hidden: stop rendering
}
export default function Globe(p: GlobeProps): JSX.Element
// Hud.tsx
export function Hud(p: { lat: number; lon: number; mapped: number; countries: number }): JSX.Element
export function formatCoord(v: number): string    // +022.8, −094.6
```

- [ ] **Step 1: Write the failing test**

```ts
test('coordinates are signed and zero-padded', () => {
  expect(formatCoord(22.84)).toBe('+022.8'); expect(formatCoord(-94.61)).toBe('−094.6'); expect(formatCoord(0)).toBe('+000.0')
})
test('the readout shows the facing coordinates and the coverage', () => {
  render(<Hud lat={22.8} lon={-94.6} mapped={5196} countries={106} />)
  expect(screen.getByText('LAT +022.8   LON −094.6')).toBeInTheDocument()
  expect(screen.getByText('5,196 SIGNALS · 106 REGIONS')).toBeInTheDocument()
})
```

Run: `pnpm test src/globe/Hud.test.tsx`. Expected: FAIL.

- [ ] **Step 2: Implement the scene**

Use the mockup's theme C globe as the reference for every proportion and color (`draw()` in the mockup, branches `t.globe==='dots'`, `t.hud`, `t.stars`). The scene, on a unit sphere:

- `Earth`: an opaque sphere, radius 0.995, dark blue (`#0A1B33` lit side to `#02050B`), which hides the far side. Land as one `THREE.Points` built from `land-dots.json`, color `rgb(124,200,255)`, size attenuated off, brighter toward the viewer (shader or per-frame opacity from the view angle). A faint graticule every 30° in `--accent` at about 9% opacity.
- `Atmosphere`: a back-side sphere at radius 1.24 with an additive fresnel shader in `--accent`, peak opacity about 0.34 at the limb.
- `Stars`: about 170 static points on a far sphere, opacity 0.15–0.7. They do not rotate with the globe.
- `Columns`: one line per country from the surface to `1 + columnHeight(contributors, max)`, fading from 15% to 95% opacity, with a small additive head point. A country is amber and thicker when it is the active selection, or when the active selection is its region. Each column has an invisible, thicker hit cylinder; when `interactive`, pointer over sets `setHover({kind:'country', code})`, pointer out clears it, click calls `togglePin(code)`.
- `Arc`: when `arc` is on in the store, a line along `arcPoints(from, to)` in `--select` that reveals itself over 1.9s, ring markers on the two countries, and the label `19,996 KM` (from `distance.km`) above the midpoint once complete.
- `Rig`: owns the globe group rotation. Initial facing: lon 12, lat 22. When `autoRotate` and nothing is selected, yaw advances about 3° per second. When a country is active, ease toward `rotationFor(lat, lon)`; when a region is active, do not move; when the arc is on and nothing is selected, ease toward the arc's midpoint, tilted 34° so the arc bows. Easing uses `shortestAngle`. Dragging rotates (pitch clamped to ±65°) and cancels the target. No zoom. The canvas has `touch-action: pan-y`.
- `Globe`: `<Canvas>` with `dpr={[1, 2]}`, a transparent background, `frameloop` set to `'never'` while `paused`. Camera distance such that the globe's diameter is about 78% of the canvas's shorter side.
- `Hud` and the selection label are DOM elements over the canvas, not 3D objects: four corner brackets around the globe, the readout top-left updated from `facing()` a few times per second, the coverage line bottom-right, and for the active country a leader line with its name in capitals and `<n> contributors` in amber, positioned from the column head's projected screen position.

- [ ] **Step 3: Run the tests**

Run: `pnpm test && pnpm lint`. Expected: PASS, clean.

- [ ] **Step 4: Check in a browser**

Mount `<Globe>` temporarily in the Geography chapter with `interactive autoRotate`, `paused={false}` and run `pnpm dev`. Expected, compared side by side with the mockup's theme C: dotted continents on a dark sphere, glow at the limb, columns with the United States tallest, stars, brackets and readout. Dragging rotates; a vertical swipe on a touch emulator scrolls the page. From the console, `useStore.getState().setHover({kind:'country', code:'IN'})` turns the globe to India with an amber column and label; `toggleArc()` traces the arc. Check the frame rate stays smooth in the browser's performance overlay.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: 3D globe scene with columns, arc and readout"
```

---

### Task 8: Geography chapter

**Files:**
- Create: `src/chapters/Geography.tsx`, CSS module
- Modify: `src/App.tsx`
- Test: `src/chapters/Geography.test.tsx`

**Interfaces:**
- Consumes: `useData` (Task 3), `orderCountries` (Task 2), `useStore`, `activeSelection` (Task 3), `RankedList`, `Panel`, `CountUp`, `Tabs` (Task 4).
- Produces: `Geography` component; an element with `data-globe-slot` inside its hero, which Task 9 uses to place the globe.

- [ ] **Step 1: Write the failing tests**

With `renderWithData()` (Task 3):

- the headline contains `5,807` and `106` and reads "core contributors across … countries"; the supporting line reads `5,196 of them give a country on their profile.`
- the ranking is named "Contributors by country"; its first row is `United States` `1,539`; 8 rows are visible; the expand button reads "Show all 106".
- choosing "Per million" in the order switch makes the first row `Belgium` `16.1`; a caption appears: "Countries with fewer than 10 contributors are listed last."
- hovering the India row sets `useStore.getState().hover` to `{ kind: 'country', code: 'IN' }`; clicking it sets `pinned` to `'IN'`.
- the distance panel shows `19,996 km` and `Argentina ↔ China`; its button "Trace the arc" has `aria-pressed="false"`; clicking it sets `arc` to true, `aria-pressed="true"` and the text "Hide the arc".
- the list named "Contributors by continent" starts with `Europe` `2,303`; hovering it sets `hover` to `{ kind: 'region', name: 'Europe' }`.

- [ ] **Step 2: Run them and see them fail**

Run: `pnpm test src/chapters/Geography.test.tsx`. Expected: FAIL.

- [ ] **Step 3: Implement**

Layout from the mockup's theme C hero: copy on the left (eyebrow, headline with `CountUp` numbers in `--accent`, supporting line, the distance panel with brackets), the globe slot in the center, the ranking panel on the right; the hero is `calc(100vh - 60px)` tall, at least 540px. The headline is an `<h1>` in the title font. The continent list sits below the hero in its own panel. Under 900px everything stacks: headline, globe slot (60vh), distance panel, ranking, continents. The ranking is `searchable`, with `activeKey` from `activeSelection` and `pinnedKey` from the store; per-million values are formatted with one decimal. The country names in the distance panel come from `meta.distance` codes looked up in `countries`.

- [ ] **Step 4: Run the tests and see them pass**

Run: `pnpm test && pnpm lint`. Expected: PASS, clean.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: geography chapter"
```

---

### Task 9: Globe stage — lazy loading, fallback, hero and ambient modes

**Files:**
- Create: `src/globe/stage.ts`, `src/globe/GlobeStage.tsx`, CSS module
- Modify: `src/App.tsx`, `src/chapters/Geography.tsx` (remove the temporary mount of Task 7)
- Test: `src/globe/stage.test.ts`, `src/globe/GlobeStage.test.tsx`

**Interfaces:**
- Consumes: `Globe` (Task 7, via `React.lazy`), `hasWebGL` (Task 6), `useReducedMotion` (Task 4), `useData`, `useStore`.
- Produces:

```ts
export function stageLayout(o: { width: number; reducedMotion: boolean }): 'fixed' | 'inline'   // inline under 900px or with reduced motion
export function ambientProgress(geographyBottom: number, viewportHeight: number): number
// 0 while geographyBottom >= viewportHeight, 1 when geographyBottom <= 0.35 * viewportHeight, linear between, clamped
export function GlobeStage(): JSX.Element | null
```

- [ ] **Step 1: Write the failing tests**

```ts
test('layout', () => {
  expect(stageLayout({ width: 1280, reducedMotion: false })).toBe('fixed')
  expect(stageLayout({ width: 899, reducedMotion: false })).toBe('inline')
  expect(stageLayout({ width: 1280, reducedMotion: true })).toBe('inline')
})
test('ambient progress follows the bottom of the geography chapter', () => {
  expect(ambientProgress(1200, 800)).toBe(0)
  expect(ambientProgress(800, 800)).toBe(0)
  expect(ambientProgress(540, 800)).toBeCloseTo(0.5)
  expect(ambientProgress(280, 800)).toBe(1)
  expect(ambientProgress(-500, 800)).toBe(1)
})
```

`GlobeStage.test.tsx` (mock `./webgl` and `./Globe`):

- when `hasWebGL()` is false, nothing with `data-globe` is rendered, and the Geography chapter rendered alongside still shows its ranking.
- when the lazy import of `./Globe` rejects, the stage renders nothing and no error reaches the page (an error boundary inside `GlobeStage` catches it).
- when it resolves, an element with `data-globe` appears.

- [ ] **Step 2: Run them and see them fail**

Run: `pnpm test src/globe/stage.test.ts src/globe/GlobeStage.test.tsx`. Expected: FAIL.

- [ ] **Step 3: Implement**

- `GlobeStage` renders after first paint: start the lazy import in an effect, keep the slot empty until it resolves (the globe fades in).
- **Fixed layout**: the canvas container is `position: fixed`, full viewport below the header, behind the content (`z-index` under the chapters; content containers get `pointer-events: none` over the hero's globe slot so the globe receives the pointer, as in the mockup's `.overlay`). On scroll, compute `p = ambientProgress(geographyRect.bottom, innerHeight)` and set CSS variables on the container: translate x from `0` to `38vw`, scale from `1` to `1.25`, opacity from `1` to `0.3`. Pass `interactive={p < 0.5}` to `Globe`. From Community on, panels use a more opaque background (`rgba(10,22,40,.86)`) through a class set on `<main>` when `p > 0`.
- **Inline layout**: the container is rendered into Geography's `data-globe-slot` with a portal and scrolls with it; `interactive` is always true.
- `autoRotate={!reducedMotion}`. `paused` is true when the tab is hidden (`visibilitychange`), and in inline layout when the slot is out of view (`IntersectionObserver`).

- [ ] **Step 4: Run the tests and see them pass**

Run: `pnpm test && pnpm lint && pnpm build`. Expected: PASS, clean; the build output lists a separate chunk containing three.js.

- [ ] **Step 5: Check in a browser**

Run `pnpm dev`. Expected: the text and layout appear before the globe; pointing at a ranking row turns the globe; clicking a column pins the country in the ranking; scrolling past Geography slides the globe to the right and dims it, and it stops reacting to the pointer; scrolling back restores it. At 400px wide the globe sits inline under the headline and a vertical swipe over it scrolls the page. With reduced motion emulated, the globe is inline and does not rotate by itself.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: globe stage with hero, ambient and inline modes"
```

---

### Task 10: Community chapter

**Files:**
- Create: `src/chapters/Community.tsx`, CSS module
- Modify: `src/App.tsx`
- Test: `src/chapters/Community.test.tsx`

**Interfaces:**
- Consumes: `useData`, `Panel`, `RankedList`, `YearBars`.
- Produces: `Community` component.

- [ ] **Step 1: Write the failing tests**

With `renderWithData()`:

- a panel titled "When contributors joined" contains the year bars and the caption "5,419 contributors with a Drupal.org account, by the year it was created."
- "Primary language" starts with `English` `380`; "Languages spoken" starts with `English` `3,837`.
- "Contribution types" starts with `Patches` `3,216` and shows 15 rows after expanding.
- "Industries" shows `Education` `252` first, has no expand button, and the caption "Top 20 of 2,173 industries. Free-text answers; spellings that differ only by letter case are merged."
- "DrupalCons attended" starts with `Portland 2013` `689`.

The industries count comes from `industriesTotal`.

- [ ] **Step 2: Run them and see them fail**

Run: `pnpm test src/chapters/Community.test.tsx`. Expected: FAIL.

- [ ] **Step 3: Implement**

The year bars panel spans the full width. Below it a two-column grid of panels (one column under 900px): Primary language, Languages spoken, Contribution types, Industries, DrupalCons attended. Section titles are `<h2>` for the chapter ("Community") and `<h3>` in panels. The contribution panel's caption: "A contributor can tick several types."

- [ ] **Step 4: Run the tests and see them pass**

Run: `pnpm test && pnpm lint`. Expected: PASS, clean.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: community chapter"
```

---

### Task 11: Projects chapter

**Files:**
- Create: `src/chapters/Projects.tsx`, CSS module
- Modify: `src/App.tsx`
- Test: `src/chapters/Projects.test.tsx`

**Interfaces:**
- Consumes: `useData`, `Panel`, `LineChart`, `RankedList` with `segments`, `Tabs`, `versionRamp`, `ProjectType`.
- Produces: `Projects` component.

- [ ] **Step 1: Write the failing tests**

With `renderWithData()`:

- a panel titled "Core usage by major version" contains an svg named for it with five series labels `5.x` … `9.x`, and the caption "Average weekly installations per year, 2012–2020." (years from the data).
- a tablist named "Contributed projects" has the tabs Modules, Themes, Distributions; Modules is selected.
- the Modules list shows 10 rows, the first `Chaos Tool Suite (ctools)` `742,549`, and "Show all 99".
- the first row's bar has three segments (6.x, 7.x, 8.x).
- selecting Themes shows `Bootstrap` `163,439` first; Distributions shows `Commerce Kickstart` `5,519` first.
- a legend lists each version of `projectVersions` once.

- [ ] **Step 2: Run them and see them fail**

Run: `pnpm test src/chapters/Projects.test.tsx`. Expected: FAIL.

- [ ] **Step 3: Implement**

Segment colors come from `versionRamp(projectVersions.length)`, indexed by the version's position in `projectVersions`, so a version has the same color in every tab and in the legend. The line chart uses `versionRamp(coreUsage.versions.length)`. Segment widths are proportional to the row's total, and the row's bar to the largest total of the tab. The tab panel has `role="tabpanel"` labelled by its tab.

- [ ] **Step 4: Run the tests and see them pass**

Run: `pnpm test && pnpm lint`. Expected: PASS, clean.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: projects chapter"
```

---

### Task 12: Sources chapter, documentation, final checks

**Files:**
- Create: `src/chapters/Sources.tsx`, CSS module
- Modify: `src/App.tsx`, `README.md`, `CLAUDE.md`, `index.html`
- Test: `src/chapters/Sources.test.tsx`

**Interfaces:**
- Consumes: `useData`, `Panel`.
- Produces: `Sources` component; the finished site.

- [ ] **Step 1: Write the failing test**

The chapter has three `<h3>` sections, "The project", "Data sources" and "Stack"; it contains links to `https://www.drupal.org/drupalorg/docs/apis/rest-and-other-apis` and `https://www.drupal.org/project/usage/drupal`; it contains no link (`<a>`) to `drupalcores.com` or `restcountries.eu`; it states the snapshot date as `1 May 2020`.

Run: `pnpm test src/chapters/Sources.test.tsx`. Expected: FAIL.

- [ ] **Step 2: Implement**

Text, rewritten from the old pages (`git show backup/cra-2020:src/pages/About.js`, `Sources.js`, `Stack.js`):

- **The project**: keep the origin story (a playground to learn Python, started from two questions: where do Drupal contributors live, and what is the greatest distance between two of them) and the follow-up questions. Add one paragraph: the site was redesigned in 2026 and still shows the snapshot of the date in `meta.snapshot`; a data refresh is the next step.
- **Data sources**: contributor list from drupalcores.com and country data from restcountries.eu, both named as plain text and described as no longer online; profiles from the Drupal.org API; core usage from the Drupal.org usage statistics page; projects from the Drupal.org API ordered by downloads, then aggregated by total usage; the Wikipedia link on extreme points of Earth.
- **Stack**: React and TypeScript, three.js with React Three Fiber for the globe, D3 scales and shapes for the charts, Vite.

- [ ] **Step 3: Rewrite the documentation**

`README.md`: what the site is, `pnpm install`, `pnpm dev`, `pnpm test`, `pnpm build` (output in `build/`), `pnpm build:land`, a pointer to `data/README.md` for the pipeline. `CLAUDE.md`: replace the Commands and Frontend sections for the new stack (Node 24 and pnpm; single test with `pnpm test <file> -t "<name>"`; the data layer as the only place that reads the JSON files; the store; the lazy globe chunk; `land-dots.json` is generated). Keep the Data pipeline section, and replace its "Adding a Drupal major version" subsection with: the app reads versions from the files; `aggregate_core_project.py` still takes the major from the first character. Remove the notes about the footer date and the hardcoded distance, now in `public/data/meta.json`.

`index.html`: add Open Graph title and description.

- [ ] **Step 4: Full verification**

Run: `pnpm test && pnpm lint && pnpm build`. Expected: all pass. Report the gzip sizes of the entry chunk and of the globe chunk.

Run: `pnpm preview` and check in a browser, at 1440px, 1024px and 390px wide:

- each chapter against the mockup's theme C (colors, type, panels, bars); titles are in Instrument Sans.
- no horizontal scrollbar at 390px; long labels wrap.
- the whole page with the keyboard only: header links, ranking rows, order switch, expand buttons, search, arc button, year bars, tabs; focus is always visible.
- with reduced motion emulated: no counting, no drawing-in, no auto-rotation.
- the network panel shows requests to the site's own origin only, plus `plausible.colorfield.dev`.
- the old URL `/users/languages` lands on Community.
- the console shows no errors or warnings.

Fix what fails before continuing.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: sources chapter, documentation for the new stack"
```

- [ ] **Step 6: Owner review**

Show the running site to the owner and collect their feedback by eye. The work is not done until they have seen it.
