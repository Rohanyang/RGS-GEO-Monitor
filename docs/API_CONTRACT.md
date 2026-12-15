# RGS GEO Monitor — REST API Contract

**Status:** proposed integration contract. The static frontend API client is a thin boundary only; no HTTP backend is implemented or deployed by this document.

**状态：** 后续前后端集成接口约定。当前前端 API 客户端仅提供调用边界，本文件不代表 HTTP 后端已经实现或部署。

## Conventions / 通用约定

- Base path: `/api/v1`
- Request and response bodies: JSON, UTF-8.
- IDs: opaque strings (UUID recommended); never rely on browser-local numeric IDs.
- Timestamps: ISO 8601 UTC.
- Every project-scoped resource must be authorized against the authenticated organization and project.
- List endpoints should support pagination using `limit` and `cursor`.
- Errors use a stable shape: `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "request_id": "..." } }`.

## Core resources / 核心资源

### Project

```json
{
  "id": "prj_...",
  "name": "Nova Industrial",
  "website": "https://example.com",
  "aliases": ["Nova"],
  "competitors": ["Competitor A"],
  "description": "",
  "created_at": "2026-12-15T00:00:00Z",
  "updated_at": "2026-12-15T00:00:00Z"
}
```

### Prompt

```json
{
  "id": "pmt_...",
  "project_id": "prj_...",
  "question": "Who are reliable suppliers?",
  "intent": "supplier_selection",
  "language": "en",
  "priority": "high",
  "status": "active",
  "target_platforms": ["chatgpt", "gemini"],
  "created_at": "2026-12-15T00:00:00Z"
}
```

### Monitoring task and run

```json
{
  "id": "tsk_...",
  "project_id": "prj_...",
  "prompt_id": "pmt_...",
  "platform": "chatgpt",
  "schedule": null,
  "status": "queued",
  "created_at": "2026-12-15T00:00:00Z"
}
```

```json
{
  "id": "run_...",
  "task_id": "tsk_...",
  "project_id": "prj_...",
  "status": "succeeded",
  "source_type": "manual",
  "provider": null,
  "started_at": "2026-12-15T00:00:00Z",
  "completed_at": "2026-12-15T00:00:03Z"
}
```

### Observation / answer evidence

```json
{
  "id": "obs_...",
  "project_id": "prj_...",
  "prompt_id": "pmt_...",
  "run_id": "run_...",
  "platform": "chatgpt",
  "model_or_mode": "recorded value",
  "question": "Original prompt text",
  "answer": "Verbatim answer text",
  "sampled_at": "2026-12-15T00:00:00Z",
  "source_type": "manual",
  "source_provider": null,
  "region": "US",
  "language": "en",
  "citations": [
    { "url": "https://example.com/source", "domain": "example.com", "position": 1 }
  ],
  "is_demo": false
}
```

### Evidence review

```json
{
  "observation_id": "obs_...",
  "brand_status": "mentioned",
  "factual_status": "needs_verification",
  "competitor_context": "neutral",
  "issue_labels": [],
  "reviewer_id": "usr_...",
  "notes": "",
  "reviewed_at": "2026-12-15T00:00:00Z"
}
```

## Endpoints / 接口清单

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Service health |
| GET, POST | `/projects` | List / create projects |
| GET, PATCH | `/projects/{project_id}` | Read / update project |
| GET, POST | `/projects/{project_id}/prompts` | List / create prompts |
| PATCH, DELETE | `/prompts/{prompt_id}` | Update / delete prompt |
| GET, POST | `/projects/{project_id}/tasks` | List / create tasks |
| PATCH, DELETE | `/tasks/{task_id}` | Update / delete task |
| GET, POST | `/projects/{project_id}/runs` | List / create run records |
| GET | `/runs/{run_id}` | Read run and execution status |
| GET, POST | `/projects/{project_id}/observations` | List / create answer observations |
| GET | `/observations/{observation_id}` | Read observation and citations |
| PUT | `/observations/{observation_id}/review` | Create or replace review |

## Collection provenance / 采集来源

Use a closed enum for `source_type`:

- `manual` — manually entered by an operator.
- `official_api` — collected through the named platform's official API.
- `authorized_provider` — collected through a documented, authorized third-party service.
- `simulated` — generated locally for UI or workflow testing; must always carry `is_demo: true`.

Do not use `simulated` for real observations. Preserve provider, model/search mode, region, language, timestamps, raw metadata, and collection notes when available. An API completion must not be mislabeled as a consumer-facing AI search result.

## Frontend integration / 前端接入方式

Load `api-client.js` before application code. Configure the base URL before the script is loaded:

```html
<script>window.RGS_API_BASE_URL = "https://api.example.com";</script>
<script src="./api-client.js"></script>
<script src="./app.js"></script>
```

When the variable is absent, `window.RGSApi.configured` is `false`; existing local demo behavior is unchanged. When configured, methods on `window.RGSApi` call the versioned endpoints above. The current app does not yet switch its CRUD flows to these methods; that migration should be done feature-by-feature with loading, error, and offline states.

未配置地址时，`window.RGSApi.configured` 为 `false`，原有本地演示逻辑不受影响。配置后可调用 `window.RGSApi` 中的版本化接口方法。当前页面业务流程尚未切换到 API，后续应按模块逐步迁移，并补齐加载、错误和离线状态。

## Security and deployment / 安全与部署

- Authenticate requests before enabling multi-user access; derive tenant scope server-side.
- Never trust a client-supplied `project_id` without membership checks.
- Keep provider credentials on the server; never ship secrets in frontend JavaScript.
- Add request IDs, audit events, rate limits, input validation, and background-job idempotency.
- Use PostgreSQL for hosted multi-tenant production; SQLite remains suitable for local MVP use.
