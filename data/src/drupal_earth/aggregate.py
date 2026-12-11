"""Turns what was fetched into the figures the site shows. Nothing here touches the network or the disk."""

import re
from collections import Counter
from datetime import UTC, datetime
from itertools import combinations
from math import asin, cos, radians, sin, sqrt
from typing import Any

EARTH_RADIUS_KM = 6371.0088
# Since Drupal 8 a project numbers its own releases ("6.3.x") and one release can run on several
# majors of Drupal, so usage from Drupal 8 on cannot be split further.
MODERN = "8.x+"


def _counts(values: list[str]) -> dict[str, int]:
    """Occurrences of each value, the most frequent first, then in alphabetical order."""
    return dict(sorted(Counter(values).items(), key=lambda item: (-item[1], item[0])))


def _is_past(event: str, year: int) -> bool:
    match = re.search(r"_(\d{4})$", event)
    return not match or int(match[1]) <= year


def aggregate_profiles(people: dict[str, dict[str, Any] | None], year: int) -> dict[str, Any]:
    """
    Counts per profile field. `totalUsers` is the number of accounts, each counted once even when it
    was credited under several names. Names without an account are left out: many are the former name
    of someone who is already counted, and nothing tells which.
    """
    accounts = list({person["uid"]: person for person in people.values() if person}.values())

    def each(field: str) -> list[str]:
        return [value for person in accounts for value in person[field]]

    return {
        "countries": _counts([person["country"] for person in accounts if person["country"]]),
        "primary_languages": _counts([p["primary_language"] for p in accounts if p["primary_language"]]),
        "languages": _counts(each("languages")),
        "years": _counts([str(datetime.fromtimestamp(int(p["created"]), UTC).year) for p in accounts]),
        "industries": _counts(each("industries")),
        "contributions": _counts(each("contributions")),
        "events": _counts([event for event in each("events") if _is_past(event, year)]),
        "totalUsers": len(accounts),
    }


def drupal_version(branch: str) -> str:
    """Version of Drupal that a project branch runs on: "7.x-3.x" is for 7.x, "6.3.x" for 8.x or later."""
    match = re.match(r"(\d+)\.(?:\d+\.)?x-", branch)
    return f"{match[1]}.x" if match and int(match[1]) < 8 else MODERN


def top_projects(projects: list[dict[str, Any]], size: int, at_least: int = 1) -> list[dict[str, Any]]:
    """The most installed projects, with their usage per version of Drupal."""
    rows = []
    for project in projects:
        versions: Counter[str] = Counter()
        for branch, sites in project["usage"].items():
            versions[drupal_version(branch)] += int(sites)
        if (total := versions.total()) >= at_least:
            split = {version: versions[version] for version in sorted(versions) if versions[version]}
            rows.append({"title": project["title"], **split, "total": total})
    return sorted(rows, key=lambda row: (-row["total"], row["title"]))[:size]


def core_usage(
    archive: list[dict[str, Any]], table: list[dict[str, Any]], now: dict[str, int]
) -> list[dict[str, Any]]:
    """
    Average weekly installations of core per year and major version.

    The archive ends in early 2020 and has every version. The table, read from the usage page, goes
    on from there but only from 8.x up. For older versions the API gives this week's figure, used for
    the last year; the years in between are unknown and left out of the rows.
    """
    by_year = {row["year"]: {k: v for k, v in row.items() if k != "year"} for row in archive}
    for row in table:
        by_year.setdefault(row["year"], {}).update({k: v for k, v in row.items() if k != "year"})

    def major(version: str) -> int:
        return int(version.split(".")[0])

    last = max(by_year)
    older: Counter[str] = Counter()
    for branch, sites in now.items():
        if major(branch) < 8:
            older[f"{major(branch)}.x"] += sites
    for version, sites in older.items():
        by_year[last].setdefault(version, sites)

    versions = sorted({version for row in by_year.values() for version in row}, key=major)
    out = []
    for year in sorted(by_year):
        known = by_year[year]
        # From 8.x up every year is covered: a version that is missing did not exist yet.
        filled = {v: known.get(v, 0) for v in versions if v in known or major(v) >= 8}
        out.append({"year": year, **filled})
    return out


def farthest_countries(countries: dict[str, dict[str, Any]]) -> dict[str, Any]:
    """The two countries whose centers are the farthest apart, along the surface of the Earth."""

    def distance(a: dict[str, Any], b: dict[str, Any]) -> float:
        lat_a, lat_b = radians(a["latitude"]), radians(b["latitude"])
        half_lat = (lat_b - lat_a) / 2
        half_lon = radians(b["longitude"] - a["longitude"]) / 2
        h = sin(half_lat) ** 2 + cos(lat_a) * cos(lat_b) * sin(half_lon) ** 2
        return 2 * EARTH_RADIUS_KM * asin(min(1.0, sqrt(h)))

    start, end = max(
        combinations(sorted(countries), 2), key=lambda p: distance(countries[p[0]], countries[p[1]])
    )
    return {"km": round(distance(countries[start], countries[end])), "from": start, "to": end}
