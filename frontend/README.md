# Frontend demo

This directory contains a standalone, responsive SaaS-style product UI prototype.

## Preview locally

Open `index.html` in a modern browser, or serve the folder:

```bash
cd frontend
python -m http.server 8080
```

Then visit http://localhost:8080.

## Important

- This is a presentation/demo frontend using illustrative sample data.
- UI interactions such as navigation, modal dialogs, search filtering, and demo toasts work in the browser.
- It is not connected to the Streamlit/SQLite MVP or a production API.
- Metrics, brand names, platform results, and citation domains are mock data and must not be presented as real customer results.
- Connect the interface to authenticated APIs and real, provenance-preserving observations before using it for client reporting.

## Product direction

The prototype is designed around a non-technical buyer's first impression: brand overview, AI platform visibility, competitor comparison, source analysis, prompt library, and reporting. Real backend capabilities can be integrated incrementally without changing the information architecture.
