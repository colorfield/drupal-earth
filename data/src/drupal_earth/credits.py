"""Who contributed to Drupal core, read from the commit messages of its git repository."""

import re
import subprocess
from collections import Counter
from collections.abc import Iterable
from pathlib import Path

REPOSITORY = "https://git.drupalcode.org/project/drupal.git"

# Since 2025: one "By: name" line per person, under the subject.
TRAILER = re.compile(r"^By: *@?(\S.*?)\s*$", re.M)
# Before: "Issue #123 by name, name: What changed", with variations over twenty years. The credit
# comes right after the issue number (or the security advisory), never later in the sentence.
SUBJECT = re.compile(
    r"""^\W*(?:(?:Patch|Issue|Bug|Task|Feature|Fix|Refs)\w*\s+)?
        (?:
            \#\s*\d+(?:\s*,\s*\#?\d+)*\s*,?\s*(?:follow[\s-]?up\s+)?by\s+(?P<names>[^:\n]+?)\s*(?::|\.\s)
          | by\s+(?P<patch>[^:\n]+?)\s*:
          | SA-CORE-[\d-]+\s+by\s+(?P<advisory>[^:\n]+?)\s*(?::|\.?$)
        )""",
    re.I | re.X | re.M,
)
SEPARATOR = re.compile(r"\s*[,|&/]\s*(?:and\s+)?|\s+and\s+", re.I)
# What some messages add after a name: "dww (with some modifications)", "Damien Tournoud et al".
ASIDE = re.compile(r"\s*\(.*$|(?:^|\s+)et\s+al{1,2}\b.*$|;.*$", re.I)
# "tested by catch", "follow-up by sun": the name is what comes last.
ROLE = re.compile(r"^.*\bby\s+", re.I)
CROWD = re.compile(r"\b(?:people|contributors|testers|team|many|several)\b", re.I)
NOBODY = {"", "me", "myself", "others", "many others", "anonymous"}
# Longer than this it is a sentence that followed the names after a comma.
MOST_WORDS = 4


def credited(message: str) -> list[str]:
    """Names credited by one commit message, in order."""
    if names := TRAILER.findall(message):
        return names
    match = SUBJECT.match(message.strip())
    if not match:
        return []
    names = (
        ROLE.sub("", ASIDE.sub("", name)).strip(" .@")
        for name in SEPARATOR.split(match["names"] or match["patch"] or match["advisory"])
    )
    return [
        name
        for name in names
        if name.lower() not in NOBODY
        and "#" not in name
        and not CROWD.search(name)
        and len(name.split()) <= MOST_WORDS
    ]


def contributors(messages: Iterable[str]) -> list[str]:
    """Everyone credited at least once, sorted, each under the spelling used most often."""
    spellings: dict[str, Counter[str]] = {}
    for message in messages:
        for name in credited(message):
            spellings.setdefault(name.casefold(), Counter())[name] += 1
    return [spellings[key].most_common(1)[0][0] for key in sorted(spellings)]


def update_repository(path: Path) -> None:
    """Clones or updates the history of core: every branch, without the files (about 30 MB)."""
    if path.exists():
        command = [
            "git",
            "-C",
            str(path),
            "fetch",
            "--quiet",
            "--prune",
            "origin",
            "+refs/heads/*:refs/heads/*",
        ]
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        command = ["git", "clone", "--quiet", "--bare", "--filter=tree:0", REPOSITORY, str(path)]
    subprocess.run(command, check=True)


def commit_messages(path: Path) -> list[str]:
    command = ["git", "-C", str(path), "log", "--branches", "--format=%B%x00"]
    log = subprocess.run(command, check=True, capture_output=True).stdout.decode("utf-8", "replace")
    return [message.strip() for message in log.split("\0")]
