import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { AnalysisTrace } from './types.ts';
import type { AuditEvent } from './audit.ts';

export class PersistentStore {
  readonly filePath: string;
  private db: DatabaseSync;
  constructor(dataDir = process.env.SENTINEL_DATA_DIR ?? path.join(process.cwd(), 'data')) {
    mkdirSync(dataDir, { recursive: true });
    this.filePath = path.join(dataDir, 'sentinel.sqlite');
    this.db = new DatabaseSync(this.filePath);
    this.db.exec(`PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS traces (id TEXT PRIMARY KEY, incident_id TEXT NOT NULL, created_at TEXT NOT NULL, payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS audit_events (seq INTEGER PRIMARY KEY, hash TEXT NOT NULL, payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS checkpoints (id INTEGER PRIMARY KEY CHECK (id = 1), head TEXT NOT NULL, count INTEGER NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS outcomes (id INTEGER PRIMARY KEY AUTOINCREMENT, trace_id TEXT NOT NULL UNIQUE, actual_decision TEXT NOT NULL, success INTEGER NOT NULL, verified INTEGER NOT NULL, attribution TEXT, cohort TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS reliability (candidate_id TEXT PRIMARY KEY, successes INTEGER NOT NULL, failures INTEGER NOT NULL);
      CREATE UNIQUE INDEX IF NOT EXISTS outcomes_trace_id_unique ON outcomes(trace_id);`);
  }
  saveTrace(trace: AnalysisTrace) { this.db.prepare('INSERT OR REPLACE INTO traces (id, incident_id, created_at, payload) VALUES (?, ?, ?, ?)').run(trace.id, trace.incidentId, trace.createdAt, JSON.stringify(trace)); }
  loadTraces(): AnalysisTrace[] { return (this.db.prepare('SELECT payload FROM traces ORDER BY created_at DESC').all() as { payload: string }[]).map((row) => JSON.parse(row.payload) as AnalysisTrace); }
  saveAudit(events: AuditEvent[]) {
    const transaction = this.db.prepare('INSERT OR REPLACE INTO audit_events (seq, hash, payload) VALUES (?, ?, ?)');
    for (const event of events) transaction.run(event.seq, event.hash, JSON.stringify(event));
    const verification = events.length ? { head: events.at(-1)?.hash ?? 'GENESIS', count: events.length } : { head: 'GENESIS', count: 0 };
    this.db.prepare('INSERT OR REPLACE INTO checkpoints (id, head, count, created_at) VALUES (1, ?, ?, ?)').run(verification.head, verification.count, new Date().toISOString());
  }
  loadAudit(): AuditEvent[] { return (this.db.prepare('SELECT payload FROM audit_events ORDER BY seq').all() as { payload: string }[]).map((row) => JSON.parse(row.payload) as AuditEvent); }
  loadCheckpoint(): { head: string; count: number } | undefined { const row = this.db.prepare('SELECT head, count FROM checkpoints WHERE id = 1').get() as { head: string; count: number } | undefined; return row; }
  saveOutcome(traceId: string, actualDecision: string, success: boolean, verified: boolean, attribution: string | undefined, cohort: { successes: number; failures: number }) { this.db.prepare('INSERT INTO outcomes (trace_id, actual_decision, success, verified, attribution, cohort, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(traceId, actualDecision, success ? 1 : 0, verified ? 1 : 0, attribution ?? null, JSON.stringify(cohort), new Date().toISOString()); }
  hasOutcome(traceId: string) { return Boolean(this.db.prepare('SELECT 1 FROM outcomes WHERE trace_id = ? LIMIT 1').get(traceId)); }
  saveReliability(candidateId: string, cohort: { successes: number; failures: number }) { this.db.prepare('INSERT OR REPLACE INTO reliability (candidate_id, successes, failures) VALUES (?, ?, ?)').run(candidateId, cohort.successes, cohort.failures); }
  loadReliability(): Array<{ candidateId: string; successes: number; failures: number }> { return (this.db.prepare('SELECT candidate_id as candidateId, successes, failures FROM reliability').all() as Array<{ candidateId: string; successes: number; failures: number }>); }
  close() { this.db.close(); }
}
