"""Command line: `drupal-earth` fetches what is missing, aggregates it and writes `public/data/`."""

import argparse
import asyncio
import json
import sys
from datetime import date
from pathlib import Path
from typing import Any

from . import credits, sources
from .aggregate import aggregate_profiles, core_usage, farthest_countries, top_projects
from .http import Api, Cache
from .publish import Shrunk, publish

DATA = Path(__file__).resolve().parents[2]
RAW = DATA / "output"
INPUT = DATA / "input"
PUBLIC = DATA.parent / "public" / "data"
PROJECTS_SHOWN = 100
FEWEST_SITES = 10


def _read(name: str) -> Any:
    return json.loads((INPUT / name).read_text("utf-8"))


def _progress(label: str, done: int, total: int) -> None:
    if done == total or done % 100 == 0:
        print(f"  {label}: {done}/{total}", file=sys.stderr, flush=True)


def _places(codes: dict[str, int], known: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """Geographic data of the countries contributors give. The World Bank leaves a few populations out."""
    missing_population = _read("population.json")
    places = {}
    for code in codes:
        if code not in known:
            print(f"  warning: no geographic data for country {code}", file=sys.stderr)
            continue
        population = known[code]["population"] or missing_population.get(code, 0)
        if not population:
            print(f"  warning: no population for country {code}", file=sys.stderr)
        places[code] = known[code] | {"population": population}
    return places


async def refresh(*, max_age: int, concurrency: int) -> dict[str, Any]:
    """Fetches what the cache does not have and returns the content of each published file."""
    print("Reading the credits in Drupal core's history", file=sys.stderr)
    credits.update_repository(RAW / "core.git")
    names = credits.contributors(credits.commit_messages(RAW / "core.git"))
    print(f"  {len(names)} names", file=sys.stderr)

    dates: list[date] = []
    files: dict[str, Any] = {}
    async with Api(concurrency=concurrency) as api:
        for kind in sources.PROJECT_TYPES:
            with Cache(RAW / f"{kind}s.jsonl", max_age) as cache:
                rows = await sources.projects(api, kind, cache, _progress)
                dates += cache.dates
            files[f"projects_{kind}.json"] = top_projects(rows, PROJECTS_SHOWN, FEWEST_SITES)
        with Cache(RAW / "profiles.jsonl", max_age) as cache:
            people = await sources.profiles(api, names, cache, _progress)
            dates += cache.dates
        unknown = sum(person is None for person in people.values())
        print(f"  {unknown} names match no account and are not counted", file=sys.stderr)
        now = await sources.core_usage_now(api)
        places = await sources.countries(api)

    # The snapshot is as old as its oldest part.
    snapshot = min(dates)
    users = aggregate_profiles(people, snapshot.year)
    files["core_users.json"] = users
    files["countries.json"] = _places(users["countries"], places)
    files["core_project.json"] = core_usage(
        _read("core_usage_2012_2020.json"), _read("core_usage_table.json"), now
    )
    files["meta.json"] = {
        "snapshot": snapshot.isoformat(),
        "distance": farthest_countries(files["countries.json"]),
    }
    return files


def main() -> None:
    parser = argparse.ArgumentParser(prog="drupal-earth", description=__doc__)
    parser.add_argument(
        "--max-age", type=int, default=7, metavar="DAYS", help="reuse what was fetched since (7)"
    )
    parser.add_argument("--concurrency", type=int, default=4, help="requests at a time (4)")
    parser.add_argument("--output", type=Path, default=PUBLIC, help="where to write (public/data)")
    parser.add_argument("--force", action="store_true", help="publish even if a file shrinks a lot")
    options = parser.parse_args()
    files = asyncio.run(refresh(max_age=options.max_age, concurrency=options.concurrency))
    try:
        publish(options.output, files, force=options.force)
    except Shrunk as error:
        sys.exit(f"Nothing published: {error}")
    print(f"Published {len(files)} files in {options.output}")
