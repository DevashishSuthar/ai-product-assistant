import { describe, expect, it } from "vitest";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, parsePagination } from "../src/utils/validation";

describe("parsePagination", () => {
  it("returns null when neither param is sent (legacy full-list response)", () => {
    expect(parsePagination({})).toEqual({ data: null });
    expect(parsePagination({ status: "active" })).toEqual({ data: null });
  });

  it("parses page and limit", () => {
    expect(parsePagination({ page: "3", limit: "25" }).data).toEqual({ page: 3, pageSize: 25 });
  });

  it("falls back to page 1 / default size when only one param is sent", () => {
    expect(parsePagination({ page: "2" }).data).toEqual({ page: 2, pageSize: DEFAULT_PAGE_SIZE });
    expect(parsePagination({ limit: "50" }).data).toEqual({ page: 1, pageSize: 50 });
  });

  it("clamps limit to the maximum", () => {
    expect(parsePagination({ page: "1", limit: "100000" }).data?.pageSize).toBe(MAX_PAGE_SIZE);
  });

  it.each([["0"], ["-1"], ["1.5"], ["abc"], [""], ["01"], [["1", "2"]], [1]])("rejects page %j", (page) => {
    expect(parsePagination({ page }).error).toBe('"page" must be a positive integer');
  });

  it.each([["0"], ["-5"], ["ten"], [["5"]]])("rejects limit %j", (limit) => {
    expect(parsePagination({ limit }).error).toBe('"limit" must be a positive integer');
  });
});
