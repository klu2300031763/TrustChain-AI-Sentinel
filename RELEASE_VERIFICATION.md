# Release verification

Date: December 5, 2026. Baseline checkpoint preserved: `bbd66f5`.

## Commands and results

```powershell
npm.cmd ci --ignore-scripts --dry-run
npm.cmd run check
npm.cmd test
$env:SENTINEL_RUN_MODEL_TEST='1'; npm.cmd test
npm.cmd run build
npm.cmd run build:web
npm.cmd audit --omit=dev --audit-level=high
```

The lockfile dry-run completed and listed the expected locked package set. A first Windows install encountered `EPERM` while a project Vite process held a native Rollup/esbuild binary. The project-specific Node processes were stopped safely, then a clean `npm.cmd ci --ignore-scripts` completed successfully (`228 packages added`, `229 audited`). Type checking, production TypeScript compilation, Vite build, default tests (8 passed, 1 opt-in skip), and model-enabled tests (9 passed) then succeeded. The audit reported four high-severity transitive/direct advisories; details and mitigations are in [`submission-assets/SECURITY_REVIEW.md`](./submission-assets/SECURITY_REVIEW.md). No forced upgrade was applied.

## Application verification

- Clean API/dashboard launch succeeded on `127.0.0.1:8787` and `localhost:5173`.
- Cached local NLI returned `transformers.js`, `onnxruntime CPU`, and the verified model revision.
- Demo A returned APPROVE, Demo B returned ESCALATE with same-scope conflict edges, and Demo C returned REJECT with a failed deterministic authorization policy.
- Evidence graph, counterfactual replay, review/outcome feedback, attribution, and audit explorer were exercised.
- A clean browser reload produced only Vite connection/debug and React DevTools informational messages; no application console errors were observed.
- Current displayed metrics are trace-derived runtime values or benchmark artifact values; no dashboard metric is a hardcoded performance claim.

## Release contents/exclusions

Tracked source, lockfile, synthetic artifacts, model documentation, benchmark outputs, screenshots, diagrams, and submission materials are included. `.gitignore` excludes `node_modules/`, `dist/`, `.env*`, `data/`, SQLite files, caches, and build output. Registration email/ID, credentials, private databases, and model caches are not included. The upstream Typeform model card reports an unknown license; model weights are not redistributed and this remains a release-review item.

## Submission readiness

The official form asks for registration/project identity, problem/solution/technologies, a viewable deck, source repository, and a demo video of at most five minutes. The presentation materials map the required five-section order and AI checklist. Final upload/submission remains blocked until participant authorization.

## Known limitations

Synthetic benchmark results do not establish production accuracy. The model uses the `main` revision rather than an immutable upstream commit. Local SQLite has no external notarization or multi-user conflict resolution. Dependency advisories remain unresolved pending a validated major-runtime migration.
