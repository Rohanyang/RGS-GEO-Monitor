# RGS GEO Monitor

**An open-source AI Search Visibility Monitor for B2B Brands.**

RGS GEO Monitor is an early-stage, transparent GEO (Generative Engine Optimization) monitoring project. It helps teams organize AI answer samples, review brand mentions, inspect cited URLs, and compare visibility across AI platforms.

> **Current status:** Local MVP. The first version uses manually captured answers and local SQLite storage. It does not automatically crawl AI platforms or claim platform-wide visibility.

## Features

- Record AI answers with platform, model/mode, prompt, timestamp, region, and collection method.
- Configure brand names, aliases, and competitors.
- Detect literal brand and competitor mentions.
- Extract URLs and citation domains from saved answers.
- Review samples and export observations to CSV.
- Keep collection provenance and limitations visible.

## Quick start

Requires Python 3.10+.

```bash
git clone https://github.com/Rohanyang/RGS-GEO-Monitor.git
cd RGS-GEO-Monitor

python -m venv .venv
# macOS / Linux
source .venv/bin/activate
# Windows PowerShell
# .venv\\Scripts\\Activate.ps1

pip install -r requirements.txt
streamlit run app.py
```

The local database `geo_monitor.db` is created automatically on first launch and is excluded from Git.

## Metrics

- **Brand mention rate:** samples containing the configured brand name or aliases divided by all samples in the current dataset.
- **Citation URL count:** URLs detected in answer text. This is not a measure of citation authority or ranking.
- **Citation domains:** hostnames extracted from detected URLs.
- **Competitor mentions:** literal string matches against configured competitor names.

These are sample-based indicators, not proof of ranking, recommendation causality, or business impact. For meaningful comparisons, keep prompts, platforms, region, language, account state, and search mode consistent across sampling rounds.

## Roadmap

- [x] Manual sample capture and local database
- [x] Brand / competitor mention detection
- [x] Citation URL and domain extraction
- [x] CSV export
- [ ] Prompt libraries and repeatable sampling batches
- [ ] Manual review for ambiguous brand matches
- [ ] Official API / authorized provider adapters
- [ ] Scheduled sampling and historical trend views
- [ ] Multi-user deployment and project permissions

## Responsible data collection

Use official APIs or explicitly authorized collection methods. Respect platform terms, privacy requirements, access controls, and rate limits. Do not treat API-generated answers as equivalent to consumer-facing AI search results unless the distinction is clearly documented.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the current design and future adapter contract.

## License

MIT. See [LICENSE](LICENSE).

---

Built by **ROHAN Growth Studio (RGS)**.
