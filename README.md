# RGS GEO Monitor

**An open-source AI Search Visibility Monitor for B2B Brands.**

RGS GEO Monitor is an early-stage GEO workspace for organizing AI answer samples, measuring brand visibility in those samples, reviewing competitors, and tracing cited sources.

> **Current status:** Local functional MVP. The application uses Streamlit and SQLite. AI answers are entered manually or imported by an operator from an official API / authorized data provider. It does not autonomously crawl consumer AI platforms.

## Frontend demo\n\nA standalone, responsive SaaS-style UI prototype is available in [`frontend/`](frontend/). Open `frontend/index.html` in a browser or run `python -m http.server 8080` from that directory. It includes interactive navigation, filters, sample dashboards, prompt library, competitor analysis, source intelligence, reports, and brand settings. All dashboard figures, brand examples, and evidence-review answers are illustrative mock data. Evidence-review actions are stored in the current browser only.\n\nA GitHub Actions workflow is included for GitHub Pages deployment. In repository Settings → Pages, select **GitHub Actions** as the build/deployment source; the workflow will publish the contents of `frontend/` after a matching push.\n\n## Product modules

- **Overview:** sample volume, brand mention rate, citation URL/domain counts, platform breakdown, and time trend.
- **AI Monitoring:** capture, search, inspect, and delete original answer observations with provenance metadata.
- **Prompt Library:** maintain reusable questions by intent, language, and priority; associate samples with saved prompts.
- **Evidence Review:** extract literal brand/competitor matches and URLs, then store human-reviewed brand context, factual accuracy, competitor presentation, issue labels, and reviewer notes against each original observation.
- **Competitive Intelligence:** compare literal brand/competitor mentions across the same observation set.
- **Source Intelligence:** extract citation URLs and domains, with platform and prompt context.
- **Report Center:** export observation evidence and source datasets as CSV / JSON.
- **Workspace Settings:** manage projects, official website, brand aliases, competitors, and description.

## Quick start

Requires Python 3.10+.

```bash
git clone https://github.com/Rohanyang/RGS-GEO-Monitor.git
cd RGS-GEO-Monitor
python -m venv .venv
# macOS / Linux
source .venv/bin/activate
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
streamlit run app.py
```

The local SQLite database `geo_monitor.db` is created automatically. Existing local data from the first prototype is migrated into a default workspace when possible.

## Metric definitions

- **Brand mention rate:** observations containing the configured brand name or aliases divided by all observations in the selected dataset.
- **Citation URLs:** URLs detected in answer text. This is not a measure of citation authority or ranking.
- **Citation domains:** unique hostnames extracted from detected URLs.
- **Competitor coverage:** observations containing a configured competitor name divided by all observations in the selected dataset.

Metrics are sample-based. They are not platform-wide recommendation rates, rankings, share of voice, or proof of business impact. Literal string matching may miss semantic mentions or create false positives.

## Data quality requirements

For useful comparisons, keep the prompt set, platform, model/search mode, region, language, account state, and collection method consistent. Store the full answer and original URL evidence. Clearly distinguish official API results from consumer-facing AI search results.

## Architecture

- `app.py`: Streamlit UI and application workflows.
- `db.py`: SQLite persistence, project/prompt/observation operations, and first-version schema migration.
- `docs/ARCHITECTURE.md`: data model, collection provenance, and future production architecture.

## Roadmap

- [x] Project/workspace management
- [x] Prompt library
- [x] Manual observation capture and provenance
- [x] Mention and citation extraction
- [x] Competitor comparison and CSV/JSON exports
- [x] Rule-based evidence extraction with persistent human review records
- [ ] Semantic brand/entity matching with human review
- [ ] Scheduled monitoring via official APIs / authorized providers
- [ ] Multi-user authentication, role permissions, and cloud database
- [ ] PDF client reports and alerting
- [ ] Provider adapters and reproducible sampling batches

## Responsible collection

Use official APIs or explicitly authorized collection methods. Respect platform terms, privacy requirements, access controls, and rate limits. Do not equate an API completion with a consumer AI search result unless the distinction is documented.

## License

MIT. See [LICENSE](LICENSE).

Built by **ROHAN Growth Studio (RGS)**.
