# Architecture and product design

## Product experience

The application is organized around a GEO analyst's daily workflow:

1. **Overview** — assess the selected project's sample-based visibility at a glance.
2. **AI Monitoring** — capture and inspect verbatim AI answers with sampling provenance.
3. **Prompt Library** — curate repeatable questions by search intent, language, and priority.
4. **Evidence Review** — extract literal entity and URL signals, then record human-reviewed brand context, factual accuracy, competitor presentation, and issue labels.
4. **Competitive Intelligence** — compare brand and competitor mentions within the same sample set.
5. **Source Intelligence** — inspect URLs and domains cited in recorded answers.
6. **Report Center** — export source observations as CSV and JSON.
7. **Workspace Settings** — manage brand identity, aliases, and competitor entities.

The interface uses a persistent workspace selector, global date/platform filters, a left navigation rail, clear empty states, and a consistent metric vocabulary.

## Current technical architecture

- Streamlit: UI and request/workflow orchestration.
- SQLite: local persistence.
- `db.py`: project, prompt, observation, and evidence-review data access plus a migration path from the initial prototype.
- Pandas: sample aggregation and exports.

## Data model

### projects
Brand/workspace configuration: name, website, aliases, competitors, description.

### prompts
Reusable questions: project, question, intent category, language, priority, active status.

### observations
Immutable-style evidence records: project, optional prompt relation, sample timestamp, platform, model/search mode, original prompt, full answer, collection method, region/language, batch label, notes.

The initial prototype stored brand configuration on each observation. The migration creates a workspace from the first legacy record where possible and attaches old records to it. New writes remain compatible with the legacy table shape.

## Metric definitions

- Brand mention rate = matching observations / all observations in the current filtered sample.
- Competitor coverage = observations containing a configured competitor string / all observations in the current filtered sample.
- Citation URL count = number of URL strings extracted from saved answers.
- Citation domains = unique hostnames extracted from those URLs.

These are sample-derived measurements, not platform-wide share of voice or proof of ranking/citation causality. Matching is literal and requires human review for ambiguous entities.

## Collection provenance

Every observation should preserve:
- exact prompt and answer text
- platform and model/search mode
- timestamp
- region and language
- collection method (manual, official API, or authorized provider)
- batch identifier and operator notes

Evidence review is split into deterministic extraction signals and human-authored conclusions. Literal brand/competitor matches and URL parsing are explainable but are not semantic entity resolution or independent fact verification. Review records are linked to the source observation and deleted with it.

The current MVP does not make outbound requests to AI platforms. An official API result must not be presented as a consumer-facing AI search result unless that difference is explicit.

## Frontend-to-backend integration boundary\n\nThe static frontend may run without a server. A small optional client in `frontend/api-client.js` defines a versioned `/api/v1` boundary for projects, prompts, tasks, runs, observations, and reviews. `frontend/data-service.js` provides a shared local-storage adapter plus an opt-in remote API adapter. Existing synchronous demo CRUD continues to use local storage; remote methods are exposed but are not yet wired into those screens, avoiding an unsafe half-migration. See `docs/API_CONTRACT.md` for request/response conventions, provenance fields, and endpoint definitions.\n\n## Production SaaS evolution

A production multi-tenant service should separate the UI, API, workers, and persistence:

- Frontend: Next.js + TypeScript + Tailwind + accessible component system.
- API: FastAPI + Pydantic, with versioned REST endpoints.
- Database: PostgreSQL; pgvector only when semantic matching is implemented and evaluated.
- Jobs: Redis + Celery/Dramatiq for scheduled sampling and report generation.
- Object storage: S3-compatible storage for raw evidence and generated reports.
- Auth: managed OIDC or a vetted auth provider, organization/project roles, audit log.
- Observability: structured logs, error tracking, job retry/dead-letter handling.

### Provider adapter contract

A provider adapter should return a normalized record without losing provenance:

```python
{
    "platform": "provider-name",
    "model_version": "exact-model-or-search-mode",
    "prompt": "original prompt",
    "answer": "verbatim answer",
    "sampled_at": "ISO-8601 timestamp",
    "region": "region/language",
    "collection_method": "official_api|authorized_provider|manual",
    "raw_metadata": {}
}
```

Adapters must use official APIs or explicitly authorized collection methods. Do not bypass authentication, access controls, rate limits, or platform terms.

## Next milestones

1. Add a review workflow for false-positive/false-negative entity matches.
2. Add repeatable sampling batches and prompt/platform comparison views.
3. Add source normalization, source type classification, and evidence snapshots.
4. Add official/authorized provider adapters with clear result-type labels.
5. Move persistence to PostgreSQL and introduce auth/tenancy before public hosted deployment.
6. Add scheduled jobs, alerts, PDF reports, and audit logging.
