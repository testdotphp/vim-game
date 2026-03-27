"""State recorder — JSONL structured logging for every agent step."""

import json
from dataclasses import asdict
from pathlib import Path

from agent.models import StepRecord


class Recorder:
    """Appends step records to a JSONL file."""

    def __init__(self, log_file: str):
        self._log_file = log_file
        Path(log_file).parent.mkdir(parents=True, exist_ok=True)
        self._file = open(log_file, "a", encoding="utf-8")

    def record_step(self, record: StepRecord) -> None:
        """Write a single step record as one JSON line."""
        line = json.dumps(asdict(record), ensure_ascii=False)
        self._file.write(line + "\n")
        self._file.flush()

    def close(self) -> None:
        """Close the log file."""
        self._file.close()

    @staticmethod
    def load(log_file: str) -> list[StepRecord]:
        """Load all step records from a JSONL file."""
        records = []
        with open(log_file, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    data = json.loads(line)
                    records.append(StepRecord(**data))
        return records
