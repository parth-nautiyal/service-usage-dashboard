# Service Usage Dashboard

A small full-stack dashboard for an operations lead to review 30 days of usage, reliability, latency, and validated cost across eight services.

## Run locally

Requires Node.js 20 or later and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The API is served by the same Next.js app; no database or separate backend process is required.

## Dashboard

The page includes:

- Total requests, weighted error rate, and validated cost for the selected service or all services.
- A service filter that updates the summary, latency chart, and service table.
- An API-backed date range filter that updates those same metrics.
- A service-name search limited to the health table; it does not change dashboard totals.
- A Search trend callout when both weekly weighted error rate and endpoint p95 have increased.
- A chart of each service's latest p95 latency observation.
- A service health table and dataset-wide data-quality notes.
- A non-blocking loading indicator that keeps the last results visible while filters update, plus initial loading, error, and empty states.
- Responsive and keyboard-accessible controls.

The dashboard uses Next.js App Router, TypeScript, Tailwind CSS, Recharts, and Lucide React.

## API

`GET /api/usage` returns normalized records, service options, summary metrics, per-service summaries, data-quality issues, records held out for review, the selected range, and a dataset-wide Search insight.

```text
GET /api/usage?service=search&startDate=2026-10-17&endDate=2026-10-30
```

The `service` filter is case-insensitive. `startDate` and `endDate` are optional ISO dates bounded by the dataset's available range; omitted dates default to the full range. Invalid filters return `400` with `INVALID_SERVICE_FILTER` or `INVALID_DATE_RANGE`. The response summary is recalculated for selected services and dates. The `insight` field remains dataset-wide so service and date filters do not conceal the trend.

## Data handling

The source file is preserved at [`src/data/service-usage.json`](src/data/service-usage.json). The cleaning and validation logic lives in [`src/lib/usage-data.ts`](src/lib/usage-data.ts); calculations are in [`src/lib/usage-metrics.ts`](src/lib/usage-metrics.ts).

The source contains 241 rows. The normalization layer makes these decisions:

- Removes one exact duplicate `payments-api` row from October 12.
- Normalizes service-name casing. On October 19, a differently valued `Payments-API` row conflicts with the canonical `payments-api` row and resembles a missing `web-gateway` row. It is held out for review instead of being reassigned. The missing `web-gateway` service-day is also reported.
- Preserves the two `null` p95 values and reports them as unavailable; it does not invent latency values.
- Preserves the negative `search` cost (`-$130.28`) and flags it for review. Validated cost totals exclude that record until its meaning is confirmed.
- Rejects invalid records and reports missing service-day coverage.

The result contains 239 records for service-level metrics and one quarantined conflicting record. Aggregate error rate is total errors divided by total requests; it is `null` when there are no requests. Cost is summed from validated records only. Daily p95 values are not averaged: summaries and the chart use the latest individual observation, including `N/A` when the latest observation is missing.

The Search insight compares the two latest complete seven-day windows. It appears only when Search has full daily coverage in both weeks, its weighted error rate increases, and the observed p95 on the two week-ending dates increases in the same region. It compares those endpoint observations directly and does not average daily percentiles or apply an unsupported SLO threshold.

## Project structure

- `src/app/` — dashboard page and API Route Handler.
- `src/components/dashboard/` — dashboard cards, chart, table, insight, and data-quality panel.
- `src/data/` — original JSON dataset.
- `src/lib/` — runtime validation, normalization, query parsing, formatting, insight detection, and metric calculations.
- `src/types/` — API response types.
- `tests/` — Vitest tests for data handling, metrics, and API behavior.

## Quality checks

```bash
npm run lint
npm run typecheck
npm run test
npm run format:check
npm run build
```

`npm run format` applies Prettier formatting. If the default Turbopack production build is blocked by the local environment, the bundled Webpack build can be checked with `npm run build -- --webpack`.

## Tests

The Vitest suite covers duplicate removal, conflicting labels, missing latency, negative cost, invalid and empty input, zero requests, weighted error-rate calculation, latest p95 handling, API service/date filtering and errors, query validation, and insight conditions.

## Assumptions and next improvement

There are no supplied service-level objectives, so the dashboard shows measurements without assigning pass/fail health statuses. One thing I would change next is to confirm the October 19 service label and negative-cost meaning with the data owner before changing how those records are attributed.
