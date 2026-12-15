from __future__ import annotations

import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DB_PATH = Path("geo_monitor.db")


def _connect():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def _dict(row):
    return dict(row) if row is not None else None


def init_db():
    with _connect() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS projects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                website TEXT DEFAULT '',
                aliases TEXT DEFAULT '',
                competitors TEXT DEFAULT '',
                description TEXT DEFAULT '',
                created_at TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS prompts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id INTEGER NOT NULL,
                question TEXT NOT NULL,
                category TEXT DEFAULT '其他',
                language TEXT DEFAULT '中文',
                priority TEXT DEFAULT '中',
                active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS observations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id INTEGER,
                prompt_id INTEGER,
                sampled_at TEXT NOT NULL,
                platform TEXT NOT NULL,
                model_version TEXT DEFAULT '',
                prompt TEXT NOT NULL,
                answer TEXT NOT NULL,
                collection_method TEXT NOT NULL,
                region TEXT DEFAULT '',
                batch_name TEXT DEFAULT '',
                notes TEXT DEFAULT '',
                FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE SET NULL,
                FOREIGN KEY(prompt_id) REFERENCES prompts(id) ON DELETE SET NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS observation_reviews (
                observation_id INTEGER PRIMARY KEY,
                brand_status TEXT NOT NULL DEFAULT '语境不明确',
                factual_status TEXT NOT NULL DEFAULT '未核验',
                competitor_context TEXT NOT NULL DEFAULT '需要进一步判断',
                issue_type TEXT NOT NULL DEFAULT '无明显问题',
                reviewer TEXT DEFAULT '',
                notes TEXT DEFAULT '',
                reviewed_at TEXT NOT NULL,
                FOREIGN KEY(observation_id) REFERENCES observations(id) ON DELETE CASCADE
            )
        """)
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(observations)").fetchall()}
        for name, declaration in {
            "project_id": "INTEGER",
            "prompt_id": "INTEGER",
            "batch_name": "TEXT DEFAULT ''",
        }.items():
            if name not in columns:
                conn.execute(f"ALTER TABLE observations ADD COLUMN {name} {declaration}")

        default_project = conn.execute("SELECT * FROM projects ORDER BY id LIMIT 1").fetchone()
        if not default_project:
            # Preserve the first prototype's workspace settings when upgrading an old local DB.
            legacy_brand = "RGS"
            legacy_aliases = ""
            legacy_competitors = ""
            if "brand" in columns:
                legacy = conn.execute(
                    "SELECT brand, aliases, competitors FROM observations ORDER BY id LIMIT 1"
                ).fetchone()
                if legacy:
                    legacy_brand = legacy["brand"] or "RGS"
                    legacy_aliases = legacy["aliases"] or ""
                    legacy_competitors = legacy["competitors"] or ""
            now = datetime.now(timezone.utc).isoformat(timespec="seconds")
            conn.execute(
                """INSERT OR IGNORE INTO projects(name, aliases, competitors, created_at)
                VALUES (?, ?, ?, ?)""",
                (legacy_brand, legacy_aliases, legacy_competitors, now),
            )
            default_project = conn.execute("SELECT * FROM projects ORDER BY id LIMIT 1").fetchone()

        conn.execute(
            "UPDATE observations SET project_id=? WHERE project_id IS NULL",
            (default_project["id"],),
        )
        conn.commit()


def list_projects() -> list[dict[str, Any]]:
    with _connect() as conn:
        return [_dict(x) for x in conn.execute("SELECT * FROM projects ORDER BY id").fetchall()]


def get_project(project_id: int):
    with _connect() as conn:
        return _dict(conn.execute("SELECT * FROM projects WHERE id=?", (project_id,)).fetchone())


def create_project(name: str):
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with _connect() as conn:
        conn.execute("INSERT OR IGNORE INTO projects(name, created_at) VALUES (?, ?)", (name, now))
        conn.commit()


def update_project(project_id: int, fields: dict):
    allowed = {"name", "website", "aliases", "competitors", "description"}
    updates = {k: v for k, v in fields.items() if k in allowed}
    if not updates:
        return
    columns = ", ".join(f"{key}=?" for key in updates)
    values = list(updates.values()) + [project_id]
    with _connect() as conn:
        conn.execute(f"UPDATE projects SET {columns} WHERE id=?", values)
        conn.commit()


def create_prompt(project_id: int, question: str, category: str, language: str, priority: str):
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with _connect() as conn:
        conn.execute(
            """INSERT INTO prompts(project_id, question, category, language, priority, created_at)
            VALUES (?, ?, ?, ?, ?, ?)""",
            (project_id, question, category, language, priority, now),
        )
        conn.commit()


def list_prompts(project_id: int, active_only: bool = False) -> list[dict]:
    query = "SELECT * FROM prompts WHERE project_id=?"
    if active_only:
        query += " AND active=1"
    query += " ORDER BY id DESC"
    with _connect() as conn:
        return [_dict(x) for x in conn.execute(query, (project_id,)).fetchall()]


def update_prompt(prompt_id: int, fields: dict):
    allowed = {"question", "category", "language", "priority", "active"}
    updates = {k: v for k, v in fields.items() if k in allowed}
    if not updates:
        return
    columns = ", ".join(f"{key}=?" for key in updates)
    values = list(updates.values()) + [prompt_id]
    with _connect() as conn:
        conn.execute(f"UPDATE prompts SET {columns} WHERE id=?", values)
        conn.commit()


def create_observation(data: dict):
    fields = [
        "project_id", "prompt_id", "sampled_at", "platform", "model_version",
        "prompt", "answer", "collection_method", "region", "batch_name", "notes",
    ]
    with _connect() as conn:
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(observations)").fetchall()}
        values = dict(data)
        # Backward compatibility: the original prototype required these legacy columns.
        if "brand" in columns:
            project = conn.execute("SELECT * FROM projects WHERE id=?", (data["project_id"],)).fetchone()
            values.update({
                "brand": project["name"],
                "aliases": project["aliases"],
                "competitors": project["competitors"],
            })
            fields = ["brand", "aliases", "competitors"] + fields
        conn.execute(
            f"INSERT INTO observations ({', '.join(fields)}) VALUES ({', '.join('?' for _ in fields)})",
            [values.get(key) for key in fields],
        )
        conn.commit()


def list_observations(project_id: int) -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM observations WHERE project_id=? ORDER BY sampled_at DESC, id DESC",
            (project_id,),
        ).fetchall()
        return [_dict(x) for x in rows]


def get_observation(observation_id: int):
    with _connect() as conn:
        return _dict(conn.execute("SELECT * FROM observations WHERE id=?", (observation_id,)).fetchone())


def delete_observation(observation_id: int):
    with _connect() as conn:
        conn.execute("DELETE FROM observations WHERE id=?", (observation_id,))
        conn.commit()


def get_observation_review(observation_id: int):
    with _connect() as conn:
        return _dict(conn.execute(
            "SELECT * FROM observation_reviews WHERE observation_id=?", (observation_id,)
        ).fetchone())


def list_observation_reviews(project_id: int) -> list[dict]:
    with _connect() as conn:
        rows = conn.execute(
            """SELECT r.*, o.project_id FROM observation_reviews r
            JOIN observations o ON o.id=r.observation_id
            WHERE o.project_id=? ORDER BY r.reviewed_at DESC""",
            (project_id,),
        ).fetchall()
        return [_dict(row) for row in rows]


def save_observation_review(observation_id: int, fields: dict):
    allowed = {"brand_status", "factual_status", "competitor_context", "issue_type", "reviewer", "notes"}
    values = {key: value for key, value in fields.items() if key in allowed}
    if not values:
        return
    existing = get_observation_review(observation_id)
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    with _connect() as conn:
        if existing:
            updates = dict(values)
            updates["reviewed_at"] = now
            assignments = ", ".join(f"{key}=?" for key in updates)
            conn.execute(
                f"UPDATE observation_reviews SET {assignments} WHERE observation_id=?",
                list(updates.values()) + [observation_id],
            )
        else:
            defaults = {
                "brand_status": "语境不明确", "factual_status": "未核验",
                "competitor_context": "需要进一步判断", "issue_type": "无明显问题",
                "reviewer": "", "notes": "",
            }
            defaults.update(values)
            conn.execute(
                """INSERT INTO observation_reviews
                (observation_id, brand_status, factual_status, competitor_context, issue_type, reviewer, notes, reviewed_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (observation_id, defaults["brand_status"], defaults["factual_status"],
                 defaults["competitor_context"], defaults["issue_type"], defaults["reviewer"],
                 defaults["notes"], now),
            )
        conn.commit()
