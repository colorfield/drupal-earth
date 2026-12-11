import pytest

from drupal_earth.aggregate import (
    aggregate_profiles,
    core_usage,
    drupal_version,
    farthest_countries,
    top_projects,
)


def profile(uid, **fields):
    return (
        {"uid": uid, "created": "1262304000", "country": None, "primary_language": None}
        | {
            "languages": [],
            "industries": [],
            "contributions": [],
            "events": [],
        }
        | fields
    )


def test_counts_each_profile_field():
    people = {
        "a": profile("1", country="FR", languages=["French", "English"], events=["paris_2009"]),
        "b": profile("2", country="FR", primary_language="French", contributions=["patches"]),
        "gone": None,
    }
    out = aggregate_profiles(people, 2026)
    assert out["countries"] == {"FR": 2}
    assert out["languages"] == {"French": 1, "English": 1}
    assert out["primary_languages"] == {"French": 1}
    assert out["contributions"] == {"patches": 1}
    assert out["events"] == {"paris_2009": 1}
    assert out["years"] == {"2010": 2}
    # "gone" may well be the former name of "a" or "b".
    assert out["totalUsers"] == 2


def test_an_account_credited_under_two_names_counts_once():
    same = profile("7", country="BE")
    out = aggregate_profiles({"old name": same, "new name": same}, 2026)
    assert out["countries"] == {"BE": 1}
    assert out["totalUsers"] == 1


def test_the_year_is_read_in_utc():
    # 2009-12-31 23:30 UTC is already 2010 in Brussels.
    assert aggregate_profiles({"a": profile("1", created="1262302200")}, 2026)["years"] == {"2009": 1}


def test_events_still_to_come_are_left_out():
    people = {"a": profile("1", events=["orlando_2027", "chicago_2026", "oscms"])}
    assert aggregate_profiles(people, 2026)["events"] == {"chicago_2026": 1, "oscms": 1}


def test_larger_counts_come_first():
    people = {
        "a": profile("1", country="BE"),
        "b": profile("2", country="FR"),
        "c": profile("3", country="FR"),
    }
    assert list(aggregate_profiles(people, 2026)["countries"]) == ["FR", "BE"]


@pytest.mark.parametrize(
    ("branch", "version"),
    [
        ("5.x-1.x", "5.x"),
        ("7.x-4.x", "7.x"),
        ("8.x-1.x", "8.x+"),
        ("6.3.x", "8.x+"),  # semantic versioning: the project's own major, on Drupal 8 or later
        ("6.x", "8.x+"),
        ("4.7.x-1.x", "4.x"),
    ],
)
def test_drupal_version_of_a_project_branch(branch, version):
    assert drupal_version(branch) == version


def test_projects_are_ranked_by_total_usage():
    projects = [
        {"title": "Small", "usage": {"1.0.x": 5}},
        {"title": "Webform", "usage": {"7.x-4.x": 60, "6.3.x": "182", "8.x-5.x": 11}},
        {"title": "Unused", "usage": {}},
    ]
    assert top_projects(projects, 100) == [
        {"title": "Webform", "7.x": 60, "8.x+": 193, "total": 253},
        {"title": "Small", "8.x+": 5, "total": 5},
    ]
    assert len(top_projects(projects, 1)) == 1


def test_a_project_that_hardly_anyone_uses_is_not_ranked():
    projects = [{"title": "A", "usage": {"1.0.x": 10}}, {"title": "B", "usage": {"1.0.x": 9}}]
    assert [row["title"] for row in top_projects(projects, 100, at_least=10)] == ["A"]


def test_core_usage_joins_the_archive_and_the_current_table():
    archive = [
        {"year": "2019", "7.x": 774550, "8.x": 300670, "9.x": 0},
        {"year": "2020", "7.x": 707012, "8.x": 339542, "9.x": 13553},
    ]
    table = [
        {"year": "2020", "8.x": 327782, "9.x": 37562, "10.x": 0},
        {"year": "2021", "8.x": 272110, "9.x": 118669, "10.x": 526},
        {"year": "2022", "8.x": 147787, "9.x": 256588, "10.x": 8429},
    ]
    now = {"7.x": 153053, "11.4.x": 9, "10.6.x": 8}
    assert core_usage(archive, table, now) == [
        {"year": "2019", "7.x": 774550, "8.x": 300670, "9.x": 0, "10.x": 0},
        {"year": "2020", "7.x": 707012, "8.x": 327782, "9.x": 37562, "10.x": 0},
        # Nobody publishes 7.x for this year: left out, not zero.
        {"year": "2021", "8.x": 272110, "9.x": 118669, "10.x": 526},
        {"year": "2022", "7.x": 153053, "8.x": 147787, "9.x": 256588, "10.x": 8429},
    ]


def test_farthest_countries():
    countries = {
        "ES": {"latitude": 40, "longitude": -4},
        "NZ": {"latitude": -41, "longitude": 174},
        "FR": {"latitude": 46, "longitude": 2},
    }
    out = farthest_countries(countries)
    assert {out["from"], out["to"]} == {"ES", "NZ"}
    assert out["km"] == pytest.approx(19850, abs=60)
