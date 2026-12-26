import { describe, expect, it } from "vitest";
import { isTablet, visitorOf } from "./visitor";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";

describe("visitorOf", () => {
  it.each([
    ["Safari on an iPhone", `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`, "iphone", false],
    ["Chrome on an iPhone", `${IPHONE} CriOS/137.0.7151.79 Mobile/15E148 Safari/604.1`, "iphone", false],
    ["Chrome on Android", `${ANDROID} Chrome/137.0.0.0 Mobile Safari/537.36`, "android", false],
    ["Zalo on an iPhone", `${IPHONE} Mobile/15E148 Zalo iOS/680 ZaloTheme/light ZaloLanguage/vn`, "iphone", true],
    ["Messenger on an iPhone", `${IPHONE} Mobile/22F76 [FBAN/MessengerForiOS;FBAV/510.0.0;FBDV/iPhone15,2]`, "iphone", true],
    ["an app without a name on an iPhone", `${IPHONE} Mobile/15E148`, "iphone", true],
    ["Zalo on Android", `Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/137.0.0.0 Mobile Safari/537.36 Zalo android/12100`, "android", true],
    ["Messenger on Android", `${ANDROID} Version/4.0 Chrome/137.0.0.0 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/510.0.0;]`, "android", true],
    ["WeChat on an iPhone", `${IPHONE} Mobile/15E148 MicroMessenger/8.0.60(0x18003c2f) NetType/WIFI Language/zh_CN`, "iphone", true],
    ["a computer", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Safari/537.36", null, false],
    ["a Mac", MAC, null, false],
    ["nothing", "", null, false],
  ])("knows %s", (_name, userAgent, phone, inside) => {
    expect(visitorOf(userAgent)).toEqual({ phone, inside });
  });
});

describe("isTablet", () => {
  it("tells an iPad from a Mac by its screen", () => {
    expect(isTablet({ userAgent: MAC, maxTouchPoints: 5 })).toBe(true);
    expect(isTablet({ userAgent: MAC, maxTouchPoints: 0 })).toBe(false);
  });
});
