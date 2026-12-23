import type { ChatCompletionMessageParam, ChatCompletionTool } from 'openai/resources/chat/completions';
import { AGENT_MAX_ROUNDS } from '../configs/env';
import logger from '../configs/logger';
import openai, { LLM_MODEL, reasoningParams } from '../configs/openai';
import { prepareToolCall, TOOL_DEFINITIONS } from '../tools';

/** One tool call as the shopper sees it. Sent twice with the same id: "running", then "done" or "error". */
export interface ToolStepEvent {
  id: string;
  name: string;
  label: string;
  status: 'running' | 'done' | 'error';
  summary?: string;
}

export interface ProductSource {
  productId: string;
  productName: string;
  category: string;
  content: string;
  score: number;
}

export type AgentEvent =
  | { type: 'token'; token: string }
  | { type: 'tool'; step: ToolStepEvent }
  | { type: 'sources'; results: ProductSource[] };

/** Hard cap across the whole question, however many rounds the model asks for. */
const MAX_TOOL_CALLS = 6;

interface AgentOptions {
  messages: ChatCompletionMessageParam[];
  signal?: AbortSignal;
  tools?: ChatCompletionTool[];
  maxRounds?: number;
}

/**
 * The agent loop. Streams one model turn; if the model asked for tools, runs them, feeds the results
 * back and streams the next turn, until it answers in plain text. Tokens are forwarded as they
 * arrive, so the shopper reads the answer live. The last allowed round runs WITHOUT tools, so the loop
 * always ends in an answer.
 *
 * Tools are read-only (see tools/index.ts) and every call is validated before it runs.
 */
export async function* runAgentLoop({
  messages,
  signal,
  tools = TOOL_DEFINITIONS,
  maxRounds = AGENT_MAX_ROUNDS,
}: AgentOptions): AsyncGenerator<AgentEvent> {
  const convo = [...messages];
  let toolCallsUsed = 0;
  let needsParagraphBreak = false;

  for (let round = 0; round <= maxRounds; round++) {
    const toolsAllowed = tools.length > 0 && round < maxRounds;

    const stream = await openai.chat.completions.create(
      {
        model: LLM_MODEL,
        stream: true,
        temperature: 0.3, // grounded answers; less creative drift
        ...reasoningParams,
        messages: convo,
        ...(toolsAllowed ? { tools, tool_choice: 'auto' as const } : {}),
      },
      { signal },
    );

    let text = '';
    const pending = new Map<number, { id: string; name: string; args: string }>();

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      if (!delta) continue;

      if (delta.content) {
        // Text said before a tool call ("Let me check") must not run into the next turn's text
        if (needsParagraphBreak) {
          yield { type: 'token', token: '\n\n' };
          needsParagraphBreak = false;
        }
        text += delta.content;
        yield { type: 'token', token: delta.content };
      }

      // Tool calls arrive in pieces: id and name first, then the JSON arguments in fragments
      for (const piece of delta.tool_calls ?? []) {
        const cur = pending.get(piece.index) ?? { id: '', name: '', args: '' };
        if (piece.id) cur.id = piece.id;
        if (piece.function?.name && !cur.name) cur.name = piece.function.name;
        if (piece.function?.arguments) cur.args += piece.function.arguments;
        pending.set(piece.index, cur);
      }
    }

    if (pending.size === 0) return; // plain answer: done

    const calls = [...pending.entries()]
      .sort(([a], [b]) => a - b)
      .map(([index, c]) => ({ ...c, id: c.id || `call_${round}_${index}` }));

    convo.push({
      role: 'assistant',
      content: text || null,
      tool_calls: calls.map(c => ({
        id: c.id,
        type: 'function' as const,
        function: { name: c.name, arguments: c.args || '{}' },
      })),
    });
    needsParagraphBreak = text.trim().length > 0;

    for (const call of calls) {
      if (signal?.aborted) return;

      if (toolCallsUsed >= MAX_TOOL_CALLS) {
        // Answer the call anyway: every tool_call id needs a tool message or the next request is rejected
        convo.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify({ error: 'Tool call limit reached for this question. Answer with what you already have.' }),
        });
        continue;
      }
      toolCallsUsed++;

      const prepared = prepareToolCall(call.name, call.args);
      yield { type: 'tool', step: { id: call.id, name: call.name, label: prepared.label, status: 'running' } };

      const outcome = await prepared.run();
      logger.debug(`agent tool ${call.name} -> ${outcome.ok ? 'ok' : 'error'}: ${outcome.summary}`);

      if (outcome.products.length > 0) {
        yield {
          type: 'sources',
          results: outcome.products.map(p => ({
            productId: p.id,
            productName: p.name,
            category: p.category,
            content: '',
            score: p.score ?? 1,
          })),
        };
      }
      yield {
        type: 'tool',
        step: {
          id: call.id,
          name: call.name,
          label: prepared.label,
          status: outcome.ok ? 'done' : 'error',
          summary: outcome.summary,
        },
      };

      convo.push({ role: 'tool', tool_call_id: call.id, content: outcome.content });
    }
  }
}
