import { beforeEach, describe, expect, it, vi } from "vitest";

const productSearch = vi.hoisted(() => ({
  searchProductsFiltered: vi.fn(),
  resolveProduct: vi.fn(),
  getCategories: vi.fn(),
}));
vi.mock("../src/services/productSearch", () => productSearch);

import { prepareToolCall, TOOL_DEFINITIONS } from "../src/tools";
import { sizeStatus, stockInfo, toToolProduct } from "../src/tools/format";

const tee = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Heavyweight Boxy Tee - Black",
  category: "T-Shirts",
  price: 1999,
  color: "Black",
  fit: "Boxy",
  material: "100% cotton",
  sizeStock: { S: 14, M: 2, L: 0, XL: 9 },
};
const hoodie = { ...tee, id: "22222222-2222-4222-8222-222222222222", name: "Zip Hoodie - Olive", category: "Hoodies & Sweatshirts", price: 3499 };

beforeEach(() => vi.resetAllMocks());

describe("stock helpers", () => {
  it("summarises sizes and never reports exact counts to the model", () => {
    expect(stockInfo(tee.sizeStock)).toEqual({
      availability: "in_stock",
      inStockSizes: ["S", "M", "XL"],
      lowStockSizes: ["M"],
      soldOutSizes: ["L"],
    });
    expect(JSON.stringify(toToolProduct(tee))).not.toContain("14");
    expect(toToolProduct(tee).price).toBe("₹1,999");
  });

  it("distinguishes sold out from stock not tracked", () => {
    expect(stockInfo({ S: 0 }).availability).toBe("sold_out");
    expect(stockInfo({}).availability).toBe("not_tracked");
  });

  it.each([
    ["xl", "in_stock"],
    [" m ", "low_stock"],
    ["L", "sold_out"],
    ["XXL", "size_not_offered"],
  ])("sizeStatus(%j) is %s", (size, status) => {
    expect(sizeStatus(tee.sizeStock, size)).toBe(status);
  });

  it("reports untracked stock for a size question", () => {
    expect(sizeStatus({}, "M")).toBe("stock_not_tracked");
  });
});

describe("tool definitions", () => {
  it("offers the three read-only tools in OpenAI format", () => {
    expect(TOOL_DEFINITIONS.map(t => t.function.name)).toEqual(["search_products", "check_stock", "compare_products"]);
    expect(TOOL_DEFINITIONS.every(t => t.type === "function")).toBe(true);
  });
});

describe("prepareToolCall: validation", () => {
  it("turns an unknown tool into an error the model can read", async () => {
    const out = await prepareToolCall("delete_everything", "{}").run();
    expect(out.ok).toBe(false);
    expect(JSON.parse(out.content).error).toContain("Unknown tool");
  });

  it("rejects malformed JSON arguments", async () => {
    const out = await prepareToolCall("search_products", "{not json").run();
    expect(out.ok).toBe(false);
    expect(JSON.parse(out.content).error).toContain("valid JSON");
    expect(productSearch.searchProductsFiltered).not.toHaveBeenCalled();
  });

  it("treats empty arguments as an empty object", async () => {
    productSearch.searchProductsFiltered.mockResolvedValue({ items: [], total: 0, rankedBySimilarity: false, queryRequested: false });
    productSearch.getCategories.mockResolvedValue(["T-Shirts"]);
    const out = await prepareToolCall("search_products", "").run();
    expect(out.ok).toBe(true);
    expect(JSON.parse(out.content).available_categories).toEqual(["T-Shirts"]);
  });

  it("rejects an inverted price range and negative prices", async () => {
    const a = await prepareToolCall("search_products", JSON.stringify({ min_price: 5000, max_price: 1000 })).run();
    const b = await prepareToolCall("search_products", JSON.stringify({ max_price: -5 })).run();
    expect(a.ok).toBe(false);
    expect(b.ok).toBe(false);
    expect(productSearch.searchProductsFiltered).not.toHaveBeenCalled();
  });

  it("requires a product for check_stock and 2-4 distinct products for compare_products", async () => {
    expect((await prepareToolCall("check_stock", "{}").run()).ok).toBe(false);
    expect((await prepareToolCall("compare_products", JSON.stringify({ products: ["only one"] })).run()).ok).toBe(false);
    expect((await prepareToolCall("compare_products", JSON.stringify({ products: ["a", "a"] })).run()).ok).toBe(false);
    expect((await prepareToolCall("compare_products", JSON.stringify({ products: ["a", "b", "c", "d", "e"] })).run()).ok).toBe(false);
  });
});

