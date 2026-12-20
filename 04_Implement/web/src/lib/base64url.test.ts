import { describe, expect, it } from "vitest";
import { base64UrlToUint8Array } from "./base64url";

describe("base64UrlToUint8Array", () => {
  it("decodes base64url without padding", () => {
    const bytes = Uint8Array.from([0xfb, 0xff, 0xfe, 0x01, 0x02]);
    const encoded = Buffer.from(bytes).toString("base64url");
    expect(encoded).not.toContain("=");
    expect(Array.from(base64UrlToUint8Array(encoded))).toEqual(Array.from(bytes));
  });

  it("decodes a 65-byte VAPID public key", () => {
    const key = Buffer.alloc(65, 7);
    key[0] = 4;
    expect(base64UrlToUint8Array(key.toString("base64url")).length).toBe(65);
  });
});
