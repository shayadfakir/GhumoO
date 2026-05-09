from typing import Dict

from fastapi.testclient import TestClient

from app import app

client = TestClient(app)


def login_and_get_token() -> str:
    resp = client.post("/login", json={"username": "admin", "password": "admin123"})
    assert resp.status_code == 200, resp.text
    data: Dict = resp.json()
    assert "access_token" in data
    return data["access_token"]


def test_root():
    resp = client.get("/")
    assert resp.status_code == 200
    data = resp.json()
    assert data.get("health") == "ok"


def test_catalog():
    resp = client.get("/catalog")
    assert resp.status_code == 200
    data = resp.json()
    assert isinstance(data, list)
    assert len(data) >= 8
    assert {"id", "name", "budget", "tags", "popularity", "description", "avg_time_mins"}.issubset(set(data[0].keys()))


def test_login_and_recommend():
    token = login_and_get_token()
    resp = client.get("/recommend", params={"budget": 4000, "mood": "spiritual"}, headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["query_budget"] == 4000
    assert data["query_mood"] == "spiritual"
    assert data["count"] >= 1
    assert "items" in data and isinstance(data["items"], list)
    assert "score" in data["items"][0]
