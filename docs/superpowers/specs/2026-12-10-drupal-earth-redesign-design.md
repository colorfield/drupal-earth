# Drupal Earth redesign — design

Date: 2026-12-10. Status: approved by the owner on 2026-12-10.

Visual reference: [`2026-12-10-drupal-earth-redesign-mockup.html`](2026-12-10-drupal-earth-redesign-mockup.html), the mockup approved by the owner (open it in a browser; it loads D3 and a world map from a CDN). It is a throwaway 2D sketch: it fixes the look and the interactions, not the code.

## Intent

Drupal Earth is a 2020 site that visualizes Drupal.org data: where core contributors live, who they are, and how Drupal core and contributed projects are used. The concept still holds; the site looks and feels dated, and its toolchain no longer builds on current Node.

The owner wants to give it a new life: a contemporary, dynamic presentation that leans slightly into science fiction, with better 3D and chart rendering, a new header and footer, and a more interactive, engaging experience. The original site used react-globe.gl and Nivo to delegate the rendering, not for visual coherence. This time coherence between the globe and the charts is the point.

## Goals

- Replace the app with a rewrite on a current toolchain. The owner approved a full rewrite rather than an upgrade in place.
- Apply the approved visual direction ("Hologramme" with Instrument Sans titles) to every part of the site.
- One scrolling page in four chapters, with the globe as a persistent stage.
- Globe, lists and charts respond to each other and share one visual language.
- Keep everything the current site shows, and make it all usable on mobile (today project charts are hidden on small screens).
- Replace the dead Google Analytics tag with Plausible.

## Non-goals

- Refreshing the data. That is a separate follow-up project (see the end). This version ships the files in `public/data/` as they are, presented as a May 2020 snapshot.
- Changing the Python pipeline in `data/`.
- Server-side rendering, internationalization, a CMS.
- Plotting anything on the globe other than countries (cities, DrupalCon locations).

## Anti-goals

The redesign fails, even if it works, when:

- It reads as generic neon cyberpunk or as decoration that hurts legibility. Sci-fi is a restrained accent.
- The globe hijacks page scrolling or makes the page sluggish.
- The 2020 data is presented as current or "live".
- The first screen stays blank while the 3D code loads.

## Constraints

- Static hosting on Apache; `public/.htaccess` stays (https and www redirects, fallback to `index.html`).
- The JSON files in `public/data/` keep their names and shapes, and the app fetches them at runtime. This is the contract with the pipeline: the follow-up project replaces the files and nothing else.
- No value from the data is hardcoded in components. Drupal versions, years, counts and dates come from the files. Fresh data will bring majors up to 12.x and years up to 2026.
- No third-party requests at runtime except Plausible: fonts and the world map are bundled.
- `master` is preserved as the local branch `backup/cra-2020`. The work happens on a new branch and replaces the app in place.

## Approaches

Three ways to build it were considered.

1. **Same libraries, current versions**: react-globe.gl and Nivo upgraded and themed. Fastest, but only part of the approved look is reachable: segmented bars, glow, and a globe driven by scroll position fight the libraries.
2. **Custom rendering** (chosen): the globe written with React Three Fiber, the charts drawn as SVG with D3 scales and shapes. More code to write and own, but it is the only way to get the approved look exactly and to link globe, lists and charts freely.
3. **Hybrid**: react-globe.gl for the globe, custom charts. The globe would stay the weak point although it is the centerpiece.

The owner picked 2, for coherence. Consequence: Nivo and react-globe.gl are removed, and charts are redrawn rather than restyled.

## The experience

### Page structure

One page, four chapters, each with an anchor: `#geography`, `#community`, `#projects`, `#sources`. Old URLs (`/users…`, `/projects…`, `/about…`) must land on the matching chapter.

**Header** (fixed, slim): brand on the left, the four chapters numbered `01`–`04` in monospace capitals, the current chapter highlighted as the page scrolls, a GitHub link. On small screens the chapters collapse into a menu. The old Twitter link is dropped (my call).

**Footer**: a monospace status line with snapshot date, coverage ("5,196 of 5,807 mapped"), sources and code link.

### 01 Geography

The first screen, as in the mockup:

