import os from 'node:os';
import path from 'node:path';
import { existsSync } from 'node:fs';
import type { NliResult, Verdict } from './types.ts';

type NliModel = { tokenizer: (text: string, options?: Record<string, unknown>) => { input_ids?: { data: ArrayLike<number> } }; model: (inputs: unknown) => Promise<{ logits: { data: ArrayLike<number> } }> };
let modelPromise: Promise<NliModel | null> | null = null;
const revision = 'Xenova/distilbert-base-uncased-mnli@main';
const modelState: { mode: 'uninitialized' | 'loading' | 'ready' | 'failed' | 'disabled'; loadMs?: number; error?: string; executionProvider?: string; cacheDir?: string } = { mode: 'uninitialized' };

function completeCache(root: string) {
  return existsSync(path.join(root, 'Xenova', 'distilbert-base-uncased-mnli', 'config.json')) && existsSync(path.join(root, 'Xenova', 'distilbert-base-uncased-mnli', 'tokenizer.json')) && existsSync(path.join(root, 'Xenova', 'distilbert-base-uncased-mnli', 'onnx', 'model_quantized.onnx'));
}

async function loadModel(): Promise<NliModel | null> {
  if (process.env.SENTINEL_DISABLE_MODEL === '1') { modelState.mode = 'disabled'; return null; }
  modelState.mode = 'loading';
  const stableCache = process.env.SENTINEL_MODEL_CACHE ?? path.join(process.env.LOCALAPPDATA ?? os.tmpdir(), 'TrustChain-AI', 'models');
  const packageCache = path.join(process.cwd(), 'node_modules', '@huggingface', 'transformers', '.cache');
  modelState.cacheDir = completeCache(stableCache) ? stableCache : completeCache(packageCache) ? packageCache : stableCache;
  const started = performance.now();
  try {
    const mod = await import('@huggingface/transformers');
    const lib = mod as unknown as { env: { cacheDir?: string }; AutoTokenizer: { from_pretrained: (name: string) => Promise<NliModel['tokenizer']> }; AutoModelForSequenceClassification: { from_pretrained: (name: string, options?: Record<string, unknown>) => Promise<NliModel['model']> } };
    lib.env.cacheDir = modelState.cacheDir;
    const [tokenizer, model] = await Promise.all([
      lib.AutoTokenizer.from_pretrained('Xenova/distilbert-base-uncased-mnli'),
      lib.AutoModelForSequenceClassification.from_pretrained('Xenova/distilbert-base-uncased-mnli', { dtype: 'q8' })
    ]);
    modelState.mode = 'ready'; modelState.loadMs = performance.now() - started; modelState.executionProvider = 'onnxruntime CPU';
    return { tokenizer, model };
  } catch (error) {
    modelState.mode = 'failed'; modelState.loadMs = performance.now() - started; modelState.error = error instanceof Error ? error.message : String(error);
    return null;
  }
}

function getModel(): Promise<NliModel | null> { modelPromise ??= loadModel(); return modelPromise; }

function fallback(premise: string, hypothesis: string): { verdict: Verdict; scores: { entails: number; contradicts: number; neutral: number }; tokens: number } {
  const a = premise.toLowerCase(); const b = hypothesis.toLowerCase();
  const tokens = a.split(/\s+/).length + b.split(/\s+/).length;
  const negated = /\b(no|not|without|never|failed|false|isn't|is not|cannot|irreversible)\b/.test(a);
  const overlap = b.split(/\W+/).filter(Boolean).filter((word) => word.length > 3 && a.includes(word)).length;
  const required = Math.max(1, b.split(/\W+/).filter((word) => word.length > 3).length);
  const entail = Math.min(0.94, 0.18 + (overlap / required) * 0.7) * (negated ? 0.35 : 1);
  const contradict = negated && overlap > 0 ? 0.78 : Math.max(0.06, 0.28 - entail * 0.2);
  const neutral = Math.max(0.03, 1 - entail - contradict);
  const scores = { entails: entail, contradicts: contradict, neutral };
  const verdict = Object.entries(scores).sort((x, y) => y[1] - x[1])[0][0] as Verdict;
  return { verdict, scores, tokens };
}

export async function analyze(premiseId: string, premise: string, hypothesis: string): Promise<NliResult> {
  const start = performance.now();
  const nliModel = await getModel();
  if (!nliModel) {
    const result = fallback(premise, hypothesis);
    return { premiseId, hypothesis, ...result, latencyMs: performance.now() - start, provider: 'deterministic-fallback' };
  }
  try {
    const inputs = nliModel.tokenizer(premise, { text_pair: hypothesis, padding: true, truncation: true });
    const output = await nliModel.model(inputs);
    const logits = Array.from(output.logits.data, Number);
    const exp = logits.map((value) => Math.exp(value - Math.max(...logits)));
    const total = exp.reduce((sum, value) => sum + value, 0) || 1;
    const scores = { entails: (exp[0] ?? 0) / total, contradicts: (exp[2] ?? 0) / total, neutral: (exp[1] ?? 0) / total };
    const verdict = Object.entries(scores).sort((x, y) => y[1] - x[1])[0][0] as Verdict;
    return { premiseId, hypothesis, verdict, scores, tokens: inputs.input_ids ? inputs.input_ids.data.length : premise.split(/\s+/).length + hypothesis.split(/\s+/).length, latencyMs: performance.now() - start, provider: 'transformers.js' };
  } catch {
    const result = fallback(premise, hypothesis);
    return { premiseId, hypothesis, ...result, latencyMs: performance.now() - start, provider: 'deterministic-fallback' };
  }
}

export { revision };
export function modelDiagnostics() { return { ...modelState, revision }; }
/** Test/diagnostic hook: clear the lazy model singleton so an explicit model test can run after fallback tests. */
export function resetModelForTests() { modelPromise = null; modelState.mode = 'uninitialized'; delete modelState.error; delete modelState.loadMs; delete modelState.executionProvider; }
