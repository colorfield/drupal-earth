# Drupal Earth data

Fetches data about Drupal, aggregates it, and writes the files the site reads in `public/data/`.

Requires [uv](https://docs.astral.sh/uv/) and git. uv installs Python and the dependencies by itself.

```sh
cd data
uv run drupal-earth             # fetch what is missing, aggregate, write public/data/
uv run drupal-earth --help      # options
uv run pytest                   # tests
uv run ruff check .             # lint
```

A complete run takes about an hour, nearly all of it spent on the Drupal.org API, which is asked four things at a time at most. What is fetched is kept in `data/output/` (not versioned) and reused for 7 days (`--max-age`), so an interrupted run resumes where it stopped.

Nothing is written if a file would lose more than 20% of its content, which usually means that a source answered with incomplete data. Use `--force` when the drop is expected.

## Sources

| File | Source |
| --- | --- |
| `core_users.json` | The people credited in the commit messages of [Drupal core](https://git.drupalcode.org/project/drupal), then their public profile in the [Drupal.org API](https://www.drupal.org/drupalorg/docs/apis/rest-and-other-apis). Only the fields that are counted are kept. Names that match no account are not counted: many are former names of people who already are. |
| `projects_*.json` | Every published module, theme and distribution in the Drupal.org API, ordered by the number of sites that use it. The first 100 are published, from 10 sites up. |
| `core_project.json` | The usage page of Drupal core, see below. |
| `countries.json` | [mledoze/countries](https://github.com/mledoze/countries) for names and coordinates, the [World Bank](https://data.worldbank.org/indicator/SP.POP.TOTL) for populations, and `input/population.json` for the territories it does not cover (Réunion: Wikidata, 2023). |
| `meta.json` | The date of the oldest data in the snapshot, and the two countries of contributors whose centers are the farthest apart. |

## Core usage: one step by hand

The usage history of Drupal core is only published as a web page that refuses scripts. To refresh it, open <https://www.drupal.org/project/usage/drupal> in a browser and follow the comment at the top of `core_usage_table.js`, which produces `input/core_usage_table.json`.

That page no longer covers Drupal 5, 6 and 7. Their figures come from `input/core_usage_2012_2020.json`, computed from the same page when it still did, and from the API for the current week only. The years in between are unknown, and the site shows them as such.

## Archive

`archive/` holds former snapshots. The tests of the site run on `archive/2020-05-01/`.
