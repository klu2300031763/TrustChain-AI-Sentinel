# Three-scenario technical metrics

Collected by `node --import tsx submission-assets/collect-metrics.ts` from a clean model-backed process. Values are execution measurements, not placeholders.

| Scenario | Decision | Model | Revision | Input tokens | E2E ms | Model ms | Provider | RSS MiB | Output tokens | Audit |
| --- | --- | --- | --- | ---: | ---: | ---: | --- | ---: | --- | --- |
| A · Cache warm-up | APPROVE | Xenova/distilbert-base-uncased-mnli | main | 527 | 80.358 | 79.740 | onnxruntime CPU | 250.762 | N/A | valid |
| B · Conflicting reports | ESCALATE | Xenova/distilbert-base-uncased-mnli | main | 708 | 448.087 | 445.343 | onnxruntime CPU | 248.395 | N/A | valid |
| C · Policy rejection | REJECT | Xenova/distilbert-base-uncased-mnli | main | 277 | 54.258 | 53.943 | onnxruntime CPU | 251.285 | N/A | valid |

No GPU or VRAM was used. The model is encoder-only; generated output tokens are not applicable.
