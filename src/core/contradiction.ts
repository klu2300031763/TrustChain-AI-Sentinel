import type { Evidence, NliResult } from './types.ts';

export type ContradictionClass = 'confirmed' | 'possible' | 'unrelated' | 'supporting';

export interface ContradictionAssessment {
  classification: ContradictionClass;
  relevance: number;
  entityAligned: boolean;
  temporalAligned: boolean;
  numericConflict: boolean;
  statusConflict: boolean;
  negationConflict: boolean;
  reason: string;
}

const STOP = new Set(['the', 'and', 'for', 'with', 'from', 'that', 'this', 'has', 'have', 'was', 'are', 'not', 'but', 'into', 'last', 'within']);
const contradictionThreshold = Number(process.env.SENTINEL_CONTRADICTION_THRESHOLD ?? 0.78);
const possibleThreshold = Number(process.env.SENTINEL_POSSIBLE_CONTRADICTION_THRESHOLD ?? 0.52);
const relevanceThreshold = Number(process.env.SENTINEL_RELEVANCE_THRESHOLD ?? 0.12);

function terms(text: string): Set<string> {
  return new Set(text.toLowerCase().replace(/[^a-z0-9.%:-]+/g, ' ').split(/\s+/).filter((token) => token.length > 2 && !STOP.has(token)));
}
function jaccard(left: Set<string>, right: Set<string>): number {
  const union = new Set([...left, ...right]); if (!union.size) return 0;
  return [...left].filter((token) => right.has(token)).length / union.size;
}
function numbers(text: string): number[] { return [...text.matchAll(/\b\d+(?:\.\d+)?\s*(?:ms|s|%|minutes?|hours?|gb|mb)?\b/gi)].map((match) => Number(match[0].match(/\d+(?:\.\d+)?/)?.[0] ?? 0)); }
function hasNegation(text: string): boolean { return /\b(no|not|never|without|failed|false|cannot|can't|isn't|irreversible|unavailable|down|unhealthy|not operational)\b/i.test(text); }
function statusPolarity(text: string): 'positive' | 'negative' | 'unknown' {
  if (/\b(healthy|ready|operational|available|succeeded|stable|resolved|passed)\b/i.test(text) && !hasNegation(text)) return 'positive';
  if (/\b(unhealthy|not ready|not operational|unavailable|failed|down|degraded|lag|breach|error)\b/i.test(text) || hasNegation(text)) return 'negative';
  return 'unknown';
}
function temporalBucket(text: string): string | undefined {
  const match = text.match(/\b(within \w+|last \w+|current|now|today|yesterday|before|after|during|at \d{1,2}:\d{2})\b/i);
  return match?.[0].toLowerCase();
}

export function assessContradiction(first: Evidence, second: Evidence, nli: NliResult): ContradictionAssessment {
  const entityAligned = first.service === second.service && first.tenant === second.tenant;
  const timeDistance = Math.abs(Date.parse(first.observedAt) - Date.parse(second.observedAt));
  const temporalAligned = Number.isFinite(timeDistance) && timeDistance <= 2 * 60 * 60 * 1000;
  const relevance = jaccard(terms(first.text), terms(second.text));
  const firstNumbers = numbers(first.text); const secondNumbers = numbers(second.text);
  const numericConflict = firstNumbers.length > 0 && secondNumbers.length > 0 && firstNumbers.some((value) => secondNumbers.every((other) => value !== other));
  const statusConflict = statusPolarity(first.text) !== 'unknown' && statusPolarity(second.text) !== 'unknown' && statusPolarity(first.text) !== statusPolarity(second.text);
  const negationConflict = hasNegation(first.text) !== hasNegation(second.text);
  if (!entityAligned || !temporalAligned || relevance < relevanceThreshold) return { classification: 'unrelated', relevance, entityAligned, temporalAligned, numericConflict, statusConflict, negationConflict, reason: !entityAligned ? 'Different service or tenant scope.' : !temporalAligned ? 'Evidence observations are outside the comparison window.' : 'Low semantic overlap; NLI result is not treated as a conflict.' };
  const semanticConflict = nli.scores.contradicts >= contradictionThreshold;
  const independentConflict = statusConflict || negationConflict || numericConflict;
  if ((semanticConflict || independentConflict) && relevance >= relevanceThreshold) return { classification: 'confirmed', relevance, entityAligned, temporalAligned, numericConflict, statusConflict, negationConflict, reason: independentConflict ? 'Independent status, negation, or numeric consistency checks confirm the conflict; NLI is retained as supporting evidence.' : 'NLI contradiction is supported by aligned scope and semantic overlap.' };
  if (nli.scores.contradicts >= possibleThreshold && (independentConflict || relevance >= relevanceThreshold)) return { classification: 'possible', relevance, entityAligned, temporalAligned, numericConflict, statusConflict, negationConflict, reason: 'NLI indicates a possible conflict, but independent checks are not decisive.' };
  return { classification: nli.verdict === 'entails' ? 'supporting' : 'unrelated', relevance, entityAligned, temporalAligned, numericConflict, statusConflict, negationConflict, reason: 'No independently confirmed contradiction.' };
}

export function contradictionThresholds() { return { contradictionThreshold, possibleThreshold, relevanceThreshold }; }