- Headline with the two key numbers (5,807 contributors, 106 countries), counting up on first view. The supporting line states the coverage (5,196 of them give a country on their profile), so the two numbers are not read as one.
- The globe, centered.
- A country ranking: top 8 visible, expandable to all 106 with a search field. The ranking can be ordered by number of contributors or by contributors per million inhabitants (the current site shows this ratio in a table). Pointing at or focusing a row highlights the country on the globe and turns the globe toward it; clicking pins the selection. Clicking a country on the globe selects it in the ranking.
- The distance fact (19,996 km, Argentina ↔ China) with a button that traces the arc and turns the globe to show it.
- Contributors by continent, as a ranked bar list (replaces the pie). Pointing at a continent highlights its countries' columns on the globe (my call).

### 02 Community

- When contributors joined: bars by account-creation year. Pointing at a year shows that year and the cumulative total up to it.
- Languages: primary language, and all spoken languages, as ranked bar lists.
- Contribution types (15) as a ranked bar list.
- Industries: the top 20 only, not expandable, because the field is free text with 2,515 distinct values, most of them used once. Values that differ only by letter case or surrounding spaces are merged ("Education" and "education"), shown under their most frequent spelling, and the caption says so (my call).
- DrupalCons attended: a ranked bar list from the `events` data, which the current site never shows (my addition; cheap, and it is new content). Display names are derived from the keys (`portland_2013` → "Portland 2013"), with a small override map for irregular keys.

Ranked bar lists replace every pie and table of the current site. Each shows its top entries and expands to the full list, industries excepted.

### 03 Projects

- Core usage by major version: one line per major, average installations per year. With the shipped files this chart covers 5.x to 9.x from 2012 to 2020; the mockup drew 2014–2024 figures read from Drupal.org during the design, which arrive with the data refresh.
- Contributed projects: Modules, Themes, Distributions as three tabs. Horizontal bars, one row per project, split by Drupal version, top 10 visible and expandable to the full list.

### 04 Sources

The text of the current About, Sources and Stack pages, brought up to date: the story of the project, where the data comes from (noting that drupalcores.com and restcountries.eu no longer exist), and the new stack. The roadmap list is rewritten around the data refresh.

### The globe as a stage (my call, not shown in the mockup)

The globe has two modes:

- **Hero**, during Geography: centered, interactive, full brightness.
- **Ambient**, from Community on: the same canvas stays fixed behind the content, the globe moves to one side, partly off-screen, dims, and stops reacting to the pointer. Content panels become more opaque so charts stay legible.

The change follows the scroll position as Geography leaves the screen. In ambient mode the globe shows no selection and ignores the shared state: nothing after Geography is per-country, so the links between globe and content all live in Geography. On small screens, and when the visitor prefers reduced motion, there is no ambient mode: the globe sits inline in Geography and scrolls away with it.

## Visual system

Taken from the approved mockup.

| Role | Value |
|---|---|
| Background | `#04070E`, with a faint `#0A1628` glow at the top |
| Panel | `rgba(10,22,40,.62)`, 1px border `rgba(79,180,255,.24)`, background blur, corner brackets on key panels |
| Text | `#DCEBFA` |
| Secondary text | `#6F8AA6` |
| Accent (data, links, active states) | `#4FB4FF` |
| Selection and highlight | `#FFB454` |
| Globe dots | `rgb(124,200,255)` |

Amber means "selected or highlighted" everywhere: the selected country, the arc, the highlighted bar or series. It is never an ordinary series color. Series use a blue ramp, older versions dimmer and newer ones brighter. (The mockup drew the newest version in amber; this rule replaces that.)

Typography:

- **Titles** (the headline and every section and chart title): Instrument Sans, weight 500, tight tracking. This is the owner's explicit choice.
- **Interface and running text**: Chakra Petch.
- **Data, labels, eyebrows, navigation**: JetBrains Mono, capitals with wide tracking for labels.

Motion: numbers count up, charts draw in when they scroll into view, the arc traces itself, the camera eases. All of it is off when the visitor prefers reduced motion.

## The globe

- Land drawn as a matrix of points, brighter toward the viewer; an opaque dark sphere hides the far side.
- A soft atmosphere glow around the limb, a faint graticule, a sparse starfield.
- One column per country, rising from the surface, height growing with the square root of the count, with a glowing head.
- The selected country turns amber and gets a label with a leader line: name and count.
- The distance arc rises above the surface between the two countries and traces itself.
- Corner brackets around the globe and a monospace readout of the latitude and longitude facing the viewer.
- Slow automatic rotation; dragging rotates. Zoom is disabled. On touch screens a vertical swipe scrolls the page.
- Rendering pauses when the globe is off-screen or the tab is hidden.
- Without WebGL the globe is omitted and the rest of the page works unchanged.

