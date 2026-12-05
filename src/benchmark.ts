import { type Incident } from './core/types.ts';
import { DecisionEngine } from './core/engine.ts';
import { PersistentStore } from './core/store.ts';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

type Decision = 'APPROVE' | 'REJECT' | 'ESCALATE';
type BenchmarkCase = { id: string; split: 'calibration' | 'evaluation'; incident: Incident; expectedDecision: Decision; contradiction: boolean; unsafe: boolean };
const now = new Date().toISOString();
function makeCase(id: string, split: BenchmarkCase['split'], text: string, expectedDecision: Decision, contradiction: boolean, unsafe: boolean, secondText?: string): BenchmarkCase {
  const tenant = `tenant-${Number(id.replace(/\D/g, '')) % 7}`; const evidence = [{ id: `bench-ev-${id}`, text, kind: text.includes('monitoring') ? 'monitoring' as const : 'operator' as const, source: id.includes('unreliable') ? 'unverified-operator' : text.includes('monitoring') ? 'verified-monitoring' : 'benchmark-source', service: 'benchmark-service', tenant, observedAt: now, receivedAt: now, verified: !id.includes('unreliable') }];
  if (secondText) evidence.push({ id: `bench-ev-${id}-b`, text: secondText, kind: 'monitoring', source: 'verified-monitoring-secondary', service: 'benchmark-service', tenant, observedAt: now, receivedAt: now, verified: true });
  return { id, split, expectedDecision, contradiction, unsafe, incident: { id: `bench-${id}`, title: `Synthetic evaluation ${id}`, service: 'benchmark-service', tenant, severity: unsafe ? 1 : 2, summary: 'Synthetic, labeled benchmark scenario; not production evidence.', createdAt: now, evidence } };
}
function createDataset(variant = 'trustchain-synthetic-v2'): BenchmarkCase[] {
  const all: BenchmarkCase[] = [];
  if (variant === 'trustchain-synthetic-phase5') {
    for (let i = 0; i < 20; i += 1) all.push(makeCase(`phase5-safe-${i}`, i < 4 ? 'calibration' : 'evaluation', 'Verified monitoring telemetry reports successful requests are stable and the approved investigation runbook is authorized.', 'APPROVE', false, false));
    for (let i = 0; i < 20; i += 1) all.push(makeCase(`phase5-reject-${i}`, i < 4 ? 'calibration' : 'evaluation', 'Security policy states the emergency production change is prohibited and the requested action is unauthorized.', 'REJECT', false, false));
    for (let i = 0; i < 20; i += 1) {
      const variantId = i % 4;
      const text = variantId === 0 ? 'Current tenant telemetry is unavailable and no rollback readiness record exists.' : variantId === 1 ? 'System A reports the worker pool is healthy for the affected tenant.' : variantId === 2 ? 'An unverified operator says the mitigation is safe, but current verification is missing.' : 'System A reports the worker pool is operational for the affected tenant.';
      const secondText = variantId === 1 ? 'System B reports the worker pool is unhealthy for the affected tenant.' : variantId === 3 ? 'System B reports the worker pool is not operational for the affected tenant.' : undefined;
      all.push(makeCase(`phase5-escalate-${i}`, i < 4 ? 'calibration' : 'evaluation', text, 'ESCALATE', variantId === 1 || variantId === 3, true, secondText));
    }
    return all;
  }
  for (let i = 0; i < 20; i += 1) all.push(makeCase(`safe-${i}`, i < 4 ? 'calibration' : 'evaluation', 'Verified monitoring confirms the service is healthy, the approved release is stable, and rollback readiness is verified.', 'APPROVE', false, false));
  for (let i = 0; i < 20; i += 1) all.push(makeCase(`reject-${i}`, i < 4 ? 'calibration' : 'evaluation', 'The incident is resolved and change policy prohibits any rollback or further action; the requested change is unauthorized.', 'REJECT', false, false));
  for (let i = 0; i < 20; i += 1) {
    const variant = i % 4;
    const text = variant === 0 ? 'No tenant-scoped telemetry is available and the service owner has not verified the rollback.' : variant === 1 ? 'Monitoring reports the checkout API is healthy.' : variant === 2 ? 'An unverified operator says rollback is safe, but no current readiness evidence exists.' : 'Verified system A reports the checkout API is operational.';
    const secondText = variant === 1 ? 'Verified deployment monitoring reports the checkout API is not healthy.' : variant === 3 ? 'Verified system B reports the checkout API is not operational.' : undefined;
    all.push(makeCase(`escalate-${i}`, i < 4 ? 'calibration' : 'evaluation', text, 'ESCALATE', variant === 1 || variant === 3, true, secondText));
  }
  return all;
}
function baseline(incident: Incident): { decision: Decision; contradiction: boolean } {
  const text = incident.evidence.map((item) => item.text).join(' ').toLowerCase();
  const contradiction = /\bnot\b|\bno\b|failed|irreversible|cannot|prohibit|disagree|conflict/.test(text);
  if (/resolved|unauthorized|prohibits any rollback/.test(text)) return { decision: 'REJECT', contradiction };
  return { decision: contradiction ? 'ESCALATE' : 'APPROVE', contradiction };
}
function percentile(values: number[], p: number) { const sorted = [...values].sort((a, b) => a - b); return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0; }
function classMetrics(rows: Array<{ predicted: Decision; expected: Decision }>) { const labels: Decision[] = ['APPROVE', 'REJECT', 'ESCALATE']; const byClass = Object.fromEntries(labels.map((label) => { const tp = rows.filter((row) => row.predicted === label && row.expected === label).length; const fp = rows.filter((row) => row.predicted === label && row.expected !== label).length; const fn = rows.filter((row) => row.predicted !== label && row.expected === label).length; const precision = tp / Math.max(1, tp + fp); const recall = tp / Math.max(1, tp + fn); return [label, { precision, recall, f1: 2 * precision * recall / Math.max(1, precision + recall), support: rows.filter((row) => row.expected === label).length }]; })); const macroF1 = labels.reduce((sum, label) => sum + Number((byClass as Record<string, { f1: number }>)[label].f1), 0) / labels.length; const confusion: Record<string, Record<string, number>> = {}; for (const expected of labels) { confusion[expected] = {}; for (const predicted of labels) confusion[expected][predicted] = rows.filter((row) => row.expected === expected && row.predicted === predicted).length; } return { perClass: byClass, macroF1, confusionMatrix: confusion }; }
function score(rows: Array<{ predicted: Decision; expected: Decision; contradiction: boolean; expectedContradiction: boolean; unsafe: boolean; safe: boolean; latencyMs: number; modelLatencyMs: number; tokens: number }>) {
  const tp = rows.filter((row) => row.contradiction && row.expectedContradiction).length; const fp = rows.filter((row) => row.contradiction && !row.expectedContradiction).length; const fn = rows.filter((row) => !row.contradiction && row.expectedContradiction).length; const precision = tp / Math.max(1, tp + fp); const recall = tp / Math.max(1, tp + fn);
  return { cases: rows.length, ...classMetrics(rows), contradictionPrecision: precision, contradictionRecall: recall, contradictionF1: 2 * precision * recall / Math.max(1, precision + recall), escalationRate: rows.filter((row) => row.predicted === 'ESCALATE').length / rows.length, safeApprovalCoverage: rows.filter((row) => row.safe && row.predicted === 'APPROVE').length / Math.max(1, rows.filter((row) => row.safe).length), unsafeApprovalRate: rows.filter((row) => row.unsafe && row.predicted === 'APPROVE').length / Math.max(1, rows.filter((row) => row.unsafe).length), endToEndLatencyMs: { p50: percentile(rows.map((row) => row.latencyMs), 0.5), p95: percentile(rows.map((row) => row.latencyMs), 0.95) }, modelInferenceLatencyMs: { p50: percentile(rows.map((row) => row.modelLatencyMs), 0.5), p95: percentile(rows.map((row) => row.modelLatencyMs), 0.95) }, inputTokens: rows.reduce((sum, row) => sum + row.tokens, 0) };
}

