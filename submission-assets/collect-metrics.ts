import { DecisionEngine } from '../src/core/engine.ts';
import { demoIncidents } from '../src/core/types.ts';

const engine = new DecisionEngine();
const rows = [];
for (const incident of demoIncidents().filter((item) => item.scenario)) {
  const trace = await engine.analyzeIncident(incident);
  rows.push({ scenario: incident.scenario, id: incident.id, decision: trace.recommendation.decision, label: trace.recommendation.label, model: trace.model.provider, revision: trace.model.revision, mode: trace.model.mode, tokens: trace.telemetry.tokens, latencyMs: Number(trace.telemetry.latencyMs.toFixed(3)), modelLatencyMs: Number(trace.telemetry.modelLatencyMs.toFixed(3)), executionProvider: trace.model.executionProvider, rssMiB: Number((process.memoryUsage().rss / 1024 / 1024).toFixed(3)), generatedOutputTokens: 'N/A', auditValid: engine.ledger.verify().valid });
}
console.log(JSON.stringify(rows, null, 2));
engine.store.close();
