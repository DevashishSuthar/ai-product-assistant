/**
 * Local stand-in for Ollama (embeddings) and Groq (OpenAI-compatible chat completions).
 * Deterministic and controllable through POST /__control so tests never hit real AI providers.
 */
import http from 'node:http';
import { STUB_PORT } from './env';

export type StubMode = 'ok' | 'fail' | 'slow' | 'empty' | 'midstream-error';
interface State { embed: StubMode; llm: StubMode; delayMs: number; reply: string; llmRequests: unknown[]; embedRequests: number }

const fresh = (): State => ({ embed: 'ok', llm: 'ok', delayMs: 0, reply: 'Here is what I found in the catalog.', llmRequests: [], embedRequests: 0 });
let state = fresh();

const DIM = 768;
const IGNORED = new Set(['product', 'name', 'description', 'category', 'price']);

function hash(word: string) {
  let h = 2166136261;
  for (const c of word) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return Math.abs(h) % DIM;
}

/** Bag-of-words hashing: texts sharing words get high cosine similarity. */
export function embed(text: string): number[] {
  const v = new Array<number>(DIM).fill(0);
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const kept = words.filter((w) => !IGNORED.has(w) && !/^\d+$/.test(w));
  for (const w of kept.length ? kept : ['empty']) v[hash(w)] += 1;
  const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / norm);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const readBody = (req: http.IncomingMessage) =>
  new Promise<string>((res) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => res(b)); });
const json = (res: http.ServerResponse, code: number, body: unknown) => {
  res.writeHead(code, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
};

const server = http.createServer(async (req, res) => {
  const url = req.url ?? '';
  try {
    if (url === '/__health') return json(res, 200, { ok: true });
    if (url === '/__control' && req.method === 'POST') {
      const patch = JSON.parse((await readBody(req)) || '{}');
      state = patch.reset ? fresh() : { ...state, ...patch };
      return json(res, 200, { ...state, llmRequests: undefined });
    }
    if (url === '/__requests') return json(res, 200, { llmRequests: state.llmRequests, embedRequests: state.embedRequests });

    if (url === '/api/embeddings' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req));
      state.embedRequests++;
      if (state.delayMs || state.embed === 'slow') await sleep(state.delayMs || 3000);
      if (state.embed === 'fail') return json(res, 500, { error: 'stub embedding failure' });
      return json(res, 200, { embedding: embed(String(body.prompt ?? '')) });
    }

    if (url === '/v1/chat/completions' && req.method === 'POST') {
      const body = JSON.parse(await readBody(req));
      state.llmRequests.push(body);
      if (state.delayMs || state.llm === 'slow') await sleep(state.delayMs || 3000);
      // 400 is not retried by the OpenAI client, keeping failure tests fast
      if (state.llm === 'fail') return json(res, 400, { error: { message: 'stub llm failure', type: 'invalid_request_error' } });
      const text = state.llm === 'empty' ? '' : state.reply;
      if (!body.stream) {
        return json(res, 200, {
          id: 'stub', object: 'chat.completion', created: 0, model: body.model,
          choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: text } }],
        });
      }
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      const chunk = (content: string) =>
        `data: ${JSON.stringify({ id: 'stub', object: 'chat.completion.chunk', created: 0, model: body.model, choices: [{ index: 0, delta: { content } }] })}\n\n`;
      const words = text.split(/(?<= )/);
      for (let i = 0; i < words.length; i++) {
        res.write(chunk(words[i]));
        if (state.llm === 'midstream-error' && i === 1) return res.destroy();
      }
      res.write('data: [DONE]\n\n');
      return res.end();
    }
    json(res, 404, { error: 'stub: not found' });
  } catch (e) {
    json(res, 500, { error: String(e) });
  }
});

server.listen(STUB_PORT, () => console.log(`AI stub listening on ${STUB_PORT}`));
