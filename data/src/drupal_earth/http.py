"""A polite JSON client and a cache on disk, so an interrupted fetch picks up where it stopped."""

import asyncio
import json
from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from typing import Any, Self

import httpx

BUSY = {429, 500, 502, 503, 504}


class Api:
    """Fetches JSON with a few requests at a time, and waits longer after each refusal."""

    def __init__(
        self,
        *,
        concurrency: int = 4,
        attempts: int = 6,
        pause: float = 2.0,
        transport: httpx.AsyncBaseTransport | None = None,
    ):
        self._client = httpx.AsyncClient(timeout=60, follow_redirects=True, transport=transport)
        self._slots = asyncio.Semaphore(concurrency)
        self._attempts = attempts
        self._pause = pause

    async def __aenter__(self) -> Self:
        return self

    async def __aexit__(self, *_: object) -> None:
        await self._client.aclose()

    async def json(self, url: str, params: dict[str, Any] | None = None) -> Any:
        async with self._slots:
            for attempt in range(1, self._attempts + 1):
                wait = self._pause * 2 ** (attempt - 1)
                try:
                    response = await self._client.get(url, params=params)
                    if response.status_code not in BUSY or attempt == self._attempts:
                        return response.raise_for_status().json()
                    if (asked := response.headers.get("Retry-After", "")).isdigit():
                        wait = int(asked)
                except httpx.TransportError:
                    if attempt == self._attempts:
                        raise
                await asyncio.sleep(wait)


class Cache:
    """Values by key in a JSON Lines file, appended as they arrive. The last line of a key wins."""

    def __init__(self, path: Path, max_age_days: int):
        self._values: dict[str, Any] = {}
        self.dates: list[date] = []
        oldest = datetime.now(UTC).date() - timedelta(days=max_age_days)
        path.parent.mkdir(parents=True, exist_ok=True)
        lines = path.read_text("utf-8").splitlines() if path.exists() else []
        kept = []
        for line in lines:
            try:
                entry = json.loads(line)
            except json.JSONDecodeError:
                continue  # A line cut by an interruption.
            fetched = date.fromisoformat(entry["fetched"])
            if fetched >= oldest:
                self._values[entry["key"]] = entry["value"]
                self.dates.append(fetched)
                kept.append(line)
        if len(kept) != len(lines):
            path.write_text("".join(f"{line}\n" for line in kept), "utf-8")
        self._file = path.open("a", encoding="utf-8")

    def __enter__(self) -> Self:
        return self

    def __exit__(self, *_: object) -> None:
        self._file.close()

    def __contains__(self, key: str) -> bool:
        return key in self._values

    def __getitem__(self, key: str) -> Any:
        return self._values[key]

    def put(self, key: str, value: Any) -> None:
        today = datetime.now(UTC).date()
        entry = {"key": key, "fetched": today.isoformat(), "value": value}
        self._file.write(json.dumps(entry, ensure_ascii=False) + "\n")
        self._file.flush()
        self._values[key] = value
        self.dates.append(today)
