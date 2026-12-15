# FastAPI local backend

This is a separate API service. It does not replace or modify the existing Streamlit + SQLite MVP.

## Run locally

From the repository root:

```bash
python -m venv .venv
# Activate the environment, then:
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

- Health: http://127.0.0.1:8000/api/v1/health
- OpenAPI docs: http://127.0.0.1:8000/docs
- Database: `backend/data/geo_monitor_api.db` (created automatically)

Set `RGS_API_DB_PATH` to use another SQLite file.

## Implemented in this first slice

- Health check
- Project list / create / read / update
- Project-scoped prompt list / create
- Prompt update / delete
- SQLite foreign keys and project-to-prompt cascade deletion
- Request validation and explicit 404 / 409 responses

The API database is intentionally separate from the Streamlit database. No migration or data copying occurs. Authentication, organization tenancy, tasks, runs, observations, reviews, and production deployment are not implemented yet. Do not expose this unauthenticated development API publicly.
