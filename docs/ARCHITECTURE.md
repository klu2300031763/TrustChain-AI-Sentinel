# Architecture

```text
React dashboard ──HTTP──> Fastify API ──> DecisionEngine
                              │              ├─ paired NLI (Transformers.js / ONNX CPU)
                              │              ├─ hybrid contradiction verifier
                              │              ├─ deterministic policy gates
                              │              ├─ confidence + uncertainty ranker
                              │              └─ SHA-256 audit ledger
                              └────────────> SQLite persistence
```

The engine is advisory and has no production actuator. Evidence is retained with source, scope, observation time, verification state, and revision identity. NLI scores are not allowed to bypass policy gates. The independent verifier applies scope, temporal, relevance, status, negation, and numeric checks and classifies relations as confirmed, possible, supporting, or unrelated.

Persistence is local SQLite with WAL mode. Audit events are hash-chained and checkpointed; this is tamper-evident logging, not tamper-proof security or external notarization.
