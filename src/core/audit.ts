import { createHash } from 'node:crypto';

export interface AuditEvent { seq: number; at: string; actor: string; type: string; payload: unknown; payloadHash: string; previousHash: string; hash: string; }
export class AuditLedger {
  private events: AuditEvent[] = [];
  load(events: AuditEvent[]) { this.events = structuredClone(events); }
  append(type: string, payload: unknown, actor = 'system'): AuditEvent {
    const previousHash = this.events.at(-1)?.hash ?? 'GENESIS';
    const seq = this.events.length + 1; const at = new Date().toISOString();
    const payloadHash = digest(payload);
    const hash = digest({ seq, at, actor, type, payloadHash, previousHash });
    const event = { seq, at, actor, type, payload, payloadHash, previousHash, hash };
    this.events.push(event); return event;
  }
  all(): AuditEvent[] { return structuredClone(this.events); }
  verify(events = this.events): { valid: boolean; error?: string; head: string; count: number } {
    let previous = 'GENESIS';
    for (let i = 0; i < events.length; i += 1) {
      const event = events[i];
      if (event.seq !== i + 1 || event.previousHash !== previous || event.payloadHash !== digest(event.payload)) return { valid: false, error: `invalid event ${event.seq}`, head: events.at(-1)?.hash ?? 'GENESIS', count: events.length };
      const expected = digest({ seq: event.seq, at: event.at, actor: event.actor, type: event.type, payloadHash: event.payloadHash, previousHash: event.previousHash });
      if (expected !== event.hash) return { valid: false, error: `hash mismatch at ${event.seq}`, head: events.at(-1)?.hash ?? 'GENESIS', count: events.length };
      previous = event.hash;
    }
    return { valid: true, head: previous, count: events.length };
  }
}
export function digest(value: unknown): string { return createHash('sha256').update(JSON.stringify(value)).digest('hex'); }
