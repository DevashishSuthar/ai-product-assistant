import { describe, expect, it } from "vitest";
import { isUniqueViolation } from "../src/utils/dbErrors";

describe("isUniqueViolation", () => {
  it("finds the Postgres error on a Drizzle wrapper's cause", () => {
    const err = new Error("Failed query", { cause: { code: "23505", constraint: "products_sku_unique" } });
    expect(isUniqueViolation(err)).toBe(true);
    expect(isUniqueViolation(err, "products_sku_unique")).toBe(true);
  });

  it("also works on a bare driver error", () => {
    expect(isUniqueViolation({ code: "23505", constraint: "products_sku_unique" })).toBe(true);
  });

  it("does not match a different constraint or error code", () => {
    expect(isUniqueViolation({ code: "23505", constraint: "policies_slug_unique" }, "products_sku_unique")).toBe(false);
    expect(isUniqueViolation({ code: "23502" })).toBe(false);
    expect(isUniqueViolation(new Error("boom"))).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});
