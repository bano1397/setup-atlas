import json
import os
from collections.abc import Iterator
from compression import zstd
from pathlib import Path


def data_dir() -> Path:
    return Path(os.environ.get("STL_DATA_DIR", "../grid-data/stl-hackathon-2026-grid-starter")).resolve()


def stream_jsonl_zst(path: Path) -> Iterator[dict]:
    with zstd.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            if line.strip():
                yield json.loads(line)
