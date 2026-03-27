import json
from pathlib import Path
from agent.recorder import Recorder
from agent.models import StepRecord


def _make_record(step: int = 0) -> StepRecord:
    return StepRecord(
        step_number=step,
        key_pressed="l",
        reasoning="moving right",
        visible_text="##\n#@#\n##",
        screen_hash="abc123def456",
        timestamp="2026-03-27T10:00:00+00:00",
        screenshot_path="/tmp/step_0000.png",
    )


def test_recorder_creates_file(tmp_path):
    log_file = str(tmp_path / "test.jsonl")
    recorder = Recorder(log_file)
    recorder.record_step(_make_record(0))
    recorder.close()
    assert Path(log_file).exists()


def test_recorder_writes_valid_jsonl(tmp_path):
    log_file = str(tmp_path / "test.jsonl")
    recorder = Recorder(log_file)
    recorder.record_step(_make_record(0))
    recorder.record_step(_make_record(1))
    recorder.close()

    lines = Path(log_file).read_text().strip().split("\n")
    assert len(lines) == 2

    for line in lines:
        data = json.loads(line)
        assert "step_number" in data
        assert "key_pressed" in data
        assert "reasoning" in data
        assert "visible_text" in data
        assert "screen_hash" in data
        assert "timestamp" in data
        assert "screenshot_path" in data


def test_recorder_step_numbers_sequential(tmp_path):
    log_file = str(tmp_path / "test.jsonl")
    recorder = Recorder(log_file)
    for i in range(5):
        recorder.record_step(_make_record(i))
    recorder.close()

    lines = Path(log_file).read_text().strip().split("\n")
    for i, line in enumerate(lines):
        data = json.loads(line)
        assert data["step_number"] == i


def test_recorder_load_records(tmp_path):
    log_file = str(tmp_path / "test.jsonl")
    recorder = Recorder(log_file)
    for i in range(3):
        recorder.record_step(_make_record(i))
    recorder.close()

    records = Recorder.load(log_file)
    assert len(records) == 3
    assert all(isinstance(r, StepRecord) for r in records)
