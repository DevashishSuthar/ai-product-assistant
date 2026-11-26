import express from "express";
import type { AddressInfo } from "node:net";
import { afterEach, expect, it } from "vitest";

import { aiLimiter } from "../src/middleware/rateLimit";

let server: ReturnType<express.Application["listen"]> | undefined;

afterEach(() => {
  server?.close();
  delete process.env.RATE_LIMIT_AI_PER_MIN;
});

it("returns 429 with a JSON error once the AI limit is exceeded", async () => {
  process.env.RATE_LIMIT_AI_PER_MIN = "2";
  const app = express();
  app.use(aiLimiter());
  app.get("/", (_req, res) => res.json({ ok: true }));
  server = app.listen(0);
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;

  expect((await fetch(url)).status).toBe(200);
  expect((await fetch(url)).status).toBe(200);
  const blocked = await fetch(url);
  expect(blocked.status).toBe(429);
  expect(await blocked.json()).toHaveProperty("error");
});
