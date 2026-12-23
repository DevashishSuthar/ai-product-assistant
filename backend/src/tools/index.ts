import logger from '../configs/logger';
import type { ProductRow } from '../services/productSearch';
import { checkStockTool } from './checkStock';
import { compareProductsTool } from './compareProducts';
import { searchProductsTool } from './searchProducts';
import type { AgentTool } from './types';

/**
 * The tool registry. Add a tool here and it is offered to the model automatically.
 * Keep every tool in this folder READ-ONLY: the model decides when to call them, and the content it
 * reads (catalog text, customer messages) is not trusted. Anything that writes (cart, orders)
 * needs an explicit confirmation step in the UI first.
 */
export const TOOLS: AgentTool[] = [searchProductsTool, checkStockTool, compareProductsTool];

/** OpenAI-format tool definitions, as sent to the model. */
export const TOOL_DEFINITIONS = TOOLS.map(t => ({
  type: 'function' as const,
  function: { name: t.name, description: t.description, parameters: t.parameters },
}));

export interface ExecutedTool {
  ok: boolean;
  /** JSON text returned to the model as the tool message. */
  content: string;
  /** One line for the shopper's UI. */
  summary: string;
  products: ProductRow[];
}

export interface PreparedToolCall {
  /** Shown in the chat while the tool runs. */
  label: string;
  run: () => Promise<ExecutedTool>;
}

const MAX_RESULT_CHARS = 8_000;

const failure = (message: string): ExecutedTool => ({
  ok: false,
  content: JSON.stringify({ error: message }),
  summary: message,
  products: [],
});

/**
 * Validates a model-issued call WITHOUT running it, so the agent can announce it first.
 * Nothing here throws: unknown tools, bad JSON and bad arguments all become an error message the
 * model reads and can recover from.
 */
export const prepareToolCall = (name: string, rawArguments: string): PreparedToolCall => {
  const tool = TOOLS.find(t => t.name === name);
  if (!tool) return { label: name || 'Tool', run: async () => failure(`Unknown tool "${name}"`) };

  let raw: unknown = {};
  if (rawArguments && rawArguments.trim()) {
    try {
      raw = JSON.parse(rawArguments);
    } catch {
      return { label: tool.name, run: async () => failure('Arguments were not valid JSON') };
    }
  }

  const parsed = tool.parse(raw);
  if (parsed.error || !parsed.args) {
    return { label: tool.name, run: async () => failure(parsed.error ?? 'Invalid arguments') };
  }
  const args = parsed.args;

  return {
    label: tool.label(args),
    run: async () => {
      try {
        const out = await tool.run(args);
        let content = JSON.stringify(out.data);
        if (content.length > MAX_RESULT_CHARS) {
          content = JSON.stringify({ error: 'Result too large; narrow the search with more filters.' });
        }
        return { ok: true, content, summary: out.summary, products: out.products ?? [] };
      } catch (err) {
        logger.error({ err, tool: tool.name }, 'Agent tool failed');
        return failure('The lookup failed. Answer from the Products section instead and say live stock could not be checked.');
      }
    },
  };
};
