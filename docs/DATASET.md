# Dataset and leakage controls

All included incidents are original synthetic enterprise-IT scenarios. No private incident data is used. The benchmark contains 60 labeled cases: 12 calibration/development cases and 48 held-out cases, balanced across APPROVE, REJECT, and ESCALATE. The Phase 5 refresh uses a separate text/template family named `trustchain-synthetic-phase5`; its held-out results are distinct from the Phase 4 artifact.

Calibration cases are evaluated before held-out cases only to document threshold behavior. They are never used as feedback outcomes, and held-out labels are not modified after execution. Demonstration incidents are separate from benchmark storage and do not write outcomes unless a reviewer explicitly records one.
