import { beforeEach, describe, expect, it, vi } from "vitest";

const create = vi.hoisted(() => vi.fn());
vi.mock("../src/configs/openai", () => ({
  default: { chat: { completions: { create } } },
  LLM_MODEL: "test-model",
  reasoningParams: {},
}));

const productSearch = vi.hoisted(() => ({
  searchProductsFiltered: vi.fn(),
  resolveProduct: vi.fn(),
  getCategories: vi.fn(),
}));
vi.mock("../src/services/productSearch", () => productSearch);

import { runAgentLoop, type AgentEvent } from "../src/services/agent";
import { TOOL_DEFINITIONS } from "../src/tools";

const product = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Zip Hoodie - Olive",
  category: "Hoodies & Sweatshirts",
  price: 3499,
  color: "Olive",
  fit: "Relaxed",
  material: "Fleece",
  sizeStock: { M: 5 },
};

// A scripted model turn, delivered as streaming chunks
type Turn = { text?: string[]; calls?: { id?: string; name: string; args: string[] }[] };
const turn = ({ text = [], calls = [] }: Turn) =>
  (async function* () {
    for (const t of text) yield { choices: [{ delta: { content: t } }] };
    for (const [index, c] of calls.entries()) {
      yield { choices: [{ delta: { tool_calls: [{ index, id: c.id, type: "function", function: { name: c.name, arguments: c.args[0] ?? "" } }] } }] };
      for (const frag of c.args.slice(1)) yield { choices: [{ delta: { tool_calls: [{ index, function: { arguments: frag } }] } }] };
    }
  })();
const script = (...turns: Turn[]) => turns.forEach(t => create.mockResolvedValueOnce(turn(t)));

const run = async (opts: Partial<Parameters<typeof runAgentLoop>[0]> = {}) => {
  const events: AgentEvent[] = [];
  for await (const e of runAgentLoop({ messages: [{ role: "user", content: "hi" }], ...opts })) events.push(e);
  return events;
};
const answer = (events: AgentEvent[]) => events.flatMap(e => (e.type === "token" ? [e.token] : [])).join("");

beforeEach(() => {
  create.mockReset();
  Object.values(productSearch).forEach(m => m.mockReset());
});

describe("runAgentLoop", () => {
  it("streams a plain answer in one model call when no tool is needed", async () => {
    script({ text: ["Hello", " there"] });
    const events = await run();
    expect(answer(events)).toBe("Hello there");
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0]).toMatchObject({ stream: true, tool_choice: "auto" });
    expect(create.mock.calls[0][0].tools).toBe(TOOL_DEFINITIONS);
  });

  it("runs a tool, feeds the result back and streams the final answer", async () => {
    productSearch.searchProductsFiltered.mockResolvedValue({ items: [product], total: 1, rankedBySimilarity: true, queryRequested: true });
    script(
      // arguments split across fragments, like a real stream
      { calls: [{ id: "call_1", name: "search_products", args: ['{"query":"hoo', 'die","max_pri', 'ce":4000}'] }] },
      { text: ["The ", "Zip Hoodie fits."] },
    );

    const events = await run();

    expect(events.map(e => e.type)).toEqual(["tool", "sources", "tool", "token", "token"]);
    expect(events[0]).toMatchObject({ step: { id: "call_1", status: "running", label: "Searching products: hoodie · under ₹4,000" } });
    expect(events[1]).toMatchObject({ results: [{ productId: product.id, productName: product.name, score: 1 }] });
    expect(events[2]).toMatchObject({ step: { id: "call_1", status: "done", summary: "1 product found" } });
    expect(answer(events)).toBe("The Zip Hoodie fits.");
    expect(productSearch.searchProductsFiltered).toHaveBeenCalledWith(expect.objectContaining({ query: "hoodie", maxPrice: 4000 }));

    // second request carries the assistant tool call and the tool result
    const second = create.mock.calls[1][0].messages;
    expect(second.at(-2)).toMatchObject({ role: "assistant", tool_calls: [{ id: "call_1", function: { name: "search_products" } }] });
    expect(second.at(-1)).toMatchObject({ role: "tool", tool_call_id: "call_1" });
    expect(JSON.parse(second.at(-1).content).products[0].name).toBe(product.name);
  });

  it("turns bad arguments into an error step and lets the model recover", async () => {
    script({ calls: [{ id: "c1", name: "search_products", args: ["{oops"] }] }, { text: ["Sorry, let me rephrase."] });
    const events = await run();
    expect(events.find(e => e.type === "tool" && e.step.status === "error")).toBeTruthy();
    expect(productSearch.searchProductsFiltered).not.toHaveBeenCalled();
    expect(answer(events)).toBe("Sorry, let me rephrase.");
    expect(JSON.parse(create.mock.calls[1][0].messages.at(-1).content).error).toContain("valid JSON");
  });

  it("answers an unknown tool with an error instead of throwing", async () => {
    script({ calls: [{ id: "c1", name: "refund_order", args: ["{}"] }] }, { text: ["I can't do that."] });
    const events = await run();
    expect(events.some(e => e.type === "tool" && e.step.status === "error")).toBe(true);
    expect(answer(events)).toBe("I can't do that.");
  });

  it("separates text said before a tool call from the final answer", async () => {
    productSearch.resolveProduct.mockResolvedValue({ kind: "found", product });
    script(
      { text: ["Let me check."], calls: [{ id: "c1", name: "check_stock", args: ['{"product":"Zip Hoodie - Olive","size":"M"}'] }] },
      { text: ["Yes, M is in stock."] },
    );
    expect(answer(await run())).toBe("Let me check.\n\nYes, M is in stock.");
  });

  it("offers no tools on the last round so the loop always ends in an answer", async () => {
    productSearch.searchProductsFiltered.mockResolvedValue({ items: [], total: 0, rankedBySimilarity: false, queryRequested: false });
    productSearch.getCategories.mockResolvedValue([]);
    script({ calls: [{ id: "c1", name: "search_products", args: ["{}"] }] }, { text: ["Nothing found."] });
    await run({ maxRounds: 1 });
    expect(create.mock.calls[0][0].tools).toBeDefined();
    expect(create.mock.calls[1][0].tools).toBeUndefined();
    expect(create.mock.calls[1][0].tool_choice).toBeUndefined();
  });

  it("never sends tools when none are enabled", async () => {
    script({ text: ["Plain answer"] });
    await run({ tools: [] });
    expect(create.mock.calls[0][0].tools).toBeUndefined();
  });

  it("caps tool calls per question but still answers every call id", async () => {
    productSearch.searchProductsFiltered.mockResolvedValue({ items: [], total: 0, rankedBySimilarity: false, queryRequested: false });
    productSearch.getCategories.mockResolvedValue([]);
    const calls = Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, name: "search_products", args: ["{}"] }));
    script({ calls }, { text: ["Done."] });
    await run();
    expect(productSearch.searchProductsFiltered).toHaveBeenCalledTimes(6);
    const toolMessages = create.mock.calls[1][0].messages.filter((m: any) => m.role === "tool");
    expect(toolMessages).toHaveLength(8);
    expect(JSON.parse(toolMessages[7].content).error).toContain("limit");
  });

  it("stops before running tools when the client has gone away", async () => {
    script({ calls: [{ id: "c1", name: "check_stock", args: ['{"product":"x"}'] }] });
    const abort = new AbortController();
    abort.abort();
    const events = await run({ signal: abort.signal });
    expect(events).toEqual([]);
    expect(productSearch.resolveProduct).not.toHaveBeenCalled();
  });
});
