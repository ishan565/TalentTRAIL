"""API integration tests (auth, resume, jobs, applications, analytics)."""
from __future__ import annotations

import pytest


def test_health(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_register_and_login(client):
    r = client.post(
        "/api/v1/auth/register",
        json={"email": "a@b.dev", "password": "password123", "full_name": "AB"},
    )
    assert r.status_code == 201
    r2 = client.post(
        "/api/v1/auth/login", data={"username": "a@b.dev", "password": "password123"}
    )
    assert r2.status_code == 200
    assert "access_token" in r2.json()


def test_me_requires_auth(client):
    assert client.get("/api/v1/auth/me").status_code == 401


@pytest.mark.parametrize("filename, content", [
    ("resume.pdf", b"Not a PDF"),
    ("resume.docx", b"Not a Word document"),
    ("resume.txt", b"  \n\t"),
])
def test_unreadable_resume_leaves_existing_resume_active(client, auth_headers, filename, content):
    valid = client.post("/api/v1/resume/upload", files={"file": ("resume.txt", b"Python engineer")}, headers=auth_headers)
    invalid = client.post("/api/v1/resume/upload", files={"file": (filename, content)}, headers=auth_headers)

    assert invalid.status_code == 400
    active = client.get("/api/v1/resume/active", headers=auth_headers)
    assert active.json()["id"] == valid.json()["id"]


def test_pipeline_match_can_be_saved(client, auth_headers, monkeypatch):
    from app.agents import cover_letter_agent, optimization_agent, resume_agent, strategy_agent

    for agent in (optimization_agent, resume_agent, strategy_agent):
        monkeypatch.setattr(agent, "llm_json", lambda *args, fallback, **kwargs: fallback)
    monkeypatch.setattr(cover_letter_agent, "llm_text", lambda *args, fallback, **kwargs: fallback)
    resume = client.post("/api/v1/resume/upload", files={"file": ("resume.txt", b"Python FastAPI engineer")}, headers=auth_headers)
    assert client.post(f"/api/v1/resume/{resume.json()['id']}/analyze", headers=auth_headers).status_code == 200

    response = client.post("/api/v1/pipeline/run", params={"query": "Python"}, headers=auth_headers)
    assert response.status_code == 200
    result = response.json()
    assert result["errors"] == []
    assert len(result["execution_history"]) == 9
    job_id = result["ranked_jobs"][0]["job"]["id"]
    saved = client.post("/api/v1/applications", json={"job_id": job_id}, headers=auth_headers)
    assert saved.status_code == 201
    assert saved.json()["status"] == "saved"


def test_resume_upload_and_jobs_flow(client, auth_headers):
    # Upload a tiny text resume.
    files = {"file": ("resume.txt", b"Python FastAPI Docker engineer with PostgreSQL.", "text/plain")}
    up = client.post("/api/v1/resume/upload", files=files, headers=auth_headers)
    assert up.status_code == 200
    resume_id = up.json()["id"]

    an = client.post(f"/api/v1/resume/{resume_id}/analyze", headers=auth_headers)
    assert an.status_code == 200
    assert "python" in (an.json()["parsed"]["skills"])

    search = client.get("/api/v1/jobs/search", params={"query": "Python Engineer"}, headers=auth_headers)
    assert search.status_code == 200
    results = search.json()["results"]
    assert len(results) > 0
    job_id = results[0]["job"]["id"]

    ats = client.post(
        "/api/v1/ats/score", json={"resume_id": resume_id, "job_id": job_id}, headers=auth_headers
    )
    assert ats.status_code == 200
    assert 0 <= ats.json()["total_score"] <= 100


def test_application_board(client, auth_headers):
    files = {"file": ("r.txt", b"Python engineer", "text/plain")}
    client.post("/api/v1/resume/upload", files=files, headers=auth_headers)
    search = client.get("/api/v1/jobs/search", params={"query": "Python"}, headers=auth_headers)
    job_id = search.json()["results"][0]["job"]["id"]

    created = client.post(
        "/api/v1/applications", json={"job_id": job_id, "status": "applied"}, headers=auth_headers
    )
    assert created.status_code == 201
    app_id = created.json()["id"]

    updated = client.patch(
        f"/api/v1/applications/{app_id}", json={"status": "interview"}, headers=auth_headers
    )
    assert updated.json()["status"] == "interview"

    analytics = client.get("/api/v1/analytics", headers=auth_headers)
    assert analytics.status_code == 200
    assert analytics.json()["total_applications"] >= 1
