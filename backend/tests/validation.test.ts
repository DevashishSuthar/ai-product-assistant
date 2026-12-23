import { expect, it } from "vitest";
import { parseProductInput } from "../src/utils/validation";

const base = { sku: "SH-001", name: "Shoe", description: "Light", category: "Running" };

it.each([[[1]], [true], [{}], [-1], [1.5], ["abc"]])("rejects price %j", (price) => {
  expect(parseProductInput({ ...base, price }).error).toBe('"price" must be a non-negative integer');
});

it.each([[0], [4500], ["4500"]])("accepts price %j", (price) => {
  expect(parseProductInput({ ...base, price }).data?.price).toBe(Number(price));
});

// garment fields

const full = { ...base, price: 1999 };

it("accepts the optional garment fields and trims them", () => {
  const { data, error } = parseProductInput({
    ...full, color: " Black ", fit: "Boxy", material: "100% cotton", status: "draft",
    sizeStock: { " S ": 3, M: 0 },
  });
  expect(error).toBeUndefined();
  expect(data).toMatchObject({ color: "Black", fit: "Boxy", material: "100% cotton", status: "draft", sizeStock: { S: 3, M: 0 } });
});

it("treats empty or null garment text as null (clears it)", () => {
  const { data } = parseProductInput({ ...full, color: "", fit: null, material: "  " });
  expect(data).toMatchObject({ color: null, fit: null, material: null });
});

it("leaves garment fields out when not sent (partial update)", () => {
  const { data } = parseProductInput({ price: 100 }, { partial: true });
  expect(data).toEqual({ price: 100 });
});

it.each([["archived"], [1], [null]])("rejects status %j", (status) => {
  expect(parseProductInput({ ...full, status }).error).toBe('"status" must be "active" or "draft"');
});

it.each([
  [[1, 2]], ["S:5"], [null],
])("rejects sizeStock %j", (sizeStock) => {
  expect(parseProductInput({ ...full, sizeStock }).error).toContain('"sizeStock" must be an object');
});

it.each([[-1], [1.5], ["3"], [null]])("rejects stock quantity %j", (qty) => {
  expect(parseProductInput({ ...full, sizeStock: { M: qty } }).error).toContain("whole number");
});

it("rejects blank, over-long and duplicate size labels", () => {
  expect(parseProductInput({ ...full, sizeStock: { "": 1 } }).error).toContain("size labels");
  expect(parseProductInput({ ...full, sizeStock: { ["x".repeat(13)]: 1 } }).error).toContain("size labels");
  expect(parseProductInput({ ...full, sizeStock: { S: 1, " S": 2 } }).error).toContain("duplicate size");
});

it("accepts an empty sizeStock (stock not tracked)", () => {
  expect(parseProductInput({ ...full, sizeStock: {} }).data?.sizeStock).toEqual({});
});