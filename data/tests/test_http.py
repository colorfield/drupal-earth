import asyncio

import httpx
import pytest

from drupal_earth.http import Api, Cache


def api(handler, **options):
    return Api(transport=httpx.MockTransport(handler), pause=0, **options)


def run(coroutine):
    return asyncio.run(coroutine)


def test_retries_when_the_server_is_busy():
    answers = iter(
        [
            httpx.Response(503),
            httpx.Response(429, headers={"Retry-After": "0"}),
            httpx.Response(200, json=[1]),
        ]
    )

    async def go():
        async with api(lambda _: next(answers)) as client:
            return await client.json("https://example.test/")

    assert run(go()) == [1]


def test_gives_up_after_the_last_attempt():
    calls = []

    async def go():
        async with api(lambda request: calls.append(request) or httpx.Response(503), attempts=3) as client:
            await client.json("https://example.test/")

    with pytest.raises(httpx.HTTPStatusError):
        run(go())
    assert len(calls) == 3


def test_does_not_retry_a_request_that_is_wrong():
    calls = []

    async def go():
        async with api(lambda request: calls.append(request) or httpx.Response(404)) as client:
            await client.json("https://example.test/")

    with pytest.raises(httpx.HTTPStatusError):
        run(go())
    assert len(calls) == 1


def test_cache_survives_a_restart_and_an_interrupted_write(tmp_path):
    path = tmp_path / "people.jsonl"
    with Cache(path, max_age_days=7) as cache:
        cache.put("a", {"uid": "1"})
        cache.put("b", None)
    with path.open("a") as file:
        file.write('{"key": "c", "fetch')
    with Cache(path, max_age_days=7) as cache:
        assert "a" in cache and "b" in cache and "c" not in cache
        assert cache["a"] == {"uid": "1"}
        cache.put("d", 4)
    with Cache(path, max_age_days=7) as cache:
        assert cache["d"] == 4


def test_cache_forgets_what_is_too_old(tmp_path):
    path = tmp_path / "people.jsonl"
    path.write_text('{"key": "a", "fetched": "2020-01-01", "value": 1}\n')
    with Cache(path, max_age_days=7) as cache:
        assert "a" not in cache
