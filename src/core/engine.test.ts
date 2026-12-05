import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AuditLedger } from './audit.ts';
import { DecisionEngine } from './engine.ts';
import { PersistentStore } from './store.ts';
import { analyze, resetModelForTests } from './nli.ts';
import { demoIncidents } from './types.ts';

test('analysis emits graph, policy checks and telemetry', async () => {
  process.env.SENTINEL_DISABLE_MODEL = '1';
  const engine = new DecisionEngine(); const trace = await engine.analyzeIncident(demoIncidents()[0]);
  assert.ok(trace.graph.nodes.length > 0); assert.ok(trace.policy.length >= 4); assert.ok(trace.telemetry.tokens > 0); assert.equal(trace.model.mode, 'fallback');
});
test('counterfactual replay changes graph when evidence is removed', async () => {
  process.env.SENTINEL_DISABLE_MODEL = '1';
  const engine = new DecisionEngine(); const incident = demoIncidents()[0]; const original = await engine.analyzeIncident(incident); const replay = await engine.analyzeIncident(incident, 'ev-4');
  assert.notEqual(original.evidence.length, replay.evidence.length); assert.ok(replay.id !== original.id);
});
test('audit ledger detects tampering', () => { const ledger = new AuditLedger(); ledger.append('one', { value: 1 }); ledger.append('two', { value: 2 }); const events = ledger.all(); events[0].payload = { value: 99 }; assert.equal(ledger.verify(events).valid, false); });
test('verified outcome updates reliability once per call', async () => { process.env.SENTINEL_DISABLE_MODEL = '1'; const dir = mkdtempSync(path.join(os.tmpdir(), 'sentinel-test-')); const engine = new DecisionEngine(new PersistentStore(dir)); try { const trace = await engine.analyzeIncident(demoIncidents()[1]); const result = engine.recordOutcome(trace.id, 'investigate', true, true); assert.equal(result.cohort.successes, 1); } finally { engine.store.close(); rmSync(dir, { recursive: true, force: true }); } });
test('decisions and audit checkpoint survive restart', async () => { process.env.SENTINEL_DISABLE_MODEL = '1'; const dir = mkdtempSync(path.join(os.tmpdir(), 'sentinel-test-')); let first: DecisionEngine | undefined; let second: DecisionEngine | undefined; try { first = new DecisionEngine(new PersistentStore(dir)); const trace = await first.analyzeIncident(demoIncidents()[0]); first.recordOutcome(trace.id, 'escalate', false, true, 'conflicting rollback readiness'); first.store.close(); second = new DecisionEngine(new PersistentStore(dir)); assert.ok(second.getTrace(trace.id)); assert.equal(second.ledger.verify().valid, true); assert.equal(second.store.loadCheckpoint()?.count, second.ledger.all().length); } finally { second?.store.close(); rmSync(dir, { recursive: true, force: true }); } });
test('verified feedback changes later confidence and survives learning state', async () => { process.env.SENTINEL_DISABLE_MODEL = '1'; const dir = mkdtempSync(path.join(os.tmpdir(), 'sentinel-test-')); const engine = new DecisionEngine(new PersistentStore(dir)); try { const first = await engine.analyzeIncident(demoIncidents()[1]); engine.recordOutcome(first.id, first.recommendation.candidateId, true, true, 'verified recovery'); const second = await engine.analyzeIncident(demoIncidents()[1]); assert.notEqual(second.recommendation.probability, first.recommendation.probability); assert.ok(Object.keys(engine.stats().reliability).some((key) => key.startsWith('source:'))); } finally { engine.store.close(); rmSync(dir, { recursive: true, force: true }); } });
test('model-backed paired inference is exercised when explicitly enabled', async (t) => { if (process.env.SENTINEL_RUN_MODEL_TEST !== '1') { t.skip('set SENTINEL_RUN_MODEL_TEST=1 to run the network/cache-dependent model test'); return; } delete process.env.SENTINEL_DISABLE_MODEL; resetModelForTests(); const result = await analyze('model-test', 'The rollback package is not ready because the migration is irreversible.', 'The rollback package is ready for immediate use.'); if (result.provider !== 'transformers.js') { t.skip('model artifacts unavailable in this environment: fallback is explicit'); return; } assert.equal(result.verdict, 'contradicts'); assert.ok(result.tokens > 0); });
test('hybrid contradiction marks unrelated evidence as non-conflicting', async () => { process.env.SENTINEL_DISABLE_MODEL = '1'; const engine = new DecisionEngine(); const incident = demoIncidents()[1]; const trace = await engine.analyzeIncident(incident); const pair = trace.relations.find((row) => row.premiseId.includes('ev-7::ev-8')); assert.equal(pair?.relationKind, 'confirmed'); assert.ok(trace.graph.edges.some((edge) => edge.type === 'conflicts')); });
test('duplicate verified outcomes are rejected by persistent storage', async () => { process.env.SENTINEL_DISABLE_MODEL = '1'; const dir = mkdtempSync(path.join(os.tmpdir(), 'sentinel-test-')); const engine = new DecisionEngine(new PersistentStore(dir)); try { const trace = await engine.analyzeIncident(demoIncidents()[1]); engine.recordOutcome(trace.id, trace.recommendation.candidateId, true, true); assert.throws(() => engine.store.saveOutcome(trace.id, trace.recommendation.candidateId, true, true, undefined, { successes: 1, failures: 0 })); } finally { engine.store.close(); rmSync(dir, { recursive: true, force: true }); } });
