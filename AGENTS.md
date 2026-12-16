<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project engineering guidance

- Follow the installed Next.js documentation before using framework-specific APIs. Use the App Router, strict TypeScript, and Server Components by default; add Client Components only for interaction.
- Keep the project proportionate to this take-home. Use small focused modules, pure data functions, semantic accessible UI, and Tailwind. Use Recharts for charts and Lucide React for icons when those UI features are added; avoid unused dependencies.
- Preserve `src/data/service-usage.json` as the source dataset. Validate unknown input at runtime and keep cleaning and calculations outside React components and route handlers.
- Data rules: remove exact duplicate rows; normalize service names case-insensitively; quarantine conflicting date/service/region rows instead of guessing; preserve null latency and omit it from latency calculations; flag negative cost and exclude it from validated cost totals pending clarification.
- Calculate aggregate error rate as total errors divided by total requests, guard zero denominators, and do not average daily p95 values. Report missing service/day coverage and keep data-quality decisions visible.
- Use explicit domain/API/component types, avoid `any`, use `@/` imports for application code, and handle nullable data explicitly.
- Add focused Vitest tests for data transformations and calculations. Before finishing a feature, run `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run format:check`; fix issues introduced by the change.
- Keep README setup and assumptions current. Use focused Conventional Commit messages when commits are requested. Do not add secrets, generated output, or unrelated changes.
