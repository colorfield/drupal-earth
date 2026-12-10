import json

import pytest

from drupal_earth.publish import Shrunk, publish


def test_writes_the_files(tmp_path):
    publish(tmp_path, {"a.json": {"é": 1}})
    assert json.loads((tmp_path / "a.json").read_text("utf-8")) == {"é": 1}


def test_refuses_to_publish_far_less_than_before(tmp_path):
    publish(tmp_path, {"a.json": list(range(100)), "b.json": [1]})
    with pytest.raises(Shrunk, match=r"a\.json"):
        publish(tmp_path, {"a.json": list(range(50)), "b.json": [2]})
    # Nothing is written when one file is refused.
    assert json.loads((tmp_path / "b.json").read_text("utf-8")) == [1]
    publish(tmp_path, {"a.json": list(range(50))}, force=True)
    assert len(json.loads((tmp_path / "a.json").read_text("utf-8"))) == 50


def test_compares_people_not_keys(tmp_path):
    publish(tmp_path, {"core_users.json": {"totalUsers": 1000}})
    with pytest.raises(Shrunk):
        publish(tmp_path, {"core_users.json": {"totalUsers": 100}})
