import { describe, expect, it } from "vitest";
import { parsePolicyInput } from "../src/utils/validation";

const valid = {
  slug: "return-window",
  type: "Returns",
  title: "Return window",
  summary: "Items can be returned within 7 days.",
  content: "You can return unworn items within 7 days of delivery.",
};

describe("parsePolicyInput (create)", () => {
  it("accepts a full policy, trimming text and lowercasing slug and type", () => {
    const { data, error } = parsePolicyInput({ ...valid, slug: " Return-Window ", title: "  Return window  " });
    expect(error).toBeUndefined();
    expect(data).toMatchObject({ slug: "return-window", type: "returns", title: "Return window" });
  });

  it.each(["slug", "type", "title", "summary", "content"])("requires %s", (key) => {
    expect(parsePolicyInput({ ...valid, [key]: undefined }).error).toBe(`"${key}" is required`);
    expect(parsePolicyInput({ ...valid, [key]: "   " }).error).toBe(`"${key}" must be a non-empty string`);
  });

  it.each(["Return Window", "return_window", "-return", "return--window", "return-"])("rejects slug %j", (slug) => {
    expect(parsePolicyInput({ ...valid, slug }).error).toMatch(/"slug" must be lowercase/);
  });

  it("enforces length limits", () => {
    expect(parsePolicyInput({ ...valid, title: "x".repeat(121) }).error).toBe('"title" must be at most 120 characters');
    expect(parsePolicyInput({ ...valid, content: "x".repeat(5001) }).error).toBe('"content" must be at most 5000 characters');
  });

  it("rejects unresolved {{TOKEN}} and [BRACKET] placeholders", () => {
    expect(parsePolicyInput({ ...valid, content: "Email {{SUPPORT_EMAIL}}" }).error).toBe(
      '"content" has an unresolved placeholder: {{SUPPORT_EMAIL}}'
    );
    expect(parsePolicyInput({ ...valid, summary: "Call [SUPPORT PHONE]" }).error).toBe(
      '"summary" has an unresolved placeholder: [SUPPORT PHONE]'
    );
  });

  it("validates status", () => {
    expect(parsePolicyInput({ ...valid, status: "draft" }).data?.status).toBe("draft");
    expect(parsePolicyInput({ ...valid, status: "archived" }).error).toBe('"status" must be "active" or "draft"');
  });

  it.each([null, [], "x"])("rejects body %j", (body) => {
    expect(parsePolicyInput(body).error).toBe("Request body must be a JSON object");
  });
});

describe("parsePolicyInput (partial update)", () => {
  it("allows any subset of fields", () => {
    expect(parsePolicyInput({ title: "New title" }, { partial: true }).data).toEqual({ title: "New title" });
    expect(parsePolicyInput({}, { partial: true }).data).toEqual({});
  });

  it("ignores slug so it stays fixed after creation", () => {
    expect(parsePolicyInput({ slug: "something-else", title: "T" }, { partial: true }).data).toEqual({ title: "T" });
  });

  it("still validates the fields that are sent", () => {
    expect(parsePolicyInput({ content: "" }, { partial: true }).error).toBe('"content" must be a non-empty string');
  });
});
