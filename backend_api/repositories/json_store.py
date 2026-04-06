"""Load and cache `clusters_output.json` for DATA_SOURCE=json."""

import json
import threading
from pathlib import Path
from typing import Any

_lock = threading.Lock()
_cache_data: dict[str, Any] | None = None
_cache_path: Path | None = None


def invalidate_cache() -> None:
    global _cache_data, _cache_path
    with _lock:
        _cache_data = None
        _cache_path = None


def load_clusters_json(path: Path) -> dict[str, Any]:
    global _cache_data, _cache_path
    resolved = path.resolve()
    with _lock:
        if _cache_data is not None and _cache_path == resolved:
            return _cache_data
        if not resolved.is_file():
            raise FileNotFoundError(f"JSON data file not found: {resolved}")
        with open(resolved, encoding="utf-8") as f:
            _cache_data = json.load(f)
        _cache_path = resolved
        return _cache_data


def all_cluster_blocks(data: dict[str, Any]) -> list[dict[str, Any]]:
    clusters = list(data.get("clusters") or [])
    singletons = list(data.get("singletons") or [])
    return clusters + singletons
