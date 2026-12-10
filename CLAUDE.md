# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Drupal Earth visualizes Drupal.org data (core contributors, project usage). It has two halves that only meet through static JSON files: a Python pipeline (`data/`) and a Create React App frontend (`src/`). There is no backend.

## Commands

Yarn v1 project (`yarn.lock`). `react-scripts` 3.3 uses webpack 4, so on Node 17+ `start` and `build` crash with `ERR_OSSL_EVP_UNSUPPORTED` unless the legacy OpenSSL provider is enabled:

```sh
yarn install --frozen-lockfile
NODE_OPTIONS=--openssl-legacy-provider yarn start   # http://localhost:3000
NODE_OPTIONS=--openssl-legacy-provider yarn build
CI=true yarn test                                   # single run; without CI=true it watches
CI=true yarn test src/App.test.js -t "test name"    # single file / single test
```

Linting is CRA's built-in ESLint (`react-app` config), reported by `start` and `build`; there is no separate lint script.

The only test, `src/App.test.js`, is the unmodified CRA template and fails: it renders `<App />` without a router (the `BrowserRouter` lives in `src/index.js`) and looks for "learn react". Tests that render `App` or a page need a router wrapper.

## Data pipeline

`data/fetch/*.py` → `data/output/raw/` → `data/aggregate/*.py` → `data/output/aggregate/` → **manual copy** → `public/data/`, which the frontend fetches at runtime.

`data/README.md` lists the command for each dataset. What it doesn't say:

- Paths are relative to the working directory: run each script from its own directory (`data/fetch` or `data/aggregate`).
- Python dependencies are `requests` and `lxml`.
- `data/output/` is gitignored, and the aggregate scripts don't create `data/output/aggregate/`; create it first.
- `fetch/geocode_countries.py` reads the aggregated `core_users.json`, so it runs after `aggregate_core_users.py`.
- Two upstream sources are gone (checked December 2026): `drupalcores.com`, which supplies the contributor list for `get_core_users.py`, and `restcountries.eu`, used by `geocode_countries.py`. Users and countries can't be refreshed without replacing them. The `flag` URLs in `countries.json` also point to `restcountries.eu`, so flags are broken in the UI.

`public/data-20191229/` is an archived snapshot that the app doesn't read.

### Adding a Drupal major version

Versions are keyed as `"8.x"`, `"9.x"`, etc. Two places need changing:

- `keys` in `src/components/NivoBar.js` is a hardcoded list ending at `9.x`; other versions are silently not drawn.
- `aggregate_core_project.py` takes the major version from the first character of the column name, so 10.x and 11.x would both be counted as `1.x`.

When publishing new data, also update the values hardcoded in the UI: the "Last update" date in `src/layout/Footer.js` and the greatest distance between contributors in `src/pages/Home.js`.

## Frontend

`src/pages/UsersPages.js` and `src/pages/ProjectsPages.js` are section shells: `src/layout/Router.js` sends every sub-route to the shell, which picks the component to show with a `switch` on `location.pathname`. A new sub-page needs a route, a `case` and a tab link.

Data loading:

- Pages fetch JSON themselves with `useEffect`; there is no shared store. `Home` and `UsersPages` each fetch `core_users.json` and `countries.json` and join them by country code in near-identical code, so change both together.
- `.then(setLoaded(true))` calls the setter immediately, so `loaded` is true before the data arrives. Components first render with the initial `[]` and must tolerate missing fields (`usersData.countries` is `undefined`).
- Fetch URLs are relative to the route depth (`../data/…`, `../../data/…`).

Charts go through the `Nivo*` wrappers. Nivo's responsive charts fill their parent, so each needs a container with an explicit height: `.nivo-container` or `.nivo-container-height-{50,100,150}` in `src/App.css`.

Styling is Bulma classes. `src/index.css` is mostly a compiled Bulma 0.7.5 build with a custom `purple` color, generated from `src/index.scss`. Nothing imports the SCSS and no script compiles it, so editing it has no effect by itself. `App.js` also loads stock Bulma 0.8 after it; put custom styles in `src/App.css`.
