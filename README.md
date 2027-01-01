# Go Backend Academy

Free, independent Go backend engineering curriculum. Next.js App Router, React and strict TypeScript. Ten phases and 142 roadmap topics grouped into 68 published units, each with its own concepts, examples, execution flow, exercise, solution and three-question quiz.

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
```
Browser tests run against the production build. CI also runs the Go capstone tests.
## Learning features
- Documentation-style navigation, direct lesson URLs, search, light/dark/system themes, feedback quizzes, bookmarks, browser-local progress, JSON import/export and revision.
- Eight conceptual simulations: channels, cancellation, worker pools, select, pointer copy, WaitGroup, mutex and atomic transaction. No arbitrary Go execution.
- Searchable cheatsheet and downloadable client-side self-reported completion PDF gated by completion of all units and capstone self-assessment.
- Ten project milestones and runnable Go 1.25 educational capstone in `project/bank`, including a concurrent in-memory ledger, idempotent transfer API, input validation, demo authorization, graceful shutdown, race tests, Dockerfile and PostgreSQL schema.

## Scope and limitations
The lessons group related roadmap topics rather than claiming to reproduce every historical transcript. Some examples are snippets or annotated pseudocode, not standalone compilable programs. The capstone is not real banking software; durable PostgreSQL integration, production identity, external queues, and distributed services remain guided extensions. Simulation coverage focuses on eight key concepts; the larger simulation catalogue, independent content review, formal accessibility/performance audits and advanced project integrations remain follow-up work. Certificates are non-accredited and self-reported.

## Architecture
- `app/`: routes and global design tokens
- `components/`: client learning interface and visuals
- `lib/curriculum.ts`, `lib/expansion.ts`: typed learning content
- `lib/progress.ts`: validated progress and simulation transitions
- `tests/`: unit and browser regression tests
- `project/bank/`: Go educational reference and instructions

Progress is local, not verified by a server. Exercise drafts are never executed. Import replaces current progress after confirmation.
