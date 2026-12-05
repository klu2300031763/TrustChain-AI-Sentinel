# TrustChain AI: Sentinel — Phase 1 implementation plan

Planning snapshot: December 5, 2026. Nothing in this document is an implemented feature or measured AI result.

## Environment

| Check | Observed | Implication |
| --- | --- | --- |
| Repository | Only Git metadata; unborn master branch; no remote listed | Start clean; no application or dependencies to migrate. |
| OS | Windows x64, release 10.0.26300, PowerShell | Test the actual Windows setup first. Use npm.cmd when invoking npm from PowerShell. |
| Runtime | Node.js 26.14.0, npm 11.21.3, Git 2.56.1.windows.1; in-memory node:sqlite opened successfully | One runtime for UI, API, tests, and benchmark. Reproduce on a documented pinned Node version; verify native inference separately. |
| Python | python, py, python3 not found on PATH; standard PythonCore registry checks returned no entries | No usable Python verified; not required for this design. |
| CPU | 12th Gen Intel Core i5-12500H, 16 logical processors exposed | Single bounded CPU inference worker; tune threads only after measurement. |
| RAM / disk | 15.69 GiB visible RAM, roughly 0.48 GiB free at one sample; ~306 GiB free in workspace filesystem | Recheck free RAM before loading a model; reserve headroom and keep worker concurrency at one initially. |
| GPU | Intel Iris Xe Graphics identified from PCI registry; no nvidia-smi on PATH; dedicated VRAM and acceleration not verified | Run on CPU; do not report GPU acceleration or a guessed VRAM size. CIM queries were denied; Node/registry provided fallback observations. |

## Official requirements and release checks

