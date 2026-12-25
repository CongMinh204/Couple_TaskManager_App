import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DayRange } from "@/server/dtos/statistics";
import { RangePicker } from "./range-picker";

const TODAY = "2026-12-12"; // a Saturday
const open = (start: DayRange) => renderToStaticMarkup(<RangePicker start={start} today={TODAY} weekStart={1} onPick={() => {}} />);
/** The button of a day, or with that label. */
const button = (html: string, mark: string) => html.match(/<button[^>]*>/g)?.find((tag) => tag.includes(`"${mark}"`));

describe("RangePicker", () => {
  it("opens with the month of the first day, which can be changed, and so can the year", () => {
    const html = open({ from: "2026-11-23", to: TODAY });
    expect(html).toContain('role="group" aria-label="Tháng 11, 2026"');
    expect(button(html, "Chọn tháng, đang là tháng 11")).toContain('aria-expanded="false"');
    expect(button(html, "Chọn năm, đang là 2026")).toContain('aria-expanded="false"');
    expect(button(html, "2026-11-22")).toContain('aria-pressed="false"');
    expect(button(html, "2026-11-23")).toContain('aria-pressed="true"');
    expect(button(html, "2026-11-30")).toContain('aria-pressed="true"');
    expect(html).toContain("20 ngày</b>mỗi cột là 1 ngày");
  });

  it("does not go beyond today", () => {
    const last = open({ from: "2026-12-06", to: TODAY });
    expect(button(last, "2026-12-12")).not.toContain("disabled=");
    expect(button(last, "2026-12-13")).toContain("disabled=");
    expect(button(last, "Tháng sau")).toContain("disabled=");
    expect(button(open({ from: "2026-11-30", to: TODAY }), "Tháng sau")).not.toContain("disabled=");
  });
});
