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

The Python pipeline in `data/` fetches the data, aggregates it and writes `public/data/`. It needs [uv](https://docs.astral.sh/uv/):

```sh
cd data
uv run drupal-earth
```

The sources, and the one step that has to be done in a browser, are documented in [data/README.md](./data/README.md).
