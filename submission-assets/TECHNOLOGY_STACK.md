# Final technology stack

- **Frontend:** React 19, Vite, responsive CSS, browser Fetch API
- **Backend:** Node.js, TypeScript, Fastify 5, Zod validation, CORS for localhost prototype use
- **AI:** Transformers.js 3.8.1, `Xenova/distilbert-base-uncased-mnli`, q8 ONNX, ONNX Runtime CPU
- **Persistence:** built-in `node:sqlite`, WAL mode, local audit/checkpoint tables
- **Integrity:** Node crypto SHA-256 hash chaining
- **Testing/build:** Node test runner, tsx, TypeScript, Vite production build
- **Data:** original synthetic incident scenarios and separated calibration/held-out benchmark cases
- **Not used:** paid APIs, credentials, external vector database, GPU, VRAM, production actuators
- **Model license note:** the upstream Typeform model card reports the license as unknown; weights are not included in this repository and attribution is retained for release review.
