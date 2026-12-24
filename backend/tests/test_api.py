import os, pytest
from app import app
pytestmark = pytest.mark.skipif("TEST_DATABASE_URL" not in os.environ, reason="needs a throwaway database")

@pytest.fixture
def c(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", os.environ["TEST_DATABASE_URL"])
    assert app.test_cli_runner().invoke(args=["seed"]).exit_code == 0
    return app.test_client()

def test_no_duplicate_xp(c):
    url = "/api/quests/util/complete"
    assert c.post(url, json={"choice": 0}).status_code == 400
    assert c.post(url, json={"choice": 1}).status_code == 201
    assert c.post(url, json={"choice": 1}).status_code == 409
    assert c.get("/api/quests").get_json()["progress"]["xp"] == 30

def test_goals_chat_and_validation(c):
    gid = c.post("/api/goals", json={"title": "Clear card dues"}).get_json()[0]["id"]
    assert c.patch(f"/api/goals/{gid}", json={"progress": 50}).status_code == 204
    assert c.patch(f"/api/goals/{gid}", json={"progress": 101}).status_code == 400
    assert "62.0%" in c.post("/api/chat", json={"message": "my usage?"}).get_json()["reply"]
    assert c.post("/api/simulate", json={"scenario": "x"}).status_code == 400
