# Dependency security review

Audit command: `npm.cmd audit --omit=dev --audit-level=high` on December 5, 2026.

| Package | Installed/path | Advisory condition | Patched line | Release decision |
| --- | --- | --- | --- | --- |
| sharp | 0.34.5 via `@huggingface/transformers@3.8.1 → sharp ^0.34.1` | libvips/libheif/librsvg issues affect versions below the listed 0.35.x fixes; risk is greatest when processing attacker-controlled image files | 0.35.5/0.35.6 | No safe non-breaking update under the current parent range; Transformers.js 4.3.2 is the audit-proposed major upgrade and was not forced because it changes ONNX/model dependencies. Images are not accepted by Sentinel APIs. |
| tar | 7.5.24 via `@huggingface/transformers@3.8.1 → onnxruntime-node@1.21.0 → tar ^7.0.1` | archive extraction symlink traversal, PAX parsing, denial-of-service and decompression issues; relevant when untrusted archives are extracted | 8.0.2+ | Parent runtime pins the 7.x range; no non-breaking override was applied. Sentinel does not expose archive upload/extraction. Keep install/build environment trusted and review the ONNX/Transformers upgrade before release. |
| zod | 3.25.76 direct dependency | oversized constrained collections can exhaust memory in network validation | 4.6.6+ | Patched line is Zod 4, a major API line. Current schemas are bounded by Fastify bodyLimit and explicit text/array limits; upgrade requires a separate compatibility test. |

No `npm audit fix --force` was used. Practical mitigations: keep the prototype local, do not expose the development API publicly, do not accept archives/images, keep dependency installation locked, enforce body and schema limits, and review the Transformers.js 4.x migration before any public deployment. These advisories are explicitly unresolved in the release report.
