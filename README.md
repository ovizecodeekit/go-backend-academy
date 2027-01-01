# Go Backend Academy

An independent, free Go backend learning website. Next.js App Router, React and strict TypeScript. The first implementation is a **foundation release**, not the completed v1 curriculum.

## Run locally
Use Node.js 24 and npm:
```sh
npm ci
npm run dev
npm run typecheck
npm test
npm run build
```

## Current scope
- Ten-phase roadmap, with 24 published lesson units (including 12A parts 1–12); other topics are roadmap outlines.
- Documentation-style navigation, direct lesson URLs, search, light/dark/system themes, quizzes, bookmarks, browser-local progress, JSON import/export and revision.
- Four conceptual simulations: buffered channels, cancellation, worker pools and select. No Go runtime or arbitrary execution.
- Bank Account milestone outlines and Go reference snippets.
- Printed/PDF study record for completed published material. Full-course certificate is intentionally disabled until all required curriculum content and capstone are available.

## Remaining v1 work
Write remaining detailed lessons and exercises, expand simulation library, verify prior historical lesson numbering, author and test complete capstone source, add automated browser/accessibility tests and full-course PDF certificate, deploy. Code snippets are illustrative fragments unless explicitly shown as complete programs. No claim of production financial suitability.

## Architecture
- `app/`: Next routes and global design tokens
- `components/`: client learning interface, quiz and simulation UI
- `lib/curriculum.ts`: typed course content
- `lib/progress.ts`: validated progress and simulation transitions
- `tests/`: regression tests using Node test runner

Progress is local to the browser and not a verified credential. Only quiz answers and self-assessment are tracked; Go code drafts are never executed. Import replaces current progress after confirmation.
