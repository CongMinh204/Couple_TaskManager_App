import { describe, expect, it } from "vitest";
import { foldSearch, highlight, likePattern } from "./search";

describe("foldSearch (BR-35)", () => {
  it("removes Vietnamese diacritics and lower-cases", () => {
    expect(foldSearch("Đi CHỢ mua Ôn tập ưu đãi Ỷ")).toBe("di cho mua on tap uu dai y");
  });
  it("keeps one character per character", () => {
    const s = "Nghiêng ngửa đường xa";
    expect(Array.from(foldSearch(s))).toHaveLength(Array.from(s).length);
  });
});

describe("highlight", () => {
  it("marks the match in the original text", () => {
    expect(highlight("Đi chợ mua đồ", "di cho")).toEqual([
      { text: "Đi chợ", match: true },
      { text: " mua đồ", match: false },
    ]);
  });
  it("marks every match", () => {
    expect(highlight("Họp họp", "hop").filter((p) => p.match)).toHaveLength(2);
  });
  it("returns the text when the keyword is empty", () => {
    expect(highlight("abc", " ")).toEqual([{ text: "abc", match: false }]);
  });
});

describe("likePattern", () => {
  it("escapes wildcards", () => {
    expect(likePattern("50%_off")).toBe("%50\\%\\_off%");
  });
});
