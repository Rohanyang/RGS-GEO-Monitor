from fastapi.testclient import TestClient

import backend.main as api


def client_for(tmp_path, monkeypatch):
    monkeypatch.setattr(api, "DB_PATH", tmp_path / "test.sqlite3")
    return TestClient(api.app)


def test_health_and_project_crud(tmp_path, monkeypatch):
    with client_for(tmp_path, monkeypatch) as client:
        health = client.get("/api/v1/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        created = client.post(
            "/api/v1/projects",
            json={
                "name": "Test Brand",
                "website": "https://example.com",
                "aliases": ["Test", "TB"],
                "competitors": ["Rival"],
            },
        )
        assert created.status_code == 201
        project = created.json()
        assert project["aliases"] == ["Test", "TB"]
        assert project["competitors"] == ["Rival"]

        fetched = client.get(f"/api/v1/projects/{project['id']}")
        assert fetched.status_code == 200
        assert fetched.json()["name"] == "Test Brand"

        updated = client.patch(
            f"/api/v1/projects/{project['id']}",
            json={"name": "Updated Brand", "aliases": ["Updated"]},
        )
        assert updated.status_code == 200
        assert updated.json()["name"] == "Updated Brand"
        assert updated.json()["aliases"] == ["Updated"]


def test_prompt_crud_and_project_validation(tmp_path, monkeypatch):
    with client_for(tmp_path, monkeypatch) as client:
        missing = client.post(
            "/api/v1/projects/not-real/prompts",
            json={"question": "Who is a supplier?"},
        )
        assert missing.status_code == 404

        project = client.post(
            "/api/v1/projects", json={"name": "Prompt Test"}
        ).json()
        project_id = project["id"]

        created = client.post(
            f"/api/v1/projects/{project_id}/prompts",
            json={
                "question": "Who are reliable suppliers?",
                "priority": "high",
                "target_platforms": ["chatgpt", "gemini"],
            },
        )
        assert created.status_code == 201
        prompt = created.json()
        assert prompt["target_platforms"] == ["chatgpt", "gemini"]

        updated = client.patch(
            f"/api/v1/prompts/{prompt['id']}",
            json={"status": "paused"},
        )
        assert updated.status_code == 200
        assert updated.json()["status"] == "paused"

        listed = client.get(f"/api/v1/projects/{project_id}/prompts?status=paused")
        assert listed.status_code == 200
        assert len(listed.json()) == 1

        deleted = client.delete(f"/api/v1/prompts/{prompt['id']}")
        assert deleted.status_code == 204
        assert client.get(f"/api/v1/projects/{project_id}/prompts").json() == []