- [AI challenge](https://snh.hiringspectov.com/tracks/ai/): connect evidence and provenance to an inspectable decision, estimate confidence, surface conflicts and missing inputs, and emit a machine-readable trace. Compare prediction with outcome, adjust future confidence, and explain errors. The graph and feedback must work, not merely appear in slides.
- [Rules](https://snh.hiringspectov.com/rules/): eligible students with confirmed individual registration submit under their selected track. Work must be original and functional; permitted third-party tools/data/models must be licensed and materially disclosed. No fabricated demos/results, plagiarism, manipulation, or confidential material. The participant owns submission accuracy, access, deadlines, and backups. Build window December 1–6; judging December 7–13; winners announced December 14. Monitor organizer communications for changes. Published judging weights: technical 25%, innovation 20%, impact 20%, UX 15%, feasibility 10%, presentation 10%. Prioritize the working audit loop and one clear, reproducible demonstration.
- [Submission form](https://snh.hiringspectov.com/submission/): selected participants supply actual Registration ID and Project ID, full name, email, 10-digit Indian mobile, problem statement, solution, technologies, viewable Google Drive PDF/presentation, accessible source repo, and demo video link (max five minutes). The participant has clarified that their Project ID is their registered email ID; keep the actual address private and do not commit it. Verify exact cutoff and credentials from official communications, not placeholders. Before any authorized submission, check link access from an evaluator-equivalent session. No publishing or form interaction in Phase 1.
- [Deck format](https://snh.hiringspectov.com/submission/format/): in order: (1) name, track, Project ID, title; (2) challenge, stakeholder, operational relevance; (3) architecture, stack, work built during event; (4) AI approach and components; (5) value, differentiators and demo flow. Append AI checklist: model/provider, datasets, fine-tuning, training time, actual token usage for 2–3 scenarios, end-to-end latency, GPU and memory, embedding/vector storage, RAG/agent/multimodal details. Mark inapplicable items explicitly; report feedback-update timing separately from model training. The Project ID is the participant's registered email ID; the actual address is intentionally not stored in this workspace.

## Product and stack

**User and decision:** A service desk lead triages a post-deployment outage. Sentinel ranks a bounded catalogue: recommend rollback review, recommend continued investigation, or escalate to the incident commander. It predicts a defined outcome (e.g. service restored to the specified SLO within 30 minutes of the selected action). It can abstain and ask for a concrete item, such as tenant-scoped telemetry or a rollback readiness check. No action is executed.

**Stack:** npm-locked TypeScript; React + Vite + React Flow for a responsive workbench; Node.js + Fastify + Zod for HTTP and schemas; built-in SQLite and crypto for persistence and audit; Transformers.js + ONNX Runtime for local inference in one worker; Node test runner and a CLI benchmark sharing the production engine. No API key, cloud database, hosted model, Python, Docker, or GPU required. Use a local runtime data directory outside OneDrive sync (configurable) for SQLite/WAL and model cache when developing. Candidate: quantized [DistilBERT MNLI ONNX](https://huggingface.co/Xenova/distilbert-base-uncased-mnli); [runtime reference](https://huggingface.co/docs/transformers.js/en/tutorials/node). Verify upstream and converted-weight terms, pin revisions/artifacts/checksums and test the actual package/runtime compatibility before committing to a model. No assumption that download, licensing, or inference has already passed.

## Architecture and trace

```mermaid
flowchart LR
    UI[Incident workbench] --> API[Validated HTTP API]
    API --> E[Provenance and bounded evidence selection]
    E --> N[Local NLI scores]
    N --> S[Evidence graph and candidate ranking]
    S --> P[Policy and uncertainty gates]
    P --> A[Versioned trace and audit ledger]
    A --> H[Human review and recorded action]
    H --> O[Verified outcome and error attribution]
    O --> C[Versioned confidence update]
    C --> S
```

1. **Ingest and scope:** accept incident metadata and timestamped evidence statements from monitoring, deployment records, and operator reports via a validated form/JSON import. Keep immutable revisions with stable IDs, issuer, origin reference, service/tenant, observed/received times, content hash, and trust origin. Treat submitted source labels as claims unless verified. Preserve exact snippets; deduplicate by lineage and compare only aligned entities, predicates and compatible observation windows. Exclude out-of-scope evidence with reasons. Cap candidate pairs by scope and surface unchecked/truncated inputs instead of implying exhaustive review.
2. **AI decisions:** run real paired premise/hypothesis tokenization and three-way NLI (entails/neutral/contradicts) for evidence pairs and candidate claims; use configured model label mapping, comparable pair selection and directional scores. Combine support for action prerequisites and counterevidence into a ranked shortlist; changing admissible natural-language evidence must be able to change the ranking. Neutral/unexamined is not disagreement or proof. Reuse one warmed model and cache by ordered pair, preprocessing and model revision. Model failure returns review-required/degraded, not a synthetic AI result.
3. **Self-audit and gating:** reliability combines configured source trust, freshness and independent corroboration; log each term and keep severity separate from confidence. Record support, conflict, coverage and decision margin alongside raw ranking and predicted success probability. Start with explicitly provisional shrinkage estimates, not claims of calibration. Every critical evidence requirement is checked for relevant, current support; otherwise list the missing item and why. Example policy: rollback review is blocked pending verified rollback readiness; a high-impact case requires incident commander review. Policy checks return pass/fail/unknown with versioned rule IDs; hard checks cannot be bypassed by confidence or reviewer override. Close scores, major conflicts or sparse evidence route to review.
4. **Trace and review:** structured JSON explains evaluated facts, features, rules and verdict, not model chain-of-thought. Graph nodes represent evidence, claims, requirements, rules, candidates, decision, review and outcome; typed edges show supports, conflicts, provenance, requires and evaluated-against. Trace stores schema/model/config/score/policy versions, evidence revisions, evaluated pairs and reasons, candidate scores, thresholds, predicted event/horizon, reviewer disposition and telemetry. Let a local reviewer approve eligible advice, reject, add evidence or record a separate manual action with reason. Reanalysis creates a new linked snapshot. Show named local reviewer attribution; do not claim enterprise identity verification without an identity provider.
5. **Integrity:** append canonical JSON events with sequence, timestamp, actor, event type, payload digest and previous event hash using SHA-256. Write events and materialized state transactionally; guard duplicate submissions with unique idempotency keys. Verify chain order/content on export or inspection; export head hash and count as a separately retained checkpoint. Detect edits/reordering and checkpointed truncation; a privileged party who can rewrite both ledger and checkpoint is outside this prototype's guarantee. Never describe hash chaining alone as immutable.
6. **Outcome learning:** freeze predictions before observing outcomes. Record actual action, start time, observed SLO result at horizon, supporting evidence and verification. Do not train on mismatched actions, unverified outcomes or unresolved windows. Use a versioned Beta-Binomial success estimate by action and predeclared confidence band, shrinking sparse cohorts toward a fixed prior; update once per eligible incident outcome. Expose cohort counts and posterior uncertainty; replay outcomes on correction rather than editing history. Keep original decisions frozen. Report calibration and selection bias; do not infer causal treatment effects from outcomes after human review.
7. **Error attribution and differentiator:** compare the frozen trace against postmortem evidence. Offer evidence-linked candidates (stale/missing input, missed conflict, semantic misclassification, incorrect policy evaluation, reviewer action mismatch, or unknown); record confirmation separately from hypotheses. Add an **evidence-removal replay**: recompute the same recommendation without one disputed source or with a proposed verified replacement, keeping model, policy and calibration fixed. Highlight changed nodes, gates and ranks; don't rewrite the original or claim real-world causal effect.

## Interfaces and experience

- API surface: intake/list/get incidents, create analysis snapshot, fetch snapshot/graph, submit review, record/verify outcome, replay, export/verify audit and retrieve benchmark runs. Mutations validate version and idempotency; conflicts and worker failures are explicit. Keep loopback-only for the prototype; validated inputs and no real integrations.
- Workbench: incident list and severity, recommendation and confidence factors, interactive evidence map with filter, zoom and selectable evidence, linked source inspector, review queue, and timeline/benchmarks. On narrow screens stack views and provide an accessible graph-equivalent list. Label conflict and uncertainty in text, not color alone; support keyboard review and distinguish loading, no result, and degraded states.

## Execution order and gates

| Sequence | Time box after development authorization | Definition of done |
| --- | --- | --- |
| 1. Prove inference | 45–75 min | Pin dependencies & model; classify real support/contradiction/neutral pairs, check label mapping, input tokens, CPU latency, memory and offline cached startup. If native backend fails, test compatible pinned Node or ONNX WASM CPU; if candidate model is unusable, test another licensed compact NLI model. Do not present deterministic fallback as completion. |
| 2. Build vertical slice | 2–3 h | Intake → real inference → policy gate → graph/trace → review → verified outcome → future confidence change. Start with one service and a narrow incident catalogue. |
| 3. Complete audit and UX | 2–3 h | Conflict, policy-blocked and missing-data paths, integrity verification, attribution, and interactive responsive workbench. Add replay only after mandatory flow is reliable. |
| 4. Measure and harden | 1–2 h | Run fixed evaluation, capture raw logs, verify cold/warm behavior, failure states, policy boundaries, tamper detection, duplicate outcomes, and mobile/desktop review. |
| 5. Package locally | 1–2 h plus deadline buffer | Clean-start README, local backups, versioned benchmark report, deck and staged video. Confirm participant credentials/cutoff privately. Retain time for authorized publishing and link verification; never assume the cutoff is midnight. |

Budget is an estimate, not a promise. If time tight, drop advanced replay/visual effects/integrations before dropping model-driven ranking, the graph, policy, audit, learning, or actual benchmarks.

## Verification and benchmark protocol

- Create original, labeled simulated cases: supported rollback, credible same-window evidence conflict, missing preflight and scope/time false positives. Use separate labeled development and locked evaluation sets by incident family to prevent paraphrase leakage. Evaluate unseen text; report case counts, labeling method and limitations. Keep simulated outcomes visibly distinct from real-world evidence.
- Compare keyword/rule-only baseline with NLI alone and NLI plus audit gates on the same held-out case IDs. Report decision match, conflict precision/recall/F1, unsafe recommendations, review coverage/abstention and accuracy on decided cases with denominators. Compare frozen vs feedback-adjusted probabilities chronologically (predict before reveal), report Brier score and cohort counts; do not tune on holdout or claim improvement if none is measured.
- Capture real tokenizer non-padding input counts including special tokens for each inference pair (truncation and cache hits separately). Report 2–3 scenario totals, model-inferred vs cached pairs and zero generated text tokens for the classifier. Measure worker initialization, model inference, end-to-end HTTP and optionally UI paint using monotonic clocks; publish cold/warm samples, p50/p95 and sample counts or note insufficient samples. Log runtime/model/hardware, CPU execution, process memory and repetition settings. Compare on the same hardware and report failures and timeouts. Save raw JSON and derived summary; never fill missing measurements with estimates.
- Functional gates: real model integration and policy-negative tests; reviewer transitions; snapshot reproducibility; concurrent/duplicate outcome idempotency; audit mutation, reorder and truncation against checkpoint; invalid input and model unavailable; keyboard and mobile interaction. Review the traceability matrix against artifacts before claiming completion.
