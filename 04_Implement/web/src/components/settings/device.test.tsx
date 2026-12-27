import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { accountKeys } from "@/hooks/use-account";
import type { DeviceState } from "@/lib/device";
import { DeviceHint } from "./device-hint";
import { SettingGroups } from "./setting-row";
import { useDeviceRow } from "./use-device-row";

/** What someone sees whose device is in this state. `isReminded`: one of their devices is on. */
function show(what: ReactNode, state?: DeviceState, isReminded?: boolean): string {
  const client = new QueryClient();
  if (state) client.setQueryData(["device"], state);
  if (isReminded !== undefined) client.setQueryData(accountKeys.settings, { settings: {}, timeZone: "UTC", isReminded });
  return renderToStaticMarkup(<QueryClientProvider client={client}>{what}</QueryClientProvider>);
}

function Row() {
  return <SettingGroups groups={[{ title: "Thông báo", rows: [useDeviceRow(() => undefined)] }]} />;
}

describe("the switch for this device", () => {
  it.each([
    ["on", true],
    ["off", false],
  ] as const)("is %s and can be changed", (state, checked) => {
    const html = show(<Row />, state);
    expect(html).toContain(`aria-checked="${checked}"`);
    expect(html).not.toContain("disabled=");
    expect(html).not.toContain("<ol");
    expect(html).toContain("Báo cả khi Couple Management App đang đóng.");
  });

  it.each([
    ["browser-of-iphone", "iPhone chỉ nhận thông báo", 3, "vào lại đây"],
    ["blocked-by-phone", "Điện thoại đang chặn", 3, "quay lại đây"],
    ["blocked-by-browser", "Trình duyệt đang chặn", 2, "quay lại đây"],
    ["impossible", "Trình duyệt này không nhận được thông báo.", 0, ""],
  ] as const)("cannot be changed when it is %s, and says what to do", (state, words, steps, end) => {
    const html = show(<Row />, state);
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain("disabled=");
    expect(html).toContain(words);
    expect(html.match(/<li/g) ?? []).toHaveLength(steps);
    expect(html).toContain(end);
  });

  it("waits until it is known", () => expect(show(<Row />)).toContain("disabled="));
});

describe("the line under a reminder", () => {
  it("is there while no device of the person would show it", () => {
    expect(show(<DeviceHint />, "off", false)).toContain("Máy này chưa bật thông báo");
    expect(show(<DeviceHint />, "off", true)).toBe("");
    // Not known yet.
    expect(show(<DeviceHint />, "off")).toBe("");
  });
});