describe("search_products", () => {
  it("coerces model-typed arguments, drops bad ones, and describes the call", async () => {
    productSearch.searchProductsFiltered.mockResolvedValue({ items: [hoodie], total: 1, rankedBySimilarity: true, queryRequested: true });
    const call = prepareToolCall(
      "search_products",
      JSON.stringify({ query: " hoodie ", max_price: "3500", size: "L", sort: "bogus", limit: "3", extra: "ignored" }),
    );
    expect(call.label).toBe("Searching products: hoodie · size L · under ₹3,500");

    const out = await call.run();
    expect(productSearch.searchProductsFiltered).toHaveBeenCalledWith({
      query: "hoodie",
      category: undefined,
      color: undefined,
      fit: undefined,
      size: "L",
      minPrice: undefined,
      maxPrice: 3500,
      inStockOnly: undefined,
      sort: undefined,
      limit: 3,
    });
    expect(out.summary).toBe("1 product found");
    expect(out.products).toEqual([hoodie]);
    expect(JSON.parse(out.content).products[0].name).toBe("Zip Hoodie - Olive");
  });

  it("says when text ranking was unavailable", async () => {
    productSearch.searchProductsFiltered.mockResolvedValue({ items: [tee], total: 1, rankedBySimilarity: false, queryRequested: true });
    const out = await prepareToolCall("search_products", JSON.stringify({ query: "tee", category: "T-Shirts" })).run();
    expect(JSON.parse(out.content).note).toContain("ordered by price");
  });

  it("hides a lookup failure behind a safe message", async () => {
    productSearch.searchProductsFiltered.mockRejectedValue(new Error('relation "products" does not exist'));
    const out = await prepareToolCall("search_products", "{}").run();
    expect(out.ok).toBe(false);
    expect(out.content).not.toContain("relation");
  });
});

describe("check_stock", () => {
  it("returns live status for the requested size", async () => {
    productSearch.resolveProduct.mockResolvedValue({ kind: "found", product: tee });
    const call = prepareToolCall("check_stock", JSON.stringify({ product: tee.name, size: "L" }));
    expect(call.label).toBe(`Checking stock: ${tee.name} (size L)`);
    const out = await call.run();
    expect(JSON.parse(out.content)).toMatchObject({ status: "found", requested_size: { size: "L", status: "sold_out" } });
    expect(out.products).toEqual([tee]);
  });

  it("reports ambiguous and unknown products without guessing", async () => {
    productSearch.resolveProduct.mockResolvedValueOnce({ kind: "ambiguous", candidates: [tee, hoodie] });
    const a = JSON.parse((await prepareToolCall("check_stock", JSON.stringify({ product: "black" })).run()).content);
    expect(a.status).toBe("ambiguous");
    expect(a.candidates).toHaveLength(2);

    productSearch.resolveProduct.mockResolvedValueOnce({ kind: "not_found" });
    const b = JSON.parse((await prepareToolCall("check_stock", JSON.stringify({ product: "nope" })).run()).content);
    expect(b.status).toBe("not_found");
  });
});

describe("compare_products", () => {
  it("compares found products and lists the ones it could not resolve", async () => {
    productSearch.resolveProduct
      .mockResolvedValueOnce({ kind: "found", product: tee })
      .mockResolvedValueOnce({ kind: "found", product: hoodie })
      .mockResolvedValueOnce({ kind: "not_found" });
    const out = await prepareToolCall("compare_products", JSON.stringify({ products: ["tee", "hoodie", "ghost"] })).run();
    const data = JSON.parse(out.content);
    expect(data.products.map((p: any) => p.name)).toEqual([tee.name, hoodie.name]);
    expect(data.problems).toEqual([{ reference: "ghost", status: "not_found" }]);
    expect(out.summary).toBe("2 compared, 1 not found");
  });

  it("does not show the same product twice when named two ways", async () => {
    productSearch.resolveProduct.mockResolvedValue({ kind: "found", product: tee });
    const out = await prepareToolCall("compare_products", JSON.stringify({ products: ["tee", "TEE-001"] })).run();
    expect(out.products).toHaveLength(1);
  });
});

describe("search_products: fit filter", () => {
  it("passes the fit through and shows it in the label", async () => {
    productSearch.searchProductsFiltered.mockResolvedValue({ items: [tee], total: 1, rankedBySimilarity: true, queryRequested: true });
    const call = prepareToolCall("search_products", JSON.stringify({ category: "T-Shirts", fit: " Oversized " }));
    expect(call.label).toBe("Searching products: T-Shirts · Oversized");
    await call.run();
    expect(productSearch.searchProductsFiltered).toHaveBeenCalledWith(
      expect.objectContaining({ category: "T-Shirts", fit: "Oversized" }),
    );
  });

  it("offers fit as a documented argument", () => {
    const search = TOOL_DEFINITIONS.find(t => t.function.name === "search_products")!;
    expect(Object.keys((search.function.parameters as any).properties)).toContain("fit");
  });
});
