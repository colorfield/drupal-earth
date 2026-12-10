"""What is fetched from each source, reduced to what the site uses."""

import asyncio
import re
from collections.abc import Awaitable, Callable, Iterable
from typing import Any

from .http import Api, Cache

DRUPAL_API = "https://www.drupal.org/api-d7"
CORE_NODE = 3060
PROJECT_TYPES = ("module", "theme", "distribution")
COUNTRIES = "https://raw.githubusercontent.com/mledoze/countries/master/dist/countries.json"
POPULATION = "https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL"

Progress = Callable[[str, int, int], None]


async def _fill(
    label: str,
    keys: Iterable[str],
    cache: Cache,
    fetch: Callable[[str], Awaitable[Any]],
    progress: Progress,
) -> None:
    """Fetches the keys the cache does not have yet."""
    missing = [key for key in keys if key not in cache]
    done = 0

    async def one(key: str) -> None:
        nonlocal done
        cache.put(key, await fetch(key))
        done += 1
        progress(label, done, len(missing))

    async with asyncio.TaskGroup() as group:
        for key in missing:
            group.create_task(one(key))


def _profile(user: dict[str, Any]) -> dict[str, Any]:
    """The public profile fields that are counted. Names, biography and links are not kept."""
    return {
        "uid": user["uid"],
        "created": user["created"],
        "country": next(iter(user["field_country"] or []), None),
        "primary_language": user["field_user_primary_language"],
        "languages": user["field_languages"] or [],
        "industries": user["field_industries_worked_in"] or [],
        "contributions": user["field_contributed"] or [],
        "events": user["field_events_attended"] or [],
    }


async def profiles(api: Api, names: list[str], cache: Cache, progress: Progress) -> dict[str, Any]:
    """Public profile of each name, or None when Drupal.org has no such account (any more)."""

    async def fetch(name: str) -> dict[str, Any] | None:
        found = (await api.json(f"{DRUPAL_API}/user.json", {"name": name}))["list"]
        return _profile(found[0]) if found else None

    await _fill("profiles", names, cache, fetch, progress)
    return {name: cache[name] for name in names}


async def projects(api: Api, kind: str, cache: Cache, progress: Progress) -> list[dict[str, Any]]:
    """Every published project of a type with its usage. The API can no longer sort by popularity."""
    query = {
        "type": f"project_{kind}",
        "field_project_type": "full",
        "status": 1,
        "sort": "nid",
        "direction": "ASC",
    }

    async def page(number: int) -> tuple[list[dict[str, Any]], int]:
        answer = await api.json(f"{DRUPAL_API}/node.json", query | {"page": number})
        last = re.search(r"[?&]page=(\d+)", answer["last"])
        rows = [{"title": node["title"], "usage": node.get("project_usage") or {}} for node in answer["list"]]
        return rows, int(last[1]) if last else 0

    first = f"{kind}:0"
    if first not in cache:
        rows, last = await page(0)
        cache.put(first, {"rows": rows, "last": last})
    keys = [f"{kind}:{number}" for number in range(1, cache[first]["last"] + 1)]

    async def fetch(key: str) -> dict[str, Any]:
        return {"rows": (await page(int(key.split(":")[1])))[0]}

    await _fill(f"{kind}s", keys, cache, fetch, progress)
    return [row for key in [first, *keys] for row in cache[key]["rows"]]


async def core_usage_now(api: Api) -> dict[str, int]:
    """Sites on each branch of core this week, including the old versions the usage page dropped."""
    node = (await api.json(f"{DRUPAL_API}/node.json", {"nid": CORE_NODE}))["list"][0]
    return {branch: int(count) for branch, count in node["project_usage"].items()}


async def countries(api: Api) -> dict[str, dict[str, Any]]:
    """Name, continent, position and population of every country, by two-letter code."""
    places, (_, figures) = await asyncio.gather(
        api.json(COUNTRIES),
        api.json(POPULATION, {"format": "json", "mrnev": 1, "per_page": 400}),
    )
    population = {row["countryiso3code"]: row["value"] for row in figures}
    return {
        place["cca2"]: {
            "name": place["name"]["common"],
            "population": population.get(place["cca3"]),
            "region": place["region"],
            "latitude": place["latlng"][0],
            "longitude": place["latlng"][1],
        }
        for place in places
    }
