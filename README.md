# Go Backend Academy

Version 1.0 · Public educational release

Free, independent Go backend engineering curriculum. Next.js App Router, React and strict TypeScript. Ten phases and 142 roadmap topics mapped directly to 175 published units, each with its own concepts, examples, execution flow, detailed worked explanation, practical verification criteria, exercise, solution and three-question quiz. Each lesson also has a unique downloadable execution/workflow PNG and accessible text equivalent.

## Run locally
Use Node.js 24 and npm:
```sh
npm ci
npm run dev
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run audit
```
Browser tests run against the production build. CI also runs axe accessibility checks in light and dark themes, Lighthouse audits, and Go vulnerability scanning, race tests with disposable PostgreSQL and RabbitMQ services.
## Learning features
- Documentation-style navigation, direct lesson URLs, search, light/dark/system themes, feedback quizzes, bookmarks, browser-local progress, JSON import/export and revision.
- 175 individually authored execution diagrams: static lesson-specific PNGs rendered at build time by Next.js, with state snapshots, alternative paths and a text equivalent. These are illustrative traces, not runtime recordings.
- 24 conceptual simulations: eight direct-manipulation labs plus sixteen distinct step-based execution models covering memory, errors, scheduling, pipelines, context, HTTP, pools, rate limiting and caching. No arbitrary Go execution.
- Searchable cheatsheet and downloadable client-side self-reported completion PDF gated by completion of all units and capstone self-assessment.
- Ten project milestones and runnable Go 1.26.12 educational capstone in `project/bank`, including a concurrent memory ledger, persistent PostgreSQL transfers, registration/password hashing and signed JWTs and rotating refresh sessions, ownership enforcement, transactional outbox and idempotent HTTP/RabbitMQ event consumers, Docker Compose and integration tests.

## Scope and limitations
Every roadmap topic has a direct lesson destination, with extra worked units for related concepts and the full historical 12A.1–12A.14 sequence. The course is an original educational reconstruction, not a verbatim archive of all prior conversations. Some examples are snippets or annotated pseudocode, not standalone compilable programs. The capstone is a local teaching system, not real banking software. The local identity service is not an audited identity provider; the optional RabbitMQ stack is a local teaching instance, not a managed production cluster. Automated axe scans cover eleven core routes in light and dark mode; Lighthouse audits home and a representative lesson. These are sampled automated checks, not a claim of full WCAG certification. Independent human review of every lesson and snippet remains advisable. Certificates are non-accredited and self-reported.

## Architecture
- `app/`: routes and global design tokens
- `components/`: client learning interface and visuals
- `lib/curriculum.ts`, `lib/expansion.ts`, `lib/focused.ts`, `lib/deep-dive.ts`: typed learning content and lesson-specific worked examples
- `lib/progress.ts`: validated progress and simulation transitions
- `tests/`: unit and browser regression tests
- `project/bank/`: Go educational reference and instructions

Progress is local, not verified by a server. Exercise drafts are never executed. Import replaces current progress after confirmation.