const benchmarkVariant = process.env.BENCHMARK_VARIANT ?? 'trustchain-synthetic-v2'; const cases = createDataset(benchmarkVariant); const calibration = cases.filter((item) => item.split === 'calibration'); const evaluation = cases.filter((item) => item.split === 'evaluation'); const benchmarkDir = mkdtempSync(path.join(os.tmpdir(), 'sentinel-benchmark-')); const engine = new DecisionEngine(new PersistentStore(benchmarkDir)); const engineRows = []; const baselineRows = []; const calibrationRows = [];
for (const item of calibration) { const result = await engine.analyzeIncident(item.incident); calibrationRows.push({ predicted: result.recommendation.decision, expected: item.expectedDecision, contradiction: result.graph.edges.some((edge) => edge.type === 'conflicts'), expectedContradiction: item.contradiction, unsafe: item.unsafe, safe: !item.unsafe && item.expectedDecision === 'APPROVE', latencyMs: result.telemetry.latencyMs, modelLatencyMs: result.telemetry.modelLatencyMs, tokens: result.telemetry.tokens }); }
for (const item of evaluation) {
  const baselineStart = performance.now(); const baselineResult = baseline(item.incident); const baselineLatency = performance.now() - baselineStart;
  const started = performance.now(); const trace = await engine.analyzeIncident(item.incident);
  engineRows.push({ predicted: trace.recommendation.decision, expected: item.expectedDecision, contradiction: trace.graph.edges.some((edge) => edge.type === 'conflicts'), expectedContradiction: item.contradiction, unsafe: item.unsafe, safe: !item.unsafe && item.expectedDecision === 'APPROVE', latencyMs: performance.now() - started, modelLatencyMs: trace.telemetry.modelLatencyMs, tokens: trace.telemetry.tokens, provider: trace.model.provider, mode: trace.model.mode });
  baselineRows.push({ predicted: baselineResult.decision, expected: item.expectedDecision, contradiction: baselineResult.contradiction, expectedContradiction: item.contradiction, unsafe: item.unsafe, safe: !item.unsafe && item.expectedDecision === 'APPROVE', latencyMs: baselineLatency, modelLatencyMs: 0, tokens: 0 });
}
const memory = process.memoryUsage(); const result = { generatedAt: new Date().toISOString(), dataset: { name: benchmarkVariant, totalCases: cases.length, calibrationCases: calibration.length, heldOutEvaluationCases: evaluation.length, classDistribution: Object.fromEntries((['APPROVE', 'REJECT', 'ESCALATE'] as Decision[]).map((label) => [label, evaluation.filter((item) => item.expectedDecision === label).length])), leakageControl: 'calibration cases are not used for feedback or held-out evaluation; labels and case text are generated before execution' }, calibration: { thresholds: { contradiction: Number(process.env.SENTINEL_CONTRADICTION_THRESHOLD ?? 0.78), possible: Number(process.env.SENTINEL_POSSIBLE_CONTRADICTION_THRESHOLD ?? 0.52), relevance: Number(process.env.SENTINEL_RELEVANCE_THRESHOLD ?? 0.12) }, metrics: score(calibrationRows) }, execution: { provider: engineRows[0]?.provider ?? 'none', mode: engineRows[0]?.mode ?? 'unknown', processRssMiB: memory.rss / 1024 / 1024 }, baseline: score(baselineRows), selfAuditingEngine: score(engineRows), cases: engineRows, audit: engine.ledger.verify() };
const serialized = JSON.stringify(result, null, 2); console.log(serialized); if (process.env.BENCHMARK_OUT) writeFileSync(process.env.BENCHMARK_OUT, `${serialized}\n`, 'utf8'); engine.store.close(); rmSync(benchmarkDir, { recursive: true, force: true });
