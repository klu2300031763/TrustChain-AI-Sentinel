import Fastify from 'fastify';
import cors from '@fastify/cors';
import { z } from 'zod';
import { DecisionEngine } from './core/engine.ts';
import { demoIncidents, type Incident } from './core/types.ts';
import { modelDiagnostics } from './core/nli.ts';

const app = Fastify({ logger: false, bodyLimit: 1_000_000 });
await app.register(cors, { origin: true });
const engine = new DecisionEngine();
const incidents = new Map<string, Incident>(demoIncidents().map((incident) => [incident.id, incident]));
const evidenceSchema = z.object({ id: z.string().min(1).max(100), text: z.string().min(8).max(2000), kind: z.enum(['monitoring', 'deployment', 'operator', 'runbook', 'outcome']), source: z.string().min(1).max(120), service: z.string().min(1).max(120), tenant: z.string().min(1).max(120), observedAt: z.string().datetime(), receivedAt: z.string().datetime(), verified: z.boolean() });
const incidentSchema = z.object({ id: z.string().min(1).max(100), title: z.string().min(3).max(200), service: z.string().min(1).max(120), tenant: z.string().min(1).max(120), severity: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]), summary: z.string().min(3).max(1000), createdAt: z.string().datetime(), evidence: z.array(evidenceSchema).max(100) });

app.get('/api/health', async () => ({ ok: true, service: 'trustchain-sentinel' }));
app.get('/api/incidents', async () => [...incidents.values()]);
app.get('/api/incidents/:id', async (request, reply) => { const item = incidents.get((request.params as { id: string }).id); return item ? item : reply.code(404).send({ error: 'incident not found' }); });
app.post('/api/incidents', async (request, reply) => { const parsed = incidentSchema.safeParse(request.body); if (!parsed.success) return reply.code(400).send({ error: 'invalid incident', issues: parsed.error.issues }); incidents.set(parsed.data.id, parsed.data); return reply.code(201).send(parsed.data); });
app.post('/api/incidents/:id/analyze', async (request, reply) => { const incident = incidents.get((request.params as { id: string }).id); if (!incident) return reply.code(404).send({ error: 'incident not found' }); const body = z.object({ omitEvidenceId: z.string().optional() }).safeParse(request.body ?? {}); if (!body.success) return reply.code(400).send({ error: 'invalid analysis options' }); return engine.analyzeIncident(incident, body.data.omitEvidenceId); });
app.get('/api/traces', async () => engine.listTraces());
app.get('/api/traces/:id', async (request, reply) => { const trace = engine.getTrace((request.params as { id: string }).id); return trace ? trace : reply.code(404).send({ error: 'trace not found' }); });
app.post('/api/traces/:id/review', async (request, reply) => { const parsed = z.object({ decision: z.enum(['approve', 'reject']), reviewer: z.string().min(2).max(100), reason: z.string().min(3).max(1000) }).safeParse(request.body); if (!parsed.success) return reply.code(400).send({ error: 'invalid review', issues: parsed.error.issues }); try { return engine.review((request.params as { id: string }).id, parsed.data.decision, parsed.data.reviewer, parsed.data.reason); } catch (error) { return reply.code(404).send({ error: error instanceof Error ? error.message : 'review failed' }); } });
app.post('/api/traces/:id/outcome', async (request, reply) => { const parsed = z.object({ actualDecision: z.string().min(1).max(40), success: z.boolean(), verified: z.literal(true), attribution: z.string().max(500).optional() }).safeParse(request.body); if (!parsed.success) return reply.code(400).send({ error: 'verified outcome required', issues: parsed.error.issues }); const traceId = (request.params as { id: string }).id; if (engine.store.hasOutcome(traceId)) return reply.code(409).send({ error: 'outcome already recorded for trace' }); try { return engine.recordOutcome(traceId, parsed.data.actualDecision, parsed.data.success, parsed.data.verified, parsed.data.attribution); } catch (error) { return reply.code(400).send({ error: error instanceof Error ? error.message : 'outcome failed' }); } });
app.post('/api/traces/:id/replay', async (request, reply) => { const trace = engine.getTrace((request.params as { id: string }).id); if (!trace) return reply.code(404).send({ error: 'trace not found' }); const body = z.object({ omitEvidenceId: z.string().optional(), replacement: z.object({ evidenceId: z.string(), text: z.string().min(8).max(2000) }).optional() }).safeParse(request.body ?? {}); if (!body.success) return reply.code(400).send({ error: 'invalid replay options', issues: body.error.issues }); try { return engine.replayStored(trace.id, body.data.omitEvidenceId, body.data.replacement); } catch (error) { return reply.code(400).send({ error: error instanceof Error ? error.message : 'replay failed' }); } });
app.get('/api/audit', async () => ({ events: engine.ledger.all(), verification: engine.ledger.verify() }));
app.get('/api/stats', async () => engine.stats());
app.get('/api/model', async () => modelDiagnostics());
app.get('/api/persistence', async () => ({ file: engine.store.filePath, audit: engine.ledger.verify(), checkpoint: engine.store.loadCheckpoint() }));

const port = Number(process.env.PORT ?? 8787);
if (process.env.NODE_ENV !== 'test') await app.listen({ port, host: '127.0.0.1' });
export { app, engine, incidents };
