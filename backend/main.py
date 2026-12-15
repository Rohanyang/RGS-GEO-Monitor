from __future__ import annotations

import os
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator

from fastapi import FastAPI, HTTPException, Query, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field


ROOT = Path(__file__).resolve().parent
DB_PATH = Path(os.getenv("RGS_API_DB_PATH", str(ROOT / "data" / "geo_monitor_api.db")))


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with connect() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                website TEXT NOT NULL DEFAULT '',
                aliases TEXT NOT NULL DEFAULT '',
                competitors TEXT NOT NULL DEFAULT '',
                description TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS prompts (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL,
                question TEXT NOT NULL,
                intent TEXT NOT NULL DEFAULT 'other',
                language TEXT NOT NULL DEFAULT 'zh-CN',
                priority TEXT NOT NULL DEFAULT 'medium',
                status TEXT NOT NULL DEFAULT 'active',
                target_platforms TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS idx_prompts_project ON prompts(project_id);
            """
        )


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    website: str = Field(default="", max_length=500)
    aliases: list[str] = Field(default_factory=list, max_length=100)
    competitors: list[str] = Field(default_factory=list, max_length=100)
    description: str = Field(default="", max_length=4000)


class ProjectPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str | None = Field(default=None, min_length=1, max_length=160)
    website: str | None = Field(default=None, max_length=500)
    aliases: list[str] | None = Field(default=None, max_length=100)
    competitors: list[str] | None = Field(default=None, max_length=100)
    description: str | None = Field(default=None, max_length=4000)


class PromptCreate(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    intent: str = Field(default="other", max_length=80)
    language: str = Field(default="zh-CN", max_length=20)
    priority: str = Field(default="medium", pattern="^(low|medium|high)$")
    status: str = Field(default="active", pattern="^(active|paused|archived)$")
    target_platforms: list[str] = Field(default_factory=list, max_length=30)


class PromptPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question: str | None = Field(default=None, min_length=1, max_length=4000)
    intent: str | None = Field(default=None, max_length=80)
    language: str | None = Field(default=None, max_length=20)
    priority: str | None = Field(default=None, pattern="^(low|medium|high)$")
    status: str | None = Field(default=None, pattern="^(active|paused|archived)$")
    target_platforms: list[str] | None = Field(default=None, max_length=30)


def project_dict(row: sqlite3.Row) -> dict:
    item = dict(row)
    item["aliases"] = [x for x in item["aliases"].split("\n") if x]
    item["competitors"] = [x for x in item["competitors"].split("\n") if x]
    return item


def prompt_dict(row: sqlite3.Row) -> dict:
    item = dict(row)
    item["target_platforms"] = [x for x in item["target_platforms"].split("\n") if x]
    return item


app = FastAPI(
    title="RGS GEO Monitor API",
    version="0.1.0",
    description="Local-first API foundation for the RGS GEO Monitor project.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Accept", "Content-Type"],
)


@app.on_event("startup")
def startup() -> None:
    init_db()


@app.get("/api/v1/health")
def health() -> dict:
    with connect() as conn:
        conn.execute("SELECT 1")
    return {"status": "ok", "service": "rgs-geo-monitor-api", "version": "0.1.0", "timestamp": utc_now()}


@app.get("/api/v1/projects")
def list_projects() -> list[dict]:
    with connect() as conn:
        rows = conn.execute("SELECT * FROM projects ORDER BY created_at, name").fetchall()
    return [project_dict(row) for row in rows]


@app.post("/api/v1/projects", status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate) -> dict:
    now = utc_now()
    project_id = "prj_" + uuid.uuid4().hex
    with connect() as conn:
        try:
            conn.execute(
                """INSERT INTO projects
                (id, name, website, aliases, competitors, description, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (project_id, payload.name.strip(), payload.website.strip(),
                 "\\n".join(payload.aliases), "\\n".join(payload.competitors),
                 payload.description.strip(), now, now),
            )
        except sqlite3.IntegrityError as exc:
            raise HTTPException(status_code=409, detail="Project could not be created.") from exc
        row = conn.execute("SELECT * FROM projects WHERE id=?", (project_id,)).fetchone()
    return project_dict(row)


@app.get("/api/v1/projects/{project_id}")
def get_project(project_id: str) -> dict:
    with connect() as conn:
        row = conn.execute("SELECT * FROM projects WHERE id=?", (project_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project_dict(row)


@app.patch("/api/v1/projects/{project_id}")
def update_project(project_id: str, payload: ProjectPatch) -> dict:
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        return get_project(project_id)
    if "name" in changes and changes["name"] is not None:
        changes["name"] = changes["name"].strip()
    for field in ("aliases", "competitors"):
        if field in changes and changes[field] is not None:
            changes[field] = "\\n".join(changes[field])
    now = utc_now()
    assignments = ", ".join(f"{key}=?" for key in changes)
    values = list(changes.values()) + [now, project_id]
    with connect() as conn:
        cursor = conn.execute(
            f"UPDATE projects SET {assignments}, updated_at=? WHERE id=?", values
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Project not found.")
        row = conn.execute("SELECT * FROM projects WHERE id=?", (project_id,)).fetchone()
    return project_dict(row)


@app.get("/api/v1/projects/{project_id}/prompts")
def list_prompts(
    project_id: str,
    prompt_status: str | None = Query(default=None, alias="status"),
) -> list[dict]:
    with connect() as conn:
        exists = conn.execute("SELECT 1 FROM projects WHERE id=?", (project_id,)).fetchone()
        if exists is None:
            raise HTTPException(status_code=404, detail="Project not found.")
        if prompt_status:
            rows = conn.execute(
                "SELECT * FROM prompts WHERE project_id=? AND status=? ORDER BY created_at DESC",
                (project_id, prompt_status),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM prompts WHERE project_id=? ORDER BY created_at DESC",
                (project_id,),
            ).fetchall()
    return [prompt_dict(row) for row in rows]


@app.post("/api/v1/projects/{project_id}/prompts", status_code=status.HTTP_201_CREATED)
def create_prompt(project_id: str, payload: PromptCreate) -> dict:
    now = utc_now()
    prompt_id = "pmt_" + uuid.uuid4().hex
    with connect() as conn:
        exists = conn.execute("SELECT 1 FROM projects WHERE id=?", (project_id,)).fetchone()
        if exists is None:
            raise HTTPException(status_code=404, detail="Project not found.")
        conn.execute(
            """INSERT INTO prompts
            (id, project_id, question, intent, language, priority, status,
             target_platforms, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (prompt_id, project_id, payload.question.strip(), payload.intent,
             payload.language, payload.priority, payload.status,
             "\n".join(payload.target_platforms), now, now),
        )
        row = conn.execute("SELECT * FROM prompts WHERE id=?", (prompt_id,)).fetchone()
    return prompt_dict(row)


@app.patch("/api/v1/prompts/{prompt_id}")
def update_prompt(prompt_id: str, payload: PromptPatch) -> dict:
    changes = payload.model_dump(exclude_unset=True)
    if not changes:
        with connect() as conn:
            row = conn.execute("SELECT * FROM prompts WHERE id=?", (prompt_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Prompt not found.")
        return prompt_dict(row)
    if "target_platforms" in changes and changes["target_platforms"] is not None:
        changes["target_platforms"] = "\n".join(changes["target_platforms"])
    if "question" in changes and changes["question"] is not None:
        changes["question"] = changes["question"].strip()
    now = utc_now()
    assignments = ", ".join(f"{key}=?" for key in changes)
    with connect() as conn:
        cursor = conn.execute(
            f"UPDATE prompts SET {assignments}, updated_at=? WHERE id=?",
            list(changes.values()) + [now, prompt_id],
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Prompt not found.")
        row = conn.execute("SELECT * FROM prompts WHERE id=?", (prompt_id,)).fetchone()
    return prompt_dict(row)


@app.delete("/api/v1/prompts/{prompt_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_prompt(prompt_id: str) -> Response:
    with connect() as conn:
        cursor = conn.execute("DELETE FROM prompts WHERE id=?", (prompt_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Prompt not found.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
