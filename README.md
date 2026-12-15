# RGS GEO Monitor

**A practical GEO workspace for tracking AI search visibility, reviewing answer evidence, and understanding cited sources for B2B brands.**  
**面向 B2B 品牌的 GEO 工作台：跟踪 AI 搜索可见性、审核回答证据，并分析引用来源。**

RGS GEO Monitor is an open-source, early-stage workspace for organizing AI answer observations, measuring brand and competitor mentions in collected samples, managing reusable prompts, reviewing evidence, and tracing cited URLs. It is designed for teams that need a transparent, evidence-led workflow rather than an opaque visibility score.

RGS GEO Monitor 是一个开源的早期 GEO 工作台，用于整理 AI 回答样本、分析样本中的品牌与竞品提及、管理监测问题、审核回答证据以及追踪引用 URL。产品强调可追溯的数据与审核流程，而不是不可解释的单一可见性评分。

> **Project status / 项目状态**
>
> This repository currently contains a functional Streamlit + SQLite local MVP and a standalone SaaS-style frontend demo. The frontend's sample dashboards and simulated runs are illustrative only. The current app does not autonomously query consumer AI platforms. Real observations must be entered manually or collected through official APIs / explicitly authorized providers, with provenance retained.
>
> 当前仓库包含可运行的 Streamlit + SQLite 本地 MVP，以及独立的 SaaS 风格前端演示。前端仪表盘样本和模拟执行结果仅用于产品演示，当前版本不会自动请求消费级 AI 平台。真实观测数据应通过人工录入、官方 API 或明确授权的数据服务获取，并保留完整采集来源信息。

## What it includes / 功能模块

- **Visibility overview / 品牌可见性总览** — sample-based mention and citation indicators.
- **AI answer monitoring / AI 回答监测** — searchable observations with platform and collection provenance.
- **Prompt library / 问题库** — reusable questions organized by intent, language, priority, and project.
- **Evidence review / 证据审核** — review brand context, factual accuracy, competitor presentation, and issue labels.
- **Competitor intelligence / 竞品分析** — compare literal brand and competitor mentions within the same sample set.
- **Citation intelligence / 引用来源分析** — inspect cited URLs and referring domains.
- **Reports / 报告中心** — export observation and source datasets as CSV / JSON.
- **Workspace management / 项目管理** — organize brand profiles, aliases, websites, and competitors.

## Quick start / 快速开始

Requires Python 3.10+.

```bash
git clone https://github.com/Rohanyang/RGS-GEO-Monitor.git
cd RGS-GEO-Monitor
python -m venv .venv
# macOS / Linux
source .venv/bin/activate
# Windows PowerShell
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
streamlit run app.py
```

The local SQLite database `geo_monitor.db` is created automatically.

本地 SQLite 数据库 `geo_monitor.db` 会在首次运行时自动创建。

## FastAPI backend (early foundation) / FastAPI 后端（初始版本）

A separate FastAPI service now lives in `backend/`. It provides a local SQLite API foundation for health checks, project CRUD, and project-scoped prompt CRUD. It is deliberately separate from the existing Streamlit database; no data is migrated or overwritten.

仓库新增独立的 FastAPI 服务，位于 `backend/`，目前实现健康检查、项目 CRUD 和项目问题库 CRUD，使用独立 SQLite 文件。它与现有 Streamlit 数据库隔离，不会自动迁移或覆盖原有数据。

Run from the repository root:

