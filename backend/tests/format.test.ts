import { describe, expect, it } from "vitest";
import { shortDescription, toToolProduct } from "../src/tools/format";

const base = { id: "id", name: "Tee", category: "T-Shirts", price: 1999, color: "Black", fit: "Boxy", material: "Cotton", sizeStock: { S: 14 } };

describe("shortDescription", () => {
  it("returns undefined for empty text and collapses whitespace", () => {
    expect(shortDescription(null)).toBeUndefined();
    expect(shortDescription("   ")).toBeUndefined();
    expect(shortDescription("Pairs   with\n black cargos.")).toBe("Pairs with black cargos.");
  });

  it("cuts long text at a word boundary with an ellipsis", () => {
    const out = shortDescription("word ".repeat(200))!;
    expect(out.length).toBeLessThanOrEqual(281);
    expect(out.endsWith("word…")).toBe(true);
  });
});

describe("toToolProduct", () => {
  it("includes the short description but still no unit counts", () => {
    const out = toToolProduct({ ...base, description: "Pairs with black cargos or dark denim." });
    expect(out.description).toBe("Pairs with black cargos or dark denim.");
    expect(JSON.stringify(out)).not.toContain("14");
  });

  it("works for rows without a description", () => {
    expect(toToolProduct(base).description).toBeUndefined();
  });
});
