import { describe, expect, it } from "vitest";
import { extractMentionedNames, type HistoryMessage } from "../src/utils/mentions";

const user = (content: string): HistoryMessage => ({ role: "user", content });
const ai = (content: string): HistoryMessage => ({ role: "assistant", content });

describe("extractMentionedNames", () => {
  it("returns the bold product names from the latest assistant reply", () => {
    const history = [
      user("oversized tee?"),
      ai("**Oversized Graphic Tee – Concrete Jungle** – Washed Grey, ₹2,499  \nAvailable sizes: **S, M, L**"),
    ];
    expect(extractMentionedNames(history)).toEqual(["Oversized Graphic Tee – Concrete Jungle", "S, M, L"]);
  });

  it("puts the newest reply first and de-duplicates case-insensitively", () => {
    const history = [ai("**Six-Panel Cap - Black**"), user("more"), ai("**Parachute Pants - Black** and **six-panel cap - black**")];
    expect(extractMentionedNames(history)).toEqual(["Parachute Pants - Black", "six-panel cap - black"]);
  });

  it("looks only at the last two assistant replies and caps the count", () => {
    const history = [ai("**Old Product One**"), ai("**Mid Product Two**"), ai("**A One** **B Two** **C Three** **D Four**")];
    expect(extractMentionedNames(history)).toEqual(["A One", "B Two", "C Three"]);
    expect(extractMentionedNames(history, 2, 10)).not.toContain("Old Product One");
  });

  it("ignores user messages, unbalanced markers and multi-line bold", () => {
    expect(extractMentionedNames([user("**Fake Product**")])).toEqual([]);
    expect(extractMentionedNames([ai("**unfinished")])).toEqual([]);
    expect(extractMentionedNames([ai("**line one\nline two**")])).toEqual([]);
    expect(extractMentionedNames([])).toEqual([]);
  });
});
