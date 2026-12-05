export type EvidenceKind = 'monitoring' | 'deployment' | 'operator' | 'runbook' | 'outcome';
export type DecisionKind = 'APPROVE' | 'REJECT' | 'ESCALATE';
export type Verdict = 'entails' | 'contradicts' | 'neutral' | 'unavailable';

export interface Evidence {
  id: string;
  text: string;
  kind: EvidenceKind;
  source: string;
  service: string;
  tenant: string;
  observedAt: string;
  receivedAt: string;
  verified: boolean;
  reliability?: number;
  hash?: string;
}

export interface Candidate {
  id: string;
  label: string;
  action: string;
  prerequisites: string[];
  risk: 'low' | 'medium' | 'high';
}

export interface NliResult {
  premiseId: string;
  hypothesis: string;
  verdict: Verdict;
  scores: { entails: number; contradicts: number; neutral: number };
  tokens: number;
  latencyMs: number;
  provider: 'transformers.js' | 'deterministic-fallback';
}

export interface GraphNode { id: string; type: string; label: string; status?: string; metadata?: Record<string, unknown>; }
export interface GraphEdge { id: string; source: string; target: string; type: string; weight?: number; label?: string; }

export interface PolicyCheck { id: string; label: string; status: 'pass' | 'fail' | 'unknown'; reason: string; }

export interface AnalysisTrace {
  id: string;
  incidentId: string;
  createdAt: string;
  model: { provider: string; revision: string; mode: 'model' | 'fallback'; loadMs?: number; executionProvider?: string; error?: string };
  recommendation: { decision: DecisionKind; candidateId: string; label: string; probability: number; uncertainty: number; margin: number; factors: { support: number; conflict: number; coverage: number; missing: number } };
  evidence: Evidence[];
  relations: NliResult[];
  policy: PolicyCheck[];
  missing: string[];
  graph: { nodes: GraphNode[]; edges: GraphEdge[] };
  telemetry: { latencyMs: number; modelLatencyMs: number; tokens: number; pairs: number };
  auditHead: string;
  status: 'ready' | 'degraded' | 'review-required';
}

export interface Incident { id: string; title: string; service: string; tenant: string; severity: 1 | 2 | 3 | 4; summary: string; evidence: Evidence[]; createdAt: string; }

export const candidates: Candidate[] = [
  { id: 'rollback', label: 'Rollback review', action: 'Review rollback to the last known-good deployment', prerequisites: ['rollback readiness is verified', 'deployment correlation is supported'], risk: 'medium' },
  { id: 'investigate', label: 'Continue investigation', action: 'Collect tenant-scoped telemetry and isolate the fault', prerequisites: ['fresh tenant-scoped telemetry is available'], risk: 'low' },
  { id: 'escalate', label: 'Escalate to incident commander', action: 'Escalate with the evidence packet and conflict report', prerequisites: ['incident commander review is recorded'], risk: 'high' }
];

export function demoIncidents(): Incident[] {
  const now = new Date().toISOString();
  return [
    { id: 'inc-1001', title: 'Checkout API latency after deploy', service: 'checkout-api', tenant: 'acme-retail', severity: 1, summary: 'p95 latency breached immediately after release 2026.12.05.3.', createdAt: now, evidence: [
      { id: 'ev-1', text: 'Checkout API p95 latency rose from 240ms to 1.8s within five minutes of release 2026.12.05.3.', kind: 'monitoring', source: 'synthetic-apm', service: 'checkout-api', tenant: 'acme-retail', observedAt: now, receivedAt: now, verified: true },
      { id: 'ev-2', text: 'Release 2026.12.05.3 changed connection pooling defaults for checkout-api.', kind: 'deployment', source: 'synthetic-cicd', service: 'checkout-api', tenant: 'acme-retail', observedAt: now, receivedAt: now, verified: true },
      { id: 'ev-3', text: 'Rollback package 2026.12.04.9 passed the staging smoke test and is ready.', kind: 'runbook', source: 'synthetic-runbook', service: 'checkout-api', tenant: 'acme-retail', observedAt: now, receivedAt: now, verified: false },
      { id: 'ev-4', text: 'A synthetic operator note says rollback is not ready because the database migration is irreversible.', kind: 'operator', source: 'synthetic-operator', service: 'checkout-api', tenant: 'acme-retail', observedAt: now, receivedAt: now, verified: false }
    ] },
    { id: 'inc-1002', title: 'Search indexing delay', service: 'search-indexer', tenant: 'northwind', severity: 2, summary: 'Fresh telemetry is incomplete for the affected tenant.', createdAt: now, evidence: [
      { id: 'ev-5', text: 'Search index lag is 42 minutes for tenant northwind.', kind: 'monitoring', source: 'synthetic-apm', service: 'search-indexer', tenant: 'northwind', observedAt: now, receivedAt: now, verified: true },
      { id: 'ev-6', text: 'No tenant-scoped worker saturation telemetry has been received in the last 15 minutes.', kind: 'monitoring', source: 'synthetic-apm', service: 'search-indexer', tenant: 'northwind', observedAt: now, receivedAt: now, verified: true }
    ] }
  ];
}
