# Five-minute demonstration script

**0:00–0:35 — Context.** “Sentinel is an advisory, self-auditing decision engine for enterprise IT incidents. It never actuates production systems.” Show the command center and the explicit local model status.

**0:35–1:30 — Scenario A: safe action.** Select “Cache warm-up · safe verified action” (Demo A), run the audit, and point out the APPROVE recommendation, confidence/uncertainty, policy pass states, evidence graph, input tokens, and measured latency.

**1:30–2:35 — Scenario B: conflict.** Select “Search indexing delay · conflicting reports” (Demo B). Show the two same-scope reports, confirmed contradiction explanation, conflict edge, and ESCALATE outcome. Explain that human review is required.

**2:35–3:20 — Scenario C: policy rejection.** Select “Unauthorized production change · policy reject” (Demo C). Show the deterministic authorization failure and REJECT decision, independent of the NLI score.

**3:20–4:05 — Counterfactual and replay.** Remove or replace one evidence item. Show the new recommendation while the original trace and audit head remain immutable. Open the audit explorer and verify the chain.

**4:05–4:45 — Learning.** Record one verified outcome with an attribution. Repeat analysis or inspect diagnostics to show the source/action reliability update and measured confidence delta.

**4:45–5:00 — Close.** Show diagnostics and benchmark tabs: model, CPU provider, tokens, latency, RSS, safe-approval coverage, and limitations. State that all data is synthetic and results are local, reproducible measurements.
