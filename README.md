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
- A chart of each service's latest p95 latency observation.
- A service health table and dataset-wide data-quality notes.
- Loading, error, and empty states with responsive and keyboard-accessible controls.

The dashboard uses Next.js App Router, TypeScript, Tailwind CSS, Recharts, and Lucide React.

## API

`GET /api/usage` returns normalized records, service options, summary metrics, per-service summaries, data-quality issues, and records held out for review.

```text
GET /api/usage?service=search
```

The `service` filter is case-insensitive. An unsupported service returns `400` with an `INVALID_SERVICE_FILTER` error. The response summary is recalculated for the selected service.

## Data handling

The source file is preserved at [`src/data/service-usage.json`](src/data/service-usage.json). The cleaning and validation logic lives in [`src/lib/usage-data.ts`](src/lib/usage-data.ts); calculations are in [`src/lib/usage-metrics.ts`](src/lib/usage-metrics.ts).

The source contains 241 rows. The normalization layer makes these decisions:

- Removes one exact duplicate `payments-api` row from October 12.
- Normalizes service-name casing. On October 19, a differently valued `Payments-API` row conflicts with the canonical `payments-api` row and resembles a missing `web-gateway` row. It is held out for review instead of being reassigned. The missing `web-gateway` service-day is also reported.
- Preserves the two `null` p95 values and reports them as unavailable; it does not invent latency values.
- Preserves the negative `search` cost (`-$130.28`) and flags it for review. Validated cost totals exclude that record until its meaning is confirmed.
- Rejects invalid records and reports missing service-day coverage.

The result contains 239 records for service-level metrics and one quarantined conflicting record. Aggregate error rate is total errors divided by total requests; it is `null` when there are no requests. Cost is summed from validated records only. Daily p95 values are not averaged: summaries and the chart use the latest individual observation, including `N/A` when the latest observation is missing.

## Project structure

- `src/app/` — dashboard page and API Route Handler.
- `src/components/dashboard/` — dashboard cards, chart, table, and data-quality panel.
- `src/data/` — original JSON dataset.
- `src/lib/` — runtime validation, normalization, formatting, and metric calculations.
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

The Vitest suite covers duplicate removal, conflicting labels, missing latency, negative cost, invalid and empty input, zero requests, weighted error-rate calculation, latest p95 handling, and API filtering/error responses.

## Assumptions and next improvement

There are no supplied service-level objectives, so the dashboard shows measurements without assigning pass/fail health statuses. The next improvement would be to confirm the October 19 label and negative-cost meaning with the data owner, then add an explicit week-over-week degradation insight.
