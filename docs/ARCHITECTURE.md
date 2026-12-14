# Architecture

## Current MVP

- Streamlit UI
- SQLite local database
- Manual answer capture / authorized API result import by a human operator
- Rule-based brand and competitor matching
- URL and domain extraction
- CSV export

The current app does not make requests to AI platforms and does not claim automated coverage.

## Observation record

Each observation stores:

- sampled_at (UTC timestamp)
- brand and aliases at capture time
- competitors at capture time
- platform and model/search mode
- original prompt and answer
- collection method
- region/language context
- operator notes

## Future provider adapter contract

A future adapter should return a normalized observation without hiding provenance:

```python
{
    "platform": "provider-name",
    "model_version": "exact-model-or-mode",
    "prompt": "original prompt",
    "answer": "verbatim answer",
    "sampled_at": "ISO-8601 timestamp",
    "region": "region/language",
    "collection_method": "official_api|authorized_provider|manual",
    "raw_metadata": {}
}
```

Adapters must use official APIs or explicitly authorized collection methods. Do not bypass authentication, access controls, rate limits, or platform terms.

## Planned milestones

1. Improve alias matching and manual review of false positives.
2. Add prompt sets, repeatable sampling batches, and filters.
3. Add source URL normalization and citation review.
4. Add provider adapters where official or authorized access exists.
5. Add scheduled jobs, user accounts, and multi-project tenancy only after data quality and legal constraints are established.
