import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Digits } from "./digits";

describe("Digits", () => {
  it("gives each digit a cell as wide as a 4, and leaves the rest as it is", () => {
    const html = renderToStaticMarkup(<Digits>09:14</Digits>);
    expect(html.match(/before:content-/g)).toHaveLength(4);
    expect(html).toContain("</span>:<span");
    expect(html.replace(/<[^>]+>/g, "")).toBe("09:14");
  });
});
