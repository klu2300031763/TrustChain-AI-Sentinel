import { randomUUID } from 'node:crypto';
import { analyze, modelDiagnostics, revision } from './nli.ts';
import { AuditLedger } from './audit.ts';
import { candidates, type AnalysisTrace, type Incident, type GraphNode, type GraphEdge, type PolicyCheck, type NliResult } from './types.ts';
import { PersistentStore } from './store.ts';
import { assessContradiction } from './contradiction.ts';

export class DecisionEngine {
  readonly ledger = new AuditLedger();
  readonly store: PersistentStore;
  private traces = new Map<string, AnalysisTrace>();
  private reliability = new Map<string, { successes: number; failures: number }>();

  constructor(store = new PersistentStore()) {
    this.store = store;
    this.traces = new Map(store.loadTraces().map((trace) => [trace.id, trace]));
    this.ledger.load(store.loadAudit());
    for (const row of store.loadReliability()) this.reliability.set(row.candidateId, { successes: row.successes, failures: row.failures });
    const checkpoint = store.loadCheckpoint();
    if (checkpoint && (this.ledger.verify().head !== checkpoint.head || this.ledger.verify().count !== checkpoint.count)) throw new Error('persisted audit checkpoint does not match audit chain');
  }

  async analyzeIncident(incident: Incident, omitEvidenceId?: string): Promise<AnalysisTrace> {
    const start = performance.now();
    const evidence = incident.evidence.filter((item) => item.id !== omitEvidenceId);
    const relations: NliResult[] = [];
    for (const item of evidence) for (const candidate of candidates) {
      const hypothesis = `${candidate.action}. Evidence requirement: ${candidate.prerequisites.join('; ')}.`;
      relations.push(await analyze(item.id, item.text, hypothesis));
    }
    for (let left = 0; left < evidence.length; left += 1) for (let right = left + 1; right < evidence.length; right += 1) {
      const first = evidence[left]; const second = evidence[right];
      if (first.service !== second.service || first.tenant !== second.tenant || Math.abs(Date.parse(first.observedAt) - Date.parse(second.observedAt)) > 2 * 60 * 60 * 1000) continue;
      const pair = await analyze(`${first.id}::${second.id}`, first.text, second.text);
      const assessment = assessContradiction(first, second, pair);
      relations.push({ ...pair, verdict: assessment.classification === 'confirmed' ? 'contradicts' : assessment.classification === 'supporting' ? 'entails' : 'neutral', relationKind: assessment.classification, relevance: assessment.relevance, explanation: assessment.reason });
    }
    const byCandidate = candidates.map((candidate) => {
      const rows = relations.filter((row) => row.hypothesis.startsWith(candidate.action));
      const support = rows.reduce((sum, row) => { const source = evidence.find((item) => item.id === row.premiseId)?.source ?? 'unknown'; return sum + row.scores.entails * this.sourceWeight(source); }, 0);
      const conflict = rows.reduce((sum, row) => { const source = evidence.find((item) => item.id === row.premiseId)?.source ?? 'unknown'; return sum + row.scores.contradicts * this.sourceWeight(source); }, 0);
      const coverage = Math.min(1, rows.filter((row) => row.verdict === 'entails').length / Math.max(1, candidate.prerequisites.length));
      const score = support - conflict * 0.8 + coverage * 0.25;
      return { candidate, support, conflict, coverage, score };
    }).sort((a, b) => b.score - a.score);
    const winner = byCandidate[0];
    const second = byCandidate[1];
    const rollbackReady = evidence.some((item) => /rollback.*ready|ready.*rollback/i.test(item.text) && item.verified);
    const commander = evidence.some((item) => /commander|incident commander/i.test(item.text) && item.verified);
    const freshTelemetry = evidence.some((item) => item.kind === 'monitoring' && item.tenant === incident.tenant);
    const explicitReject = evidence.some((item) => /incident is resolved|change policy prohibits|requested change is unauthorized|do not proceed/i.test(item.text));
    const policy: PolicyCheck[] = [
      { id: 'policy-rollback-ready', label: 'Rollback readiness verified', status: rollbackReady ? 'pass' : 'unknown', reason: rollbackReady ? 'A verified runbook statement confirms readiness.' : 'No verified rollback-readiness evidence is present.' },
      { id: 'policy-tenant-telemetry', label: 'Tenant-scoped telemetry available', status: freshTelemetry ? 'pass' : 'unknown', reason: freshTelemetry ? 'Monitoring evidence is scoped to the incident tenant.' : 'Fresh tenant-scoped telemetry is missing.' },
      { id: 'policy-commander', label: 'Incident commander review', status: commander ? 'pass' : incident.severity === 1 ? 'unknown' : 'pass', reason: commander ? 'A verified review record is present.' : incident.severity === 1 ? 'Severity 1 requires human review.' : 'Not required for this severity.' },
      { id: 'policy-action-authorized', label: 'Requested action is authorized', status: explicitReject ? 'fail' : 'pass', reason: explicitReject ? 'Evidence says the incident is resolved or the requested change is prohibited.' : 'No explicit authorization violation was found.' }
    ];
    const requiredPolicyIds = winner.candidate.id === 'rollback' ? ['policy-rollback-ready', 'policy-tenant-telemetry'] : winner.candidate.id === 'investigate' ? ['policy-tenant-telemetry'] : ['policy-commander'];
    const missing = policy.filter((item) => requiredPolicyIds.includes(item.id) && item.status === 'unknown').map((item) => item.label);
    const blocked = winner.candidate.id === 'rollback' && !rollbackReady;
    const confirmedConflicts = relations.filter((row) => row.relationKind === 'confirmed').length;
    const decision = explicitReject ? 'REJECT' : blocked || missing.length > 0 || confirmedConflicts > 0 || winner.score - second.score < 0.03 ? 'ESCALATE' : winner.candidate.id === 'investigate' ? 'APPROVE' : 'REJECT';
    const probability = Math.max(0.05, Math.min(0.95, 0.5 + winner.score * 0.15));
    const uncertainty = Math.min(0.95, 0.25 + missing.length * 0.16 + Math.max(0, 0.2 - Math.abs(winner.score - second.score)));
    const graphNodes: GraphNode[] = [
      ...evidence.map((item) => ({ id: item.id, type: 'evidence', label: item.text, status: item.verified ? 'verified' : 'unverified', metadata: { source: item.source, kind: item.kind } })),
      ...candidates.map((item) => ({ id: item.id, type: 'candidate', label: item.label, status: item.id === winner.candidate.id ? 'selected' : 'ranked' })),
      ...policy.map((item) => ({ id: item.id, type: 'policy', label: item.label, status: item.status })),
      { id: 'decision', type: 'decision', label: decision, status: missing.length ? 'review-required' : 'ready' },
      ...missing.map((item) => ({ id: `missing-${item}`, type: 'missing', label: item, status: 'missing' }))
    ];
    const graphEdges: GraphEdge[] = [];
    for (const row of relations) if (row.verdict !== 'neutral' || row.relationKind === 'possible') {
      const pair = row.premiseId.split('::');
      const target = pair.length === 2 ? pair[1] : candidates.find((item) => row.hypothesis.startsWith(item.action))?.id ?? 'decision';
      graphEdges.push({ id: `${row.premiseId}-${row.hypothesis.slice(0, 10)}`, source: pair[0], target, type: row.relationKind === 'possible' ? 'possible-conflict' : row.verdict === 'entails' ? 'supports' : 'conflicts', weight: Math.max(row.scores.entails, row.scores.contradicts), label: row.explanation });
    }
    for (const check of policy) graphEdges.push({ id: `${check.id}-decision`, source: check.id, target: 'decision', type: 'evaluated-against', label: check.status });
    const id = randomUUID();
    const diagnostics = modelDiagnostics();
    const trace: AnalysisTrace = { id, incidentId: incident.id, createdAt: new Date().toISOString(), model: { provider: relations[0]?.provider ?? 'none', revision, mode: relations.some((row) => row.provider === 'transformers.js') ? 'model' : 'fallback', loadMs: diagnostics.loadMs, executionProvider: diagnostics.executionProvider, error: diagnostics.error }, recommendation: { decision, candidateId: winner.candidate.id, label: decision === 'REJECT' ? 'Policy rejection' : winner.candidate.label, probability, uncertainty, margin: winner.score - second.score, factors: { support: winner.support, conflict: winner.conflict, coverage: winner.coverage, missing: missing.length } }, evidence, relations, policy, missing, graph: { nodes: graphNodes, edges: graphEdges }, telemetry: { latencyMs: performance.now() - start, modelLatencyMs: relations.reduce((sum, row) => sum + row.latencyMs, 0), tokens: relations.reduce((sum, row) => sum + row.tokens, 0), pairs: relations.length }, auditHead: '', status: decision === 'ESCALATE' || missing.length || traceModelDegraded(relations) ? 'review-required' : 'ready' };
    const event = this.ledger.append('analysis.created', { traceId: id, incidentId: incident.id, omitEvidenceId, recommendation: trace.recommendation });
    trace.auditHead = event.hash; this.traces.set(id, trace); this.store.saveTrace(trace); this.store.saveAudit(this.ledger.all()); return trace;
  }
  getTrace(id: string): AnalysisTrace | undefined { return this.traces.get(id); }
  async replayStored(traceId: string, omitEvidenceId?: string, replacement?: { evidenceId: string; text: string }): Promise<AnalysisTrace> {
    const original = this.traces.get(traceId); if (!original) throw new Error('trace not found');
    const evidence = original.evidence.map((item) => item.id === replacement?.evidenceId ? { ...item, text: replacement.text, verified: false } : item);
    return this.analyzeIncident({ id: original.incidentId, title: 'Historical replay', service: evidence[0]?.service ?? 'unknown', tenant: evidence[0]?.tenant ?? 'unknown', severity: 2, summary: 'Reconstructed from versioned evidence', evidence, createdAt: original.createdAt }, omitEvidenceId);
  }
  listTraces(): AnalysisTrace[] { return [...this.traces.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)); }
  review(traceId: string, decision: 'approve' | 'reject', reviewer: string, reason: string) { const trace = this.traces.get(traceId); if (!trace) throw new Error('trace not found'); const event = this.ledger.append('review.recorded', { traceId, decision, reviewer, reason }, reviewer); this.store.saveAudit(this.ledger.all()); return { traceId, decision, reviewer, reason, auditHash: event.hash }; }
  recordOutcome(traceId: string, actualDecision: string, success: boolean, verified: boolean, attribution?: string) { const trace = this.traces.get(traceId); if (!trace) throw new Error('trace not found'); if (!verified) throw new Error('outcome must be verified'); const key = trace.recommendation.candidateId; const bucket = this.reliability.get(key) ?? { successes: 0, failures: 0 }; success ? bucket.successes++ : bucket.failures++; this.reliability.set(key, bucket); for (const item of trace.evidence) { const sourceKey = `source:${item.source}`; const sourceBucket = this.reliability.get(sourceKey) ?? { successes: 0, failures: 0 }; success ? sourceBucket.successes++ : sourceBucket.failures++; this.reliability.set(sourceKey, sourceBucket); this.store.saveReliability(sourceKey, sourceBucket); } const event = this.ledger.append('outcome.verified', { traceId, actualDecision, success, attribution, cohort: bucket }); this.store.saveOutcome(traceId, actualDecision, success, verified, attribution, bucket); this.store.saveReliability(key, bucket); this.store.saveAudit(this.ledger.all()); return { traceId, actualDecision, success, attribution: attribution ?? (success ? 'none' : 'review-required'), cohort: bucket, auditHash: event.hash }; }
  stats() { return { traces: this.traces.size, audit: this.ledger.verify(), reliability: Object.fromEntries(this.reliability) }; }
  private sourceWeight(source: string) { const bucket = this.reliability.get(`source:${source}`); return bucket ? Math.max(0.25, Math.min(1.25, (bucket.successes + 1) / (bucket.successes + bucket.failures + 2))) : 1; }
}
function traceModelDegraded(rows: { provider: string }[]): boolean { return rows.length > 0 && rows.every((row) => row.provider !== 'transformers.js'); }
