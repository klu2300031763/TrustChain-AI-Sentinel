# AI metrics and runtime disclosure

## Production model

- Model: `Xenova/distilbert-base-uncased-mnli`
- Requested revision: `main`
- Runtime/provider: Transformers.js, ONNX Runtime CPU, q8 weights
- Labels: entailment 0, neutral 1, contradiction 2
- Input: paired premise/hypothesis tokens from the matching tokenizer
- Generated output tokens: not applicable; this is encoder-only sequence classification
- Training/fine-tuning: no local training or fine-tuning; pretrained MNLI model used as-is
- GPU/VRAM: not used; CPU execution is intentional

Representative model-backed measurements are recorded in [`artifacts/benchmark-phase5-model-backed.json`](../artifacts/benchmark-phase5-model-backed.json). The fresh Phase 5 held-out run used 48 cases and recorded input tokens, model latency, end-to-end latency, RSS, decision metrics, and audit integrity.

Confidence is a transparent heuristic score, not a calibrated probability. Feedback changes source/action reliability cohorts and therefore later scores; it is not claimed to establish causal calibration.
