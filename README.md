# Drupal Earth

Drupal.org data on a 3D globe: where the contributors to Drupal core live, who they are, and which versions and projects sites run.

The site is a single page built with React, TypeScript and Vite. The globe is drawn with three.js (React Three Fiber) and the charts with D3 scales and shapes. The data is prepared by Python scripts and published as static JSON files in `public/data/`; there is no backend.

## Local development

Requires Node 24 (see `.nvmrc`) and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm dev          # development server on http://localhost:5173
pnpm test         # unit and component tests
pnpm lint
pnpm build        # type check, then production build in build/
pnpm preview      # serve the production build locally
```

`pnpm build:land` regenerates `src/globe/land-dots.json`, the points the globe draws for land. It only needs to run if the density of the points changes.

## Data

The Python pipeline that fetches and aggregates the data is documented in [data/README.md](./data/README.md). Its output is copied by hand to `public/data/`. `public/data/meta.json` is maintained by hand: it holds the date of the snapshot and the greatest distance between two contributors.

The published snapshot dates from May 2020. Two of its sources (drupalcores.com and restcountries.eu) are no longer online, so refreshing the data means replacing them first.
