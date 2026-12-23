import type { ProductRow } from '../services/productSearch';

/** What a tool hands back: `data` goes to the model, `summary` to the shopper's UI. */
export interface ToolOutcome {
  data: unknown;
  summary: string;
  /** Products the tool surfaced, so the storefront can render cards for them. */
  products?: ProductRow[];
}

export interface AgentTool<A = any> {
  name: string;
  description: string;
  /** JSON Schema for the arguments, sent to the model. */
  parameters: Record<string, unknown>;
  /** Validate the model's raw arguments. Return `error` text the model can read and recover from. */
  parse(raw: unknown): { args?: A; error?: string };
  /** Short human text shown in the chat while the tool runs, e.g. "Checking stock: Cargo Pants". */
  label(args: A): string;
  run(args: A): Promise<ToolOutcome>;
}
