# Sentinel model documentation

## Production model

- Identifier: `Xenova/distilbert-base-uncased-mnli`
- Revision requested: `main` (the cache is not an immutable commit pin)
- Task: paired sequence classification (premise + hypothesis)
- Runtime: Transformers.js with ONNX Runtime CPU and quantized (`q8`) weights
- Labels verified from `config.json`: `0=entailment`, `1=neutral`, `2=contradiction`
- Tokenizer: the paired tokenizer shipped with the same model package
- Upstream attribution: the ONNX repository identifies the Typeform MNLI model as its source (`typeform/distilbert-base-uncased-mnli`); the upstream model card currently reports **License: Unknown**, so release redistribution requires organizer/participant review rather than an assumed permissive license.
- Local cache selection: `SENTINEL_MODEL_CACHE`, then `%LOCALAPPDATA%\\TrustChain-AI\\models`, then the complete package cache under `node_modules/@huggingface/transformers/.cache`

The adapter loads `AutoTokenizer` and `AutoModelForSequenceClassification` as a pair and passes `text_pair` to the tokenizer. It records model mode, revision, cache directory, load duration, execution provider, inference latency, and tokenizer input length in every trace. A failed or disabled load returns an explicitly labeled deterministic fallback; it is never reported as model-backed.

## Verified local artifacts

The verified package cache contains `config.json`, `tokenizer.json`, `tokenizer_config.json`, and `onnx/model_quantized.onnx`. File sizes and SHA-256 hashes are recorded in [`artifacts/model-backed-probe-2026-12-05.json`](./artifacts/model-backed-probe-2026-12-05.json).

## Limitations

- `main` is used because the cached Transformers.js model package does not expose an immutable revision in the local probe; production release should pin a reviewed commit or package digest.
- The model is general-purpose MNLI, not incident-domain trained. Scope, temporal, policy, and reliability checks remain independent deterministic safeguards.
- The upstream license field is unknown; this project uses the model locally and does not redistribute model weights in source control.
- Offline operation requires the complete local cache. Without it, the application remains usable in explicit fallback mode and reports the load error.
