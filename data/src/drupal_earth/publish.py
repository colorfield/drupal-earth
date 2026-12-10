"""Writes the files the site reads, after checking that they did not shrink by accident."""

import json
from pathlib import Path
from typing import Any

# A file may lose up to this share of its content between two snapshots.
TOLERATED_LOSS = 0.2


class Shrunk(Exception):
    """A new file holds much less than the published one: the fetch was probably incomplete."""


def _size(content: Any) -> int:
    if isinstance(content, dict) and "totalUsers" in content:
        return content["totalUsers"]
    return len(content)


def publish(directory: Path, files: dict[str, Any], *, force: bool = False) -> None:
    for name, content in files.items():
        path = directory / name
        if force or not path.exists():
            continue
        before, after = _size(json.loads(path.read_text("utf-8"))), _size(content)
        if after < before * (1 - TOLERATED_LOSS):
            raise Shrunk(
                f"{name} would go from {before} to {after} entries. Use --force if this is expected."
            )
    directory.mkdir(parents=True, exist_ok=True)
    for name, content in files.items():
        # One entry per line, so that a refresh reads well in a diff.
        text = json.dumps(content, ensure_ascii=False, indent=1) + "\n"
        (directory / name).write_text(text, "utf-8")
