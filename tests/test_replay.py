from pathlib import Path
from agent.replay import ReplayGenerator
from agent.recorder import Recorder
from agent.models import StepRecord


def _make_records() -> list[StepRecord]:
    return [
        StepRecord(
            step_number=0,
            key_pressed="l",
            reasoning="go right",
            visible_text="map1",
            screen_hash="hash0",
            timestamp="2026-03-27T10:00:00.000+00:00",
            screenshot_path="logs/screenshots/step_0000.png",
        ),
        StepRecord(
            step_number=1,
            key_pressed="l",
            reasoning="continue right",
            visible_text="map2",
            screen_hash="hash1",
            timestamp="2026-03-27T10:00:00.500+00:00",
            screenshot_path="logs/screenshots/step_0001.png",
        ),
        StepRecord(
            step_number=2,
            key_pressed="j",
            reasoning="go down",
            visible_text="map3",
            screen_hash="hash2",
            timestamp="2026-03-27T10:00:01.000+00:00",
            screenshot_path="logs/screenshots/step_0002.png",
        ),
    ]


def test_generate_replay_script(tmp_path):
    records = _make_records()
    output = str(tmp_path / "replay.py")
    ReplayGenerator.generate(records, "http://example.com/game", output)
    assert Path(output).exists()
    content = Path(output).read_text()
    assert "playwright" in content
    assert '"l"' in content
    assert '"j"' in content


def test_replay_script_is_valid_python(tmp_path):
    records = _make_records()
    output = str(tmp_path / "replay.py")
    ReplayGenerator.generate(records, "http://example.com/game", output)
    content = Path(output).read_text()
    compile(content, output, "exec")  # Syntax check


def test_replay_script_contains_all_steps(tmp_path):
    records = _make_records()
    output = str(tmp_path / "replay.py")
    ReplayGenerator.generate(records, "http://example.com/game", output)
    content = Path(output).read_text()
    # Replay uses a for-loop over ACTIONS list; verify all 3 actions are listed
    assert content.count('"l"') >= 2  # two 'l' actions
    assert content.count('"j"') >= 1  # one 'j' action
    assert "page.keyboard.press(key)" in content


def test_generate_from_jsonl(tmp_path):
    records = _make_records()
    jsonl_file = str(tmp_path / "run.jsonl")
    rec = Recorder(jsonl_file)
    for r in records:
        rec.record_step(r)
    rec.close()

    output = str(tmp_path / "replay.py")
    ReplayGenerator.generate_from_log(jsonl_file, "http://example.com/game", output)
    assert Path(output).exists()
    content = Path(output).read_text()
    # 3 action tuples in ACTIONS list
    assert content.count("(0, ") == 1
    assert content.count("(1, ") == 1
    assert content.count("(2, ") == 1


def test_replay_preserves_timing(tmp_path):
    records = _make_records()
    output = str(tmp_path / "replay.py")
    ReplayGenerator.generate(records, "http://example.com/game", output, delay_ms=500)
    content = Path(output).read_text()
    assert "page.wait_for_timeout(500)" in content
