# Likely jury questions and accurate answers

1. **What challenge does this solve?** SNH-AI-05: a self-auditing AI decision engine that exposes evidence, conflicts, uncertainty, policy constraints, outcomes, and learning.
2. **Is the AI genuine?** Yes. Production traces use Transformers.js paired sequence classification with the cached ONNX model and report the provider; fallback is explicitly labeled.
3. **Which model is used?** `Xenova/distilbert-base-uncased-mnli`, requested revision `main`, q8 ONNX weights, ONNX Runtime CPU.
4. **What are the labels?** Configuration mapping is 0 entailment, 1 neutral, 2 contradiction.
5. **What happens offline?** If the complete cache is unavailable, the deterministic fallback runs visibly as fallback and marks the trace review-required.
6. **How is contradiction detected?** Same-scope/time evidence is sent through NLI and then checked independently for relevance, status polarity, negation, and numeric inconsistencies.
7. **How are false positives reduced?** Low-overlap, different-scope, and out-of-window evidence is treated as unrelated; possible conflicts are not counted as confirmed graph conflicts.
8. **How are false negatives handled?** Independent status, negation, and numeric checks can confirm a conflict even when NLI confidence is imperfect.
9. **Is the model fine-tuned for incidents?** No. It is a general MNLI model; incident-specific safeguards are deterministic and the limitation is disclosed.
10. **What is the confidence score?** A transparent heuristic combining support, conflict, coverage, missing evidence, reliability, and score margin; it is not a calibrated probability.
11. **How does uncertainty work?** Missing requirements and close candidate margins raise uncertainty; the trace exposes the factors.
12. **Can the model approve an unauthorized action?** No. Deterministic policy checks are independent and explicit authorization failure forces REJECT.
13. **What is the human role?** Reviewers record approve/reject dispositions, reasons, verified outcomes, and error-attribution notes.
14. **How does feedback change behavior?** Verified outcomes update candidate/source success-failure cohorts stored in SQLite; later source weights change subsequent confidence/ranking.
15. **Can decisions be replayed?** Yes. Stored evidence snapshots can be replayed with evidence removed or replaced while preserving the original trace.
16. **What makes the audit trail tamper-evident?** Each event hashes its payload and previous event hash; checkpoints are persisted and validated after restart.
17. **Is it tamper-proof?** No. It is local tamper-evident logging, not external notarization or a trusted hardware security boundary.
18. **Where is data stored?** Local SQLite under the configured data directory; the database is ignored and not part of release assets.
19. **Does it connect to production systems?** No. It is advisory-only and has no production actuator or incident-system integration.
20. **What data was used?** Original synthetic enterprise IT scenarios; no private incident data.
21. **How was leakage prevented?** Calibration and held-out cases are generated as separate splits; feedback is not applied to held-out evaluation and held-out labels are not edited.
22. **What are the fresh benchmark results?** Held-out macro F1 1.000; contradiction precision/recall/F1 0.500/1.000/0.667; safe approval coverage 100%; unsafe approval 0%.
23. **Are those production accuracy claims?** No. They are synthetic-template measurements and are explicitly labeled as such.
24. **What is the latency?** Fresh scenario measurements range from 54.258 to 448.087 ms end-to-end; model inference ranges from 53.943 to 445.343 ms.
25. **What are token counts?** 527, 708, and 277 input tokens for scenarios A, B, and C. Generated tokens are N/A for encoder-only classification.
26. **What hardware is used?** CPU via ONNX Runtime; GPU and VRAM are not used.
27. **What is the memory footprint?** Representative scenario RSS was 248.395–251.285 MiB; benchmark RSS was measured separately in its JSON artifact.
28. **What is the model license?** The upstream Typeform model card currently reports License: Unknown. We attribute it, do not redistribute weights, and require release review.
29. **What vulnerabilities remain?** Four high-severity advisories in transitive/direct dependencies; patched lines require major parent/runtime changes, so no forced upgrade was applied.
30. **Why not upgrade everything now?** A major Transformers.js upgrade could change ONNX/model behavior; a release upgrade must be separately tested against model loading, benchmarks, and the full application.
31. **How are API inputs protected?** Zod schemas, maximum text/count limits, Fastify bodyLimit, and duplicate-outcome checks.
32. **Can duplicate outcomes corrupt learning?** The API and SQLite unique trace constraint reject duplicate verified outcomes.
33. **What are the three demonstrations?** A safe verified investigation approval, B conflicting same-scope reports requiring escalation, and C policy-based rejection.
34. **What is the strongest differentiator?** The system links model evidence, independent verification, policy gates, cryptographic trace, replay, and post-outcome learning rather than returning an opaque score.
35. **What would you improve next?** Pin an immutable reviewed model revision, resolve dependency advisories through a validated major upgrade, expand non-template evaluation, and add external audit notarization/access control.
