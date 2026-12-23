import express from "express";
import type { AddressInfo } from "node:net";
import { afterEach, expect, it, vi } from "vitest";

const source = { productId: "p1", productName: "Shoe", category: "Running", content: "c", score: 0.9 };

vi.mock("../src/services/ai", () => ({
  searchSimilarProducts: vi.fn(),
  streamRAGResponse: vi.fn(async function* () {
    yield { type: "sources", results: [source] };
    yield { type: "tool", step: { id: "t1", name: "check_stock", label: "Checking stock: Shoe", status: "running" } };
    yield { type: "token", token: "Hello\nworld" };
  }),
}));

import { streamChatResponse } from "../src/controllers/ai";

let server: ReturnType<express.Application["listen"]> | undefined;

const post = (body: unknown) => {
  const app = express();
  app.use(express.json());
  app.post("/chat", streamChatResponse);
  server = app.listen(0);
  return fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
};

afterEach(() => server?.close());

it("rejects a missing query", async () => {
  expect((await post({})).status).toBe(400);
});

it("streams sources first, then tool steps and JSON-encoded tokens, then done", async () => {
  const res = await post({ query: "shoes" });
  expect(res.headers.get("content-type")).toContain("text/event-stream");
  const text = await res.text();

  const events = text.trim().split("\n\n").map((frame) => {
    const [event, data] = frame.split("\n");
    return [event.replace("event: ", ""), JSON.parse(data.replace("data: ", ""))];
  });

  expect(events).toEqual([
    ["sources", [source]],
    ["tool", { id: "t1", name: "check_stock", label: "Checking stock: Shoe", status: "running" }],
    ["token", "Hello\nworld"],
    ["done", {}],
  ]);
});