```bash
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

API docs: http://127.0.0.1:8000/docs  
Health: http://127.0.0.1:8000/api/v1/health

This is a local development foundation, not a hosted or production-ready multi-user API. Authentication, tenant isolation, tasks/runs/observations/reviews endpoints, and frontend CRUD migration remain future work. See [backend/README.md](backend/README.md).

这是本地开发基础，不是已经上线的生产级多用户 API。身份认证、租户隔离、任务/执行记录/回答证据/审核接口，以及前端 CRUD 迁移仍待完成。详见 [backend/README.md](backend/README.md)。

## Frontend demo / 前端演示

A standalone responsive interface is available in [`frontend/`](frontend/). Open `frontend/index.html` directly, or run a static server from that directory:

```bash
python -m http.server 8080
```

The GitHub Pages deployment publishes the `frontend/` directory:  
https://rohanyang.github.io/RGS-GEO-Monitor/

前端演示可独立运行，包含客户项目切换、监测问题管理、本地任务队列、模拟执行、证据审核及竞品分析。浏览器本地数据与 Streamlit / SQLite 数据目前尚未打通。

## Backend integration boundary / 后端接口预留

The frontend remains static-first and continues to work without a backend. A small API client boundary is provided in `frontend/api-client.js`, and `frontend/data-service.js` exposes shared Demo/local and remote API adapters. Set `window.RGS_API_BASE_URL` before loading the scripts to enable remote calls. Existing CRUD screens remain on local demo persistence until their async loading/error states are migrated. The endpoint contract and payload conventions are documented in [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md).

前端采用静态优先策略：没有后端时仍可正常展示现有演示；`frontend/data-service.js` 提供统一的本地存储适配器和远程 API 适配器。正式配置 API 地址时，在加载脚本前设置 `window.RGS_API_BASE_URL`。现有页面 CRUD 暂时仍使用本地演示存储，待补齐异步加载与错误状态后再逐模块切换。接口路径、数据结构和来源标记见 [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md)。

The API client is an integration seam, not a deployed backend. No live API service, authentication, cloud database, or automatic AI-platform collection is included yet.

该 API 客户端只是前后端衔接层，不代表后端服务已经部署。目前尚未包含线上 API、身份认证、云数据库或自动 AI 平台采集服务。

## Metric definitions / 指标口径

- **Brand mention rate / 品牌提及率:** observations containing the configured brand name or aliases divided by all observations in the selected sample.
- **Citation URLs / 引用 URL 数:** URL strings detected in saved answers; not a measure of source authority.
- **Citation domains / 引用域名数:** unique hostnames extracted from detected URLs.
- **Competitor coverage / 竞品覆盖率:** observations containing a configured competitor string divided by all observations in the selected sample.

All metrics are sample-based. They are not platform-wide recommendation rates, rankings, share of voice, or proof of business impact. Literal string matching can miss semantic mentions or create false positives.

所有指标均基于当前已采集样本，不代表平台整体推荐率、排名、市场声量或业务效果。字面匹配可能遗漏语义提及，也可能产生误报。

## Architecture / 技术架构

- `app.py` — Streamlit UI and application workflows.
- `db.py` — SQLite persistence and schema initialization.
- `frontend/` — standalone HTML/CSS/JavaScript product demo.
- `frontend/api-client.js` — optional, versioned REST API client boundary.
- `docs/ARCHITECTURE.md` — product architecture and data principles.
- `docs/API_CONTRACT.md` — proposed REST API contract for future backend integration.

## Roadmap / 后续计划

- [x] Local workspace and prompt management
- [x] Manual observation capture and collection provenance
- [x] Mention / citation extraction and competitor comparison
- [x] Persistent evidence review in the local MVP
- [x] Standalone frontend demo with project-specific sample data
- [x] Frontend API integration boundary and endpoint contract
- [ ] Connect frontend to a deployed API service
- [ ] Authentication, organization tenancy, and role permissions
- [ ] Scheduled collection through official APIs / authorized providers
- [ ] Semantic entity matching with human review
- [ ] Alerts, PDF reports, and audit logging

## Responsible collection / 合规采集

Use official APIs or explicitly authorized collection methods. Respect platform terms, privacy requirements, access controls, and rate limits. Do not present an API completion as a consumer-facing AI search result unless the distinction is explicit.

请使用官方 API 或明确授权的采集方式，遵守平台条款、隐私要求、访问控制及速率限制。除非明确标注差异，不应将 API 文本生成结果包装成消费级 AI 搜索结果。

## License

MIT. See [LICENSE](LICENSE).

Built by **ROHAN Growth Studio (RGS)**.
