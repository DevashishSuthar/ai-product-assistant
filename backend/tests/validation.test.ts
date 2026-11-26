import { expect, it } from "vitest";
import { parseProductInput } from "../src/utils/validation";

const base = { name: "Shoe", description: "Light", category: "Running" };

it.each([[[1]], [true], [{}], [-1], [1.5], ["abc"]])("rejects price %j", (price) => {
  expect(parseProductInput({ ...base, price }).error).toBe('"price" must be a non-negative integer');
});

it.each([[0], [4500], ["4500"]])("accepts price %j", (price) => {
  expect(parseProductInput({ ...base, price }).data?.price).toBe(Number(price));
});