## Charts

Drawn as SVG by our own components, sharing the tokens above.

- Lines: glowing stroke, a gradient fill fading to the baseline, the series name at the end of the line.
- Bars by year: segmented, LED-like, the highlighted bar in amber with a leader annotation.
- Ranked bar lists: the pattern of the country ranking in the mockup (rank, label, value, thin segmented bar).
- Axes: hairline grid, monospace ticks.
- Tooltips look like the panels. Pointing at a series or row highlights it in amber.
- Every chart has a text equivalent for screen readers.

## Data

Fetched at runtime from `public/data/`: `core_users.json`, `countries.json`, `core_project.json`, `projects_module.json`, `projects_theme.json`, `projects_distribution.json`.

- A new `public/data/meta.json` carries what is hardcoded in the UI today: the snapshot date (1 May 2020) and the distance fact (kilometres and the two country codes). The follow-up pipeline will write it.
- Three different totals exist and must be labeled correctly: 5,807 contributors listed; 5,419 with a resolved account (the base of the year chart); 5,196 with a country (the base of the globe and rankings).
- `countries.json` holds long official names ("United States of America"): the app maps them to short display names.
- Flags are dropped: their URLs point to a dead host.
- Project usage values are strings in the files and must be read as numbers.
- `public/data-20191229/`, an old snapshot the app never reads, moves out of `public/` to `data/archive/` so it is no longer deployed (my call).

## Technology

- Node 24 (`.nvmrc`), pnpm, Vite, React 19, TypeScript in strict mode.
- three.js through React Three Fiber for the globe; d3-scale, d3-shape and d3-geo for charts and geography; no chart library.
- A small shared store (Zustand) for what the globe, lists and charts have in common: selected country or continent, current chapter, arc on or off.
- Plain CSS with custom properties for the tokens, scoped per component.
- Fonts self-hosted. World land shapes bundled from the `world-atlas` package.
- The 3D code is loaded after the first paint, so text and layout appear immediately.
- ESLint and Prettier; Vitest for the data layer and the geometry helpers.
- The build output stays in `build/` (as with Create React App), so an existing deployment habit keeps working (my call).
- Removed: Create React App, yarn, Bulma, Nivo, react-globe.gl, react-router, styled-components, the service worker, the compiled `src/index.css`, `REACT-README.md`.
- `README.md` and `CLAUDE.md` are rewritten for the new stack.

## Analytics

The Google Analytics tag is removed. The Plausible snippet supplied by the owner goes into the page head, in production builds only:

```html
<!-- Privacy-friendly analytics by Plausible -->
<script async src="https://plausible.colorfield.dev/js/pa-x5mPhbSPHpkfcYdrTiS-a.js"></script>
<script>
  window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};
  plausible.init()
</script>
```

Page views only. No custom events in this version.

## Quality bar

- Keyboard: every interaction of the ranking, tabs, expanders and the arc button works without a pointer, with visible focus.
- Text contrast meets WCAG AA on the dark background.
- Usable from 360px wide.
- The globe holds a smooth frame rate on a recent laptop; pixel ratio is capped.
- Done means: `pnpm build` and the tests pass, the built site is checked in a browser against the mockup on desktop and mobile widths, and the owner has reviewed it by eye.

## Left to the builder

- File and component layout.
- How the globe is implemented inside React Three Fiber (points or instancing, shaders, whether glow uses post-processing), within the look and the performance bar above.
- How land points are produced (at runtime or precomputed at build time).
- How old URLs are redirected (in the app or in `.htaccess`).
- Exact breakpoints, spacing, animation timings.
- The exact blue ramp for series.
- How many entries each ranked list shows before expanding.
- The brand mark in the header: reuse the existing Drupal Earth logo if it fits the look, otherwise the bracket mark of the mockup.

## Follow-up project: data refresh

Not part of this work; recorded here because this design must not block it.

- The Drupal.org JSON API still serves contributor profiles and current usage for core and projects.
- The weekly core usage history is only an HTML table behind an anti-bot challenge; it is readable through a real browser (checked on 2026-12-10), but it no longer has columns for Drupal 5, 6 and 7.
- The list of core contributors (drupalcores.com) and the country data (restcountries.eu) need new sources.
