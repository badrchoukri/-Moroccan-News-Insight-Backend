import os

import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("DATA_SOURCE", "json")
os.environ.setdefault("JSON_DATA_PATH", "discovery_engine/clusters_output.json")

from backend_api.main import app  # noqa: E402


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)
