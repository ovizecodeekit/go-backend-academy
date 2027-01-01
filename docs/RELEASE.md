# Release validation and operations

The public website is a static-rendered Next.js learning application. No learner
accounts, payment, server-side grading or real Go execution are provided. Local
progress and drafts belong to the browser; only progress/bookmarks/quiz history
are included in the JSON export. Certificates are self-reported, not accredited.
The Go capstone is a separate runnable local teaching environment.

## Release gates

- npm production-dependency audit, strict TypeScript, content/progress tests, production build.
- Playwright: learner journey, mobile navigation, theme persistence, revision,
  certificate download, simulation state, JSON import, direct lesson/phase HTTP
  routes, 404 and security headers.
- Automated axe WCAG rule scans on eleven core views in both color themes and
  mobile keyboard/overflow checks. These scans do not certify WCAG conformance.
- Lighthouse on the production-build home and representative channel lesson;
  CI stores JSON reports for regression investigation. Lab scores are not
  field measurements for all devices.
- Go dependency integrity, govulncheck, race tests, vet, build, disposable
  PostgreSQL/RabbitMQ integration tests, Compose config and image build.
- Merge only the verified head; confirm Vercel production alias points to the
  expected main commit; smoke-test live learning URL.

## Release and rollback

1. Create a focused feature branch/PR. Run checks above and inspect failures.
2. Merge when the expected head is green. Confirm Vercel's production deployment
   is READY and matches the main commit. Open a lesson and test navigation.
3. If a regression occurs, revert the change in Git or promote a previous known
   good Vercel build, keeping progress schema compatibility. Never clear learner
   local storage as part of a routine deployment.
4. Keep lesson IDs stable. New units can increase the certificate requirement;
   existing per-unit progress remains intact. Never fabricate historical quiz scores.
5. Review Go and npm dependencies regularly, including toolchain patch releases.

## Content and safety

Each roadmap topic maps to a published lesson; the original 12A sequence has
stable IDs. Examples may be fragments, shell/SQL commands or explicit sketches.
Selected Go examples and the runnable reference are compiler-tested, but not
every displayed fragment is a standalone program. Human editorial review and
manual screen-reader testing remain recommended before claiming formal
educational or accessibility accreditation. Keep capstone services local and
use fictional data; they are not intended for real money.
